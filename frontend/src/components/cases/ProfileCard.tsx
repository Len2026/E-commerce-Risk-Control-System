import type { CaseOrder, CaseProfile } from '../../api/types'
import { fmtAmount, fmtInt, joinValues, orderStatusLabel, shortId } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { EmptyState } from '../ui/States'

/** 用户画像卡：标签、事件/退款统计、Top 规则与关联实体 */
export function ProfileCard({ profile }: { profile: CaseProfile }) {
  const topRules = profile.top_rules ?? []
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-slate-200">用户画像</h3>
        <span className="font-mono text-[10px] text-slate-500">{shortId(profile.user_id, 16)}</span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {(profile.tags ?? []).length > 0 ? (
          profile.tags.map((tag) => (
            <Badge key={tag} tone="orange">
              {tag}
            </Badge>
          ))
        ) : (
          <span className="text-[11px] text-slate-600">暂无风险标签</span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="历史事件" value={fmtInt(profile.event_count)} />
        <Stat label="历史拦截" value={fmtInt(profile.reject_count)} tone="danger" />
        <Stat label="退款次数" value={fmtInt(profile.refund_count)} tone="warn" />
        <Stat label="退款金额" value={fmtAmount(profile.refund_amount)} tone="warn" />
      </div>

      <div className="mt-3">
        <div className="mb-1.5 text-[10px] uppercase tracking-wider text-slate-600">Top 命中规则</div>
        {topRules.length === 0 ? (
          <div className="text-[11px] text-slate-600">暂无命中记录</div>
        ) : (
          <ul className="space-y-1">
            {topRules.slice(0, 4).map((rule) => (
              <li key={rule.code} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-slate-400">
                  {rule.name}
                  <span className="ml-1.5 font-mono text-[9px] text-slate-600">{rule.code}</span>
                </span>
                <span className="num shrink-0 text-slate-500">{rule.count} 次</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[10px]">
        <Entity label="设备" values={profile.devices} />
        <Entity label="IP" values={profile.ips} />
        <Entity label="地址" values={profile.addresses} />
      </div>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'danger' | 'warn' }) {
  const color = tone === 'danger' ? 'text-rose-300' : tone === 'warn' ? 'text-amber-300' : 'text-slate-100'
  return (
    <div className="rounded-lg border border-line bg-ink-950/40 px-2.5 py-2">
      <div className="text-[10px] text-slate-600">{label}</div>
      <div className={`num mt-0.5 text-sm font-semibold ${color}`}>{value}</div>
    </div>
  )
}

function Entity({ label, values }: { label: string; values?: string[] }) {
  return (
    <div className="min-w-0">
      <div className="text-slate-600">{label}</div>
      <div className="mt-0.5 truncate text-slate-400" title={joinValues(values)}>
        {values && values.length > 0 ? `${values.length} 个` : '—'}
      </div>
    </div>
  )
}

/** 订单信息卡：无订单时展示空态 */
export function OrderCard({ order }: { order: CaseOrder | null }) {
  if (!order) {
    return (
      <div className="card p-4">
        <h3 className="text-[13px] font-semibold text-slate-200">关联订单</h3>
        <EmptyState className="py-6" title="该案件无关联订单" hint="非交易类事件通常不产生订单联动" />
      </div>
    )
  }

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-slate-200">关联订单</h3>
        <span className="font-mono text-[10px] text-slate-500">{order.order_no}</span>
      </div>
      <div className="mt-3 space-y-2 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">订单金额</span>
          <span className="num text-base font-semibold text-slate-100">{fmtAmount(order.amount)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">订单状态</span>
          <Badge tone={order.status === 'blocked' || order.status === 'cancelled' ? 'red' : 'cyan'}>
            {orderStatusLabel(order.status)}
          </Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">退款状态</span>
          <Badge tone={order.refund_status === 'refunded' ? 'orange' : 'slate'}>
            {orderStatusLabel(order.refund_status)}
          </Badge>
        </div>
      </div>
    </div>
  )
}
