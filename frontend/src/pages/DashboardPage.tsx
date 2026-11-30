import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import type { RiskEventView } from '../api/types'
import { KpiCards } from '../components/dashboard/KpiCards'
import { LiveFeed } from '../components/dashboard/LiveFeed'
import { RiskDonut } from '../components/dashboard/RiskDonut'
import { RuleRanking } from '../components/dashboard/RuleRanking'
import { TrendChart } from '../components/dashboard/TrendChart'
import { Button } from '../components/ui/Button'
import { IconRefresh } from '../components/ui/Icons'
import { ErrorState, Skeleton } from '../components/ui/States'
import { useDashboardStream } from '../hooks/useDashboardStream'
import { fmtTime, mergeEvents } from '../lib/format'

/** 态势大盘：KPI + 趋势 + 分布 + 排行 + SSE 实时事件流 */
export function DashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', 24],
    queryFn: () => api.dashboardSummary(24),
    refetchInterval: 5000,
    staleTime: 3000,
  })

  const [events, setEvents] = useState<RiskEventView[]>([])
  const [newIds, setNewIds] = useState<Set<string>>(new Set())
  const flashTimers = useRef<number[]>([])

  // 轮询返回的最近事件并入实时流，保证首屏有数据
  useEffect(() => {
    if (summaryQuery.data?.recent_events) {
      setEvents((prev) => mergeEvents(prev, summaryQuery.data!.recent_events))
    }
  }, [summaryQuery.data])

  // SSE 新事件：置顶插入并短暂高亮
  const handleStreamEvent = useCallback((event: RiskEventView) => {
    setEvents((prev) => mergeEvents(prev, [event]))
    setNewIds((prev) => new Set(prev).add(event.event_id))
    const timer = window.setTimeout(() => {
      setNewIds((prev) => {
        const next = new Set(prev)
        next.delete(event.event_id)
        return next
      })
    }, 2600)
    flashTimers.current.push(timer)
  }, [])

  const streamStatus = useDashboardStream(true, handleStreamEvent)

  // 卸载时清理高亮定时器，避免内存泄漏
  useEffect(() => {
    return () => {
      flashTimers.current.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  const data = summaryQuery.data
  const lastUpdated = summaryQuery.dataUpdatedAt ? fmtTime(new Date(summaryQuery.dataUpdatedAt).toISOString()) : '—'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span className="rounded-md border border-line bg-white/[0.03] px-2 py-1">统计窗口 · 近 24 小时</span>
          <span className="rounded-md border border-line bg-white/[0.03] px-2 py-1">
            自动刷新 · 5 秒
          </span>
          <span className="num">最近更新 {lastUpdated}</span>
        </div>
        <Button
          size="sm"
          variant="secondary"
          icon={<IconRefresh className="h-3.5 w-3.5" />}
          onClick={() => summaryQuery.refetch()}
        >
          刷新
        </Button>
      </div>

      {summaryQuery.isLoading && <DashboardSkeleton />}

      {summaryQuery.isError && (
        <div className="card">
          <ErrorState error={summaryQuery.error} onRetry={() => summaryQuery.refetch()} />
        </div>
      )}

      {data && (
        <>
          <KpiCards summary={data} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <section className="card xl:col-span-2">
              <div className="card-hd">
                <div>
                  <h2 className="text-[13px] font-semibold text-slate-200">拦截率趋势</h2>
                  <p className="mt-0.5 text-[10px] text-slate-500">按时间窗口聚合的累计拦截率</p>
                </div>
                <span className="rounded-md border border-brand/25 bg-brand/[0.06] px-2 py-1 text-[10px] text-brand">
                  实时计算
                </span>
              </div>
              <div className="px-3 pb-3 pt-2">
                <TrendChart trend={data.trend} />
              </div>
            </section>

            <section className="card">
              <div className="card-hd">
                <div>
                  <h2 className="text-[13px] font-semibold text-slate-200">风险等级分布</h2>
                  <p className="mt-0.5 text-[10px] text-slate-500">低 / 中 / 高风险事件占比</p>
                </div>
              </div>
              <div className="px-3 pb-3 pt-2">
                <RiskDonut distribution={data.risk_distribution} />
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="card">
              <div className="card-hd">
                <div>
                  <h2 className="text-[13px] font-semibold text-slate-200">规则命中排行</h2>
                  <p className="mt-0.5 text-[10px] text-slate-500">统计窗口内命中次数 Top 6</p>
                </div>
                <span className="num text-[10px] text-slate-600">
                  {data.rule_ranking?.length ?? 0} 条规则
                </span>
              </div>
              <div className="px-4 py-4">
                <RuleRanking items={data.rule_ranking} />
              </div>
            </section>

            <section className="card overflow-hidden">
              <LiveFeed events={events} status={streamStatus} newIds={newIds} />
            </section>
          </div>
        </>
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-7 w-32" />
            <Skeleton className="mt-3 h-2.5 w-40" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="card-hd">
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="p-4">
            <Skeleton className="h-[270px] w-full" />
          </div>
        </div>
        <div className="card">
          <div className="card-hd">
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="p-4">
            <Skeleton className="h-[250px] w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
