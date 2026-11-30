"""事件服务：校验后的完整链路（特征 → 决策 → 持久化 → 广播）。"""

import asyncio
import json
import threading
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models.entities import FeatureSnapshot, RiskEvent, RuleHit
from app.services import case_service, decision_engine, feature_engine

# ---------------------------------------------------------------------------
# SSE 订阅广播（单进程内存广播；模拟器在线程中产生事件，需线程安全投递）
# ---------------------------------------------------------------------------
_subscribers: "set[asyncio.Queue]" = set()
_subscribers_lock = threading.Lock()
_main_loop: asyncio.AbstractEventLoop | None = None


def set_main_loop(loop: asyncio.AbstractEventLoop) -> None:
    """应用启动时登记主事件循环。"""
    global _main_loop
    _main_loop = loop


def subscribe() -> asyncio.Queue:
    """SSE 连接注册一个消息队列。"""
    queue: asyncio.Queue = asyncio.Queue(maxsize=200)
    with _subscribers_lock:
        _subscribers.add(queue)
    return queue


def unsubscribe(queue: asyncio.Queue) -> None:
    with _subscribers_lock:
        _subscribers.discard(queue)


def broadcast(payload: dict) -> None:
    """向所有 SSE 订阅者广播；线程安全。"""
    loop = _main_loop
    if loop is None or loop.is_closed():
        return
    with _subscribers_lock:
        queues = list(_subscribers)

    def put(queue: asyncio.Queue) -> None:
        try:
            queue.put_nowait(payload)
        except asyncio.QueueFull:
            # 订阅端消费过慢时直接丢弃，避免阻塞事件链路
            pass

    for queue in queues:
        loop.call_soon_threadsafe(put, queue)


def _message_for(outcome: decision_engine.DecisionOutcome) -> str:
    if outcome.list_hit and outcome.list_hit.get("type") == "white":
        return "命中白名单，直接放行"
    if outcome.list_hit and outcome.list_hit.get("type") == "black":
        return "命中黑名单，直接拦截"
    if outcome.decision == "Reject":
        return "命中高风险，建议拦截"
    if outcome.decision == "Review":
        return "命中中风险，转人工复核"
    return "通过"


def process_event(db: Session, redis_conn, event: dict, *, prefix: str = "rc:", persist: bool = True) -> dict:
    """执行事件决策链路；persist=False 用于仿真隔离。

    注意：必须先写入窗口再计算特征，命中特征才包含当前事件。
    """
    event["event_id"] = event.get("event_id") or f"evt_{uuid4().hex[:16]}"

    feature_engine.write_event(redis_conn, prefix, event)
    features = feature_engine.compute_features(db, redis_conn, prefix, event)
    outcome = decision_engine.decide(db, event, features)

    case_no = None
    if persist:
        db.add(
            RiskEvent(
                event_id=event["event_id"],
                event_type=event["event_type"],
                user_id=str(event["user_id"]),
                device_id=str(event["device_id"]),
                ip=str(event["ip"]),
                phone=str(event["phone"]),
                address=str(event["address"]),
                biz_no=str(event["biz_no"]),
                amount=event.get("amount"),
                raw_payload={k: v for k, v in event.items() if not k.startswith("_") and k not in {"ts_ms", "created_at"}},
                score=outcome.score,
                risk_level=outcome.risk_level,
                decision=outcome.decision,
                created_at=event["created_at"],
            )
        )
        db.add(FeatureSnapshot(event_id=event["event_id"], features=features, created_at=event["created_at"]))
        for hit in outcome.hit_rules:
            db.add(
                RuleHit(
                    event_id=event["event_id"],
                    rule_code=hit["code"],
                    rule_name=hit["name"],
                    score=hit["score"],
                    reason=hit["reason"],
                    created_at=event["created_at"],
                )
            )

        if outcome.decision in {"Review", "Reject"}:
            case_no = case_service.create_case_for_event(
                db, event, outcome.score, outcome.risk_level, outcome.decision
            )

        db.commit()

        broadcast(
            {
                "type": "event",
                "event": {
                    "event_id": event["event_id"],
                    "event_type": event["event_type"],
                    "user_id": str(event["user_id"]),
                    "score": outcome.score,
                    "risk_level": outcome.risk_level,
                    "decision": outcome.decision,
                    "created_at": event["created_at"].isoformat(),
                },
            }
        )

    return {
        "event_id": event["event_id"],
        "event_type": event["event_type"],
        "user_id": str(event["user_id"]),
        "score": outcome.score,
        "risk_level": outcome.risk_level,
        "decision": outcome.decision,
        "hit_rules": outcome.hit_rules,
        "features": features,
        "case_no": case_no,
        "message": _message_for(outcome),
    }


def dumps(payload: dict) -> str:
    """SSE 数据序列化（中文不转义，便于排查）。"""
    return json.dumps(payload, ensure_ascii=False, default=str)
