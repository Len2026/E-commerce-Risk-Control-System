"""规则引擎与决策仲裁。

- 条件树求值为显式实现，绝不使用 eval/exec；
- 决策顺序：白名单 → 黑名单 → 规则计分 → 阈值仲裁；
- 规则条件字段必须来自 feature_engine.FEATURE_FIELDS 白名单。
"""

from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.models.entities import ListEntry, Rule
from app.services.feature_engine import FEATURE_FIELDS

OPS = {">", ">=", "<", "<=", "==", "!=", "in", "not_in", "exists"}
LOGICS = {"AND", "OR", "NOT"}


def validate_condition(node: Any) -> None:
    """递归校验条件树；非法时抛出 ValueError（API 层转 400）。"""
    if not isinstance(node, dict):
        raise ValueError("条件节点必须为 JSON 对象")

    logic = node.get("logic")
    if logic is not None:
        if logic not in LOGICS:
            raise ValueError("logic 仅支持 AND / OR / NOT")
        children = node.get("children")
        if not isinstance(children, list) or not children:
            raise ValueError("逻辑节点必须包含非空 children 数组")
        for child in children:
            validate_condition(child)
        return

    field_name = node.get("field")
    if field_name not in FEATURE_FIELDS:
        raise ValueError(f"条件字段 {field_name!r} 不在特征白名单内")
    op = node.get("op")
    if op not in OPS:
        raise ValueError(f"不支持的运算符 {op!r}")
    if op in {"in", "not_in"}:
        if not isinstance(node.get("value"), list):
            raise ValueError(f"运算符 {op} 的 value 必须为数组")
    elif op != "exists" and "value" not in node:
        raise ValueError("条件缺少 value")


def _to_float(value: Any) -> float | None:
    """尽力转数值，失败返回 None。"""
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _equals(left: Any, right: Any) -> bool:
    """数值优先比较，否则按字符串比较。"""
    left_num, right_num = _to_float(left), _to_float(right)
    if left_num is not None and right_num is not None:
        return left_num == right_num
    return str(left) == str(right)


def _eval_node(node: dict, features: dict) -> bool:
    """显式求值条件树。"""
    logic = node.get("logic")
    if logic is not None:
        children = node.get("children") or []
        results = [_eval_node(child, features) for child in children]
        if logic == "AND":
            return all(results)
        if logic == "OR":
            return any(results)
        # NOT：任一子条件为真则整体为假
        return not any(results)

    field_name = node.get("field")
    if field_name not in features:
        return False
    actual = features.get(field_name)
    op = node.get("op")
    target = node.get("value")

    if op == "exists":
        return actual is not None
    if op == "==":
        return _equals(actual, target)
    if op == "!=":
        return not _equals(actual, target)
    if op in {"in", "not_in"}:
        values = target if isinstance(target, list) else []
        contained = any(_equals(actual, item) for item in values)
        return contained if op == "in" else not contained

    # 数值比较：任一方无法转数值即视为不满足
    actual_num, target_num = _to_float(actual), _to_float(target)
    if actual_num is None or target_num is None:
        return False
    if op == ">":
        return actual_num > target_num
    if op == ">=":
        return actual_num >= target_num
    if op == "<":
        return actual_num < target_num
    return actual_num <= target_num


def _describe(node: dict, features: dict) -> str:
    """把条件树渲染为可读文案，便于命中原因展示。"""
    logic = node.get("logic")
    if logic is not None:
        parts = [_describe(child, features) for child in node.get("children") or []]
        if logic == "NOT":
            return "非(" + " 且 ".join(parts) + ")"
        connector = " 且 " if logic == "AND" else " 或 "
        return connector.join(parts)

    field_name = node.get("field")
    actual = features.get(field_name)
    return f"{field_name}={actual} {node.get('op')} {node.get('value')}"


def _arbitrate(score: int) -> tuple[str, str]:
    """分值仲裁：0-59 Pass/low；60-79 Review/medium；80-100 Reject/high。"""
    if score >= 80:
        return "high", "Reject"
    if score >= 60:
        return "medium", "Review"
    return "low", "Pass"


@dataclass
class RuleEvaluation:
    code: str
    name: str
    scene: str
    matched: bool
    score: int
    reason: str
    condition: dict


@dataclass
class DecisionOutcome:
    score: int
    risk_level: str
    decision: str
    hit_rules: list[dict] = field(default_factory=list)
    trace: list[RuleEvaluation] = field(default_factory=list)
    list_hit: dict | None = None


def _check_lists(db: Session, event: dict) -> tuple[list[ListEntry], list[ListEntry]]:
    """返回（白名单命中, 黑名单命中），自动过滤已过期名单。"""
    pairs = [
        ("user", str(event["user_id"])),
        ("phone", str(event["phone"])),
        ("ip", str(event["ip"])),
        ("device", str(event["device_id"])),
        ("address", str(event["address"])),
    ]
    conditions = [and_(ListEntry.dimension == d, ListEntry.value == v) for d, v in pairs]
    entries = (
        db.query(ListEntry)
        .filter(
            or_(*conditions),
            ListEntry.list_type.in_(["white", "black"]),
            or_(ListEntry.expire_at.is_(None), ListEntry.expire_at > event["created_at"]),
        )
        .all()
    )
    return (
        [e for e in entries if e.list_type == "white"],
        [e for e in entries if e.list_type == "black"],
    )


def _list_reason(entries: list[ListEntry]) -> str:
    return "；".join(f"{e.dimension}={e.value}" for e in entries)


def decide(db: Session, event: dict, features: dict) -> DecisionOutcome:
    """执行完整决策链路并返回评分、等级、决策与命中明细。"""
    white_hits, black_hits = _check_lists(db, event)

    # 1) 白名单优先放行
    if white_hits:
        return DecisionOutcome(
            score=0,
            risk_level="low",
            decision="Pass",
            list_hit={"type": "white", "reason": _list_reason(white_hits)},
        )

    # 2) 黑名单直接拦截
    if black_hits:
        return DecisionOutcome(
            score=100,
            risk_level="high",
            decision="Reject",
            list_hit={"type": "black", "reason": _list_reason(black_hits)},
        )

    # 3) 规则集计分：启用 + 场景匹配，按优先级降序
    rules = (
        db.query(Rule)
        .filter(Rule.enabled.is_(True), Rule.scene.in_([event["event_type"], "any"]))
        .order_by(Rule.priority.desc(), Rule.id.asc())
        .all()
    )

    total_score = 0
    hit_rules: list[dict] = []
    trace: list[RuleEvaluation] = []

    for rule in rules:
        condition = rule.condition or {}
        matched = _eval_node(condition, features)
        if matched:
            total_score += int(rule.score)
            reason = rule.description or _describe(condition, features)
            hit_rules.append({"code": rule.code, "name": rule.name, "score": int(rule.score), "reason": reason})
        else:
            reason = "条件未满足"
        trace.append(
            RuleEvaluation(
                code=rule.code,
                name=rule.name,
                scene=rule.scene,
                matched=matched,
                score=int(rule.score),
                reason=reason,
                condition=condition,
            )
        )

    final_score = min(total_score, 100)
    risk_level, decision = _arbitrate(final_score)
    return DecisionOutcome(
        score=final_score,
        risk_level=risk_level,
        decision=decision,
        hit_rules=hit_rules,
        trace=trace,
        list_hit=None,
    )
