import { useEffect, useState, type ComponentType, type SVGProps } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthProvider'
import { roleLabel } from '../../lib/format'
import { cn } from '../../lib/utils'
import type { Role } from '../../api/types'
import {
  IconAudit,
  IconCases,
  IconDashboard,
  IconLogout,
  IconMenu,
  IconPolicy,
  IconShield,
  IconSimulator,
} from '../ui/Icons'

interface NavItem {
  to: string
  label: string
  caption: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  roles: Role[]
}

// 导航可见性严格按角色控制
const NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    label: '态势大盘',
    caption: '实时监控与拦截趋势',
    icon: IconDashboard,
    roles: ['reviewer', 'strategist', 'admin'],
  },
  {
    to: '/cases',
    label: '审核工作台',
    caption: '案件研判与处置',
    icon: IconCases,
    roles: ['reviewer', 'admin'],
  },
  {
    to: '/policies',
    label: '策略与规则',
    caption: '规则引擎与名单库',
    icon: IconPolicy,
    roles: ['strategist', 'admin'],
  },
  {
    to: '/simulator',
    label: '仿真测试',
    caption: '事件回溯与规则验证',
    icon: IconSimulator,
    roles: ['reviewer', 'strategist', 'admin'],
  },
  {
    to: '/audit',
    label: '审计日志',
    caption: '关键操作留痕',
    icon: IconAudit,
    roles: ['admin'],
  },
]

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: '运营态势大盘', subtitle: '近 24 小时实时风险概览与事件流' },
  '/cases': { title: '审核工作台', subtitle: '高风险案件研判、画像图谱与联动处置' },
  '/policies': { title: '策略与规则', subtitle: '规则条件树配置与多维名单库管理' },
  '/simulator': { title: '事件仿真测试', subtitle: '单步回溯特征、规则命中链路与决策结果' },
  '/audit': { title: '审计日志', subtitle: '规则、名单、案件处置的不可变操作留痕' },
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [mobileOpen, setMobileOpen] = useState(false)

  // 路由切换后自动收起移动端侧栏
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  if (!user) return null

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role))
  const page = PAGE_TITLES[location.pathname] ?? { title: '风险控制台', subtitle: '' }
  const initial = (user.display_name || user.username || 'U').slice(0, 1).toUpperCase()

  const handleLogout = () => {
    logout()
    // 清除上一位用户的数据缓存，避免角色切换后读到旧数据
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* 移动端遮罩 */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[232px] shrink-0 flex-col border-r border-line bg-gradient-to-b from-ink-950/95 via-ink-950/90 to-ink-900/95 backdrop-blur-xl transition-transform lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-4">
          {/* 品牌标识：外圈缓慢旋转的扫描环，体现实时监测语义 */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand/20 to-blue-500/10 ring-1 ring-brand/25">
            <span className="pointer-events-none absolute inset-[-3px] animate-scan rounded-[14px] bg-[conic-gradient(from_0deg,rgba(34,211,238,0.45),transparent_42%)] opacity-70" />
            <IconShield className="relative h-5 w-5 text-brand" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold tracking-wide text-slate-100">RiskSentinel</div>
            <div className="truncate text-[10px] uppercase tracking-[0.18em] text-slate-500">实时风控中枢</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-lg border px-3 py-2.5 transition duration-200',
                    isActive
                      ? 'border-brand/25 bg-gradient-to-r from-brand/[0.14] via-brand/[0.06] to-transparent text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                      : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 rounded-full bg-gradient-to-b from-brand/0 via-brand to-brand/0 transition-opacity',
                        isActive ? 'opacity-100 shadow-[0_0_12px_rgba(34,211,238,0.65)]' : 'opacity-0',
                      )}
                    />
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0',
                        isActive ? 'text-brand' : 'text-slate-500 group-hover:text-slate-300',
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium">{item.label}</span>
                      <span className="block truncate text-[10px] text-slate-600">{item.caption}</span>
                    </span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-line px-4 py-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ok" />
            决策引擎运行中
          </div>
          <div className="mt-1 text-[10px] text-slate-600">Demo v1.0 · 实时链路</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-ink-900/55 px-4 backdrop-blur-xl sm:px-6">
          {/* 底部青蓝渐变线，弱化纯平分隔感 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand/30 to-transparent" />
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-line p-2 text-slate-400 transition hover:text-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="打开导航"
            >
              <IconMenu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[16px] font-semibold tracking-tight text-slate-100">{page.title}</h1>
              <p className="truncate text-[11px] text-slate-500">{page.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* 实时链路状态点 */}
            <div
              className="hidden items-center gap-2 rounded-full border border-brand/20 bg-brand/[0.06] px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-brand/90 md:flex"
              title="实时链路在线"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-brand/60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-brand" />
              </span>
              Live
            </div>
            <div
              className="hidden items-center gap-2 rounded-full border border-line bg-ink-800/60 px-3 py-1.5 text-[11px] text-slate-400 sm:flex"
              title="当前角色"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              {roleLabel(user.role)}
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand/30 to-blue-500/20 text-xs font-semibold text-cyan-100 ring-1 ring-brand/30">
                {initial}
              </div>
              <div className="hidden leading-tight sm:block">
                <div className="text-xs font-medium text-slate-200">{user.display_name}</div>
                <div className="text-[10px] text-slate-500">@{user.username}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-risk-high/40 hover:text-rose-300"
              title="退出登录"
              aria-label="退出登录"
            >
              <IconLogout className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">退出</span>
            </button>
          </div>
        </header>

        <main className="dot-grid relative flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5">
          {/* key 随路由变化，触发页面级 fade-up 入场 */}
          <div key={location.pathname} className="mx-auto max-w-[1600px] animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
