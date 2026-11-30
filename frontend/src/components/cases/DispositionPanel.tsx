import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api'
import type { CaseInfo } from '../../api/types'
import { DECISION_ACTIONS } from '../../lib/constants'
import { errorMessage, sceneLabel, statusMeta } from '../../lib/format'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/Toast'

type Conclusion = 'release' | 'reject_blacklist' | 'blacklist'

const CONCLUSIONS: Array<{ key: Conclusion; label: string; desc: string; tone: string }> = [
  {
    key: 'release',
    label: '放行',
    desc: '判定无风险，关闭案件并释放业务',
    tone: 'text-emerald-300 border-ok/40 bg-ok/[0.08]',
  },
  {
    key: 'reject_blacklist',
    label: '违规拦截并拉黑',
    desc: '拦截订单 / 驳回退款，同时拉黑涉事用户',
    tone: 'text-rose-300 border-danger/40 bg-danger/[0.08]',
  },
  {
    key: 'blacklist',
    label: '仅拉黑用户',
    desc: '不联动业务状态，仅将用户加入黑名单',
    tone: 'text-amber-300 border-warn/40 bg-warn/[0.08]',
  },
]

/** 根据场景推导处置动作：售后驳回退款，交易类拦截订单，其余仅拉黑 */
function buildActions(conclusion: Conclusion, scene: string): string[] {
  if (conclusion === 'release') return ['release']
  if (conclusion === 'blacklist') return ['blacklist_user']
  if (scene === 'after_sale_apply') return ['reject_refund', 'blacklist_user']
  if (scene === 'order_create' || scene === 'order_pay') return ['reject_order', 'blacklist_user']
  return ['blacklist_user']
}

export function DispositionPanel({ caseInfo }: { caseInfo: CaseInfo }) {
  const [conclusion, setConclusion] = useState<Conclusion>('release')
  const [remark, setRemark] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const toast = useToast()
  const queryClient = useQueryClient()

  const closed = ['resolved', 'archived'].includes(String(caseInfo.status).toLowerCase())
  const actions = useMemo(() => buildActions(conclusion, caseInfo.scene), [conclusion, caseInfo.scene])
  const currentStatus = statusMeta(caseInfo.status)

  const disposeMutation = useMutation({
    mutationFn: () => api.disposeCase(caseInfo.case_no, actions, remark.trim()),
    onSuccess: (result) => {
      setConfirmOpen(false)
      setRemark('')
      toast.success(`案件 ${result.case_no} 已处置，状态更新为 ${statusMeta(result.status).label}`)
      // 同时刷新列表与详情
      queryClient.invalidateQueries({ queryKey: ['cases'] })
      queryClient.invalidateQueries({ queryKey: ['case', caseInfo.case_no] })
    },
    onError: (error) => {
      toast.error(errorMessage(error))
    },
  })

  const openConfirm = () => {
    if (!remark.trim()) {
      toast.error('请填写处置原因，便于审计追溯')
      return
    }
    setConfirmOpen(true)
  }

  if (closed) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-slate-200">研判与处置</h3>
          <span className="text-[10px] text-slate-500">当前状态：{currentStatus.label}</span>
        </div>
        <div className="mt-3 rounded-lg border border-ok/25 bg-ok/[0.06] px-3 py-3 text-[11px] leading-5 text-emerald-200">
          该案件已完成处置，处置结论与原因已写入审计日志，不可重复提交。
          {caseInfo.remark && <div className="mt-1 text-emerald-300/80">处置备注：{caseInfo.remark}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-slate-200">研判与处置</h3>
        <span className="text-[10px] text-slate-500">
          {sceneLabel(caseInfo.scene)} · {currentStatus.label}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {CONCLUSIONS.map((item) => {
          const active = conclusion === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setConclusion(item.key)}
              className={cn(
                'rounded-lg border px-3 py-2.5 text-left transition',
                active ? item.tone : 'border-line bg-white/[0.02] text-slate-400 hover:border-slate-600',
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex h-3.5 w-3.5 items-center justify-center rounded-full border',
                    active ? 'border-current' : 'border-slate-600',
                  )}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </span>
                <span className="text-[12px] font-medium">{item.label}</span>
              </div>
              <p className="mt-1.5 text-[10px] leading-4 opacity-80">{item.desc}</p>
            </button>
          )
        })}
      </div>

      <div className="mt-3">
        <label className="label" htmlFor="dispose-remark">
          处置原因
        </label>
        <textarea
          id="dispose-remark"
          className="textarea min-h-[76px]"
          placeholder="请说明研判依据，例如：同设备 3 个新账号 10 分钟内批量领券，命中设备聚集规则…"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          maxLength={500}
        />
        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-600">
          <span>提交后将写入不可篡改的审计日志</span>
          <span className="num">{remark.length}/500</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-slate-500">将执行：</span>
          {actions.map((action) => (
            <span
              key={action}
              className="rounded border border-line bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-slate-400"
            >
              {DECISION_ACTIONS[action] ?? action}
            </span>
          ))}
        </div>
        <Button variant="primary" size="sm" onClick={openConfirm} disabled={disposeMutation.isPending}>
          提交处置
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="确认提交处置结论？"
        description={`案件 ${caseInfo.case_no} 提交后将更新状态并写入审计日志，无法撤销。`}
        confirmText="确认执行"
        danger={conclusion !== 'release'}
        loading={disposeMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => disposeMutation.mutate()}
      >
        <div className="space-y-3 text-[12px]">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-600">处置结论</div>
            <div className="mt-1 text-slate-200">
              {CONCLUSIONS.find((item) => item.key === conclusion)?.label}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-600">将执行的动作</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {actions.map((action) => (
                <span
                  key={action}
                  className="rounded border border-danger/25 bg-danger/10 px-2 py-0.5 text-[11px] text-rose-300"
                >
                  {DECISION_ACTIONS[action] ?? action}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-600">处置原因</div>
            <p className="mt-1 rounded-lg border border-line bg-ink-950/50 px-3 py-2 text-[11px] leading-5 text-slate-300">
              {remark}
            </p>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
