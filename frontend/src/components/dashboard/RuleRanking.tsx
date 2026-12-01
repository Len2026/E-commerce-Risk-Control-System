import type { RuleRankItem } from '../../api/types'
import { fmtInt } from '../../lib/format'
import { cn } from '../../lib/utils'
import { EmptyState } from '../ui/States'

/** 规则命中排行：横向进度条，按命中次数降序取前 6，首位高亮 */
export function RuleRanking({ items }: { items: RuleRankItem[] }) {
  const ranked = [...(items ?? [])].sort((a, b) => b.count - a.count).slice(0, 6)
  const max = ranked[0]?.count || 1

  if (ranked.length === 0) {
    return <EmptyState title="暂无规则命中" hint="统计窗口内还没有规则被触发" />
  }

  return (
    <div className="space-y-1.5">
      {ranked.map((item, index) => {
        const top = index === 0
        const width = Math.max(4, (item.count / max) * 100)
        return (
          <div
            key={item.code}
            className={cn(
              'animate-stagger group rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.03]',
              top && 'bg-brand/[0.05] ring-1 ring-inset ring-brand/10',
            )}
            style={{ animationDelay: `${index * 55}ms` }}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 items-baseline gap-2">
                <span
                  className={cn(
                    'num w-4 shrink-0 text-[11px]',
                    top ? 'font-semibold text-brand' : 'text-slate-600',
                  )}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  className={cn(
                    'truncate text-[12px]',
                    top ? 'font-medium text-slate-100' : 'text-slate-300',
                  )}
                >
                  {item.name || item.code}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-slate-600">{item.code}</span>
              </div>
              <div className="shrink-0 text-right">
                <span className={cn('num text-[12px] font-medium', top ? 'text-brand' : 'text-slate-300')}>
                  {fmtInt(item.count)}
                </span>
                <span className="ml-1 text-[10px] text-slate-600">次</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    top
                      ? 'bg-gradient-to-r from-brand/80 to-compare/70 shadow-[0_0_12px_-2px_rgba(34,211,238,0.7)]'
                      : 'bg-gradient-to-r from-slate-500/60 to-slate-400/40',
                  )}
                  style={{ width: `${width}%` }}
                />
              </div>
              <span
                className={cn(
                  'num w-10 shrink-0 text-right text-[10px]',
                  top ? 'text-brand/80' : 'text-slate-600',
                )}
              >
                {Math.round(width)}%
              </span>
              <span className="num w-14 shrink-0 text-right text-[10px] text-slate-600">
                分 {fmtInt(item.score_sum)}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
