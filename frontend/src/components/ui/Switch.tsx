import { cn } from '../../lib/utils'

interface SwitchProps {
  checked: boolean
  onChange?: (checked: boolean) => void
  disabled?: boolean
  label?: string
}

/** 启停开关 */
export function Switch({ checked, onChange, disabled, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition',
        checked ? 'border-brand/50 bg-brand/30' : 'border-line bg-ink-950',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      )}
    >
      <span
        className={cn(
          'inline-block h-3.5 w-3.5 transform rounded-full transition',
          checked ? 'translate-x-[18px] bg-brand shadow-glow' : 'translate-x-[3px] bg-slate-500',
        )}
      />
    </button>
  )
}
