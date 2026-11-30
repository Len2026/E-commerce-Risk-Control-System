import type { Role } from '../api/types'

/** 场景（五类事件 + 全部） */
export const SCENES = [
  { value: 'login', label: '登录' },
  { value: 'coupon_receive', label: '领券' },
  { value: 'order_create', label: '下单' },
  { value: 'order_pay', label: '支付' },
  { value: 'after_sale_apply', label: '售后申请' },
] as const

export const SCENE_OPTIONS = [{ value: '', label: '全部场景' }, ...SCENES]

export const CASE_STATUSES = [
  { value: 'pending', label: '待审核' },
  { value: 'reviewing', label: '审核中' },
  { value: 'resolved', label: '已办结' },
  { value: 'archived', label: '已归档' },
]

export const RISK_LEVEL_OPTIONS = [
  { value: '', label: '全部等级' },
  { value: 'high', label: '高风险' },
  { value: 'medium', label: '中风险' },
  { value: 'low', label: '低风险' },
]

export const TIME_RANGES = [
  { value: '1d', label: '近 1 天' },
  { value: '7d', label: '近 7 天' },
  { value: 'all', label: '全部时间' },
]

export const ROLES: Record<Role, string> = {
  reviewer: '风控审核员',
  strategist: '风控策略师',
  admin: '系统管理员',
}

/** 各角色登录后的默认落地页 */
export const ROLE_HOME: Record<Role, string> = {
  reviewer: '/cases',
  strategist: '/policies',
  admin: '/dashboard',
}

/** 名单维度 */
export const DIMENSIONS = [
  { value: 'user', label: '用户' },
  { value: 'phone', label: '手机号' },
  { value: 'ip', label: 'IP' },
  { value: 'device', label: '设备' },
  { value: 'address', label: '地址' },
]

/** 名单类型 */
export const LIST_TYPES = [
  { value: 'black', label: '黑名单' },
  { value: 'white', label: '白名单' },
  { value: 'gray', label: '灰名单' },
]

/** 条件树字段白名单，需与后端 feature 引擎保持一致 */
export interface RuleFieldMeta {
  key: string
  label: string
  type: 'number' | 'string' | 'boolean'
  hint?: string
}

export const RULE_FIELDS: RuleFieldMeta[] = [
  { key: 'device_order_1h', label: '设备 1 小时下单数', type: 'number' },
  { key: 'device_account_cnt', label: '设备关联账号数', type: 'number' },
  { key: 'device_coupon_10m', label: '设备 10 分钟领券数', type: 'number' },
  { key: 'ip_account_24h', label: 'IP 24 小时关联账号数', type: 'number' },
  { key: 'address_account_cnt', label: '地址关联账号数', type: 'number' },
  { key: 'address_refund_cnt_24h', label: '地址 24 小时退款次数', type: 'number' },
  { key: 'phone_refund_rate_24h', label: '手机号 24 小时退款率', type: 'number', hint: '0~1 的小数' },
  { key: 'user_event_1h', label: '用户 1 小时事件数', type: 'number' },
  { key: 'user_pay_1h', label: '用户 1 小时支付数', type: 'number' },
  { key: 'refund_cnt_24h', label: '用户 24 小时退款次数', type: 'number' },
  { key: 'user_age_days', label: '账号注册天数', type: 'number' },
  { key: 'user_gray_hit', label: '用户灰名单命中', type: 'boolean' },
  { key: 'order_amount', label: '订单金额', type: 'number' },
  { key: 'refund_amount', label: '退款金额', type: 'number' },
  { key: 'refund_reason', label: '退款原因', type: 'string' },
]

export const OPERATORS = [
  { value: '>=', label: '大于等于 (>=)' },
  { value: '>', label: '大于 (>)' },
  { value: '<=', label: '小于等于 (<=)' },
  { value: '<', label: '小于 (<)' },
  { value: '==', label: '等于 (==)' },
  { value: '!=', label: '不等于 (!=)' },
  { value: 'in', label: '属于 (in)' },
  { value: 'not_in', label: '不属于 (not_in)' },
  { value: 'contains', label: '包含 (contains)' },
]

/** 案件特征中需要重点标红的字段及阈值 */
export const HOT_FEATURES: Record<string, number> = {
  device_order_1h: 5,
  device_account_cnt: 3,
  device_coupon_10m: 3,
  ip_account_24h: 3,
  address_account_cnt: 3,
  address_refund_cnt_24h: 2,
  phone_refund_rate_24h: 0.3,
  user_event_1h: 10,
  refund_cnt_24h: 2,
}

export const EVENT_TYPE_OPTIONS = SCENES

export const DECISION_ACTIONS: Record<string, string> = {
  release: '放行案件',
  reject_order: '拦截订单',
  reject_refund: '驳回退款',
  blacklist_user: '拉黑用户',
  ban_device: '封禁设备',
}
