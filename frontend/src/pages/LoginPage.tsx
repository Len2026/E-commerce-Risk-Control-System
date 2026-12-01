import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Button } from '../components/ui/Button'
import { IconShield } from '../components/ui/Icons'
import { ROLE_HOME } from '../lib/constants'
import { errorMessage } from '../lib/format'

const DEMO_ACCOUNTS = [
  { username: 'reviewer', password: 'reviewer123', role: '风控审核员' },
  { username: 'strategist', password: 'strategist123', role: '风控策略师' },
  { username: 'admin', password: 'admin123', role: '系统管理员' },
]

export function LoginPage() {
  const { login, user, loading } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // 已登录用户直接回到角色首页
  useEffect(() => {
    if (!loading && user) navigate(ROLE_HOME[user.role], { replace: true })
  }, [user, loading, navigate])

  const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setUsername(account.username)
    setPassword(account.password)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('请输入账号与密码')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const me = await login(username.trim(), password)
      navigate(ROLE_HOME[me.role] ?? '/dashboard', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen bg-ink-950">
      {/* 背景装饰：纯 CSS 网格、光晕与雷达扫描，无外部图片 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-1/4 h-[520px] w-[520px] rounded-full bg-brand/10 blur-[120px]" />
        <div className="absolute -right-32 -top-24 h-[420px] w-[420px] rounded-full bg-blue-500/10 blur-[110px]" />
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.12) 1px, transparent 1px)',
            backgroundSize: '46px 46px',
            maskImage: 'radial-gradient(ellipse at 35% 40%, black 20%, transparent 70%)',
          }}
        />
        {/* 雷达：同心圆 + 网格 + 旋转扫描扇形，暗示实时侦测 */}
        <div className="absolute left-[4%] top-1/2 hidden h-[480px] w-[480px] -translate-y-1/2 opacity-70 lg:block xl:left-[7%]">
          {/* 雷达网格：极细经纬线，边缘渐隐 */}
          <div
            className="absolute inset-6 rounded-full opacity-50"
            style={{
              backgroundImage:
                'linear-gradient(rgba(34,211,238,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.1) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
              maskImage: 'radial-gradient(circle at center, black 18%, transparent 72%)',
            }}
          />
          <div className="absolute inset-0 rounded-full border border-brand/[0.12]" />
          <div className="absolute inset-12 rounded-full border border-brand/[0.1]" />
          <div className="absolute inset-24 rounded-full border border-brand/[0.08]" />
          <div className="absolute inset-36 rounded-full border border-dashed border-brand/[0.12]" />
          {/* 细扫描楔形：径向遮罩只保留环带，避免大面积色块压住文案 */}
          <div
            className="absolute inset-0 animate-scan rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(34,211,238,0) 0deg, rgba(34,211,238,0.16) 26deg, rgba(34,211,238,0.03) 60deg, rgba(34,211,238,0) 64deg)',
              maskImage:
                'radial-gradient(circle at center, transparent 10%, black 36%, black 88%, transparent 100%)',
            }}
          />
          <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand shadow-glow" />
        </div>
      </div>

      <div className="relative z-10 grid w-full lg:grid-cols-[1.15fr_1fr]">
        {/* 左侧品牌叙事 */}
        <section className="hidden flex-col justify-between px-14 py-12 lg:flex xl:px-20">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand/25 to-blue-500/15 text-brand ring-1 ring-brand/30">
              <IconShield className="h-6 w-6" />
            </div>
            <div>
              <div className="text-base font-semibold tracking-wide text-slate-100">RiskSentinel</div>
              <div className="text-[11px] tracking-[0.22em] text-slate-500">电商实时风险控制平台</div>
            </div>
          </div>

          <div className="max-w-xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.06] px-3 py-1 text-[11px] text-brand">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
              实时决策 · 毫秒级拦截
            </p>
            <h1 className="text-[40px] font-semibold leading-[1.22] tracking-tight text-slate-50">
              把每一次交易风险
              <br />
              拦在发生之前
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
              覆盖登录、领券、下单、支付、售后五类业务事件，实时计算行为特征，
              通过规则引擎与名单库完成 Pass / Review / Reject 决策闭环。
            </p>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
              {[
                { value: '5', label: '业务事件类型' },
                { value: 'ms', label: '实时决策延迟' },
                { value: '24h', label: '滑动窗口特征' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-white/[0.03] px-3 py-3">
                  <div className="num text-xl font-semibold text-slate-100">{item.value}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6 text-[11px] text-slate-600">
            <span>特征引擎</span>
            <span className="h-3 w-px bg-line" />
            <span>规则决策</span>
            <span className="h-3 w-px bg-line" />
            <span>案件闭环</span>
            <span className="h-3 w-px bg-line" />
            <span>审计留痕</span>
          </div>
        </section>

        {/* 右侧登录表单 */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="glass-card animate-fade-up w-full max-w-[400px] p-6 sm:p-7">
            <div className="mb-7 flex items-center gap-2.5 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand ring-1 ring-brand/30">
                <IconShield className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-100">RiskSentinel</div>
                <div className="text-[10px] tracking-[0.18em] text-slate-500">实时风控中枢</div>
              </div>
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-slate-50">登录控制台</h2>
            <p className="mt-1.5 text-xs text-slate-400">使用风控平台账号登录，系统将按角色授予访问权限。</p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label className="label" htmlFor="username">
                  账号
                </label>
                <input
                  id="username"
                  className="input h-10"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入账号"
                  autoComplete="username"
                  disabled={submitting}
                />
              </div>
              <div>
                <label className="label" htmlFor="password">
                  密码
                </label>
                <input
                  id="password"
                  type="password"
                  className="input h-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  autoComplete="current-password"
                  disabled={submitting}
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs leading-5 text-rose-300">
                  <span className="mt-0.5">!</span>
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" variant="primary" size="md" loading={submitting} className="h-10 w-full">
                {submitting ? '正在登录…' : '登录'}
              </Button>
            </form>

            <div className="mt-7 rounded-xl border border-line bg-ink-900/60 p-3.5">
              <div className="mb-2 text-[11px] font-medium tracking-wide text-slate-500">演示账号（点击填充）</div>
              <div className="space-y-1.5">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.username}
                    type="button"
                    onClick={() => fillDemo(account)}
                    className="group flex w-full cursor-pointer items-center justify-between rounded-lg border border-transparent px-2.5 py-2 text-left transition hover:border-brand/30 hover:bg-brand/[0.06]"
                  >
                    <span className="font-mono text-xs text-slate-300 group-hover:text-slate-100">
                      {account.username} <span className="text-slate-600">/</span> {account.password}
                    </span>
                    <span className="text-[10px] text-slate-500 group-hover:text-brand">{account.role}</span>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-[10px] text-slate-600">
              © {new Date().getFullYear()} RiskSentinel · 电商实时风险控制系统
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
