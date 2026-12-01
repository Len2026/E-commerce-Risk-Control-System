import { useEffect, useRef } from 'react'
import type { ECharts, EChartsCoreOption } from 'echarts/core'
import { echarts } from '../../lib/echarts'
import { cn } from '../../lib/utils'

interface ChartProps {
  option: EChartsCoreOption
  height?: number | string
  className?: string
  loading?: boolean
  onClick?: (params: { name?: string; data?: unknown; componentType?: string }) => void
}

/** 轻量 ECharts 封装：自适应容器尺寸、自动销毁、支持点击回调 */
export function Chart({ option, height = 260, className, loading = false, onClick }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ECharts | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const chart = echarts.init(containerRef.current, undefined, { renderer: 'canvas' })
    chartRef.current = chart
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(containerRef.current)
    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    // 尊重系统减弱动效偏好：同步关闭 ECharts 动画
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const applyOption = () => {
      chart.setOption({ ...option, animation: !motionQuery.matches }, true)
    }
    applyOption()
    motionQuery.addEventListener('change', applyOption)
    return () => motionQuery.removeEventListener('change', applyOption)
  }, [option])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    if (loading) {
      chart.showLoading('default', {
        text: '加载中',
        color: '#22d3ee',
        textColor: '#64748b',
        maskColor: 'rgba(11,18,32,0.6)',
      })
    } else {
      chart.hideLoading()
    }
  }, [loading])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !onClick) return
    const handler = (params: unknown) => onClick(params as { name?: string; data?: unknown })
    chart.on('click', handler)
    return () => {
      if (!chart.isDisposed()) chart.off('click', handler)
    }
  }, [onClick])

  return <div ref={containerRef} style={{ height }} className={cn('w-full', className)} />
}
