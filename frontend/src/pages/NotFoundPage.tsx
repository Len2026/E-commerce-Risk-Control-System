import { Link } from 'react-router-dom'

/** 404 兜底页 */
export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink-900 text-center">
      <div className="num text-5xl font-semibold text-brand">404</div>
      <div>
        <h1 className="text-lg font-semibold text-slate-100">页面不存在</h1>
        <p className="mt-1 text-sm text-slate-500">请检查访问地址，或返回态势大盘继续操作。</p>
      </div>
      <Link
        to="/dashboard"
        className="rounded-lg border border-brand/40 px-4 py-2 text-sm text-brand transition hover:bg-brand/10"
      >
        返回态势大盘
      </Link>
    </div>
  )
}
