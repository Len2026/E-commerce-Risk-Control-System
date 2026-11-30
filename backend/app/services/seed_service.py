"""幂等种子：账号、规则、名单、订单、历史事件与 Redis 窗口回填。"""

from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.entities import ListEntry, Order, RiskEvent, Rule, User
from app.seed import data
from app.services import feature_engine


def _seed_users(db: Session) -> None:
    for item in data.SEED_USERS:
        exists = db.query(User.id).filter(User.username == item["username"]).first()
        if exists:
            continue
        db.add(
            User(
                username=item["username"],
                password_hash=hash_password(item["password"]),
                role=item["role"],
                display_name=item["display_name"],
            )
        )


def _seed_rules(db: Session) -> None:
    for item in data.SEED_RULES:
        exists = db.query(Rule.id).filter(Rule.code == item["code"]).first()
        if exists:
            continue
        db.add(
            Rule(
                code=item["code"],
                name=item["name"],
                scene=item["scene"],
                description=item.get("description", ""),
                score=item["score"],
                priority=item.get("priority", 0),
                enabled=True,
                condition=item["condition"],
            )
        )


def _seed_lists(db: Session) -> None:
    for item in data.SEED_LIST_ENTRIES:
        exists = (
            db.query(ListEntry.id)
            .filter(
                ListEntry.dimension == item["dimension"],
                ListEntry.value == item["value"],
                ListEntry.list_type == item["list_type"],
            )
            .first()
        )
        if exists:
            continue
        db.add(
            ListEntry(
                dimension=item["dimension"],
                value=item["value"],
                list_type=item["list_type"],
                reason=item.get("reason", ""),
            )
        )


def _seed_orders(db: Session) -> None:
    for item in data.SEED_ORDERS:
        exists = db.query(Order.id).filter(Order.order_no == item["order_no"]).first()
        if exists:
            continue
        db.add(
            Order(
                order_no=item["order_no"],
                user_id=item["user_id"],
                amount=item["amount"],
                status=item["status"],
                refund_status=item["refund_status"],
            )
        )


def _seed_history(db: Session, redis_conn, prefix: str) -> None:
    """写入历史事件到数据库，并始终按相对时间回填 Redis 窗口。"""
    now = datetime.now()
    first_seed_ts: dict[str, int] = {}

    for raw in data.SEED_HISTORY:
        item = dict(raw)
        offset_min = int(item.pop("_offset_min", 0))
        event_time = now + timedelta(minutes=offset_min)
        ts_ms = int(event_time.timestamp() * 1000)
        event_id = item["event_id"]
        user_id = item["user_id"]

        # 数据库只插一次，保证幂等
        if not db.query(RiskEvent.id).filter(RiskEvent.event_id == event_id).first():
            db.add(
                RiskEvent(
                    event_id=event_id,
                    event_type=item["event_type"],
                    user_id=user_id,
                    device_id=item["device_id"],
                    ip=item["ip"],
                    phone=item["phone"],
                    address=item["address"],
                    biz_no=item["biz_no"],
                    amount=item.get("amount"),
                    raw_payload=item,
                    score=0,
                    risk_level="low",
                    decision="Pass",
                    created_at=event_time,
                )
            )

        # 每次启动都回填，避免演示数据随重启时间过期
        event = dict(item)
        event["ts_ms"] = ts_ms
        event["created_at"] = event_time
        feature_engine.write_event(redis_conn, prefix, event)

        first_seed_ts[user_id] = min(first_seed_ts.get(user_id, ts_ms), ts_ms)

    # 种子事件决定演示账号的“最早事件时间”，保证 user_age_days 不随日历漂移
    for user_id, ts_ms in first_seed_ts.items():
        redis_conn.set(f"{prefix}user:first:{user_id}", ts_ms)


def seed_all(db: Session, redis_conn, prefix: str = "rc:") -> None:
    """全部种子逻辑，可重复执行。"""
    _seed_users(db)
    _seed_rules(db)
    _seed_lists(db)
    _seed_orders(db)
    _seed_history(db, redis_conn, prefix)
    db.commit()
