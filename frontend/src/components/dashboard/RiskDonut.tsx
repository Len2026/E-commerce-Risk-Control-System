import { useMemo } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import { fmtInt } from '../../lib/format'
import { Chart } from '../ui/Chart'
import { EmptyState } from '../ui/States'

const RISK_COLORS = { low: '#2dd4bf', medium: '#f59e0b', high: '#fb7185' }
const RISK_LABELS = { low: '低风险', medium: '中风险', high: '高风险' }

/** 风险等级环形图，中心展示事件总数 */
export function RiskDonut({
  distribution,
}: {
  distribution: { low: number; medium: number; high: number }
}) {
  const low = distribution?.low ?? 0
  const medium = distribution?.medium ?? 0
  const high = distribution?.high ?? 0
  const total = low + medium + high

  const option = useMemo<EChartsCoreOption>(
    () => ({
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15,23,42,0.95)',
        borderColor: 'rgba(148,163,184,0.25)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
        formatter: '{b}<br/>{c} 条（{d}%）',
      },
      legend: {
        bottom: 0,
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 16,
        icon: 'circle',
        textStyle: { color: '#94a3b8', fontSize: 11 },
        inactiveColor: '#475569',
      },
      series: [
        {
          type: 'pie',
          radius: ['58%', '80%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#0f172a', borderWidth: 3, borderRadius: 6 },
          label: { show: false },
          labelLine: { show: false },
          emphasis: {
            scaleSize: 8,
            itemStyle: { shadowBlur: 18, shadowColor: 'rgba(2,6,23,0.75)' },
          },
          data: [
            { name: RISK_LABELS.low, value: low, itemStyle: { color: RISK_COLORS.low } },
            { name: RISK_LABELS.medium, value: medium, itemStyle: { color: RISK_COLORS.medium } },
            { name: RISK_LABELS.high, value: high, itemStyle: { color: RISK_COLORS.high } },
          ],
        },
      ],
    }),
    [low, medium, high],
  )

  if (total === 0) {
    return <EmptyState title="暂无风险分布" hint="事件接入后将按风险等级聚合展示" />
  }

  return (
    <div className="relative">
      <Chart option={option} height={250} />
      <div className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 text-center">
        <div className="num text-[28px] font-semibold leading-none tracking-tight text-slate-50">
          {fmtInt(total)}
        </div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.14em] text-slate-500">风险事件</div>
      </div>
    </div>
  )
}
