import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Button } from './Button'
import { errorMessage } from '../../lib/format'

/** 纯 SVG 雷达插画：同心圆 + 旋转扫描扇形 + 网格十字 */
function RadarArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('h-14 w-14', className)} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="rgba(34,211,238,0.03)" stroke="rgba(34,211,238,0.18)" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="rgba(148,163,184,0.16)" />
      <circle cx="32" cy="32" r="9" fill="none" stroke="rgba(148,163,184,0.14)" />
      <path d="M5 32h54M32 5v54" stroke="rgba(148,163,184,0.12)" />
      {/* 扇形围绕圆心缓慢旋转，暗示持续侦测 */}
      <g className="animate-scan" style={{ transformOrigin: '32px 32px' }}>
        <path d="M32 32 L54 19 A26 26 0 0 1 58 32 Z" fill="rgba(34,211,238,0.16)" />
      </g>
      <circle cx="32" cy="32" r="2" fill="#22d3ee" />
      <circle cx="43" cy="23" r="1.8" fill="#2dd4bf" />
      <circle cx="24" cy="42" r="1.5" fill="#f59e0b" opacity="0.7" />
    </svg>
  )
}

/** 纯 SVG 盾牌错误插画 */
function ShieldAlertArt() {
  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <path
        d="M24 5 9 10.6v11.2c0 8.8 5.9 15 15 18.2 9.1-3.2 15-9.4 15-18.2V10.6L24 5Z"
        fill="rgba(251,113,133,0.08)"
        stroke="rgba(251,113,133,0.55)"
        strokeWidth="1.4"
      />
      <path d="M24 16v9" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="24" cy="31" r="1.6" fill="#fb7185" />
    </svg>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-md', className)} />
}

/** 表格骨架，columns 控制列数 */
export function TableSkeleton({ rows = 6, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-2 p-1">
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((__, col) => (
            <Skeleton key={col} className={cn('h-7', col === 0 && 'w-4/5')} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  title = '暂无数据',
  hint,
  icon,
  className,
}: {
  title?: string
  hint?: ReactNode
  icon?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2.5 px-4 py-10 text-center', className)}>
      <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-brand/15 bg-brand/[0.04] shadow-[0_0_34px_-18px_rgba(34,211,238,0.8)]">
        {icon ?? <RadarArt />}
      </div>
      <p className="text-[13px] font-medium text-slate-300">{title}</p>
      {hint && <p className="max-w-sm text-xs leading-5 text-slate-400">{hint}</p>}
    </div>
  )
}

export function ErrorState({
  error,
  onRetry,
  className,
}: {
  error: unknown
  onRetry?: () => void
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-4 py-10 text-center', className)}>
      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-risk-high/25 bg-risk-high/[0.07] shadow-[0_0_34px_-18px_rgba(251,113,133,0.9)]">
        <ShieldAlertArt />
      </div>
      <div>
        <p className="text-[13px] font-medium text-slate-200">数据加载失败</p>
        <p className="mt-1 max-w-md text-xs leading-5 text-slate-400">{errorMessage(error)}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          重新加载
        </Button>
      )}
    </div>
  )
}

/** 全屏加载态，用于鉴权初始化 */
export function PageLoader({ text = '正在校验登录状态…' }: { text?: string }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-ink-950">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border border-brand/15" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand" />
        <div className="absolute inset-3 rounded-full bg-brand/10 blur-[6px]" />
        <div className="absolute inset-[38%] rounded-full bg-brand shadow-glow" />
      </div>
      <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">{text}</p>
    </div>
  )
}
