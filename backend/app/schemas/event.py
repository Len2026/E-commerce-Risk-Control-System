"""事件接入契约：公共字段 + 按 event_type 校验专属字段（Pydantic v2）。"""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, model_validator

EventType = Literal["login", "coupon_receive", "order_create", "order_pay", "after_sale_apply"]

_LOGIN_TYPES = {"password", "sms", "qr"}


class EventIn(BaseModel):
    """五类业务事件的统一入参模型。"""

    # extra="allow"：保留事件自有扩展字段，便于写入 raw_payload
    model_config = ConfigDict(extra="allow")

    event_id: str | None = None
    event_type: EventType
    user_id: str
    device_id: str
    ip: str
    phone: str
    address: str
    biz_no: str
    # 毫秒时间戳或 ISO 字符串；缺省取当前时间
    timestamp: int | str | None = None
    amount: float | None = None

    login_type: str | None = None
    coupon_id: str | None = None
    coupon_amount: float | None = None
    order_no: str | None = None
    sku_id: str | None = None
    quantity: int | None = None
    pay_channel: str | None = None
    refund_amount: float | None = None
    refund_reason: str | None = None

    @model_validator(mode="after")
    def _validate_type_fields(self) -> "EventIn":
        """按事件类型做专属必填校验，失败即 422。"""
        required_missing: list[str] = []

        def need(*fields: str) -> None:
            for name in fields:
                value = getattr(self, name)
                if value is None or value == "":
                    required_missing.append(name)

        if self.event_type == "login":
            if self.login_type not in _LOGIN_TYPES:
                raise ValueError("login_type 必须为 password/sms/qr 之一")
        elif self.event_type == "coupon_receive":
            need("coupon_id", "coupon_amount")
        elif self.event_type == "order_create":
            need("order_no", "sku_id", "quantity", "amount")
        elif self.event_type == "order_pay":
            need("order_no", "pay_channel", "amount")
        elif self.event_type == "after_sale_apply":
            need("order_no", "refund_amount", "refund_reason")

        if required_missing:
            raise ValueError("缺少必填字段: " + ", ".join(required_missing))
        return self


def parse_event_timestamp(value: int | str | None) -> tuple[datetime, int]:
    """把毫秒时间戳或 ISO 字符串统一解析为（本地时间, 毫秒时间戳）。"""
    if value is None or value == "":
        now = datetime.now()
        return now, int(now.timestamp() * 1000)

    if isinstance(value, (int, float)) or (isinstance(value, str) and value.isdigit()):
        ms = int(value)
        # 兼容秒级时间戳
        if ms < 10_000_000_000:
            ms *= 1000
        return datetime.fromtimestamp(ms / 1000), ms

    # ISO 字符串：带时区的统一转换为本地时间并去掉 tzinfo，便于与数据库比较
    dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if dt.tzinfo is not None:
        dt = dt.astimezone().replace(tzinfo=None)
    return dt, int(dt.timestamp() * 1000)


def build_event_dict(payload: EventIn, event_id: str | None = None) -> dict[str, Any]:
    """把入参模型转换为服务层统一使用的事件字典。"""
    data = payload.model_dump()
    created_at, ts_ms = parse_event_timestamp(payload.timestamp)
    data["event_id"] = event_id or payload.event_id or data.get("event_id")
    data["created_at"] = created_at
    data["ts_ms"] = ts_ms
    return data
