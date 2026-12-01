import type { ReactNode } from 'react'
import type { DashboardSummary } from '../../api/types'
import { fmtAmount, fmtInt, toPercent } from '../../lib/format'
import { cn } from '../../lib/utils'

interface KpiItem {
  label: string
  value: string
  hint: string
  accent: string
  glow: string
  line: string
  icon: ReactNode
  spark: number[]
}

/** 4 个核心 KPI：总量 / 拦截次数 / 拦截率 / 挽回资损 */
export function KpiCards({ summary }: { summary: DashboardSummary }) {
  const items: KpiItem[] = [
    {
      label: '事件总量',
      value: fmtInt(summary.total_events),
      hint: `放行 ${fmtInt(summary.pass_count)} · 审核 ${fmtInt(summary.review_count)}`,
      accent: 'text-brand',
      glow: 'bg-brand',
      line: 'from-brand/70 via-brand/30 to-transparent',
      icon: <EventIcon />,
      spark: [18, 26, 22, 34, 30, 42, 38, 52],
    },
    {
      label: '拦截次数',
      value: fmtInt(summary.reject_count),
      hint: `占全部事件 ${toPercent(
        summary.total_events ? summary.reject_count / summary.total_events : 0,
      )}`,
      accent: 'text-risk-high',
      glow: 'bg-risk-high',
      line: 'from-risk-high/75 via-risk-high/30 to-transparent',
      icon: <BlockIcon />,
      spark: [8, 12, 10, 18, 14, 22, 19, 26],
    },
    {
      label: '拦截率',
      value: toPercent(summary.block_rate),
      hint: '统计窗口内 Reject 决策占比',
      accent: 'text-risk-medium',
      glow: 'bg-risk-medium',
      line: 'from-risk-medium/75 via-risk-medium/30 to-transparent',
      icon: <GaugeIcon />,
      spark: [30, 26, 34, 28, 36, 32, 40, 35],
    },
    {
      label: '预估挽回资损',
      value: fmtAmount(summary.saved_amount),
      hint: '按拦截事件金额口径估算',
      accent: 'text-risk-low',
      glow: 'bg-risk-low',
      line: 'from-risk-low/75 via-risk-low/30 to-transparent',
      icon: <YuanIcon />,
      spark: [12, 18, 16, 24, 28, 26, 34, 40],
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, index) => (
        <div
          key={item.label}
          className="card animate-stagger group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card-hover"
          style={{ animationDelay: `${index * 60}ms` }}
        >
          {/* 顶部光谱线：用颜色区分指标语义 */}
          <div className={cn('absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r', item.line)} />
          {/* 同色微光，避免大面积高饱和 */}
          <div
            className={cn(
              'pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full opacity-[0.09] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.16]',
              item.glow,
            )}
          />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">
                {item.label}
              </div>
              <div className="num mt-2 truncate text-[34px] font-semibold leading-none tracking-tight text-slate-50">
                {item.value}
              </div>
              <div className="mt-2 truncate text-[11px] text-slate-500">{item.hint}</div>
            </div>
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.03] opacity-70 ring-1 ring-white/10 transition-all duration-300 group-hover:opacity-100 group-hover:ring-white/20',
                item.accent,
              )}
            >
              {item.icon}
            </div>
          </div>

          {/* 迷你趋势线：纯装饰，不依赖额外请求 */}
          <Sparkline points={item.spark} className={cn('mt-3 h-7', item.accent)} />
        </div>
      ))}
    </div>
  )
}

/** 轻量 SVG 趋势线，带渐变面积 */
function Sparkline({ points, className }: { points: number[]; className?: string }) {
  const width = 160
  const height = 28
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min || 1
  const step = width / (points.length - 1)
  const coords = points.map((value, index) => {
    const x = index * step
    const y = height - 3 - ((value - min) / span) * (height - 8)
    return [x, y] as const
  })
  const line = coords.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn('w-full opacity-70', className)} aria-hidden>
      <defs>
        <linearGradient id={`spark-${points.join('')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${points.join('')})`} stroke="none" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

const iconProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  viewBox: '0 0 24 24',
  className: 'h-[18px] w-[18px]',
}

function EventIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />
    </svg>
  )
}

function BlockIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m6.5 6.5 11 11" />
    </svg>
  )
}

function GaugeIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 17a8 8 0 1 1 16 0" />
      <path d="m12 14 4-4" />
      <circle cx="12" cy="14" r="1.4" />
    </svg>
  )
}

function YuanIcon() {
  return (
    <svg {...iconProps}>
      <path d="m7 5 5 6 5-6M12 11v8M8 12h8M8 15.5h8" />
    </svg>
  )
}
