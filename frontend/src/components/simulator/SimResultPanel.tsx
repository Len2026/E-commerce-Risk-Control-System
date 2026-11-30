import type { SimResult, SimRuleTrace } from '../../api/types'
import { decisionMeta, errorMessage, riskMeta, sceneLabel, summarizeCondition } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { FeatureSnapshot } from '../cases/FeatureSnapshot'
import { EmptyState, Skeleton } from '../ui/States'
import { cn } from '../../lib/utils'

interface SimResultPanelProps {
  result: SimResult | null
  running: boolean
  error: unknown
}

/** 仿真结果：特征快照 → 规则命中链路 → 决策结论 三段式 */
export function SimResultPanel({ result, running, error }: SimResultPanelProps) {
  if (running && !result) {
    return (
      <div className="space-y-3">
        <div className="card p-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-3 h-40 w-full" />
        </div>
        <div className="card p-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-3 h-40 w-full" />
        </div>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="card flex min-h-[420px] items-center justify-center">
        <EmptyState
          title="等待执行仿真"
          hint="选择模板或手动构造事件后点击「执行仿真」，将依次展示特征快照、规则命中链路与最终决策。"
        />
      </div>
    )
  }

  const risk = riskMeta(result.risk_level)
  const decision = decisionMeta(result.decision)
  const matched = result.rule_trace?.filter((item) => item.matched) ?? []
  const score = Math.max(0, Math.min(100, Math.round(result.score ?? 0)))
  const listHitText =
    result.list_hit === null || result.list_hit === undefined
      ? ''
      : typeof result.list_hit === 'string'
        ? result.list_hit
        : JSON.stringify(result.list_hit)

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] text-rose-300">
          本次执行失败：{errorMessage(error)}。下方为上一次成功结果。
        </div>
      ) : null}

      {/* ① 特征快照 */}
      <section className="card p-4">
        <SectionTitle index="1" title="特征快照" hint={`${Object.keys(result.features ?? {}).length} 项实时特征`} />
        <FeatureSnapshot features={result.features} maxHeight={260} />
      </section>

      {/* ② 规则命中链路 */}
      <section className="card p-4">
        <SectionTitle
          index="2"
          title="规则命中链路"
          hint={`命中 ${matched.length} / ${result.rule_trace?.length ?? 0} 条`}
        />
        {(result.rule_trace?.length ?? 0) === 0 ? (
          <EmptyState title="没有可评估的规则" hint="请先在策略配置中创建并启用规则" />
        ) : (
          <ul className="space-y-2">
            {result.rule_trace.map((trace, index) => (
              <RuleTraceRow key={`${trace.code}-${index}`} trace={trace} />
            ))}
          </ul>
        )}
      </section>

      {/* ③ 决策结论 */}
      <section className="card p-4">
        <SectionTitle index="3" title="决策结论" hint={`耗时 ${result.duration_ms ?? 0} ms`} />
        <div
          className="rounded-xl border px-4 py-4"
          style={{ borderColor: `${decision.color}55`, backgroundColor: `${decision.color}0d` }}
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">综合风险评分</div>
              <div className="num mt-1 text-[42px] font-semibold leading-none" style={{ color: decision.color }}>
                {score}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge tone={decision.tone} className="px-3 py-1 text-xs">
                {decision.label}
              </Badge>
              <Badge tone={risk.tone}>{risk.label}</Badge>
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${score}%`,
                background: `linear-gradient(90deg, ${decision.color}99, ${decision.color})`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
            <span className="num">执行耗时 {result.duration_ms ?? 0} ms</span>
            <span>仲裁阈值：0-59 Pass / 60-79 Review / 80-100 Reject</span>
            {listHitText && (
              <span className="break-all text-amber-300">名单命中：{listHitText}</span>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

function SectionTitle({ index, title, hint }: { index: string; title: string; hint: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-brand/35 bg-brand/10 text-[10px] font-semibold text-brand">
          {index}
        </span>
        <h3 className="text-[13px] font-semibold text-slate-200">{title}</h3>
      </div>
      <span className="text-[10px] text-slate-600">{hint}</span>
    </div>
  )
}

function RuleTraceRow({ trace }: { trace: SimRuleTrace }) {
  return (
    <li
      className={cn(
        'rounded-lg border px-3 py-2.5',
        trace.matched ? 'border-danger/25 bg-danger/[0.05]' : 'border-line bg-white/[0.015]',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge tone={trace.matched ? 'red' : 'slate'}>{trace.matched ? '命中' : '未命中'}</Badge>
          <span className="text-[12px] text-slate-200">{trace.name}</span>
          <span className="font-mono text-[9px] text-slate-600">{trace.code}</span>
          <span className="text-[10px] text-slate-500">· {sceneLabel(trace.scene)}</span>
        </div>
        <span
          className={cn(
            'num shrink-0 rounded border px-1.5 py-0.5 text-[10px]',
            trace.matched
              ? 'border-danger/25 bg-danger/10 text-rose-300'
              : 'border-line bg-white/[0.03] text-slate-600',
          )}
        >
          {trace.matched ? '+' : ''}
          {trace.score ?? 0}
        </span>
      </div>
      <div className="mt-1.5 grid gap-1 text-[10px] leading-4">
        <div className="text-slate-500">
          <span className="text-slate-600">条件：</span>
          <span className="font-mono text-slate-400">{summarizeCondition(trace.condition, 200)}</span>
        </div>
        <div className={trace.matched ? 'text-rose-200/80' : 'text-slate-600'}>
          <span className="text-slate-600">原因：</span>
          {trace.reason || '—'}
        </div>
      </div>
    </li>
  )
}
