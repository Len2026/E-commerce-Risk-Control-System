import { useQuery } from '@tanstack/react-query'
import { api } from '../../api'
import { fmtDateTime, riskMeta, sceneLabel, shortId, statusMeta } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { EmptyState, ErrorState, Skeleton } from '../ui/States'
import { DispositionPanel } from './DispositionPanel'
import { FeatureSnapshot } from './FeatureSnapshot'
import { HitList } from './HitList'
import { OrderCard, ProfileCard } from './ProfileCard'
import { RelationGraph } from './RelationGraph'

/** 右侧案件详情：头部概览 + 画像 / 订单 / 特征 / 命中 / 图谱 / 处置 */
export function CaseDetailPanel({ caseNo }: { caseNo: string | null }) {
  const detailQuery = useQuery({
    queryKey: ['case', caseNo],
    queryFn: () => api.caseDetail(caseNo as string),
    enabled: Boolean(caseNo),
  })

  if (!caseNo) {
    return (
      <div className="card flex min-h-[420px] items-center justify-center">
        <EmptyState title="请选择案件" hint="从左侧列表选择一条案件，查看用户画像、关联图谱与处置建议" />
      </div>
    )
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-3">
        <div className="card p-4">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="mt-3 h-3 w-80" />
        </div>
        <div className="grid grid-cols-1 gap-3 2xl:grid-cols-2">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="card">
        <ErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} />
      </div>
    )
  }

  const data = detailQuery.data
  const risk = riskMeta(data.case.risk_level)
  const status = statusMeta(data.case.status)

  return (
    <div className="space-y-3">
      {/* 案件头部 */}
      <div className="card relative overflow-hidden p-4">
        <div
          className="absolute inset-y-0 left-0 w-1"
          style={{ backgroundColor: risk.color }}
          aria-hidden
        />
        <div className="flex flex-wrap items-start justify-between gap-3 pl-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[13px] text-slate-200">{data.case.case_no}</span>
              <Badge tone={risk.tone}>{risk.label}</Badge>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
              <span>场景 {sceneLabel(data.case.scene)}</span>
              <span className="font-mono">用户 {shortId(data.case.user_id, 14)}</span>
              <span className="font-mono">事件 {shortId(data.case.event_id, 14)}</span>
              <span className="num">触发时间 {fmtDateTime(data.case.created_at)}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-600">风险评分</div>
            <div className="num text-3xl font-semibold leading-none" style={{ color: risk.color }}>
              {Math.round(data.case.score ?? 0)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 2xl:grid-cols-2">
        <ProfileCard profile={data.profile} />
        <OrderCard order={data.order} />
      </div>

      <div className="grid grid-cols-1 gap-3 2xl:grid-cols-2">
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-slate-200">特征快照</h3>
            <span className="text-[10px] text-slate-600">重点特征已标红</span>
          </div>
          <FeatureSnapshot features={data.features} />
        </section>

        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-slate-200">命中规则</h3>
          </div>
          <HitList hits={data.hits} />
        </section>
      </div>

      <section className="card p-4">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-slate-200">实体关联图谱</h3>
          <span className="text-[10px] text-slate-600">
            {data.graph?.nodes?.length ?? 0} 个节点 · {data.graph?.edges?.length ?? 0} 条关系
          </span>
        </div>
        <RelationGraph graph={data.graph} />
      </section>

      <DispositionPanel caseInfo={data.case} />
    </div>
  )
}
