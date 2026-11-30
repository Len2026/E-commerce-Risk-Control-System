import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthProvider'
import { PageLoader } from '../ui/States'
import type { Role } from '../../api/types'

/** 未登录拦截：恢复会话期间展示加载态，未认证跳转登录页 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

/** 角色守卫：越权直达时展示无权限提示，而非静默跳转 */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <ForbiddenScene />
  return <>{children}</>
}

function ForbiddenScene() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-2xl text-danger">
        🔒
      </div>
      <div>
        <h2 className="text-lg font-semibold text-slate-100">无权限访问该页面</h2>
        <p className="mt-1 text-sm text-slate-500">当前角色不具备该功能权限，请联系系统管理员。</p>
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
