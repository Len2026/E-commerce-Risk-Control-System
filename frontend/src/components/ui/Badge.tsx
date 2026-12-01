import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import type { Tone } from '../../lib/format'

const tones: Record<Tone, string> = {
  cyan: 'border-brand/30 bg-brand/10 text-brand',
  red: 'border-risk-high/30 bg-risk-high/10 text-risk-high',
  orange: 'border-risk-mid/30 bg-risk-mid/10 text-risk-mid',
  green: 'border-risk-low/30 bg-risk-low/10 text-risk-low',
  slate: 'border-line bg-white/5 text-slate-400',
  purple: 'border-compare/30 bg-compare/10 text-compare',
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
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 transition-colors',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
