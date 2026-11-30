import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import type { Tone } from '../../lib/format'

const tones: Record<Tone, string> = {
  cyan: 'border-brand/30 bg-brand/10 text-brand',
  red: 'border-danger/30 bg-danger/10 text-rose-300',
  orange: 'border-warn/30 bg-warn/10 text-amber-300',
  green: 'border-ok/30 bg-ok/10 text-emerald-300',
  slate: 'border-line bg-white/5 text-slate-400',
  purple: 'border-violet-400/30 bg-violet-400/10 text-violet-300',
  blue: 'border-blue-400/30 bg-blue-400/10 text-blue-300',
}

export function Badge({
  children,
  tone = 'slate',
  dot = false,
  className,
}: {
  children: ReactNode
  tone?: Tone
  dot?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
