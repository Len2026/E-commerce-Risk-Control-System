import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { Rule } from '../api/types'
import { useAuth } from '../auth/AuthProvider'
import { RuleEditorDrawer } from '../components/policies/RuleEditorDrawer'
import { RuleTable } from '../components/policies/RuleTable'
import { ListPanel } from '../components/policies/ListPanel'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/Modal'
import { IconPlus } from '../components/ui/Icons'
import { ErrorState } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { SCENE_OPTIONS } from '../lib/constants'
import { errorMessage } from '../lib/format'
import { cn } from '../lib/utils'

type TabKey = 'rules' | 'lists'

/** 策略配置：规则 Tab + 名单库 Tab；reviewer 只读 */
export function PoliciesPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<TabKey>('rules')
  const [scene, setScene] = useState('')
  const [keyword, setKeyword] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<Rule | null>(null)
  const [deletingRule, setDeletingRule] = useState<Rule | null>(null)
  const [pendingId, setPendingId] = useState<number | null>(null)
  const toast = useToast()
  const queryClient = useQueryClient()

  const canWrite = user?.role === 'strategist' || user?.role === 'admin'

  const rulesQuery = useQuery({
    queryKey: ['rules', scene],
    queryFn: () => api.rules({ scene: scene || undefined }),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ rule, enabled }: { rule: Rule; enabled: boolean }) => api.toggleRule(rule.id, enabled),
    onMutate: ({ rule }) => setPendingId(rule.id),
    onSuccess: (_, variables) => {
      toast.success(`规则 ${variables.rule.code} 已${variables.enabled ? '启用' : '停用'}`)
      queryClient.invalidateQueries({ queryKey: ['rules'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => setPendingId(null),
  })

  const deleteMutation = useMutation({
    mutationFn: (rule: Rule) => api.deleteRule(rule.id),
    onSuccess: () => {
      toast.success('规则已删除')
      setDeletingRule(null)
      queryClient.invalidateQueries({ queryKey: ['rules'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const rules = useMemo(() => {
    const list = rulesQuery.data?.items ?? []
    const q = keyword.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (rule) => rule.code.toLowerCase().includes(q) || rule.name.toLowerCase().includes(q),
    )
  }, [rulesQuery.data, keyword])

  const openCreate = () => {
    setEditingRule(null)
    setEditorOpen(true)
  }

  const openEdit = (rule: Rule) => {
    if (!canWrite) {
      toast.error('当前角色为只读，无法编辑规则')
      return
    }
    setEditingRule(rule)
    setEditorOpen(true)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-ink-950/50 p-0.5">
          {[
            { key: 'rules' as TabKey, label: '规则配置' },
            { key: 'lists' as TabKey, label: '名单库' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'rounded-md px-4 py-1.5 text-[12px] font-medium transition',
                tab === item.key
                  ? 'bg-brand/12 text-brand shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]'
                  : 'text-slate-500 hover:text-slate-300',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="text-[10px] text-slate-500">
          {canWrite ? '策略师 / 管理员可编辑，变更实时生效并写入审计' : '当前角色为只读，写操作已禁用'}
        </div>
      </div>

      {tab === 'rules' ? (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <div>
              <h2 className="text-[13px] font-semibold text-slate-200">规则列表</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">条件树按 AND / OR 求值，分值累加后仲裁</p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <select className="input w-auto min-w-[120px]" value={scene} onChange={(e) => setScene(e.target.value)}>
                {SCENE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <input
                className="input w-auto min-w-[170px] sm:max-w-[220px]"
                placeholder="搜索编码 / 名称"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <Button
                variant="primary"
                size="sm"
                icon={<IconPlus className="h-3.5 w-3.5" />}
                disabled={!canWrite}
                onClick={openCreate}
                title={canWrite ? '新增规则' : '只读角色不可操作'}
              >
                新增规则
              </Button>
            </div>
          </div>

          {rulesQuery.isError ? (
            <ErrorState error={rulesQuery.error} onRetry={() => rulesQuery.refetch()} />
          ) : (
            <RuleTable
              rules={rules}
              loading={rulesQuery.isLoading}
              canWrite={canWrite}
              pendingId={pendingId}
              onEdit={openEdit}
              onDelete={(rule) => {
                if (!canWrite) {
                  toast.error('当前角色为只读，无法删除规则')
                  return
                }
                setDeletingRule(rule)
              }}
              onToggle={(rule, enabled) => {
                if (!canWrite) {
                  toast.error('当前角色为只读，无法启停规则')
                  return
                }
                toggleMutation.mutate({ rule, enabled })
              }}
            />
          )}

          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10px] text-slate-600">
            <span>共 {rules.length} 条规则</span>
            <span>停用规则不参与决策计分</span>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <ListPanel canWrite={canWrite} />
        </div>
      )}

      <RuleEditorDrawer
        open={editorOpen}
        rule={editingRule}
        canWrite={canWrite}
        onClose={() => setEditorOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingRule)}
        title="确认删除规则？"
        description="删除后规则立即失效且不可恢复，操作会写入审计日志。"
        confirmText="确认删除"
        danger
        loading={deleteMutation.isPending}
        onCancel={() => setDeletingRule(null)}
        onConfirm={() => deletingRule && deleteMutation.mutate(deletingRule)}
      >
        {deletingRule && (
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">规则编码</span>
              <span className="font-mono text-slate-300">{deletingRule.code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">规则名称</span>
              <span className="text-slate-300">{deletingRule.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">风险分值</span>
              <span className="num text-slate-300">{deletingRule.score}</span>
            </div>
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}
