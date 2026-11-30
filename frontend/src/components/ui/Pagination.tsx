import { cn } from '../../lib/utils'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
  className?: string
}

/** 紧凑分页器：上一页 / 页码 / 下一页，显示总数 */
export function Pagination({ page, pageSize, total, onChange, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
  const current = Math.min(Math.max(1, page), totalPages)
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - current) <= 1,
  )

  return (
    <div className={cn('flex items-center justify-between gap-3 text-xs text-slate-500', className)}>
      <span className="num">
        共 <span className="text-slate-300">{total.toLocaleString('zh-CN')}</span> 条
      </span>
      <div className="flex items-center gap-1">
        <PageBtn disabled={current <= 1} onClick={() => onChange(current - 1)}>
          上一页
        </PageBtn>
        {pages.map((p, index) => (
          <span key={p} className="flex items-center gap-1">
            {index > 0 && p - pages[index - 1] > 1 && <span className="px-1 text-slate-600">…</span>}
            <button
              type="button"
              onClick={() => onChange(p)}
              className={cn(
                'num h-7 min-w-[28px] rounded-md border px-1.5 transition',
                p === current
                  ? 'border-brand/40 bg-brand/10 text-brand'
                  : 'border-line text-slate-400 hover:border-slate-600 hover:text-slate-200',
              )}
            >
              {p}
            </button>
          </span>
        ))}
        <PageBtn disabled={current >= totalPages} onClick={() => onChange(current + 1)}>
          下一页
        </PageBtn>
      </div>
    </div>
  )
}

function PageBtn({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-7 rounded-md border border-line px-2 text-slate-400 transition hover:border-slate-600 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  )
}
