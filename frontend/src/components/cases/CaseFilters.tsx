import { CASE_STATUSES, RISK_LEVEL_OPTIONS, SCENE_OPTIONS, TIME_RANGES } from '../../lib/constants'
import { Button } from '../ui/Button'
import { IconRefresh } from '../ui/Icons'

export interface CaseFilterValue {
  riskLevel: string
  scene: string
  status: string
  timeRange: string
}

export const EMPTY_CASE_FILTERS: CaseFilterValue = {
  riskLevel: '',
  scene: '',
  status: '',
  timeRange: '7d',
}

/** 将时间范围映射为 ISO start / end，all 表示不加时间条件 */
export function timeRangeParams(range: string): { start?: string; end?: string } {
  if (range === 'all') return {}
  const days = range === '1d' ? 1 : 7
  const end = new Date()
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000)
  return { start: start.toISOString(), end: end.toISOString() }
}

export function CaseFilters({
  value,
  onChange,
  onReset,
}: {
  value: CaseFilterValue
  onChange: (next: CaseFilterValue) => void
  onReset: () => void
}) {
  const patch = (key: keyof CaseFilterValue, next: string) => onChange({ ...value, [key]: next })

  return (
    <div className="space-y-3 p-4">
      <div>
        <span className="label">风险等级</span>
        <select className="input" value={value.riskLevel} onChange={(e) => patch('riskLevel', e.target.value)}>
          {RISK_LEVEL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <span className="label">业务场景</span>
        <select className="input" value={value.scene} onChange={(e) => patch('scene', e.target.value)}>
          {SCENE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <span className="label">案件状态</span>
        <select className="input" value={value.status} onChange={(e) => patch('status', e.target.value)}>
          <option value="">全部状态</option>
          {CASE_STATUSES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <span className="label">时间范围</span>
        <select className="input" value={value.timeRange} onChange={(e) => patch('timeRange', e.target.value)}>
          {TIME_RANGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="w-full"
        icon={<IconRefresh className="h-3.5 w-3.5" />}
        onClick={onReset}
      >
        重置筛选
      </Button>
    </div>
  )
}
