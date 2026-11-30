import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api'
import type { ConditionGroup, Rule, RulePayload } from '../../api/types'
import { SCENES } from '../../lib/constants'
import { errorMessage } from '../../lib/format'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { Switch } from '../ui/Switch'
import { useToast } from '../ui/Toast'
import {
  ConditionBuilder,
  countLeaves,
  createEmptyGroup,
  hasEmptyConditionValue,
  normalizeConditionValue,
  toConditionGroup,
} from './ConditionBuilder'

interface RuleForm {
  code: string
  name: string
  scene: string
  description: string
  score: string
  priority: string
  enabled: boolean
  condition: ConditionGroup
}

const EMPTY_FORM: RuleForm = {
  code: '',
  name: '',
  scene: 'order_create',
  description: '',
  score: '20',
  priority: '100',
  enabled: true,
  condition: createEmptyGroup(),
}

function toForm(rule: Rule): RuleForm {
  return {
    code: rule.code,
    name: rule.name,
    scene: rule.scene || 'order_create',
    description: rule.description ?? '',
    score: String(rule.score ?? 0),
    priority: String(rule.priority ?? 100),
    enabled: Boolean(rule.enabled),
    condition: toConditionGroup(rule.condition),
  }
}

/** 规则新增 / 编辑抽屉，含条件树构建器与字段校验 */
export function RuleEditorDrawer({
  open,
  rule,
  canWrite,
  onClose,
}: {
  open: boolean
  rule: Rule | null
  canWrite: boolean
  onClose: () => void
}) {
  const [form, setForm] = useState<RuleForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const toast = useToast()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!open) return
    setForm(rule ? toForm(rule) : { ...EMPTY_FORM, condition: createEmptyGroup() })
    setErrors({})
  }, [open, rule])

  const mutation = useMutation({
    mutationFn: (payload: RulePayload) =>
      rule ? api.updateRule(rule.id, payload) : api.createRule(payload),
    onSuccess: () => {
      toast.success(rule ? '规则已更新，实时生效' : '规则已创建，实时生效')
      queryClient.invalidateQueries({ queryKey: ['rules'] })
      onClose()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const patch = <K extends keyof RuleForm>(key: K, value: RuleForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    if (!form.code.trim()) next.code = '请填写规则编码'
    else if (!/^[A-Za-z0-9_-]{2,40}$/.test(form.code.trim())) next.code = '编码仅支持字母、数字、下划线、中划线（2-40 位）'
    if (!form.name.trim()) next.name = '请填写规则名称'
    const score = Number(form.score)
    if (!Number.isFinite(score) || score < 0 || score > 100) next.score = '分值需在 0~100 之间'
    const priority = Number(form.priority)
    if (!Number.isFinite(priority) || priority < 0 || !Number.isInteger(priority)) {
      next.priority = '优先级需为非负整数'
    }
    if (countLeaves(form.condition) === 0) next.condition = '至少配置一个条件'
    else if (hasEmptyConditionValue(form.condition)) next.condition = '存在未填写取值的条件'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = () => {
    if (!canWrite) {
      toast.error('当前角色为只读，无法修改规则')
      return
    }
    if (!validate()) return
    const payload: RulePayload = {
      code: form.code.trim(),
      name: form.name.trim(),
      scene: form.scene,
      description: form.description.trim(),
      score: Number(form.score),
      priority: Number(form.priority),
      enabled: form.enabled,
      condition: normalizeConditionValue(form.condition),
    }
    mutation.mutate(payload)
  }

  const leaves = countLeaves(form.condition)

  return (
    <Drawer
      open={open}
      title={rule ? '编辑规则' : '新增规则'}
      description="规则保存后立即参与实时决策与仿真测试，条件树按 AND / OR 求值。"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={mutation.isPending}>
            取消
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={mutation.isPending}
            disabled={!canWrite}
            onClick={handleSubmit}
          >
            {rule ? '保存修改' : '创建规则'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label">规则编码</label>
            <input
              className="input font-mono"
              value={form.code}
              placeholder="例如 DEVICE_BURST_01"
              onChange={(e) => patch('code', e.target.value)}
            />
            {errors.code && <p className="mt-1 text-[10px] text-rose-400">{errors.code}</p>}
          </div>
          <div>
            <label className="label">规则名称</label>
            <input
              className="input"
              value={form.name}
              placeholder="例如 设备高频下单拦截"
              onChange={(e) => patch('name', e.target.value)}
            />
            {errors.name && <p className="mt-1 text-[10px] text-rose-400">{errors.name}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="label">适用场景</label>
            <select className="input" value={form.scene} onChange={(e) => patch('scene', e.target.value)}>
              {SCENES.map((scene) => (
                <option key={scene.value} value={scene.value}>
                  {scene.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">风险分值</label>
            <input
              className="input"
              type="number"
              min={0}
              max={100}
              value={form.score}
              onChange={(e) => patch('score', e.target.value)}
            />
            {errors.score && <p className="mt-1 text-[10px] text-rose-400">{errors.score}</p>}
          </div>
          <div>
            <label className="label">优先级</label>
            <input
              className="input"
              type="number"
              min={0}
              value={form.priority}
              onChange={(e) => patch('priority', e.target.value)}
            />
            {errors.priority && <p className="mt-1 text-[10px] text-rose-400">{errors.priority}</p>}
          </div>
        </div>

        <div>
          <label className="label">规则描述</label>
          <textarea
            className="textarea min-h-[64px]"
            value={form.description}
            placeholder="描述规则意图与适用风险场景"
            onChange={(e) => patch('description', e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between rounded-lg border border-line bg-ink-950/40 px-3 py-2">
          <div>
            <div className="text-[11px] text-slate-300">启用状态</div>
            <div className="text-[10px] text-slate-600">停用后不参与任何事件匹配</div>
          </div>
          <Switch checked={form.enabled} onChange={(checked) => patch('enabled', checked)} label="启用规则" />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label mb-0">条件树</label>
            <span className="text-[10px] text-slate-600">共 {leaves} 个条件</span>
          </div>
          <ConditionBuilder
            value={form.condition}
            onChange={(next) => {
              patch('condition', next)
              setErrors((prev) => ({ ...prev, condition: '' }))
            }}
            disabled={!canWrite}
          />
          {errors.condition && <p className="mt-1 text-[10px] text-rose-400">{errors.condition}</p>}
        </div>
      </div>
    </Drawer>
  )
}
