import type { RiskEventView } from '../../api/types'
import type { StreamStatus } from '../../hooks/useDashboardStream'
import { decisionMeta, fmtTime, riskMeta, sceneLabel, shortId } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { EmptyState } from '../ui/States'
import { cn } from '../../lib/utils'

const STATUS_META: Record<StreamStatus, { label: string; tone: 'green' | 'orange' | 'slate'; pulse: boolean }> = {
  open: { label: 'SSE 已连接', tone: 'green', pulse: true },
  connecting: { label: '连接中', tone: 'orange', pulse: true },
  reconnecting: { label: '重连中', tone: 'orange', pulse: true },
  closed: { label: '未连接', tone: 'slate', pulse: false },
}

/** 实时事件滚屏列表：新事件置顶，按决策着色并带脉冲动画 */
export function LiveFeed({
  events,
  status,
  newIds,
}: {
  events: RiskEventView[]
  status: StreamStatus
  newIds: Set<string>
}) {
  const meta = STATUS_META[status]

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          {/* 实时脉冲状态点 */}
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inset-0 animate-ping rounded-full bg-brand/60" />
            <span className="relative h-2 w-2 rounded-full bg-brand shadow-glow" />
          </span>
          <div className="leading-tight">
            <h3 className="text-[13px] font-semibold tracking-tight text-slate-200">实时事件流</h3>
            <p className="num text-[10px] tracking-wide text-slate-600">最近 {events.length} 条</p>
          </div>
        </div>
        <Badge tone={meta.tone} dot>
          <span className={cn(meta.pulse && 'animate-pulse')}>{meta.label}</span>
        </Badge>
      </div>

      {events.length === 0 ? (
        <EmptyState
          className="flex-1"
          title="等待实时事件"
          hint="事件接入或仿真产生后，将在此处实时滚屏展示"
        />
      ) : (
        <div className="h-[366px] overflow-y-auto">
          <ul className="divide-y divide-white/[0.04]">
            {events.map((event, index) => {
              const decision = decisionMeta(event.decision)
              const risk = riskMeta(event.risk_level)
              const isNew = newIds.has(event.event_id)
              return (
                <li
                  key={event.event_id}
                  className={cn(
                    'group relative flex animate-stagger items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.03]',
                    isNew && 'bg-white/[0.02]',
                  )}
                  style={{
                    borderLeft: `2px solid ${decision.color}66`,
                    animationDelay: `${Math.min(index, 8) * 40}ms`,
                  }}
                >
                  <span
                    className={cn('h-1.5 w-1.5 shrink-0 rounded-full', isNew && 'animate-pulse-dot')}
                    style={{ backgroundColor: decision.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-medium text-slate-200">
                        {sceneLabel(event.event_type)}
                      </span>
                      <span className="num truncate font-mono text-[10px] text-slate-600">
                        {shortId(event.user_id, 12)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-600">
                      <span className="num" style={{ color: risk.color }}>
                        评分 {Math.round(event.score ?? 0)}
                      </span>
                      <span className="text-slate-700">·</span>
                      <span className="num">事件 {shortId(event.event_id, 8)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={decision.tone}>{decision.label}</Badge>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px]" style={{ color: risk.color }}>
                        {risk.label}
                      </span>
                      <span className="num font-mono text-[10px] text-slate-600">
                        {fmtTime(event.created_at)}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
