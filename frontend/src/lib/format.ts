import { DIMENSIONS, LIST_TYPES, ROLES, RULE_FIELDS, SCENES } from './constants'
import type { Role } from '../api/types'

export type Tone = 'cyan' | 'red' | 'orange' | 'green' | 'slate' | 'purple' | 'blue'

const pad = (n: number) => String(n).padStart(2, '0')

/** 整数千分位 */
export function fmtInt(n: number | null | undefined): string {
  return Number(n ?? 0).toLocaleString('zh-CN')
}

/** 金额格式化：亿 / 万 / 元 */
export function fmtAmount(n: number | null | undefined): string {
  const v = Number(n ?? 0)
  if (!Number.isFinite(v)) return '¥0'
  const abs = Math.abs(v)
  if (abs >= 1e8) return `¥${(v / 1e8).toFixed(2)}亿`
  if (abs >= 1e4) return `¥${(v / 1e4).toFixed(2)}万`
  return `¥${v.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`
}

function toDate(input?: string | null): Date | null {
  if (!input) return null
  const d = new Date(input)
  return Number.isNaN(d.getTime()) ? null : d
}

/** 完整时间：YYYY-MM-DD HH:mm:ss */
export function fmtDateTime(input?: string | null): string {
  const d = toDate(input)
  if (!d) return input || '—'
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}:${pad(d.getSeconds())}`
}

/** 仅时分秒，用于实时流 */
export function fmtTime(input?: string | null): string {
  const d = toDate(input)
  if (!d) return '—'
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 时间轴刻度：MM-DD HH:mm */
export function fmtAxisTime(input?: string | null): string {
  const d = toDate(input)
  if (!d) return String(input ?? '')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 后端比率可能是 0~1 或 0~100，统一输出百分数 */
export function toPercent(value: number | null | undefined, digits = 1): string {
  const v = Number(value ?? 0)
  if (!Number.isFinite(v)) return '0%'
  const pct = Math.abs(v) <= 1 ? v * 100 : v
  return `${pct.toFixed(digits)}%`
}

export function toPercentNumber(value: number | null | undefined, digits = 1): number {
  const v = Number(value ?? 0)
  const pct = Math.abs(v) <= 1 ? v * 100 : v
  return Number(pct.toFixed(digits))
}

/** 长 ID 截断显示 */
export function shortId(id?: string | null, len = 10): string {
  if (!id) return '—'
  return id.length <= len ? id : `${id.slice(0, len)}…`
}

export function joinValues(values?: string[] | null): string {
  if (!values || values.length === 0) return '—'
  return values.join('、')
}

/** 风险等级归一化：兼容 low/medium/high、中文与大小写 */
export function riskMeta(level?: string | null): { label: string; tone: Tone; color: string } {
  const raw = String(level ?? '').toLowerCase()
  if (raw.includes('high') || raw.includes('高')) {
    return { label: '高风险', tone: 'red', color: '#fb7185' }
  }
  if (raw.includes('medium') || raw.includes('mid') || raw.includes('中')) {
    return { label: '中风险', tone: 'orange', color: '#f59e0b' }
  }
  if (raw.includes('low') || raw.includes('低')) {
    return { label: '低风险', tone: 'green', color: '#2dd4bf' }
  }
  return { label: level ? String(level) : '未知', tone: 'slate', color: '#64748b' }
}

/** 决策归一化：Pass / Review / Reject */
export function decisionMeta(decision?: string | null): {
  label: string
  tone: Tone
  color: string
} {
  const raw = String(decision ?? '').toLowerCase()
  if (raw.startsWith('pass') || raw.includes('放行') || raw.includes('通过')) {
    return { label: 'Pass 放行', tone: 'green', color: '#2dd4bf' }
  }
  if (raw.startsWith('review') || raw.includes('审核')) {
    return { label: 'Review 审核', tone: 'orange', color: '#f59e0b' }
  }
  if (raw.startsWith('reject') || raw.includes('拦截')) {
    return { label: 'Reject 拦截', tone: 'red', color: '#fb7185' }
  }
  return { label: decision || '未知', tone: 'slate', color: '#64748b' }
}

export function statusMeta(status?: string | null): { label: string; tone: Tone } {
  switch (String(status ?? '').toLowerCase()) {
    case 'pending':
      return { label: '待审核', tone: 'orange' }
    case 'reviewing':
      return { label: '审核中', tone: 'cyan' }
    case 'resolved':
      return { label: '已办结', tone: 'green' }
    case 'archived':
      return { label: '已归档', tone: 'slate' }
    default:
      return { label: status || '未知', tone: 'slate' }
  }
}

export function sceneLabel(scene?: string | null): string {
  return SCENES.find((s) => s.value === scene)?.label ?? scene ?? '—'
}

export function dimensionLabel(dimension?: string | null): string {
  return DIMENSIONS.find((d) => d.value === dimension)?.label ?? dimension ?? '—'
}

export function listTypeMeta(type?: string | null): { label: string; tone: Tone } {
  switch (type) {
    case 'black':
      return { label: '黑名单', tone: 'red' }
    case 'white':
      return { label: '白名单', tone: 'green' }
    case 'gray':
      return { label: '灰名单', tone: 'orange' }
    default:
      return { label: LIST_TYPES.find((t) => t.value === type)?.label ?? type ?? '—', tone: 'slate' }
  }
}

export function roleLabel(role?: Role | string | null): string {
  return ROLES[role as Role] ?? String(role ?? '—')
}

const ORDER_STATUS: Record<string, string> = {
  pending: '待支付',
  created: '已创建',
  paid: '已支付',
  cancelled: '已取消',
  canceled: '已取消',
  closed: '已关闭',
  blocked: '已拦截',
  refunding: '退款中',
  refunded: '已退款',
  completed: '已完成',
}

export function orderStatusLabel(status?: string | null): string {
  if (!status) return '—'
  return ORDER_STATUS[String(status).toLowerCase()] ?? String(status)
}

export function fieldLabel(field?: string | null): string {
  if (!field) return '—'
  return RULE_FIELDS.find((f) => f.key === field)?.label ?? field
}

/** 从任意错误对象提取可展示的文案 */
export function errorMessage(error: unknown): string {
  if (!error) return '未知错误'
  if (typeof error === 'string') return error
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'object' && 'detail' in error) {
    const detail = (error as { detail?: unknown }).detail
    if (typeof detail === 'string') return detail
  }
  return '请求失败，请稍后重试'
}

/** 条件树压缩展示，用于规则表格的条件摘要 */
export function summarizeCondition(condition: unknown, maxLen = 96): string {
  const walk = (node: unknown): string => {
    if (!node || typeof node !== 'object') return ''
    const obj = node as Record<string, unknown>
    if (Array.isArray(obj.children)) {
      const parts = obj.children.map(walk).filter(Boolean)
      if (parts.length === 0) return ''
      if (parts.length === 1) return parts[0]
      return `${String(obj.logic ?? 'AND')}(${parts.join(', ')})`
    }
    if (obj.field) {
      const value = Array.isArray(obj.value) ? obj.value.join('|') : String(obj.value ?? '')
      return `${obj.field} ${obj.op ?? '=='} ${value}`
    }
    return ''
  }
  const text = walk(condition)
  if (!text) return '—'
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text
}

/** 事件流合并去重：新事件置顶，最多保留 50 条 */
export function mergeEvents<
  T extends { event_id: string; created_at: string },
>(prev: T[], incoming: T[], limit = 50): T[] {
  const map = new Map<string, T>()
  for (const item of incoming) map.set(item.event_id, item)
  for (const item of prev) if (!map.has(item.event_id)) map.set(item.event_id, item)
  return Array.from(map.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit)
}

export function prettyJson(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2)
    } catch {
      return value
    }
  }
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}
