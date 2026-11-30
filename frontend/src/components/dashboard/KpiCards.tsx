import type { ReactNode } from 'react'
import type { DashboardSummary } from '../../api/types'
import { fmtAmount, fmtInt, toPercent } from '../../lib/format'
import { cn } from '../../lib/utils'

interface KpiItem {
  label: string
  value: string
  hint: string
  accent: string
  icon: ReactNode
}

/** 4 个核心 KPI：总量 / 拦截次数 / 拦截率 / 挽回资损 */
export function KpiCards({ summary }: { summary: DashboardSummary }) {
  const items: KpiItem[] = [
    {
      label: '事件总量',
      value: fmtInt(summary.total_events),
      hint: `放行 ${fmtInt(summary.pass_count)} · 审核 ${fmtInt(summary.review_count)}`,
      accent: 'text-brand bg-brand/10 ring-brand/25',
      icon: <EventIcon />,
    },
    {
      label: '拦截次数',
      value: fmtInt(summary.reject_count),
      hint: `占全部事件 ${toPercent(
        summary.total_events ? summary.reject_count / summary.total_events : 0,
      )}`,
      accent: 'text-rose-300 bg-danger/10 ring-danger/25',
      icon: <BlockIcon />,
    },
    {
      label: '拦截率',
      value: toPercent(summary.block_rate),
      hint: '统计窗口内 Reject 决策占比',
      accent: 'text-warn bg-warn/10 ring-warn/25',
      icon: <GaugeIcon />,
    },
    {
      label: '预估挽回资损',
      value: fmtAmount(summary.saved_amount),
      hint: '按拦截事件金额口径估算',
      accent: 'text-emerald-300 bg-ok/10 ring-ok/25',
      icon: <YuanIcon />,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="card relative overflow-hidden p-4">
          {/* 顶部高光装饰 */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-medium tracking-wide text-slate-500">{item.label}</div>
              <div className="num mt-2 truncate text-[26px] font-semibold leading-none text-slate-50">
                {item.value}
              </div>
              <div className="mt-2 truncate text-[10px] text-slate-500">{item.hint}</div>
            </div>
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1',
                item.accent,
              )}
            >
              {item.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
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
