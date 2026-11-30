// 与后端约定的类型定义（接口契约的唯一来源，改动需同步后端）

export type Role = 'reviewer' | 'strategist' | 'admin'

export interface User {
  id: number
  username: string
  role: Role
  display_name: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

export type EventType =
  | 'login'
  | 'coupon_receive'
  | 'order_create'
  | 'order_pay'
  | 'after_sale_apply'

/** 风险等级后端可能返回 low/medium/high 或中文，统一在前端做归一化 */
export type RiskLevel = string
export type Decision = string

export interface RiskEventView {
  event_id: string
  event_type: EventType | string
  user_id: string
  score: number
  risk_level: RiskLevel
  decision: Decision
  created_at: string
}

export interface TrendPoint {
  time: string
  total: number
  blocked: number
  block_rate: number
}

export interface RuleRankItem {
  code: string
  name: string
  count: number
  score_sum: number
}

export interface DashboardSummary {
  total_events: number
  pass_count: number
  review_count: number
  reject_count: number
  block_rate: number
  saved_amount: number
  trend: TrendPoint[]
  risk_distribution: { low: number; medium: number; high: number }
  rule_ranking: RuleRankItem[]
  recent_events: RiskEventView[]
}

export interface CaseListItem {
  case_no: string
  event_id: string
  user_id: string
  scene: string
  risk_level: RiskLevel
  score: number
  status: string
  created_at: string
  tags: string[]
}

export interface CaseListResponse {
  items: CaseListItem[]
  total: number
  page: number
  page_size: number
}

export interface CaseInfo {
  case_no: string
  event_id: string
  user_id: string
  scene: string
  risk_level: RiskLevel
  score: number
  status: string
  created_at: string
  assignee?: string | null
  conclusion?: string | null
  remark?: string | null
  resolved_at?: string | null
  updated_at?: string | null
}

export interface CaseHit {
  code: string
  name: string
  score: number
  reason: string
}

export interface CaseProfile {
  user_id: string
  tags: string[]
  event_count: number
  reject_count: number
  refund_count: number
  refund_amount: number
  top_rules: { code: string; name: string; count: number }[]
  devices: string[]
  ips: string[]
  addresses: string[]
}

export type GraphNodeType = 'user' | 'device' | 'ip' | 'phone' | 'address' | string

export interface GraphNode {
  id: string
  label: string
  type: GraphNodeType
  risk_score: number
  hit_count: number
}

export interface GraphEdge {
  source: string
  target: string
  relation: string
  weight: number
}

export interface CaseGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface CaseOrder {
  order_no: string
  amount: number
  status: string
  refund_status: string
}

export type FeatureMap = Record<string, unknown>

export interface CaseDetail {
  case: CaseInfo
  event: Record<string, unknown>
  features: FeatureMap
  hits: CaseHit[]
  profile: CaseProfile
  graph: CaseGraph
  order: CaseOrder | null
}

export interface DisposeResult {
  case_no: string
  status: string
  executed: string[]
  order_status?: string | null
}

export type ConditionValue = string | number | boolean | Array<string | number>

export interface ConditionLeaf {
  field: string
  op: string
  value: ConditionValue
}

export interface ConditionGroup {
  logic: 'AND' | 'OR'
  children: ConditionNode[]
}

export type ConditionNode = ConditionGroup | ConditionLeaf

export interface Rule {
  id: number
  code: string
  name: string
  scene: string
  description: string
  score: number
  priority: number
  enabled: boolean
  condition: ConditionNode
  created_at: string
  updated_at: string
}

export interface RulePayload {
  code: string
  name: string
  scene: string
  description: string
  score: number
  priority: number
  enabled: boolean
  condition: ConditionNode
}

export interface ListEntry {
  id: number
  dimension: string
  value: string
  list_type: string
  reason: string
  expire_at: string | null
  created_at: string
}

export interface ListResponse {
  items: ListEntry[]
  total: number
}

export interface ListPayload {
  dimension: string
  value: string
  list_type: string
  reason: string
  expire_at?: string | null
}

export interface ListImportResult {
  total: number
  imported: number
  skipped: number
  errors: string[] | number
}

export interface SimTemplate {
  id: string
  name: string
  description: string
  event: Record<string, unknown>
  history: Record<string, unknown>[]
}

export interface SimRuleTrace {
  code: string
  name: string
  scene: string
  matched: boolean
  score: number
  reason: string
  condition: unknown
}

export interface SimResult {
  features: FeatureMap
  rule_trace: SimRuleTrace[]
  score: number
  risk_level: RiskLevel
  decision: Decision
  list_hit: unknown
  duration_ms: number
}

export interface AuditItem {
  id: number
  actor: string
  action: string
  target_type: string
  target_id: string
  before: unknown
  after: unknown
  created_at: string
}

export interface AuditResponse {
  items: AuditItem[]
  total: number
}
