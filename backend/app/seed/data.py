"""种子数据定义：账号、规则、名单、订单、历史事件与仿真模板。"""

from typing import Any

# ---------------------------------------------------------------------------
# 登录账号
# ---------------------------------------------------------------------------
SEED_USERS = [
    {"username": "reviewer", "password": "reviewer123", "role": "reviewer", "display_name": "风控审核员"},
    {"username": "strategist", "password": "strategist123", "role": "strategist", "display_name": "风控策略师"},
    {"username": "admin", "password": "admin123", "role": "admin", "display_name": "系统管理员"},
]


# ---------------------------------------------------------------------------
# 种子规则（条件树，字段必须来自特征快照白名单）
# ---------------------------------------------------------------------------
SEED_RULES: list[dict[str, Any]] = [
    {
        "code": "R001",
        "name": "同设备高频下单",
        "scene": "order_create",
        "description": "同一设备 1 小时内下单次数过多",
        "score": 35,
        "priority": 60,
        "condition": {"logic": "AND", "children": [{"field": "device_order_1h", "op": ">=", "value": 5}]},
    },
    {
        "code": "R002",
        "name": "同设备多账号聚集",
        "scene": "any",
        "description": "同一设备关联多个不同账号",
        "score": 30,
        "priority": 20,
        "condition": {"logic": "AND", "children": [{"field": "device_account_cnt", "op": ">=", "value": 3}]},
    },
    {
        "code": "R003",
        "name": "同IP多账号聚集",
        "scene": "login",
        "description": "同一 IP 在 24 小时内登录多个账号",
        "score": 30,
        "priority": 30,
        "condition": {"logic": "AND", "children": [{"field": "ip_account_24h", "op": ">=", "value": 3}]},
    },
    {
        "code": "R004",
        "name": "领券频率异常",
        "scene": "coupon_receive",
        "description": "同一设备 10 分钟内领券过于频繁",
        "score": 40,
        "priority": 110,
        "condition": {"logic": "AND", "children": [{"field": "device_coupon_10m", "op": ">=", "value": 3}]},
    },
    {
        "code": "R005",
        "name": "新账号高频领券",
        "scene": "coupon_receive",
        "description": "注册 3 天内新账号短时间内反复领券",
        "score": 25,
        "priority": 100,
        "condition": {
            "logic": "AND",
            "children": [
                {"field": "user_age_days", "op": "<=", "value": 3},
                {"field": "device_coupon_10m", "op": ">=", "value": 2},
            ],
        },
    },
    {
        "code": "R006",
        "name": "手机号退款率异常",
        "scene": "after_sale_apply",
        "description": "手机号 24 小时退款率超过 50%",
        "score": 30,
        "priority": 90,
        "condition": {"logic": "AND", "children": [{"field": "phone_refund_rate_24h", "op": ">=", "value": 0.5}]},
    },
    {
        "code": "R007",
        "name": "高额未收货退款",
        "scene": "after_sale_apply",
        "description": "大额订单以未收到货为由申请退款",
        "score": 25,
        "priority": 80,
        "condition": {
            "logic": "AND",
            "children": [
                {"field": "refund_amount", "op": ">=", "value": 1000},
                {"field": "refund_reason", "op": "==", "value": "not_received"},
            ],
        },
    },
    {
        "code": "R008",
        "name": "同地址退款聚集",
        "scene": "after_sale_apply",
        "description": "同一收货地址 24 小时多次退款",
        "score": 15,
        "priority": 70,
        "condition": {"logic": "AND", "children": [{"field": "address_refund_cnt_24h", "op": ">=", "value": 2}]},
    },
    {
        "code": "R009",
        "name": "新账号大额下单",
        "scene": "order_create",
        "description": "注册 7 天内新账号大额下单",
        "score": 25,
        "priority": 50,
        "condition": {
            "logic": "AND",
            "children": [
                {"field": "order_amount", "op": ">=", "value": 5000},
                {"field": "user_age_days", "op": "<=", "value": 7},
            ],
        },
    },
    {
        "code": "R010",
        "name": "支付频率异常",
        "scene": "order_pay",
        "description": "同一用户 1 小时内支付次数过多",
        "score": 20,
        "priority": 40,
        "condition": {"logic": "AND", "children": [{"field": "user_pay_1h", "op": ">=", "value": 5}]},
    },
    {
        "code": "R011",
        "name": "新账号设备团伙领券",
        "scene": "coupon_receive",
        "description": "同一设备聚集多个新账号批量领券",
        "score": 45,
        "priority": 120,
        "condition": {
            "logic": "AND",
            "children": [
                {"field": "device_account_cnt", "op": ">=", "value": 3},
                {"field": "user_age_days", "op": "<=", "value": 3},
            ],
        },
    },
    {
        "code": "R012",
        "name": "命中灰名单",
        "scene": "any",
        "description": "用户/设备/IP 命中灰名单",
        "score": 15,
        "priority": 10,
        "condition": {"logic": "AND", "children": [{"field": "user_gray_hit", "op": ">=", "value": 1}]},
    },
]


# ---------------------------------------------------------------------------
# 名单库
# ---------------------------------------------------------------------------
SEED_LIST_ENTRIES = [
    {"dimension": "device", "value": "dev_black_001", "list_type": "black", "reason": "刷单设备（历史案件）"},
    {"dimension": "ip", "value": "203.0.113.9", "list_type": "black", "reason": "代理池黑 IP"},
    {"dimension": "user", "value": "u_white_001", "list_type": "white", "reason": "长期优质客户"},
    {"dimension": "device", "value": "dev_gray_001", "list_type": "gray", "reason": "设备指纹可疑，待观察"},
    {"dimension": "ip", "value": "198.51.100.7", "list_type": "gray", "reason": "机房 IP 灰名单"},
]


# ---------------------------------------------------------------------------
# 演示订单
# ---------------------------------------------------------------------------
SEED_ORDERS = [
    {"order_no": "ORD20261130001", "user_id": "u_1001", "amount": 6800.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130002", "user_id": "u_1002", "amount": 1200.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130003", "user_id": "u_1003", "amount": 500.0, "status": "pending", "refund_status": "none"},
    {"order_no": "ORD20261130004", "user_id": "u_1004", "amount": 300.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130005", "user_id": "u_1005", "amount": 2500.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130006", "user_id": "u_1006", "amount": 800.0, "status": "pending", "refund_status": "none"},
    {"order_no": "ORD20261130007", "user_id": "u_1007", "amount": 1500.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130008", "user_id": "u_1008", "amount": 990.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130009", "user_id": "u_1009", "amount": 4200.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130010", "user_id": "u_1010", "amount": 650.0, "status": "pending", "refund_status": "none"},
    {"order_no": "ORD20261130011", "user_id": "u_1005", "amount": 198.0, "status": "paid", "refund_status": "none"},
    {"order_no": "ORD20261130012", "user_id": "u_1007", "amount": 2680.0, "status": "pending", "refund_status": "none"},
]


def _event(event_id: str, event_type: str, user_id: str, offset_min: int, **kwargs: Any) -> dict[str, Any]:
    """构造带相对时间偏移的历史事件（offset_min 为负数表示过去）。"""
    event: dict[str, Any] = {
        "event_id": event_id,
        "event_type": event_type,
        "user_id": user_id,
        "device_id": f"dev_{user_id}",
        "ip": "172.16.9.1",
        "phone": "13900000000",
        "address": "北京市朝阳区演示路1号",
        "biz_no": f"BIZ_{event_id}",
    }
    event.update(kwargs)
    event["_offset_min"] = offset_min
    return event


# ---------------------------------------------------------------------------
# 历史事件：铺设设备团伙、同地址退款、订单/支付等基础数据
# 说明：_offset_min 仅用于种子与仿真计算时间，不写入业务字段
# ---------------------------------------------------------------------------
_GANG_ADDRESS = "上海市浦东新区XX路1号"
SEED_HISTORY: list[dict[str, Any]] = []

# 1) 设备 dev_gang_01 关联 3 个账号，近 10 分钟各领券 2 次（羊毛党团伙）
for idx, uid in enumerate(["u_2001", "u_2002", "u_2003"]):
    for j in range(2):
        seq = idx * 2 + j + 1
        SEED_HISTORY.append(
            _event(
                f"seed_evt_{seq:04d}",
                "coupon_receive",
                uid,
                -9 + idx * 2 + j,
                device_id="dev_gang_01",
                ip="10.0.0.66",
                phone=f"1380000200{idx + 1}",
                address=_GANG_ADDRESS,
                coupon_id="CP_GANG_2026",
                coupon_amount=30.0,
            )
        )

# 2) 同地址退款历史：u_2001 / u_2003 均使用同收货地址
SEED_HISTORY += [
    _event(
        "seed_evt_0101",
        "after_sale_apply",
        "u_2001",
        -360,
        device_id="dev_gang_01",
        ip="10.0.0.66",
        phone="13800002001",
        address=_GANG_ADDRESS,
        order_no="ORD20261130001",
        refund_amount=2999.0,
        refund_reason="not_received",
    ),
    _event(
        "seed_evt_0102",
        "after_sale_apply",
        "u_2003",
        -340,
        device_id="dev_gang_01",
        ip="10.0.0.66",
        phone="13800002003",
        address=_GANG_ADDRESS,
        order_no="ORD20261130003",
        refund_amount=500.0,
        refund_reason="quality",
    ),
]

# 3) u_1001 ~ u_1010 的下单事件，让大盘趋势与画像有内容（不同设备/手机号，互不干扰）
_ORDER_HISTORY = [
    ("u_1001", 6800.0, -720),
    ("u_1002", 1200.0, -660),
    ("u_1003", 500.0, -600),
    ("u_1004", 300.0, -540),
    ("u_1005", 2500.0, -480),
    ("u_1006", 800.0, -420),
    ("u_1007", 1500.0, -300),
    ("u_1008", 990.0, -240),
    ("u_1009", 4200.0, -180),
    ("u_1010", 650.0, -120),
]
for seq, (uid, amount, offset) in enumerate(_ORDER_HISTORY, start=201):
    SEED_HISTORY.append(
        _event(
            f"seed_evt_{seq:04d}",
            "order_create",
            uid,
            offset,
            device_id=f"dev_seed_{uid}",
            ip=f"172.16.0.{seq - 200}",
            phone=f"139000010{seq - 200:02d}",
            address=f"北京市朝阳区演示路{seq - 200}号",
            order_no=f"ORD2026113{seq - 200:04d}",
            sku_id=f"SKU_{seq}",
            quantity=1,
            amount=amount,
        )
    )

# 4) 部分支付事件，补充支付窗口数据
SEED_HISTORY += [
    _event(
        "seed_evt_0301",
        "order_pay",
        "u_1001",
        -700,
        device_id="dev_seed_u_1001",
        ip="172.16.0.1",
        phone="13900001001",
        address="北京市朝阳区演示路1号",
        order_no="ORD20261130001",
        pay_channel="wechat",
        amount=6800.0,
    ),
    _event(
        "seed_evt_0302",
        "order_pay",
        "u_1002",
        -650,
        device_id="dev_seed_u_1002",
        ip="172.16.0.2",
        phone="13900001002",
        address="北京市朝阳区演示路2号",
        order_no="ORD20261130002",
        pay_channel="alipay",
        amount=1200.0,
    ),
    _event(
        "seed_evt_0303",
        "login",
        "u_2002",
        -30,
        device_id="dev_gang_01",
        ip="10.0.0.66",
        phone="13800002002",
        address=_GANG_ADDRESS,
        login_type="sms",
    ),
]


# ---------------------------------------------------------------------------
# 仿真模板
# ---------------------------------------------------------------------------
def _tpl_event(event_id: str, event_type: str, user_id: str, offset_min: int, **kwargs: Any) -> dict[str, Any]:
    """仿真历史事件：时间同样采用相对偏移，避免模板过期。"""
    event = _event(event_id, event_type, user_id, offset_min, **kwargs)
    event["_offset_min"] = offset_min
    return event


_WOOL_ADDRESS = "上海市浦东新区XX路1号"
_WOOL_DEVICE = "dev_gang_01"

SIMULATOR_TEMPLATES: list[dict[str, Any]] = [
    {
        "id": "wool-party",
        "name": "羊毛党批量领券",
        "description": "同设备 3 个新账号在 10 分钟内批量领券，预期直接拦截（Reject）。",
        "event": {
            "event_id": "tpl_wool_cur",
            "event_type": "coupon_receive",
            "user_id": "u_2001",
            "device_id": _WOOL_DEVICE,
            "ip": "10.0.0.66",
            "phone": "13800002001",
            "address": _WOOL_ADDRESS,
            "biz_no": "SIM-WOOL-001",
            "coupon_id": "CP_GANG_2026",
            "coupon_amount": 50.0,
        },
        "history": [
            _tpl_event(
                f"tpl_wool_h{idx * 2 + j + 1}",
                "coupon_receive",
                uid,
                -9 + idx * 2 + j,
                device_id=_WOOL_DEVICE,
                ip="10.0.0.66",
                phone=f"1380000200{idx + 1}",
                address=_WOOL_ADDRESS,
                coupon_id="CP_GANG_2026",
                coupon_amount=30.0,
            )
            for idx, uid in enumerate(["u_2001", "u_2002", "u_2003"])
            for j in range(2)
        ],
    },
    {
        "id": "refund-fraud",
        "name": "恶意退款欺诈",
        "description": "同手机号/地址近 24h 存在 1 笔支付与 2 笔未收到货退款，当前再次大额退款，预期人工复核（Review）。退款率特征按 1.0 封顶。",
        "event": {
            "event_id": "tpl_refund_cur",
            "event_type": "after_sale_apply",
            "user_id": "u_3002",
            "device_id": "dev_rf_02",
            "ip": "10.0.0.88",
            "phone": "13900009999",
            "address": "上海市静安区RF路2号",
            "biz_no": "SIM-REFUND-001",
            "order_no": "SIMORD3002",
            "refund_amount": 2999.0,
            "refund_reason": "not_received",
        },
        "history": [
            _tpl_event(
                "tpl_rf_h1",
                "order_pay",
                "u_3001",
                -300,
                device_id="dev_rf_01",
                ip="10.0.0.88",
                phone="13900009999",
                address="上海市静安区RF路2号",
                order_no="SIMORD3001",
                pay_channel="wechat",
                amount=2999.0,
            ),
            _tpl_event(
                "tpl_rf_h2",
                "after_sale_apply",
                "u_3001",
                -200,
                device_id="dev_rf_01",
                ip="10.0.0.88",
                phone="13900009999",
                address="上海市静安区RF路2号",
                order_no="SIMORD3001",
                refund_amount=2999.0,
                refund_reason="not_received",
            ),
            _tpl_event(
                "tpl_rf_h3",
                "after_sale_apply",
                "u_3002",
                -100,
                device_id="dev_rf_02",
                ip="10.0.0.88",
                phone="13900009999",
                address="上海市静安区RF路2号",
                order_no="SIMORD3002",
                refund_amount=2999.0,
                refund_reason="not_received",
            ),
        ],
    },
]
