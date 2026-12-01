import { useMemo } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import type { TrendPoint } from '../../api/types'
import { fmtAxisTime, toPercentNumber } from '../../lib/format'
import { Chart } from '../ui/Chart'
import { EmptyState } from '../ui/States'

/** 累计拦截率趋势折线，tooltip 同时带出事件量与拦截量 */
export function TrendChart({ trend }: { trend: TrendPoint[] }) {
  const points = useMemo(() => trend ?? [], [trend])

  // 由 total / blocked 逐点累加，得到真正的累计拦截率
  const cumulative = useMemo(() => {
    let total = 0
    let blocked = 0
    return points.map((point) => {
      total += Number(point.total ?? 0)
      blocked += Number(point.blocked ?? 0)
      return total > 0 ? Number(((blocked / total) * 100).toFixed(1)) : 0
    })
  }, [points])

  const option = useMemo<EChartsCoreOption>(() => {
    return {
      animationDuration: 600,
      grid: { left: 12, right: 18, top: 22, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15,23,42,0.95)',
        borderColor: 'rgba(148,163,184,0.25)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
        axisPointer: { type: 'line', lineStyle: { color: 'rgba(34,211,238,0.35)' } },
        formatter: (params: unknown) => {
          const list = params as Array<{ dataIndex: number }>
          const index = list?.[0]?.dataIndex ?? 0
          const point = points[index]
          if (!point) return ''
          return [
            `<div style="font-size:11px;color:#94a3b8">${fmtAxisTime(point.time)}</div>`,
            `<div style="margin-top:4px">当前拦截率 <b style="color:#22d3ee">${toPercentNumber(
              point.block_rate,
            )}%</b></div>`,
            `<div>累计拦截率 <b style="color:#a5f3fc">${cumulative[index] ?? 0}%</b></div>`,
            `<div>事件量 ${point.total ?? 0} · 拦截 ${point.blocked ?? 0}</div>`,
          ].join('')
        },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: points.map((p) => fmtAxisTime(p.time)),
        axisLine: { lineStyle: { color: 'rgba(148,163,184,0.18)' } },
        axisTick: { show: false },
        axisLabel: { color: '#64748b', fontSize: 11, hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        max: 100,
        min: 0,
        splitNumber: 4,
        axisLabel: { color: '#64748b', fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.1)', type: 'dashed' } },
      },
      series: [
        {
          name: '累计拦截率',
          type: 'line',
          smooth: true,
          symbol: 'none',
          data: cumulative,
          lineStyle: {
            width: 2,
            // 横向渐变描边：品牌青 → 对比紫，避免大面积纯色
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: '#22d3ee' },
                { offset: 1, color: '#a78bfa' },
              ],
            },
            shadowBlur: 12,
            shadowColor: 'rgba(34,211,238,0.35)',
          },
          itemStyle: { color: '#22d3ee' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(34,211,238,0.22)' },
                { offset: 1, color: 'rgba(34,211,238,0.01)' },
              ],
            },
          },
        },
      ],
    }
  }, [points, cumulative])

  if (points.length === 0) {
    return <EmptyState title="暂无趋势数据" hint="等待事件接入后自动生成拦截率曲线" />
  }

  return <Chart option={option} height={286} />
}
