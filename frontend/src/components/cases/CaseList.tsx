import type { CaseListItem } from '../../api/types'
import { fmtDateTime, riskMeta, sceneLabel, shortId, statusMeta } from '../../lib/format'
import { cn } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { EmptyState, Skeleton } from '../ui/States'

interface CaseListProps {
  items: CaseListItem[]
  total: number
  loading: boolean
  selected: string | null
  onSelect: (caseNo: string) => void
}

/** 左侧案件列表：以卡片条目呈现等级、场景、状态与标签 */
export function CaseList({ items, total, loading, selected, onSelect }: CaseListProps) {
  if (loading) {
    return (
      <div className="space-y-2 p-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="rounded-lg border border-line p-3">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="mt-2 h-2.5 w-1/2" />
            <Skeleton className="mt-2 h-2.5 w-4/5" />
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="没有符合条件的案件"
        hint="尝试调整风险等级、场景或时间范围后重新筛选"
      />
    )
  }

  return (
    <div className="space-y-2 p-3">
      {items.map((item) => {
        const risk = riskMeta(item.risk_level)
        const status = statusMeta(item.status)
        const active = selected === item.case_no
        const tags = item.tags ?? []
        return (
          <button
            key={item.case_no}
            type="button"
            onClick={() => onSelect(item.case_no)}
            className={cn(
              'w-full rounded-lg border p-3 text-left transition',
              active
                ? 'border-brand/45 bg-brand/[0.07] shadow-[0_0_20px_-12px_rgba(34,211,238,0.9)]'
                : 'border-line bg-white/[0.015] hover:border-slate-600/60 hover:bg-white/[0.035]',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[11px] text-slate-300">{item.case_no}</span>
              <Badge tone={risk.tone}>{risk.label}</Badge>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-slate-400">
                {sceneLabel(item.scene)}
                <span className="mx-1 text-slate-600">·</span>
                <span className="font-mono text-slate-500">{shortId(item.user_id, 10)}</span>
              </span>
              <span className="num shrink-0 font-medium" style={{ color: risk.color }}>
                {Math.round(item.score ?? 0)} 分
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                {tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="max-w-[120px] truncate rounded border border-line bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-slate-500"
                  >
                    {tag}
                  </span>
                ))}
                {tags.length > 2 && (
                  <span className="text-[10px] text-slate-600">+{tags.length - 2}</span>
                )}
              </div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            <div className="num mt-2 text-[10px] text-slate-600">{fmtDateTime(item.created_at)}</div>
          </button>
        )
      })}
      <div className="pt-1 text-center text-[10px] text-slate-600">
        本页 {items.length} 条 · 共 {total} 条
      </div>
    </div>
  )
}
