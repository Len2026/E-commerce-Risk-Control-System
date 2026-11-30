"""案件流转、详情聚合与处置联动。"""

import random
from datetime import datetime

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.audit import write_audit
from app.models.entities import Case, CaseAction, FeatureSnapshot, ListEntry, Order, RiskEvent, RuleHit
from app.services.profile_service import get_graph, get_profile

# 状态机：只允许按顺序向前流转
_STATUS_FLOW = {
    "pending": {"reviewing"},
    "reviewing": {"resolved"},
    "resolved": {"archived"},
    "archived": set(),
}

_SCENE_LABELS = {
    "login": "登录",
    "coupon_receive": "领券",
    "order_create": "下单",
    "order_pay": "支付",
    "after_sale_apply": "售后",
}
_LEVEL_LABELS = {"low": "低风险", "medium": "中风险", "high": "高风险"}


def _next_case_no(db: Session) -> str:
    """生成 RC+日期+6 位随机数 的唯一案件号。"""
    today = datetime.now().strftime("%Y%m%d")
    for _ in range(10):
        candidate = f"RC{today}{random.randint(0, 999999):06d}"
        if not db.query(Case.id).filter(Case.case_no == candidate).first():
            return candidate
    # 极小概率反复冲突时用毫秒时间戳兜底
    return f"RC{today}{int(datetime.now().timestamp() * 1000) % 1_000_000:06d}"


def create_case_for_event(db: Session, event: dict, score: int, risk_level: str, decision: str) -> str:
    """Review/Reject 自动建案；只 add 不 commit，由事件服务统一提交。"""
    case = Case(
        case_no=_next_case_no(db),
        event_id=event["event_id"],
        user_id=event["user_id"],
        scene=event["event_type"],
        risk_level=risk_level,
        score=score,
        status="pending",
        remark=f"系统自动创建（决策：{decision}）",
        created_at=event["created_at"],
        updated_at=event["created_at"],
    )
    db.add(case)
    return case.case_no


def _case_brief(case: Case) -> dict:
    """案件列表项，附带风险等级与场景标签。"""
    return {
        "case_no": case.case_no,
        "event_id": case.event_id,
        "user_id": case.user_id,
        "scene": case.scene,
        "risk_level": case.risk_level,
        "score": case.score,
        "status": case.status,
        "created_at": case.created_at,
        "tags": [_LEVEL_LABELS.get(case.risk_level, case.risk_level), _SCENE_LABELS.get(case.scene, case.scene)],
    }


def _case_full(case: Case) -> dict:
    return {
        "case_no": case.case_no,
        "event_id": case.event_id,
        "user_id": case.user_id,
        "scene": case.scene,
        "risk_level": case.risk_level,
        "score": case.score,
        "status": case.status,
        "assignee": case.assignee,
        "conclusion": case.conclusion,
        "remark": case.remark,
        "created_at": case.created_at,
        "updated_at": case.updated_at,
        "resolved_at": case.resolved_at,
        "tags": [_LEVEL_LABELS.get(case.risk_level, case.risk_level), _SCENE_LABELS.get(case.scene, case.scene)],
    }


def _parse_time(value: str | None, end_of_day: bool = False) -> datetime | None:
    """解析查询时间参数，支持日期或 ISO 字符串。"""
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise HTTPException(status_code=400, detail=f"时间格式非法: {value}")
    if dt.tzinfo is not None:
        dt = dt.astimezone().replace(tzinfo=None)
    # 纯日期作为结束时间时补到当天最后一秒
    if end_of_day and len(value) == 10:
        dt = dt.replace(hour=23, minute=59, second=59)
    return dt


def list_cases(
    db: Session,
    *,
    risk_level: str | None = None,
    scene: str | None = None,
    status: str | None = None,
    start: str | None = None,
    end: str | None = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """案件列表筛选与分页。"""
    query = db.query(Case)
    if risk_level:
        query = query.filter(Case.risk_level == risk_level)
    if scene:
        query = query.filter(Case.scene == scene)
    if status:
        query = query.filter(Case.status == status)

    start_dt = _parse_time(start)
    end_dt = _parse_time(end, end_of_day=True)
    if start_dt:
        query = query.filter(Case.created_at >= start_dt)
    if end_dt:
        query = query.filter(Case.created_at <= end_dt)

    total = query.count()
    items = (
        query.order_by(Case.created_at.desc())
        .offset(max(page - 1, 0) * page_size)
        .limit(page_size)
        .all()
    )
    return {"items": [_case_brief(c) for c in items], "total": total, "page": page, "page_size": page_size}


def get_case_detail(db: Session, case_no: str) -> dict:
    """聚合案件、事件、特征、命中、画像、图谱与订单信息。"""
    case = db.query(Case).filter(Case.case_no == case_no).first()
    if case is None:
        raise HTTPException(status_code=404, detail="案件不存在")

    event = db.query(RiskEvent).filter(RiskEvent.event_id == case.event_id).first()
    snapshot = (
        db.query(FeatureSnapshot)
        .filter(FeatureSnapshot.event_id == case.event_id)
        .order_by(FeatureSnapshot.id.desc())
        .first()
    )
    hits = db.query(RuleHit).filter(RuleHit.event_id == case.event_id).order_by(RuleHit.id.asc()).all()

    order = None
    order_no = (event.raw_payload or {}).get("order_no") if event else None
    if order_no:
        order = db.query(Order).filter(Order.order_no == order_no).first()

    event_dict = None
    if event:
        event_dict = {
            "event_id": event.event_id,
            "event_type": event.event_type,
            "user_id": event.user_id,
            "device_id": event.device_id,
            "ip": event.ip,
            "phone": event.phone,
            "address": event.address,
            "biz_no": event.biz_no,
            "amount": event.amount,
            "raw_payload": event.raw_payload,
            "score": event.score,
            "risk_level": event.risk_level,
            "decision": event.decision,
            "created_at": event.created_at,
        }

    return {
        "case": _case_full(case),
        "event": event_dict or {},
        "features": snapshot.features if snapshot else {},
        "hits": [
            {"code": h.rule_code, "name": h.rule_name, "score": h.score, "reason": h.reason} for h in hits
        ],
        "profile": get_profile(db, case.user_id),
        "graph": get_graph(db, case.user_id),
        "order": (
            {
                "order_no": order.order_no,
                "amount": order.amount,
                "status": order.status,
                "refund_status": order.refund_status,
            }
            if order
            else None
        ),
    }


def change_status(db: Session, case_no: str, new_status: str, operator, ip: str | None = None) -> dict:
    """按状态机流转案件，非法流转返回 400。"""
    case = db.query(Case).filter(Case.case_no == case_no).first()
    if case is None:
        raise HTTPException(status_code=404, detail="案件不存在")

    if new_status not in _STATUS_FLOW.get(case.status, set()):
        raise HTTPException(status_code=400, detail=f"非法状态流转：{case.status} → {new_status}")

    before = {"status": case.status}
    case.status = new_status
    if new_status == "resolved":
        case.resolved_at = datetime.now()
    write_audit(
        db,
        actor=operator.username,
        action="case_status_change",
        target_type="case",
        target_id=case.case_no,
        before=before,
        after={"status": new_status},
        ip=ip,
    )
    db.commit()
    return _case_full(case)


def _ensure_black_entry(db: Session, dimension: str, value: str, reason: str, operator) -> ListEntry:
    """处置动作写入黑名单（已存在则复用）。"""
    entry = (
        db.query(ListEntry)
        .filter(ListEntry.dimension == dimension, ListEntry.value == value, ListEntry.list_type == "black")
        .first()
    )
    if entry is not None:
        return entry

    entry = ListEntry(dimension=dimension, value=value, list_type="black", reason=reason)
    db.add(entry)
    db.flush()
    write_audit(
        db,
        actor=operator.username,
        action="list_entry_create",
        target_type="list_entry",
        target_id=entry.id,
        after={"dimension": dimension, "value": value, "list_type": "black", "reason": reason},
    )
    return entry


def dispose_case(db: Session, case_no: str, actions: list[str], remark: str, operator, ip: str | None = None) -> dict:
    """执行处置动作，联动订单/名单库并记录审计。"""
    case = db.query(Case).filter(Case.case_no == case_no).first()
    if case is None:
        raise HTTPException(status_code=404, detail="案件不存在")

    event = db.query(RiskEvent).filter(RiskEvent.event_id == case.event_id).first()
    device_id = event.device_id if event else None

    order = None
    order_no = (event.raw_payload or {}).get("order_no") if event else None
    if order_no:
        order = db.query(Order).filter(Order.order_no == order_no).first()

    # 去重且保持前端传入顺序
    ordered_actions = list(dict.fromkeys(actions))
    executed: list[str] = []
    before_status = case.status

    for action in ordered_actions:
        result: dict = {}
        if action == "release":
            result = {"conclusion": "放行"}
        elif action == "reject_order":
            if order is not None:
                order.status = "cancelled"
                result = {"order_no": order.order_no, "order_status": order.status}
        elif action == "reject_refund":
            if order is not None:
                order.refund_status = "rejected"
                result = {"order_no": order.order_no, "refund_status": order.refund_status}
        elif action == "blacklist_user":
            entry = _ensure_black_entry(db, "user", case.user_id, remark or "案件处置自动拉黑", operator)
            result = {"list_entry_id": entry.id, "dimension": "user", "value": case.user_id}
        elif action == "ban_device":
            if device_id:
                entry = _ensure_black_entry(db, "device", device_id, remark or "案件处置封禁设备", operator)
                result = {"list_entry_id": entry.id, "dimension": "device", "value": device_id}

        executed.append(action)
        db.add(
            CaseAction(
                case_no=case.case_no,
                action=action,
                operator=operator.username,
                remark=remark,
                result=result,
            )
        )

    # 处置完成即视为案件已解决（pending/reviewing 均允许直接结论）
    case.status = "resolved"
    case.resolved_at = datetime.now()
    case.conclusion = "放行" if ordered_actions == ["release"] else "违规处置"
    case.remark = remark or case.remark
    case.updated_at = datetime.now()

    order_status = order.status if order is not None else None
    write_audit(
        db,
        actor=operator.username,
        action="case_dispose",
        target_type="case",
        target_id=case.case_no,
        before={"status": before_status},
        after={
            "status": case.status,
            "actions": ordered_actions,
            "executed": executed,
            "order_status": order_status,
            "remark": remark,
        },
        ip=ip,
    )
    db.commit()

    return {
        "case_no": case.case_no,
        "status": case.status,
        "executed": executed,
        "order_status": order_status,
    }
