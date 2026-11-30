# Tasks

- [x] Task 1: 项目脚手架与基础设施
  - [x] SubTask 1.1: 创建 `backend/` 目录结构（`app/{core,models,schemas,services,api,seed}`）、`requirements.txt`、`.env.example`（`DATABASE_URL`、`REDIS_URL`、`JWT_SECRET`、`JWT_EXPIRE_MINUTES`）
  - [x] SubTask 1.2: 编写 `docker-compose.yml` 提供 PostgreSQL 16（5432）与 Redis 7（6379），启动后验证 `pg_isready` 与 `redis-cli ping` 均通过；若 Docker 不可用则暂停并提示用户启动 Docker Desktop 或安装本机 PostgreSQL
  - [x] SubTask 1.3: 创建 `frontend/`（Vite + React + TypeScript）、接入 Tailwind、React Router、TanStack Query、ECharts，配置 `/api` 代理到 `http://127.0.0.1:8000`
  - [x] SubTask 1.4: 编写 `README.md` 启动步骤（依赖、数据库、后端、前端、演示账号）

- [x] Task 2: 数据模型与种子数据
  - [x] SubTask 2.1: 实现 SQLAlchemy 模型 `users`、`risk_events`、`feature_snapshots`、`rules`、`rule_hits`、`cases`、`case_actions`、`list_entries`、`audit_logs`、`orders`，并提供 `db.py` 会话管理与启动时建表
  - [x] SubTask 2.2: 实现幂等种子脚本：三个角色账号（reviewer/strategist/admin）、8~12 条覆盖五类场景的规则、若干黑白灰名单、演示订单
  - [x] SubTask 2.3: 验证建表与种子重复执行不产生重复数据

- [x] Task 3: 认证与角色权限
  - [x] SubTask 3.1: 实现 `POST /api/auth/login`（bcrypt 校验、JWT 签发）、`GET /api/auth/me`
  - [x] SubTask 3.2: 实现 `get_current_user` 依赖与 `require_roles(...)` 守卫，未登录返回 401、越权返回 403
  - [x] SubTask 3.3: 登录成功与失败写入审计日志

- [x] Task 4: 事件网关与实时特征引擎
  - [x] SubTask 4.1: 定义五类事件 Pydantic Schema，公共字段与类型专属字段校验，非法事件返回 422 字段级错误
  - [x] SubTask 4.2: 实现 Redis ZSET 滑动窗口工具（写入、清理、计数、多实体聚合），支持 1m/10m/1h/24h
  - [x] SubTask 4.3: 实现特征构建器，输出 `device_order_1h`、`device_coupon_10m`、`ip_account_24h`、`user_event_1h`、`phone_refund_rate_24h`、`address_account_cnt`、`device_account_cnt`、`user_age_days`、`refund_cnt_24h` 等键值快照
  - [x] SubTask 4.4: 实现 `POST /api/events` 完整链路：校验 → 特征 → 决策 → 持久化事件/快照/命中，返回决策结果

- [x] Task 5: 规则引擎与决策仲裁
  - [x] SubTask 5.1: 实现结构化条件树求值器（AND/OR、比较运算、字段存在判断、数值/字符串/布尔），禁止 eval
  - [x] SubTask 5.2: 实现名单快速过滤（white → Pass，black → Reject 100 分）与命中原因组装
  - [x] SubTask 5.3: 实现规则筛选（场景匹配 + 启用 + 优先级）、分值累加封顶 100、阈值仲裁（0-59 Pass / 60-79 Review / 80-100 Reject）
  - [x] SubTask 5.4: 输出规则命中明细（编码、名称、单项分值、触发原因）并落库

- [x] Task 6: 案件流转与处置
  - [x] SubTask 6.1: 实现案件自动创建（Review/Reject）与唯一案件编号
  - [x] SubTask 6.2: 实现案件列表筛选分页（风险等级、场景、状态、时间）与案件详情聚合接口
  - [x] SubTask 6.3: 实现状态机 `pending → reviewing → resolved → archived` 校验非法流转
  - [x] SubTask 6.4: 实现处置动作 `release`、`reject_order`、`blacklist_user`、`ban_device`、`reject_refund`，联动 `orders` 状态与名单库
  - [x] SubTask 6.5: 处置与状态变更写入不可变审计日志，仅审核员/管理员可调用

- [x] Task 7: 画像与关联图谱
  - [x] SubTask 7.1: 实现用户画像聚合接口（基础信息、风险标签、历史事件数、命中规则 TopN、退款统计）
  - [x] SubTask 7.2: 实现关联图谱接口，返回以目标用户为中心的节点/边（同设备、同 IP、同手机号、同地址），标注节点类型与关联强度

- [x] Task 8: 态势大盘与实时推送
  - [x] SubTask 8.1: 实现指标聚合接口：事件量、拦截率趋势（按分钟/小时）、风险等级分布、规则命中排行、预估挽回资损
  - [x] SubTask 8.2: 实现 SSE `/api/dashboard/stream` 推送新事件与指标增量
  - [x] SubTask 8.3: 实现后台事件模拟器（可开关、可调速率），按五类事件分布产生含羊毛党/恶意退款特征的流量

- [x] Task 9: 规则与名单管理 API
  - [x] SubTask 9.1: 规则 CRUD、启停用、条件树校验（字段白名单），变更写审计
  - [x] SubTask 9.2: 名单 CRUD、去重、过期时间、批量导入（返回成功/跳过数量），变更写审计
  - [x] SubTask 9.3: 写接口仅策略师/管理员可用，读接口登录即可

- [x] Task 10: 仿真测试 API
  - [x] SubTask 10.1: 实现 `POST /api/simulator/run`，返回特征快照、逐规则命中/未命中原因、累计得分、最终决策
  - [x] SubTask 10.2: 仿真数据使用隔离的 Redis key 前缀，不污染线上统计
  - [x] SubTask 10.3: 提供 2 个内置模板（羊毛党领券、恶意退款）

- [x] Task 11: 前端基础框架
  - [x] SubTask 11.1: 实现登录页、Token 持久化、401 拦截跳转、角色路由守卫
  - [x] SubTask 11.2: 实现主布局（侧边导航按角色显示、顶部角色/用户信息、退出登录）
  - [x] SubTask 11.3: 封装 API client 与统一错误提示、通用表格/卡片/弹窗组件

- [x] Task 12: 态势大盘页
  - [x] SubTask 12.1: KPI 卡片、拦截率趋势折线、风险等级环形、规则命中排行
  - [x] SubTask 12.2: SSE 实时事件滚屏与卡片联动刷新
  - [x] SubTask 12.3: 空数据/加载/断线重连状态处理

- [x] Task 13: 审核工作台页
  - [x] SubTask 13.1: 复合筛选（风险等级、场景、状态、时间）+ 分页案件列表 + 风险标签
  - [x] SubTask 13.2: 右侧画像卡、订单信息、特征快照对比表
  - [x] SubTask 13.3: ECharts 关联图谱渲染与节点点击查看账号信息
  - [x] SubTask 13.4: 研判摘要、结论选择、原因备注、二次确认提交并刷新状态

- [x] Task 14: 策略配置与名单库页
  - [x] SubTask 14.1: 规则列表、启停开关、场景筛选、条件摘要
  - [x] SubTask 14.2: 规则编辑抽屉：条件树构建器（增删条件组、选择字段/运算符/值）、分值/优先级/场景表单与校验
  - [x] SubTask 14.3: 名单库 Tab：五维 × 三类筛选、增删改、批量导入结果展示

- [x] Task 15: 仿真测试页
  - [x] SubTask 15.1: 事件类型切换、模板加载、动态表单与 JSON 双模式输入
  - [x] SubTask 15.2: 三段式结果展示（特征快照 → 规则命中链路 → 决策输出）与错误提示

- [x] Task 16: 演示场景与端到端联调
  - [x] SubTask 16.1: 编写并跑通「羊毛党批量领券」场景：Reject → 案件 → 审核员拦截并拉黑设备
  - [x] SubTask 16.2: 编写并跑通「恶意退款欺诈」场景：Review → 案件 → 查看图谱 → 驳回退款并拉黑用户
  - [x] SubTask 16.3: 按验收标准全量走查，修复联调问题

# Task Dependencies
- Task 2 依赖 Task 1
- Task 3、Task 4 依赖 Task 2
- Task 5 依赖 Task 4（需要特征快照结构）
- Task 6 依赖 Task 5（需要决策结果）
- Task 7 依赖 Task 2（实体数据）
- Task 8 依赖 Task 4、Task 5
- Task 9 依赖 Task 2
- Task 10 依赖 Task 4、Task 5
- Task 11 可与 Task 3~10 并行（基于接口契约开发）
- Task 12 依赖 Task 8、Task 11
- Task 13 依赖 Task 6、Task 7、Task 11
- Task 14 依赖 Task 9、Task 11
- Task 15 依赖 Task 10、Task 11
- Task 16 依赖 Task 12、Task 13、Task 14、Task 15
