import type { Rule } from '../../api/types'
import { fmtInt, sceneLabel, summarizeCondition } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { IconEdit, IconTrash } from '../ui/Icons'
import { Switch } from '../ui/Switch'
import { EmptyState, TableSkeleton } from '../ui/States'

interface RuleTableProps {
  rules: Rule[]
  loading: boolean
  canWrite: boolean
  pendingId: number | null
  onEdit: (rule: Rule) => void
  onDelete: (rule: Rule) => void
  onToggle: (rule: Rule, enabled: boolean) => void
}

/** 规则列表表格：编码 / 名称 / 场景 / 分值 / 优先级 / 启停 / 条件摘要 / 操作 */
export function RuleTable({
  rules,
  loading,
  canWrite,
  pendingId,
  onEdit,
  onDelete,
  onToggle,
}: RuleTableProps) {
  if (loading) {
    return (
      <div className="p-3">
        <TableSkeleton rows={6} columns={6} />
      </div>
    )
  }

  if (rules.length === 0) {
    return <EmptyState title="暂无规则" hint="点击右上角「新增规则」创建第一条风控规则" />
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-[11px]">
        <thead>
          <tr className="border-b border-line bg-white/[0.02] text-left text-[10px] uppercase tracking-wider text-slate-500">
            <th className="px-4 py-2.5 font-medium">编码</th>
            <th className="px-3 py-2.5 font-medium">名称</th>
            <th className="px-3 py-2.5 font-medium">场景</th>
            <th className="px-3 py-2.5 text-right font-medium">分值</th>
            <th className="px-3 py-2.5 text-right font-medium">优先级</th>
            <th className="px-3 py-2.5 font-medium">启停</th>
            <th className="px-3 py-2.5 font-medium">条件摘要</th>
            <th className="px-4 py-2.5 text-right font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => (
            <tr
              key={rule.id}
              className="group border-b border-white/[0.04] transition hover:bg-white/[0.025]"
            >
              <td className="px-4 py-2.5 align-middle">
                <span className="font-mono text-[11px] text-slate-300">{rule.code}</span>
              </td>
              <td className="max-w-[180px] px-3 py-2.5 align-middle">
                <span className="block truncate text-slate-200" title={rule.name}>
                  {rule.name}
                </span>
                {rule.description && (
                  <span className="mt-0.5 block truncate text-[10px] text-slate-600" title={rule.description}>
                    {rule.description}
                  </span>
                )}
              </td>
              <td className="px-3 py-2.5 align-middle">
                <Badge tone="blue">{sceneLabel(rule.scene)}</Badge>
              </td>
              <td className="num px-3 py-2.5 text-right align-middle font-medium text-slate-200">
                {fmtInt(rule.score)}
              </td>
              <td className="num px-3 py-2.5 text-right align-middle text-slate-400">
                {fmtInt(rule.priority)}
              </td>
              <td className="px-3 py-2.5 align-middle">
                <Switch
                  checked={rule.enabled}
                  disabled={!canWrite || pendingId === rule.id}
                  onChange={(checked) => onToggle(rule, checked)}
                  label={`切换 ${rule.name}`}
                />
              </td>
              <td className="max-w-[280px] px-3 py-2.5 align-middle">
                <span
                  className="block truncate font-mono text-[10px] text-slate-500"
                  title={summarizeCondition(rule.condition, 400)}
                >
                  {summarizeCondition(rule.condition)}
                </span>
              </td>
              <td className="px-4 py-2.5 align-middle">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(rule)}
                    className="rounded p-1.5 text-slate-500 transition hover:bg-brand/10 hover:text-brand disabled:opacity-30"
                    title={canWrite ? '编辑规则' : '只读角色不可编辑'}
                  >
                    <IconEdit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() => onDelete(rule)}
                    className="rounded p-1.5 text-slate-500 transition hover:bg-danger/10 hover:text-rose-300 disabled:opacity-30"
                    title={canWrite ? '删除规则' : '只读角色不可删除'}
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
