import { Fragment, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import { Badge } from '../components/ui/Badge'
import { IconChevron } from '../components/ui/Icons'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/States'
import { fmtDateTime, prettyJson } from '../lib/format'
import { cn } from '../lib/utils'

const PAGE_SIZE = 15

const ACTION_SUGGESTIONS = [
  'login',
  'rule_create',
  'rule_update',
  'rule_delete',
  'rule_toggle',
  'list_create',
  'list_update',
  'list_delete',
  'list_import',
  'case_dispose',
  'case_status',
]

/** 审计日志（仅 admin）：actor / action 筛选 + 分页 + 展开查看前后值 */
export function AuditPage() {
  const [actor, setActor] = useState('')
  const [action, setAction] = useState('')
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const query = useQuery({
    queryKey: ['audit', { actor, action, page }],
    queryFn: () =>
      api.audit({
        actor: actor.trim() || undefined,
        action: action.trim() || undefined,
        page,
        page_size: PAGE_SIZE,
      }),
  })

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-[13px] font-semibold text-slate-200">操作审计</h2>
          <p className="mt-0.5 text-[10px] text-slate-500">日志不可修改与删除，记录规则、名单、案件与登录行为</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <input
            className="input w-auto min-w-[150px]"
            placeholder="操作人 actor"
            value={actor}
            onChange={(e) => {
              setActor(e.target.value)
              setPage(1)
            }}
          />
          <input
            className="input w-auto min-w-[150px]"
            placeholder="动作 action，如 rule_update"
            list="audit-actions"
            value={action}
            onChange={(e) => {
              setAction(e.target.value)
              setPage(1)
            }}
          />
          <datalist id="audit-actions">
            {ACTION_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>
      </div>

      {query.isLoading ? (
        <div className="p-3">
          <TableSkeleton rows={8} columns={5} />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="暂无审计记录" hint="调整筛选条件，或等待系统产生新的操作日志" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-line bg-white/[0.02] text-left text-[10px] uppercase tracking-wider text-slate-500">
                <th className="w-14 px-4 py-2.5 font-medium">ID</th>
                <th className="px-3 py-2.5 font-medium">操作人</th>
                <th className="px-3 py-2.5 font-medium">动作</th>
                <th className="px-3 py-2.5 font-medium">目标</th>
                <th className="px-3 py-2.5 font-medium">时间</th>
                <th className="w-10 px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const expanded = expandedId === item.id
                return (
                  <Fragment key={item.id}>
                    <tr
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                      className="cursor-pointer border-b border-white/[0.04] transition hover:bg-white/[0.025]"
                    >
                      <td className="num px-4 py-2.5 text-slate-600">#{item.id}</td>
                      <td className="px-3 py-2.5 text-slate-300">{item.actor}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone="cyan">{item.action}</Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="text-slate-400">{item.target_type}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-slate-600">
                          {item.target_id}
                        </span>
                      </td>
                      <td className="num px-3 py-2.5 text-slate-500">{fmtDateTime(item.created_at)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <IconChevron
                          className={cn(
                            'inline h-3.5 w-3.5 text-slate-600 transition',
                            expanded && 'rotate-90 text-brand',
                          )}
                        />
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="border-b border-white/[0.04] bg-ink-950/40">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            <JsonBlock title="变更前 before" value={item.before} />
                            <JsonBlock title="变更后 after" value={item.after} />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-line px-4 py-3">
        <span className="text-[10px] text-slate-600">审计日志不可篡改，仅管理员可查看</span>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>
    </div>
  )
}

function JsonBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-600">{title}</div>
      <pre className="max-h-56 overflow-auto rounded-lg border border-line bg-ink-950/70 p-3 font-mono text-[10px] leading-5 text-slate-400">
        {prettyJson(value)}
      </pre>
    </div>
  )
}
