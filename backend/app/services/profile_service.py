"""用户画像与实体关联图谱。"""

from collections import defaultdict

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.entities import RiskEvent, RuleHit

# 实体维度：(类型, 事件字段, 关系文案)
_ENTITY_DIMENSIONS = [
    ("device", "device_id", "同设备"),
    ("ip", "ip", "同IP"),
    ("phone", "phone", "同手机号"),
    ("address", "address", "同地址"),
]


def get_profile(db: Session, user_id: str) -> dict:
    """聚合用户基础行为、退款统计、Top 规则与风险标签。"""
    events = (
        db.query(RiskEvent)
        .filter(RiskEvent.user_id == user_id)
        .order_by(RiskEvent.created_at.desc())
        .limit(1000)
        .all()
    )

    reject_count = sum(1 for e in events if e.decision == "Reject")
    refund_events = [e for e in events if e.event_type == "after_sale_apply"]
    refund_amount = round(
        sum(float((e.raw_payload or {}).get("refund_amount") or 0) for e in refund_events),
        2,
    )

    devices = sorted({e.device_id for e in events})
    ips = sorted({e.ip for e in events})
    addresses = sorted({e.address for e in events})

    top_rows = (
        db.query(RuleHit.rule_code, RuleHit.rule_name, func.count().label("cnt"))
        .join(RiskEvent, RiskEvent.event_id == RuleHit.event_id)
        .filter(RiskEvent.user_id == user_id)
        .group_by(RuleHit.rule_code, RuleHit.rule_name)
        .order_by(func.count().desc())
        .limit(5)
        .all()
    )
    top_rules = [{"code": code, "name": name, "count": count} for code, name, count in top_rows]

    # 风险标签：从行为与命中规则中提炼，去重保序
    tags: list[str] = []
    if any(e.risk_level == "high" for e in events):
        tags.append("高风险用户")
    if reject_count:
        tags.append("存在拦截记录")
    if len(refund_events) >= 2:
        tags.append("高频退款")
    if len(devices) >= 2:
        tags.append("多设备关联")
    if len(addresses) >= 2:
        tags.append("多收货地址")
    for item in top_rules[:2]:
        tags.append(item["name"])
    tags = list(dict.fromkeys(tags))

    return {
        "user_id": user_id,
        "tags": tags,
        "event_count": len(events),
        "reject_count": reject_count,
        "refund_count": len(refund_events),
        "refund_amount": refund_amount,
        "top_rules": top_rules,
        "devices": devices,
        "ips": ips,
        "addresses": addresses,
    }


def get_graph(db: Session, user_id: str) -> dict:
    """构建以目标用户为中心的实体关联网络（用户/设备/IP/手机号/地址）。"""
    central_events = (
        db.query(RiskEvent)
        .filter(RiskEvent.user_id == user_id)
        .order_by(RiskEvent.created_at.desc())
        .limit(500)
        .all()
    )

    central_node_id = f"user:{user_id}"
    if not central_events:
        return {
            "nodes": [{"id": central_node_id, "label": user_id, "type": "user", "risk_score": 0, "hit_count": 0}],
            "edges": [],
        }

    # 1) 收集中心用户的实体及出现次数
    central_values: dict[str, dict[str, int]] = {etype: defaultdict(int) for etype, _, _ in _ENTITY_DIMENSIONS}
    for event in central_events:
        for etype, attr, _ in _ENTITY_DIMENSIONS:
            central_values[etype][str(getattr(event, attr))] += 1

    # 2) 查找共享实体的其它事件，并汇总关联账号权重
    shared_events: dict[str, RiskEvent] = {}
    match_weight: dict[tuple[str, str, str], int] = defaultdict(int)
    for etype, attr, _ in _ENTITY_DIMENSIONS:
        values = list(central_values[etype].keys())
        if not values:
            continue
        column = getattr(RiskEvent, attr)
        rows = db.query(RiskEvent).filter(column.in_(values)).limit(1000).all()
        for row in rows:
            value = str(getattr(row, attr))
            if value in central_values[etype]:
                shared_events[row.event_id] = row
                match_weight[(etype, value, row.user_id)] += 1

    # 3) 批量统计命中规则数，避免逐节点查询
    all_event_ids = {e.event_id for e in central_events} | set(shared_events.keys())
    hit_counts = dict(
        db.query(RuleHit.event_id, func.count())
        .filter(RuleHit.event_id.in_(all_event_ids))
        .group_by(RuleHit.event_id)
        .all()
    )

    nodes: dict[str, dict] = {}
    entity_stats: dict[tuple[str, str], dict] = {}
    user_stats: dict[str, dict] = {}

    def accumulate(event: RiskEvent) -> None:
        for etype, attr, _ in _ENTITY_DIMENSIONS:
            key = (etype, str(getattr(event, attr)))
            stat = entity_stats.setdefault(key, {"risk_score": 0, "hit_count": 0})
            stat["risk_score"] = max(stat["risk_score"], int(event.score))
            stat["hit_count"] += int(hit_counts.get(event.event_id, 0))

    for event in central_events:
        accumulate(event)
    for event in shared_events.values():
        accumulate(event)
        if event.user_id != user_id:
            stat = user_stats.setdefault(event.user_id, {"risk_score": 0, "hit_count": 0})
            stat["risk_score"] = max(stat["risk_score"], int(event.score))
            stat["hit_count"] += int(hit_counts.get(event.event_id, 0))

    # 中心用户节点
    nodes[central_node_id] = {
        "id": central_node_id,
        "label": user_id,
        "type": "user",
        "risk_score": max(int(e.score) for e in central_events),
        "hit_count": sum(int(hit_counts.get(e.event_id, 0)) for e in central_events),
    }

    edges: list[dict] = []
    for etype, attr, relation in _ENTITY_DIMENSIONS:
        for value, count in central_values[etype].items():
            entity_node_id = f"{etype}:{value}"
            stat = entity_stats.get((etype, value), {"risk_score": 0, "hit_count": 0})
            nodes[entity_node_id] = {
                "id": entity_node_id,
                "label": value,
                "type": etype,
                "risk_score": stat["risk_score"],
                "hit_count": stat["hit_count"],
            }
            # 中心用户 → 实体
            edges.append({"source": central_node_id, "target": entity_node_id, "relation": relation, "weight": count})

    # 实体 → 关联账号
    for (etype, value, uid), weight in match_weight.items():
        if uid == user_id:
            continue
        user_node_id = f"user:{uid}"
        if user_node_id not in nodes:
            stat = user_stats.get(uid, {"risk_score": 0, "hit_count": 0})
            nodes[user_node_id] = {
                "id": user_node_id,
                "label": uid,
                "type": "user",
                "risk_score": stat["risk_score"],
                "hit_count": stat["hit_count"],
            }
        relation = next((rel for et, _, rel in _ENTITY_DIMENSIONS if et == etype), etype)
        edges.append({"source": f"{etype}:{value}", "target": user_node_id, "relation": relation, "weight": weight})

    return {"nodes": list(nodes.values()), "edges": edges}
