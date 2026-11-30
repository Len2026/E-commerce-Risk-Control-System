import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Button } from './Button'
import { errorMessage } from '../../lib/format'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-white/[0.07]', className)} />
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
    <div className={cn('flex flex-col items-center justify-center gap-2 px-4 py-10 text-center', className)}>
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/[0.03] text-slate-500">
        {icon ?? '∅'}
      </div>
      <p className="text-sm text-slate-400">{title}</p>
      {hint && <p className="max-w-sm text-xs leading-5 text-slate-600">{hint}</p>}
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
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-danger/30 bg-danger/10 text-danger">
        !
      </div>
      <div>
        <p className="text-sm text-slate-300">数据加载失败</p>
        <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{errorMessage(error)}</p>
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
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-ink-900">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand/30 border-t-brand" />
      <p className="text-xs tracking-widest text-slate-500">{text}</p>
    </div>
  )
}
