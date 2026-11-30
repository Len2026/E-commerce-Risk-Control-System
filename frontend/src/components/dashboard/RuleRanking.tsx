import type { RuleRankItem } from '../../api/types'
import { fmtInt } from '../../lib/format'
import { EmptyState } from '../ui/States'

/** 规则命中排行：横向进度条，按命中次数降序取前 6 */
export function RuleRanking({ items }: { items: RuleRankItem[] }) {
  const ranked = [...(items ?? [])].sort((a, b) => b.count - a.count).slice(0, 6)
  const max = ranked[0]?.count || 1

  if (ranked.length === 0) {
    return <EmptyState title="暂无规则命中" hint="统计窗口内还没有规则被触发" />
  }

  return (
    <div className="space-y-3">
      {ranked.map((item, index) => (
        <div key={item.code} className="group">
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="num w-4 shrink-0 text-[11px] text-slate-600">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="truncate text-[12px] text-slate-300">{item.name || item.code}</span>
              <span className="shrink-0 font-mono text-[10px] text-slate-600">{item.code}</span>
            </div>
            <div className="shrink-0 text-right">
              <span className="num text-[12px] font-medium text-brand">{fmtInt(item.count)}</span>
              <span className="ml-1 text-[10px] text-slate-600">次</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand/70 to-blue-400/80 transition-all duration-500"
                style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
              />
            </div>
            <span className="num w-14 shrink-0 text-right text-[10px] text-slate-600">
              分 {fmtInt(item.score_sum)}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
