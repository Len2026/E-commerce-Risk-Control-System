# 电商实时风险控制系统 Spec

## Why
电商大促与售后场景中，羊毛党刷券、黄牛囤货、虚假交易刷单、恶意退款索赔会造成直接资损，且现有流程缺少实时特征计算与统一决策闭环。本系统以「事件接入 → 实时特征 → 名单/规则/评分决策 → 案件人工复核 → 处置留痕」构建可演示、可运营的端到端风控能力。

## What Changes
- 新增前后端分离的风控系统：React + Vite + TypeScript 前端，FastAPI + SQLAlchemy 后端。
- 新增五类业务事件接入：`login`、`coupon_receive`、`order_create`、`order_pay`、`after_sale_apply`。
- 新增基于 Redis 滑动窗口的实时特征计算引擎（1 分钟 / 10 分钟 / 1 小时 / 24 小时窗口）。
- 新增多层决策引擎：黑白名单快速过滤 → 结构化规则条件匹配 → 分值累加（0~100）→ 综合仲裁（Pass / Review / Reject）。
- 新增风控案件状态机与审核处置闭环，处置动作联动业务订单/退款状态并写入不可篡改审计日志。
- 新增画像与实体关联图谱（同设备 / 同 IP / 同手机号 / 同地址）。
- 新增运营态势大盘（实时事件流、拦截率趋势、风险等级分布、规则命中排行、挽回资损）。
- 新增策略配置页（规则 CRUD、启停、权重、条件树编辑）与多维名单库（用户 / 手机号 / IP / 设备 / 地址，黑 / 白 / 灰）。
- 新增事件仿真测试页（参数表单 → 特征提取 → 规则命中链路 → 决策输出）。
- 新增简单账号登录与三角色（审核员 / 策略师 / 系统管理员）权限控制。
- **BREAKING**: 无（全新项目）。

## Impact
- Affected specs: `event-ingestion`、`feature-engine`、`decision-engine`、`case-management`、`profile-graph`、`dashboard`、`policy-config`、`simulator`、`auth-rbac`、`audit`
- Affected code:
  - `backend/app/main.py`、`backend/app/core/*`、`backend/app/models/*`、`backend/app/services/*`、`backend/app/api/*`、`backend/app/seed/*`
  - `frontend/src/pages/*`、`frontend/src/components/*`、`frontend/src/api/*`、`frontend/src/store/*`、`frontend/src/router.tsx`
  - `docker-compose.yml`（PostgreSQL 16 + Redis 7）、`backend/.env.example`、`README.md`（启动说明）

## 环境前置与约束
- 已具备：Node.js 26、Python 3.12.9、本机 Redis（`E:\Redis\redis-server.exe`，127.0.0.1:6379 已监听）。
- 缺失：本地未安装 PostgreSQL，Docker Desktop 守护进程当前未启动。
- 方案：优先使用 `docker compose up -d postgres redis` 提供 PostgreSQL 16；若 Docker 仍不可用，任务 1 中明确提示用户启动 Docker Desktop 或安装本机 PostgreSQL，再继续。禁止静默改用 SQLite 等替代方案。
- 后端统一使用 `DATABASE_URL`、`REDIS_URL` 环境变量，默认值写入 `.env.example`。

## 技术方案要点
- 后端：FastAPI + SQLAlchemy 2.x（同步或 async 统一一种）+ Pydantic v2 + Alembic（或启动时 `create_all` + 幂等 seed）；JWT 会话，密码 bcrypt。
- 规则条件采用**结构化条件树**（非字符串 eval）：`{"logic":"AND","children":[{"field":"device_order_1h","op":">=","value":5}]}`，避免代码注入并便于前端树状构建器编辑。
- 特征窗口：Redis ZSET（member=event_id，score=毫秒时间戳），读时 `ZREMRANGEBYSCORE` 清理过期再 `ZCARD`；退款率 = 退款事件数 / 支付成功订单数两个窗口比值，比值统一封顶 `1.0`（同一订单可产生多次退款事件，封顶后表示「每笔支付至少对应一次退款」）。
- 实时推送：后端提供 SSE `/api/dashboard/stream`，大盘订阅刷新指标与事件滚屏。
- 前端：React Router + TanStack Query + ECharts（趋势/环形/排行）+ ECharts graph（关联图谱）+ Tailwind CSS。

## ADDED Requirements

### Requirement: 五类事件接入
系统 SHALL 接收并校验 `login`、`coupon_receive`、`order_create`、`order_pay`、`after_sale_apply` 五类事件，公共字段包含 `event_id`、`event_type`、`user_id`、`device_id`、`ip`、`phone`、`address`、`biz_no`、`timestamp`，并按事件类型校验专属字段。

#### Scenario: 合法事件接入
- **WHEN** 业务方 POST `/api/events` 提交一条字段完整的 `order_create` 事件
- **THEN** 系统返回 200，包含 `event_id`、风险评分、风险等级与决策动作
- **THEN** 事件、特征快照、命中明细与决策结果被持久化

#### Scenario: 非法事件拒绝
- **WHEN** 提交未知 `event_type` 或缺少必填字段
- **THEN** 返回 422 并给出字段级错误信息，不产生任何决策记录

### Requirement: 实时特征计算
系统 SHALL 基于 Redis 滑动窗口实时计算行为频次、环境指纹与聚集度特征，并输出键值结构特征快照。

#### Scenario: 特征窗口统计
- **WHEN** 同一 `device_id` 在 1 小时内连续产生 5 次 `order_create` 事件
- **THEN** 第 5 条事件的特征快照中 `device_order_1h` 为 5
- **THEN** 超过窗口期的事件不参与计数

#### Scenario: 聚集度特征
- **WHEN** 同一 IP 在 24 小时内关联 3 个不同账号
- **THEN** 特征快照中 `ip_account_24h` 不小于 3

### Requirement: 多层决策引擎
系统 SHALL 按「白名单 → 黑名单 → 规则集计分 → 阈值仲裁」顺序决策，评分区间 0~100。

#### Scenario: 白名单放行
- **WHEN** 事件的 `user_id` 命中白名单
- **THEN** 决策为 `Pass`，评分为 0，记录白名单命中原因

#### Scenario: 黑名单拦截
- **WHEN** 事件的 `device_id` 命中黑名单
- **THEN** 决策为 `Reject`，评分为 100，并自动创建风险案件

#### Scenario: 分值累加与仲裁
- **WHEN** 命中的启用规则分值合计为 65
- **THEN** 风险等级为中风险，决策为 `Review`，生成待审案件
- **WHEN** 分值合计为 85
- **THEN** 风险等级为高风险，决策为 `Reject`，生成待审案件并标记建议拦截

#### Scenario: 规则作用域
- **WHEN** 一条规则仅作用于 `coupon_receive` 场景且处于停用状态
- **THEN** 该规则不参与任何事件的匹配与计分

### Requirement: 规则与名单配置
系统 SHALL 支持规则增删改查、启停用、权重分值修改、条件树编辑，以及五维名单库（用户 / 手机号 / IP / 设备 / 地址）的黑 / 白 / 灰名单维护与批量导入。

#### Scenario: 规则即时生效
- **WHEN** 策略师新建一条启用状态的规则并保存
- **THEN** 后续实时事件与仿真测试立即按新规则计分，无需重启服务

#### Scenario: 名单批量导入
- **WHEN** 上传包含多行设备的黑名单文件
- **THEN** 系统按「维度 + 值 + 名单类型」去重入库并返回成功/跳过数量

### Requirement: 案件流转与处置
系统 SHALL 在决策为 `Review` 或 `Reject` 时自动创建案件，支持状态机 `pending → reviewing → resolved → archived`，并记录处置动作与审计日志。

#### Scenario: 案件自动生成
- **WHEN** 事件决策为 `Review` 或 `Reject`
- **THEN** 生成唯一案件编号，列表可见，包含风险等级、场景、触发时间与风险标签

#### Scenario: 处置联动业务状态
- **WHEN** 审核员对订单类案件选择「违规拦截」
- **THEN** 关联订单状态更新为已取消/已拦截，涉事主体按所选动作进入黑名单
- **THEN** 审计日志记录操作人、动作、原因与时间，且不可修改

#### Scenario: 权限校验
- **WHEN** 策略师调用处置接口
- **THEN** 返回 403

### Requirement: 画像与关联图谱
系统 SHALL 聚合用户在设备、IP、手机号、地址维度的风险标签，并返回以目标用户为中心的关联实体网络。

#### Scenario: 团伙关联
- **WHEN** 打开某案件详情
- **THEN** 返回该用户关联的同设备/同 IP/同地址账号节点与边，并标注关联账号的命中规则数

### Requirement: 运营态势大盘
系统 SHALL 展示实时事件请求量、拦截率趋势、风险等级分布、规则命中排行与预估挽回资损，并通过 SSE 增量推送新事件。

#### Scenario: 实时刷新
- **WHEN** 后台模拟器产生一条 `Reject` 事件
- **THEN** 大盘在 3 秒内更新事件滚屏、拦截数与拦截率趋势

#### Scenario: 命中排行
- **WHEN** 某规则在统计窗口内命中次数最多
- **THEN** 规则命中排行首位展示该规则编码与名称

### Requirement: 事件仿真测试
系统 SHALL 提供结构化参数表单，单步返回特征提取结果、规则命中链路与最终决策，且不写入业务事件统计。

#### Scenario: 单步回溯
- **WHEN** 仿真页载入「羊毛党批量领券」模板并执行
- **THEN** 页面依次展示特征快照、逐条规则命中/未命中原因、累计得分与最终动作

### Requirement: 认证与角色权限
系统 SHALL 提供账号登录与 JWT 会话，按 `reviewer`、`strategist`、`admin` 三角色控制页面与接口访问。

#### Scenario: 登录与路由隔离
- **WHEN** 使用审核员账号登录
- **THEN** 可访问大盘与审核工作台，不可访问策略配置的写接口与审计管理页

#### Scenario: 未登录访问
- **WHEN** 未携带有效 Token 访问任意业务接口
- **THEN** 返回 401 并跳转登录页

### Requirement: 审计留痕
系统 SHALL 记录规则变更、名单变更、案件处置与登录事件，审计日志不可修改与删除。

#### Scenario: 规则变更审计
- **WHEN** 策略师修改规则分值
- **THEN** 审计日志记录变更前后值与操作人

## 核心数据模型（实现依据）
- `users`：id、username、password_hash、role、display_name、created_at
- `risk_events`：id、event_id、event_type、user_id、device_id、ip、phone、address、biz_no、amount、raw_payload(JSON)、score、risk_level、decision、created_at
- `feature_snapshots`：id、event_id、features(JSON)、created_at
- `rules`：id、code、name、scene、description、score、priority、enabled、condition(JSON)、created_at、updated_at
- `rule_hits`：id、event_id、rule_code、rule_name、score、reason、created_at
- `cases`：id、case_no、event_id、user_id、scene、risk_level、score、status、assignee、conclusion、remark、created_at、updated_at、resolved_at
- `case_actions`：id、case_no、action、operator、remark、result(JSON)、created_at
- `list_entries`：id、dimension(user/phone/ip/device/address)、value、list_type(black/white/gray)、reason、expire_at、created_at
- `audit_logs`：id、actor、action、target_type、target_id、before(JSON)、after(JSON)、ip、created_at
- `orders`（演示业务表）：id、order_no、user_id、amount、status、refund_status、updated_at

## 页面与交互范围
- `/login`：账号登录，错误提示。
- `/dashboard`：4 个 KPI 卡片、拦截率趋势折线、风险等级环形、规则命中排行、实时事件滚屏、预估挽回资损。
- `/cases`：左侧筛选（风险等级/场景/状态/时间）+ 分页列表；右侧用户画像、订单信息、特征快照对比表、关联图谱（ECharts graph）；底部研判摘要、结论选择（放行/拦截并拉黑/仅拉黑）、原因备注、二次确认提交。
- `/policies`：规则表格（场景、启停开关、分值、优先级、条件摘要）、规则编辑抽屉（条件树构建器）；名单库 Tab（五维 × 三类，新增/编辑/删除/批量导入）。
- `/simulator`：事件类型选择、模板加载、动态表单/JSON 输入、执行按钮、三段式结果（特征 → 命中链路 → 决策）。
- `/audit`（仅 admin）：审计日志检索与分页。

## 演示场景（验收必须完成其一，建议两个都做）
1. 羊毛党批量领券：同设备 3 个新账号 + 同代理 IP 在 10 分钟内领券 → 触发设备聚集与频率规则 → `Reject` 并生成案件 → 审核员拦截并拉黑设备。
2. 恶意退款欺诈：同收货地址 3 个账号、24 小时内多次「未收到货」退款 → `Review` 案件 → 审核员查看图谱与退款率特征 → 驳回退款并拉黑用户。

## 一期实现范围

- 决策能力仅实现规则引擎：名单快速过滤 → 结构化规则条件匹配 → 分值累加 → 阈值仲裁。
- 决策动作固定为三档：`Pass`（0~59）、`Review`（60~79）、`Reject`（80~100）。
- `model_score` 为模型分预留字段，一期恒为 `0`，不参与计分与仲裁。
- PRD 中的 `Challenge`（二次验证/挑战）属于后续迭代，本期不实现，也不以占位逻辑伪造。
- 机器学习模型训练、在线推理与模型管理均不在本期范围。

## 非目标
- 不实现真实电商订单/支付系统，`orders` 表仅为处置联动演示。
- 不实现机器学习模型训练，规则引擎为唯一决策来源（预留 `model_score` 字段但默认 0）。
- 不实现多租户、审批工作流引擎、短信/邮件通知。
