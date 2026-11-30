import type { FeatureMap } from '../../api/types'
import { HOT_FEATURES } from '../../lib/constants'
import { fieldLabel } from '../../lib/format'
import { cn } from '../../lib/utils'
import { EmptyState } from '../ui/States'

function renderValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** 判断特征是否达到重点阈值（命中则标红） */
export function isHotFeature(key: string, value: unknown): boolean {
  const threshold = HOT_FEATURES[key]
  if (threshold === undefined) return false
  if (typeof value === 'number') return value >= threshold
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const num = Number(value.replace('%', ''))
    return Number.isFinite(num) && num >= threshold
  }
  return false
}

/** 特征快照表：键值紧凑展示，重点特征标红 */
export function FeatureSnapshot({
  features,
  maxHeight = 300,
}: {
  features: FeatureMap
  maxHeight?: number
}) {
  const entries = Object.entries(features ?? {})
  const hotCount = entries.filter(([key, value]) => isHotFeature(key, value)).length

  if (entries.length === 0) {
    return <EmptyState title="暂无特征快照" hint="事件未产生可用的特征数据" />
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[10px] text-slate-600">
        <span>共 {entries.length} 项特征</span>
        {hotCount > 0 && <span className="text-rose-300">重点特征 {hotCount} 项</span>}
      </div>
      <div className="overflow-hidden rounded-lg border border-line">
        <div className="grid grid-cols-[1fr_120px] border-b border-line bg-white/[0.03] px-3 py-1.5 text-[10px] uppercase tracking-wider text-slate-500">
          <span>特征</span>
          <span className="text-right">取值</span>
        </div>
        <div className="divide-y divide-white/[0.04] overflow-y-auto" style={{ maxHeight }}>
          {entries.map(([key, value]) => {
            const hot = isHotFeature(key, value)
            return (
              <div
                key={key}
                className={cn(
                  'grid grid-cols-[1fr_120px] items-center px-3 py-1.5 text-[11px]',
                  hot ? 'bg-danger/[0.07]' : 'hover:bg-white/[0.02]',
                )}
              >
                <div className="min-w-0 truncate" title={key}>
                  <span className={hot ? 'text-rose-200' : 'text-slate-400'}>{fieldLabel(key)}</span>
                  <span className="ml-1.5 font-mono text-[9px] text-slate-600">{key}</span>
                </div>
                <div
                  className={cn(
                    'num truncate text-right font-mono',
                    hot ? 'font-semibold text-rose-300' : 'text-slate-300',
                  )}
                  title={renderValue(value)}
                >
                  {renderValue(value)}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
