import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

type ToastKind = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

type PushToast = (kind: ToastKind, message: string) => void
type ToastApi = { success: (m: string) => void; error: (m: string) => void; info: (m: string) => void }

const ToastContext = createContext<PushToast>(() => {})

let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback<PushToast>((kind, message) => {
    const id = ++seq
    setItems((prev) => [...prev.slice(-4), { id, kind, message }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[340px] flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex animate-slide-in items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm shadow-xl backdrop-blur',
              item.kind === 'success' && 'border-ok/30 bg-[#0d2019] text-emerald-200',
              item.kind === 'error' && 'border-danger/30 bg-[#241016] text-rose-200',
              item.kind === 'info' && 'border-brand/30 bg-[#0b1c26] text-cyan-100',
            )}
          >
            <span className="mt-0.5 text-xs">
              {item.kind === 'success' ? '✓' : item.kind === 'error' ? '!' : 'i'}
            </span>
            <span className="leading-5">{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const push = useContext(ToastContext)
  return useMemo(
    () => ({
      success: (m: string) => push('success', m),
      error: (m: string) => push('error', m),
      info: (m: string) => push('info', m),
    }),
    [push],
  )
}
