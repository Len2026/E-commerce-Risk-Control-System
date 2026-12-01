# 电商实时风险控制系统

面向电商业务的实时风控闭环：五类业务事件接入 → Redis 滑动窗口实时特征 → 黑白名单与规则评分双引擎决策 → 风险案件人工复核 → 处置动作联动与审计留痕。

## 技术栈

- 前端：React + TypeScript + Vite + Tailwind CSS + TanStack Query + ECharts
- 后端：FastAPI + SQLAlchemy 2.0 + Pydantic v2 + PyJWT + bcrypt
- 存储：PostgreSQL 16（持久化）、Redis 7（滑动窗口特征缓存 / SSE 事件广播）

## 目录结构

```
.
├── backend/                  # FastAPI 服务
│   ├── app/
│   │   ├── api/              # 路由（auth/events/cases/dashboard/rules/lists/simulator/profile/audit）
│   │   ├── core/             # 配置、数据库、Redis、安全、依赖、审计
│   │   ├── models/           # SQLAlchemy 实体
│   │   ├── schemas/          # Pydantic 模型
│   │   ├── services/         # 特征引擎、决策引擎、案件、画像、统计、模拟器、种子
│   │   └── seed/             # 种子数据
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # React 前端
├── docker-compose.yml        # PostgreSQL 16 + Redis 7
└── docs/                     # 需求与规格文档
    ├── PRD.md
    ├── spec.md
    ├── tasks.md
    └── specs/build-ecommerce-risk-control-system/  # 规格归档（spec / tasks / checklist / PRD）
```

## 启动步骤

### 1. 启动数据库

```powershell
docker compose up -d postgres
docker exec riskcontrol-postgres pg_isready -U risk -d riskcontrol
```

> 默认使用本机已运行的 Redis `127.0.0.1:6379`。如需使用 compose 内的 Redis：
> `docker compose up -d redis`（映射端口 6380），并把 `backend/.env` 中 `REDIS_URL` 改为 `redis://127.0.0.1:6380/0`。

### 2. 启动后端

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -i https://mirrors.aliyun.com/pypi/simple/
Copy-Item .env.example .env   # 首次执行；已有 .env 则跳过
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

> **首次运行必须先执行 `Copy-Item .env.example .env`，并把 `JWT_SECRET` 改成自己的强随机字符串、把 `DATABASE_URL` 中的数据库密码改成自己的值。** `DATABASE_URL` 与 `JWT_SECRET` 均为必填项：未创建 `.env` 或仍保留示例占位密钥时，后端会直接报错退出，不会以不安全默认值启动。

> 本机 `8000` 端口可能被代理软件（如 verge-mihomo）占用导致 `WinError 10013`，因此默认使用 `8001`；前端 `vite.config.ts` 的代理目标已同步为 `8001`。若你的 `8000` 可用，可同时修改两处端口。

启动时自动建表并幂等写入种子数据（账号、12 条规则、名单、演示订单、历史事件），并启动后台事件模拟器。

### 3. 启动前端

```powershell
cd frontend
npm install --registry=https://registry.npmmirror.com
npm run dev
```

访问 <http://localhost:5173>。

## 演示账号

| 账号 | 密码 | 角色 | 可见范围 |
|---|---|---|---|
| reviewer | reviewer123 | 风控审核员 | 大盘、审核工作台、仿真测试 |
| strategist | strategist123 | 风控策略师 | 大盘、策略与规则、名单库、仿真测试 |
| admin | admin123 | 系统管理员 | 全部页面 + 审计日志 |

## 核心业务规则

- 决策顺序：白名单 → 黑名单 → 规则集计分 → 阈值仲裁。
- 评分区间：`0-59` 低风险 Pass；`60-79` 中风险 Review；`80-100` 高风险 Reject（分值封顶 100）。
- 决策为 Review / Reject 时自动创建风控案件，状态机 `pending → reviewing → resolved → archived`。
- 处置动作：`release`（放行）、`reject_order`（拦截订单）、`blacklist_user`（拉黑用户）、`ban_device`（封禁设备）、`reject_refund`（驳回退款）。
- 所有规则变更、名单变更、案件处置与登录均写入审计日志。

## 演示场景

1. **羊毛党批量领券**：同一设备 `dev_gang_01` 下 `u_2001/u_2002/u_2003` 短时间内高频领券，命中设备聚集、领券频率与组合规则，评分达到 100 → Reject，自动生成案件；审核员在案件详情查看关联图谱后选择「违规拦截并拉黑」。
2. **恶意退款欺诈**：
   - **前提**：先有支付记录。先用 `order_pay` 事件（与退款相同的手机号/收货地址）产生支付样本，再发 `after_sale_apply` 退款事件。仿真页的「恶意退款欺诈」模板已内置 1 笔 `order_pay` 与 2 笔同手机号退款历史，可直接加载复现。
   - 同手机号/收货地址在 24 小时内高频「未收到货」退款，命中退款率异常、高额未收货退款、同地址退款聚集规则，评分约 70 → Review；审核员查看证据链后驳回退款并拉黑用户。
   - **裸发退款为什么只会 Pass**：退款率 = 24h 退款数 / 24h 支付数；若没有同手机号的 `order_pay` 记录，分母为 0，退款率记为 0，退款率规则不命中；仅凭退款频次类特征累加不足 60 分，因此决策为 Pass。

两个场景均可在「事件仿真测试」页一键加载模板复现，也可由后台模拟器持续产出。

## 规格文档

- [spec.md](docs/specs/build-ecommerce-risk-control-system/spec.md)
- [tasks.md](docs/specs/build-ecommerce-risk-control-system/tasks.md)
- [checklist.md](docs/specs/build-ecommerce-risk-control-system/checklist.md)
