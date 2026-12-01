"""实时特征引擎：基于 Redis ZSET 滑动窗口计算行为频次与聚集度特征。

设计要点：
- ZSET score 使用毫秒时间戳，member 使用 event_id（或 user_id）；
- 读取前先 ZREMRANGEBYSCORE 清理过期成员，再 ZCARD 得到窗口内计数；
- 「不同账号数」用 member=user_id 的 ZSET，ZADD 会自动覆盖同一账号 → ZCARD 即去重数；
- 所有 key 统一带前缀，仿真使用独立前缀实现隔离。
"""

from datetime import datetime

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.models.entities import ListEntry

# 特征字段白名单：规则条件只能引用这里列出的字段
FEATURE_FIELDS = {
    "device_order_1h",
    "device_account_cnt",
    "device_coupon_10m",
    "ip_account_24h",
    "address_account_cnt",
    "address_refund_cnt_24h",
    "phone_refund_rate_24h",
    "user_event_1h",
    "user_pay_1h",
    "refund_cnt_24h",
    "user_age_days",
    "user_gray_hit",
    "order_amount",
    "refund_amount",
    "refund_reason",
}

MINUTE_MS = 60_000
WINDOW_10M = 10 * MINUTE_MS
WINDOW_1H = 60 * MINUTE_MS
WINDOW_24H = 24 * 60 * MINUTE_MS
DAY_MS = 24 * 60 * MINUTE_MS


def _key(prefix: str, name: str) -> str:
    """拼接带前缀的 Redis key。"""
    return f"{prefix}{name}"


def write_event(redis_conn, prefix: str, event: dict) -> None:
    """把一条事件写入各维度滑动窗口（必须先写后算，命中特征包含当前事件）。"""
    ts = int(event["ts_ms"])
    event_id = str(event["event_id"])
    user_id = str(event["user_id"])
    device_id = str(event["device_id"])
    ip = str(event["ip"])
    phone = str(event["phone"])
    address = str(event["address"])
    event_type = event["event_type"]

    pipe = redis_conn.pipeline()

    def add(name: str, member: str) -> None:
        pipe.zadd(_key(prefix, name), {member: ts})

    # 环境聚集度：同一设备/IP/地址关联的不同账号（ZADD 覆盖 → 去重）
    add(f"dev:acct:{device_id}", user_id)
    add(f"ip:acct:{ip}", user_id)
    add(f"addr:acct:{address}", user_id)
    add(f"user:event:{user_id}", event_id)

    # 按事件类型写入行为窗口
    if event_type == "order_create":
        add(f"dev:order:{device_id}", event_id)
    elif event_type == "coupon_receive":
        add(f"dev:coupon:{device_id}", event_id)
    elif event_type == "order_pay":
        add(f"user:pay:{user_id}", event_id)
        add(f"phone:pay:{phone}", event_id)
    elif event_type == "after_sale_apply":
        add(f"user:refund:{user_id}", event_id)
        add(f"phone:refund:{phone}", event_id)
        add(f"addr:refund:{address}", event_id)

    pipe.execute()

    # 记录该用户最早事件时间，用于计算 user_age_days
    first_key = _key(prefix, f"user:first:{user_id}")
    existing = redis_conn.get(first_key)
    if existing is None or ts < int(existing):
        redis_conn.set(first_key, ts)


def _window_count(redis_conn, key: str, now_ms: int, window_ms: int) -> int:
    """清理过期成员后返回窗口内计数。"""
    redis_conn.zremrangebyscore(key, "-inf", now_ms - window_ms)
    return int(redis_conn.zcard(key))


def _gray_hit(db: Session, event: dict, now_dt: datetime) -> int:
    """判断用户/设备/IP 是否命中未过期的灰名单。"""
    pairs = [
        ("user", str(event["user_id"])),
        ("device", str(event["device_id"])),
        ("ip", str(event["ip"])),
    ]
    conditions = [and_(ListEntry.dimension == d, ListEntry.value == v) for d, v in pairs]
    hit = (
        db.query(ListEntry.id)
        .filter(
            or_(*conditions),
            ListEntry.list_type == "gray",
            or_(ListEntry.expire_at.is_(None), ListEntry.expire_at > now_dt),
        )
        .first()
    )
    return 1 if hit else 0


def compute_features(db: Session, redis_conn, prefix: str, event: dict) -> dict:
    """读取窗口并输出特征快照（当前事件已写入窗口）。"""
    now_ms = int(event["ts_ms"])
    user_id = str(event["user_id"])
    device_id = str(event["device_id"])
    ip = str(event["ip"])
    phone = str(event["phone"])
    address = str(event["address"])

    def count(name: str, window: int) -> int:
        return _window_count(redis_conn, _key(prefix, name), now_ms, window)

    # 手机号退款率：24h 退款数 / 24h 支付数，分母为 0 时记 0
    # 口径：同一订单可能产生多次退款事件，比值可能大于 1；统一封顶 1.0，表示「每笔支付至少对应一次退款」
    refund_of_phone = count(f"phone:refund:{phone}", WINDOW_24H)
    pay_of_phone = count(f"phone:pay:{phone}", WINDOW_24H)
    refund_rate = round(min(1.0, refund_of_phone / pay_of_phone), 2) if pay_of_phone else 0.0

    # 用户账号年龄：最早事件距今的整天数，无历史记 0
    first_ts = redis_conn.get(_key(prefix, f"user:first:{user_id}"))
    age_days = max(0, (now_ms - int(first_ts)) // DAY_MS) if first_ts else 0

    return {
        "device_order_1h": count(f"dev:order:{device_id}", WINDOW_1H),
        "device_account_cnt": count(f"dev:acct:{device_id}", WINDOW_24H),
        "device_coupon_10m": count(f"dev:coupon:{device_id}", WINDOW_10M),
        "ip_account_24h": count(f"ip:acct:{ip}", WINDOW_24H),
        "address_account_cnt": count(f"addr:acct:{address}", WINDOW_24H),
        "address_refund_cnt_24h": count(f"addr:refund:{address}", WINDOW_24H),
        "phone_refund_rate_24h": refund_rate,
        "user_event_1h": count(f"user:event:{user_id}", WINDOW_1H),
        "user_pay_1h": count(f"user:pay:{user_id}", WINDOW_1H),
        "refund_cnt_24h": count(f"user:refund:{user_id}", WINDOW_24H),
        "user_age_days": int(age_days),
        "user_gray_hit": _gray_hit(db, event, event["created_at"]),
        # 事件自身回填字段，供规则直接引用
        "order_amount": float(event.get("amount") or 0),
        "refund_amount": float(event.get("refund_amount") or 0),
        "refund_reason": str(event.get("refund_reason") or ""),
    }
