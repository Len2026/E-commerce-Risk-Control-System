import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api'
import type { ListImportResult } from '../../api/types'
import { DIMENSIONS, LIST_TYPES } from '../../lib/constants'
import { errorMessage } from '../../lib/format'
import { Button } from '../ui/Button'
import { IconUpload } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

/** 批量导入名单：选择维度/类型 + 上传 txt/csv，展示成功与跳过数量 */
export function ImportModal({
  open,
  canWrite,
  onClose,
}: {
  open: boolean
  canWrite: boolean
  onClose: () => void
}) {
  const [dimension, setDimension] = useState('device')
  const [listType, setListType] = useState('black')
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<ListImportResult | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!open) return
    setDimension('device')
    setListType('black')
    setFile(null)
    setResult(null)
  }, [open])

  const mutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error('请选择要导入的文件')
      return api.importList(file, dimension, listType)
    },
    onSuccess: (data) => {
      setResult(data)
      toast.success(`导入完成：成功 ${data.imported} 条，跳过 ${data.skipped} 条`)
      queryClient.invalidateQueries({ queryKey: ['lists'] })
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const errors = result
    ? Array.isArray(result.errors)
      ? result.errors
      : result.errors
        ? [`共 ${result.errors} 行解析失败`]
        : []
    : []

  return (
    <Modal
      open={open}
      title="批量导入名单"
      description="支持 .txt / .csv，每行一个值；系统按维度 + 值 + 类型自动去重。"
      onClose={onClose}
      width="max-w-md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            关闭
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={mutation.isPending}
            disabled={!canWrite || !file}
            onClick={() => mutation.mutate()}
          >
            开始导入
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">维度</label>
            <select className="input" value={dimension} onChange={(e) => setDimension(e.target.value)}>
              {DIMENSIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">名单类型</label>
            <select className="input" value={listType} onChange={(e) => setListType(e.target.value)}>
              {LIST_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">名单文件</label>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.csv,text/plain,text/csv"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null)
              setResult(null)
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-lg border border-dashed border-line bg-ink-950/40 px-3 py-5 text-left transition hover:border-brand/40 hover:bg-brand/[0.03]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-slate-500">
              <IconUpload className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] text-slate-300">
                {file ? file.name : '点击选择文件'}
              </span>
              <span className="block text-[10px] text-slate-600">
                {file ? `${(file.size / 1024).toFixed(1)} KB` : '每行一个值，空行自动忽略'}
              </span>
            </span>
          </button>
        </div>

        {result && (
          <div className="rounded-lg border border-line bg-ink-950/50 p-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <ResultStat label="总行数" value={result.total} />
              <ResultStat label="成功导入" value={result.imported} tone="text-emerald-300" />
              <ResultStat label="跳过" value={result.skipped} tone="text-amber-300" />
            </div>
            {errors.length > 0 && (
              <div className="mt-2 max-h-28 overflow-y-auto rounded border border-danger/20 bg-danger/[0.06] p-2">
                <div className="text-[10px] text-rose-300">以下数据未导入：</div>
                <ul className="mt-1 space-y-0.5">
                  {errors.slice(0, 20).map((item, index) => (
                    <li key={index} className="break-all font-mono text-[10px] text-slate-400">
                      {String(item)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

function ResultStat({ label, value, tone = 'text-slate-100' }: { label: string; value: number; tone?: string }) {
  return (
    <div>
      <div className={`num text-lg font-semibold ${tone}`}>{value}</div>
      <div className="text-[10px] text-slate-600">{label}</div>
    </div>
  )
}
