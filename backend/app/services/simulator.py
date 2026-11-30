"""后台流量模拟器：按比例产生正常/羊毛党/恶意退款事件。

直接调用服务层决策链路（不通过 HTTP 自调用），事件会正常落库并广播到 SSE。
"""

import asyncio
import logging
import random
from uuid import uuid4

from app.core.db import SessionLocal
from app.core.redis_client import get_redis
from app.schemas.event import EventIn, build_event_dict
from app.services import event_service

logger = logging.getLogger("riskcontrol.simulator")

_counter = 0


def _base(user_id: str, device_id: str) -> dict:
    """公共字段模板。"""
    return {
        "user_id": user_id,
        "device_id": device_id,
        "ip": f"10.9.{random.randint(0, 255)}.{random.randint(1, 254)}",
        "phone": f"137{random.randint(10_000_000, 99_999_999)}",
        "address": f"广州市天河区模拟路{random.randint(1, 99)}号",
        "biz_no": f"SIM_{uuid4().hex[:10]}",
    }


def _normal_event() -> dict:
    """70% 正常流量：使用全新用户/设备，避免触发聚集类规则。"""
    uid = f"u_norm_{uuid4().hex[:8]}"
    raw = _base(uid, f"dev_norm_{uuid4().hex[:8]}")
    event_type = random.choice(["login", "coupon_receive", "order_create", "order_pay", "after_sale_apply"])
    amount = round(random.uniform(50, 900), 2)
    raw["event_type"] = event_type
    if event_type == "login":
        raw["login_type"] = random.choice(["password", "sms", "qr"])
    elif event_type == "coupon_receive":
        raw["coupon_id"] = f"CP_{random.randint(1000, 9999)}"
        raw["coupon_amount"] = 10.0
    elif event_type == "order_create":
        raw.update(order_no=f"ORD_SIM_{uuid4().hex[:10]}", sku_id="SKU_SIM", quantity=1, amount=amount)
    elif event_type == "order_pay":
        raw.update(order_no=f"ORD_SIM_{uuid4().hex[:10]}", pay_channel="wechat", amount=amount)
    else:
        raw.update(
            order_no=f"ORD_SIM_{uuid4().hex[:10]}",
            refund_amount=round(random.uniform(20, 200), 2),
            refund_reason="no_reason",
        )
    return raw


def _wool_event() -> dict:
    """15% 羊毛党：同设备 dev_gang_01 下多账号批量领券。"""
    uid = random.choice(["u_2001", "u_2002", "u_2003"])
    raw = _base(uid, "dev_gang_01")
    raw.update(
        event_type="coupon_receive",
        ip="10.0.0.66",
        phone=f"13800002{random.randint(1, 3):03d}",
        address="上海市浦东新区XX路1号",
        coupon_id="CP_GANG_2026",
        coupon_amount=50.0,
    )
    return raw


def _refund_event(index: int) -> dict:
    """15% 恶意退款：同手机号/地址交替产生支付与未收货退款，逐步抬高退款率。"""
    uid = f"u_sim_rf_{index % 3 + 1}"
    raw = _base(uid, f"dev_rf_{index % 3 + 1}")
    raw.update(phone="13900007777", address="上海市杨浦区YY路8号")
    if index % 3 == 0:
        raw.update(
            event_type="order_pay",
            order_no=f"SIM_ORD_{index}",
            pay_channel="wechat",
            amount=2999.0,
        )
    else:
        raw.update(
            event_type="after_sale_apply",
            order_no=f"SIM_ORD_{index - index % 3}",
            refund_amount=2999.0,
            refund_reason="not_received",
        )
    return raw


def _generate_once() -> None:
    """生成一条事件并走完整决策链路（线程中执行，使用独立会话）。"""
    global _counter
    _counter += 1
    dice = random.random()
    if dice < 0.70:
        raw = _normal_event()
    elif dice < 0.85:
        raw = _wool_event()
    else:
        raw = _refund_event(_counter)

    payload = EventIn.model_validate(raw)
    event = build_event_dict(payload)

    db = SessionLocal()
    try:
        event_service.process_event(db, get_redis(), event, persist=True)
    finally:
        db.close()


async def run_forever() -> None:
    """每 3~5 秒产生一条事件，直到应用停止。"""
    await asyncio.sleep(2)
    while True:
        try:
            await asyncio.to_thread(_generate_once)
        except Exception:  # noqa: BLE001 - 模拟器异常不能影响主进程
            logger.exception("模拟事件生成失败")
        await asyncio.sleep(random.uniform(3, 5))
