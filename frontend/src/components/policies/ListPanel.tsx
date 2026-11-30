import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api'
import type { ListEntry } from '../../api/types'
import { DIMENSIONS, LIST_TYPES } from '../../lib/constants'
import { dimensionLabel, errorMessage, fmtDateTime, listTypeMeta } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/Modal'
import { IconEdit, IconPlus, IconTrash, IconUpload } from '../ui/Icons'
import { Pagination } from '../ui/Pagination'
import { EmptyState, ErrorState, TableSkeleton } from '../ui/States'
import { useToast } from '../ui/Toast'
import { ImportModal } from './ImportModal'
import { ListEntryModal } from './ListEntryModal'

const PAGE_SIZE = 10

/** 名单库 Tab：五维 × 三类筛选、增删改与批量导入 */
export function ListPanel({ canWrite }: { canWrite: boolean }) {
  const [dimension, setDimension] = useState('')
  const [listType, setListType] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<ListEntry | null>(null)
  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [deleting, setDeleting] = useState<ListEntry | null>(null)
  const toast = useToast()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['lists', { dimension, listType, keyword, page }],
    queryFn: () =>
      api.lists({
        dimension: dimension || undefined,
        list_type: listType || undefined,
        keyword: keyword.trim() || undefined,
        page,
        page_size: PAGE_SIZE,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (entry: ListEntry) => api.deleteList(entry.id),
    onSuccess: () => {
      toast.success('名单已删除')
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ['lists'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  const resetPage = () => setPage(1)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <select
          className="input w-auto min-w-[110px]"
          value={dimension}
          onChange={(e) => {
            setDimension(e.target.value)
            resetPage()
          }}
        >
          <option value="">全部维度</option>
          {DIMENSIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <select
          className="input w-auto min-w-[110px]"
          value={listType}
          onChange={(e) => {
            setListType(e.target.value)
            resetPage()
          }}
        >
          <option value="">全部类型</option>
          {LIST_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <input
          className="input w-auto min-w-[180px] flex-1 sm:max-w-[240px]"
          placeholder="按名单值搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            resetPage()
          }}
        />
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<IconUpload className="h-3.5 w-3.5" />}
            disabled={!canWrite}
            onClick={() => setImportOpen(true)}
            title={canWrite ? '批量导入' : '只读角色不可操作'}
          >
            批量导入
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<IconPlus className="h-3.5 w-3.5" />}
            disabled={!canWrite}
            onClick={() => {
              setEditing(null)
              setEntryModalOpen(true)
            }}
            title={canWrite ? '新增名单' : '只读角色不可操作'}
          >
            新增名单
          </Button>
        </div>
      </div>

      {query.isLoading ? (
        <div className="p-3">
          <TableSkeleton rows={7} columns={6} />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="暂无名单数据" hint="调整维度、类型或关键词后重试，或新增 / 批量导入名单" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-line bg-white/[0.02] text-left text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5 font-medium">维度</th>
                <th className="px-3 py-2.5 font-medium">名单值</th>
                <th className="px-3 py-2.5 font-medium">类型</th>
                <th className="px-3 py-2.5 font-medium">原因</th>
                <th className="px-3 py-2.5 font-medium">过期时间</th>
                <th className="px-3 py-2.5 font-medium">创建时间</th>
                <th className="px-4 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((entry) => {
                const typeMeta = listTypeMeta(entry.list_type)
                return (
                  <tr key={entry.id} className="border-b border-white/[0.04] transition hover:bg-white/[0.025]">
                    <td className="px-4 py-2.5 text-slate-400">{dimensionLabel(entry.dimension)}</td>
                    <td className="max-w-[240px] px-3 py-2.5">
                      <span className="block truncate font-mono text-slate-200" title={entry.value}>
                        {entry.value}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={typeMeta.tone}>{typeMeta.label}</Badge>
                    </td>
                    <td className="max-w-[240px] px-3 py-2.5">
                      <span className="block truncate text-slate-500" title={entry.reason}>
                        {entry.reason || '—'}
                      </span>
                    </td>
                    <td className="num px-3 py-2.5 text-slate-500">
                      {entry.expire_at ? fmtDateTime(entry.expire_at) : '长期'}
                    </td>
                    <td className="num px-3 py-2.5 text-slate-600">{fmtDateTime(entry.created_at)}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="rounded p-1.5 text-slate-500 transition hover:bg-brand/10 hover:text-brand disabled:opacity-30"
                          disabled={!canWrite}
                          onClick={() => {
                            setEditing(entry)
                            setEntryModalOpen(true)
                          }}
                          title={canWrite ? '编辑' : '只读角色不可编辑'}
                        >
                          <IconEdit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className="rounded p-1.5 text-slate-500 transition hover:bg-danger/10 hover:text-rose-300 disabled:opacity-30"
                          disabled={!canWrite}
                          onClick={() => setDeleting(entry)}
                          title={canWrite ? '删除' : '只读角色不可删除'}
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-line px-4 py-3">
        <span className="text-[10px] text-slate-600">名单按「维度 + 值 + 类型」唯一</span>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      <ListEntryModal
        open={entryModalOpen}
        entry={editing}
        canWrite={canWrite}
        onClose={() => setEntryModalOpen(false)}
      />
      <ImportModal open={importOpen} canWrite={canWrite} onClose={() => setImportOpen(false)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="确认删除该名单？"
        description="删除后该值将不再参与名单过滤，操作会写入审计日志。"
        confirmText="确认删除"
        danger
        loading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
      >
        {deleting && (
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">维度</span>
              <span className="text-slate-300">{dimensionLabel(deleting.dimension)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">名单值</span>
              <span className="font-mono text-slate-300">{deleting.value}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">类型</span>
              <span className="text-slate-300">{listTypeMeta(deleting.list_type).label}</span>
            </div>
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}
