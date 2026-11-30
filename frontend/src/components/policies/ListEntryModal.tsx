import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api'
import type { ListEntry, ListPayload } from '../../api/types'
import { DIMENSIONS, LIST_TYPES } from '../../lib/constants'
import { errorMessage } from '../../lib/format'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

interface FormState {
  dimension: string
  value: string
  listType: string
  reason: string
  expireAt: string
}

const EMPTY: FormState = {
  dimension: 'user',
  value: '',
  listType: 'black',
  reason: '',
  expireAt: '',
}

/** datetime-local 与 ISO 的相互转换 */
function toLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

export function ListEntryModal({
  open,
  entry,
  canWrite,
  onClose,
}: {
  open: boolean
  entry: ListEntry | null
  canWrite: boolean
  onClose: () => void
}) {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [error, setError] = useState('')
  const toast = useToast()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!open) return
    setForm(
      entry
        ? {
            dimension: entry.dimension,
            value: entry.value,
            listType: entry.list_type,
            reason: entry.reason ?? '',
            expireAt: toLocalInput(entry.expire_at),
          }
        : EMPTY,
    )
    setError('')
  }, [open, entry])

  const mutation = useMutation({
    mutationFn: (payload: ListPayload) =>
      entry ? api.updateList(entry.id, payload) : api.createList(payload),
    onSuccess: () => {
      toast.success(entry ? '名单已更新' : '名单已新增')
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      onClose()
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setError('')
  }

  const handleSubmit = () => {
    if (!canWrite) {
      toast.error('当前角色为只读，无法修改名单')
      return
    }
    if (!form.value.trim()) {
      setError('请填写名单值')
      return
    }
    mutation.mutate({
      dimension: form.dimension,
      value: form.value.trim(),
      list_type: form.listType,
      reason: form.reason.trim(),
      expire_at: form.expireAt ? new Date(form.expireAt).toISOString() : null,
    })
  }

  return (
    <Modal
      open={open}
      title={entry ? '编辑名单' : '新增名单'}
      description="名单按「维度 + 值 + 类型」唯一，重复数据将被拒绝。"
      onClose={onClose}
      width="max-w-md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={mutation.isPending}>
            取消
          </Button>
          <Button variant="primary" size="sm" loading={mutation.isPending} onClick={handleSubmit}>
            {entry ? '保存' : '新增'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">维度</label>
            <select className="input" value={form.dimension} onChange={(e) => patch('dimension', e.target.value)}>
              {DIMENSIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">名单类型</label>
            <select className="input" value={form.listType} onChange={(e) => patch('listType', e.target.value)}>
              {LIST_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">名单值</label>
          <input
            className="input font-mono"
            value={form.value}
            placeholder={form.dimension === 'user' ? '例如 U100023' : '例如 192.168.1.10'}
            onChange={(e) => patch('value', e.target.value)}
          />
          {error && <p className="mt-1 text-[10px] text-rose-400">{error}</p>}
        </div>

        <div>
          <label className="label">加入原因</label>
          <textarea
            className="textarea min-h-[64px]"
            value={form.reason}
            placeholder="记录加入名单的依据，便于审计"
            onChange={(e) => patch('reason', e.target.value)}
          />
        </div>

        <div>
          <label className="label">过期时间（可选）</label>
          <input
            className="input"
            type="datetime-local"
            value={form.expireAt}
            onChange={(e) => patch('expireAt', e.target.value)}
          />
          <p className="mt-1 text-[10px] text-slate-600">留空表示长期有效</p>
        </div>
      </div>
    </Modal>
  )
}
