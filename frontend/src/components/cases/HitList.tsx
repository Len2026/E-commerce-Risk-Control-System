import type { CaseHit } from '../../api/types'
import { fmtInt } from '../../lib/format'
import { EmptyState } from '../ui/States'

/** 命中规则列表：名称、编码、单项分值、命中原因 */
export function HitList({ hits }: { hits: CaseHit[] }) {
  const total = (hits ?? []).reduce((sum, hit) => sum + (hit.score ?? 0), 0)

  if (!hits || hits.length === 0) {
    return <EmptyState title="未命中任何规则" hint="该案件可能由名单命中或人工创建" />
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[10px] text-slate-600">
        <span>命中 {hits.length} 条规则</span>
        <span className="num">规则累计分 {fmtInt(total)}</span>
      </div>
      <ul className="space-y-2">
        {hits.map((hit, index) => (
          <li key={`${hit.code}-${index}`} className="rounded-lg border border-line bg-ink-950/40 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-danger/15 text-[9px] text-rose-300">
                  {index + 1}
                </span>
                <span className="truncate text-[12px] text-slate-200">{hit.name}</span>
                <span className="shrink-0 font-mono text-[9px] text-slate-600">{hit.code}</span>
              </div>
              <span className="num shrink-0 rounded border border-danger/25 bg-danger/10 px-1.5 py-0.5 text-[10px] text-rose-300">
                +{fmtInt(hit.score)}
              </span>
            </div>
            <p className="mt-1.5 pl-6 text-[10px] leading-4 text-slate-500">{hit.reason || '—'}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
