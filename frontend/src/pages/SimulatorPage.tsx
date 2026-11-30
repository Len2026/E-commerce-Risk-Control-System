import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../api'
import type { SimResult, SimTemplate } from '../api/types'
import { SimResultPanel } from '../components/simulator/SimResultPanel'
import { SimulatorForm, eventFieldKeys, type SimMode } from '../components/simulator/SimulatorForm'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { IconChevron, IconSimulator } from '../components/ui/Icons'
import { ErrorState, Skeleton } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { errorMessage, sceneLabel } from '../lib/format'

const NUMERIC_KEYS = new Set(['amount', 'refund_amount', 'coupon_amount', 'quantity'])

/** 事件仿真：模板加载 + 表单/JSON 双模式 + 三段式结果 */
export function SimulatorPage() {
  const [mode, setMode] = useState<SimMode>('form')
  const [eventType, setEventType] = useState('coupon_receive')
  const [form, setForm] = useState<Record<string, string>>({})
  const [historyText, setHistoryText] = useState('[]')
  const [jsonText, setJsonText] = useState(
    JSON.stringify(
      {
        event: {
          event_type: 'coupon_receive',
          user_id: 'U100023',
          device_id: 'D-9F2A-77C1',
          ip: '203.0.113.8',
          phone: '13800001234',
          address: '上海市浦东新区',
          biz_no: 'BIZ20261130001',
          coupon_id: 'CPN-2026-001',
          coupon_amount: 50,
        },
        history: [],
      },
      null,
      2,
    ),
  )
  const [result, setResult] = useState<SimResult | null>(null)
  const toast = useToast()

  const templatesQuery = useQuery({
    queryKey: ['simulator-templates'],
    queryFn: () => api.simulatorTemplates(),
    staleTime: 5 * 60 * 1000,
  })

  const runMutation = useMutation({
    mutationFn: (payload: { event: Record<string, unknown>; history: Record<string, unknown>[] }) =>
      api.runSimulator(payload),
    onSuccess: (data) => {
      setResult(data)
      toast.success(`仿真完成：${Math.round(data.score)} 分 / ${data.decision}`)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const templates = useMemo(() => templatesQuery.data ?? [], [templatesQuery.data])

  const patchField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const loadTemplate = (template: SimTemplate) => {
    const event = template.event ?? {}
    const values: Record<string, string> = {}
    for (const [key, value] of Object.entries(event)) {
      if (value === null || value === undefined || typeof value === 'object') continue
      values[key] = String(value)
    }
    setEventType(String(event.event_type ?? 'coupon_receive'))
    setForm(values)
    setHistoryText(JSON.stringify(template.history ?? [], null, 2))
    setJsonText(
      JSON.stringify({ event: template.event ?? {}, history: template.history ?? [] }, null, 2),
    )
    setResult(null)
    toast.info(`已加载模板：${template.name}`)
  }

  const buildFormPayload = (): { event: Record<string, unknown>; history: Record<string, unknown>[] } => {
    const event: Record<string, unknown> = {
      event_type: eventType,
      event_id:
        form.event_id?.trim() ||
        (typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `sim-${Date.now()}`),
      timestamp: new Date().toISOString(),
    }
    for (const [key, raw] of Object.entries(form)) {
      const value = raw.trim()
      if (!value || key === 'event_type' || key === 'event_id' || key === 'timestamp') continue
      event[key] = NUMERIC_KEYS.has(key) && Number.isFinite(Number(value)) ? Number(value) : value
    }
    // 仅保留当前事件类型允许的字段
    const allowed = new Set(eventFieldKeys(eventType))
    for (const key of Object.keys(event)) {
      if (key !== 'event_type' && key !== 'event_id' && key !== 'timestamp' && !allowed.has(key)) {
        delete event[key]
      }
    }
    if (!event.user_id) throw new Error('请填写用户 ID')
    if (!event.device_id) throw new Error('请填写设备 ID')

    let history: unknown
    try {
      history = JSON.parse(historyText || '[]')
    } catch {
      throw new Error('历史事件不是合法的 JSON')
    }
    if (!Array.isArray(history)) throw new Error('历史事件必须是 JSON 数组')
    return { event, history: history as Record<string, unknown>[] }
  }

  const buildJsonPayload = (): { event: Record<string, unknown>; history: Record<string, unknown>[] } => {
    let parsed: unknown
    try {
      parsed = JSON.parse(jsonText)
    } catch {
      throw new Error('请求体不是合法的 JSON')
    }
    if (!parsed || typeof parsed !== 'object') throw new Error('请求体必须是 { event, history } 对象')
    const payload = parsed as { event?: unknown; history?: unknown }
    if (!payload.event || typeof payload.event !== 'object') throw new Error('缺少 event 对象')
    if (payload.history !== undefined && !Array.isArray(payload.history)) {
      throw new Error('history 必须是数组')
    }
    return {
      event: payload.event as Record<string, unknown>,
      history: (payload.history as Record<string, unknown>[]) ?? [],
    }
  }

  const handleRun = () => {
    try {
      const payload = mode === 'json' ? buildJsonPayload() : buildFormPayload()
      runMutation.mutate(payload)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const handleReset = () => {
    setForm({})
    setHistoryText('[]')
    setResult(null)
    setEventType('coupon_receive')
    runMutation.reset()
  }

  return (
    <div className="space-y-4">
      {/* 模板卡片 */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconSimulator className="h-4 w-4 text-brand" />
            <h2 className="text-[13px] font-semibold text-slate-200">内置仿真模板</h2>
          </div>
          <span className="text-[10px] text-slate-600">点击卡片一键加载事件与历史上下文</span>
        </div>

        {templatesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : templatesQuery.isError ? (
          <div className="card">
            <ErrorState error={templatesQuery.error} onRetry={() => templatesQuery.refetch()} />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {templates.map((template, index) => (
              <button
                key={template.id}
                type="button"
                onClick={() => loadTemplate(template)}
                className="card group relative overflow-hidden p-4 text-left transition hover:border-brand/40 hover:bg-brand/[0.03]"
              >
                <div className="absolute right-3 top-3 text-slate-700 transition group-hover:text-brand">
                  <IconChevron className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md border border-brand/25 bg-brand/10 text-[10px] font-semibold text-brand">
                    {index + 1}
                  </span>
                  <span className="text-[13px] font-medium text-slate-100">{template.name}</span>
                  <Badge tone="blue">{sceneLabel(String(template.event?.event_type))}</Badge>
                </div>
                <p className="mt-2 max-w-[92%] text-[11px] leading-5 text-slate-500">
                  {template.description}
                </p>
                <div className="mt-2 text-[10px] text-slate-600">
                  历史事件 {template.history?.length ?? 0} 条
                </div>
              </button>
            ))}
            {templates.length === 0 && (
              <div className="card p-5 text-center text-xs text-slate-600 sm:col-span-2">
                暂无内置模板，可直接手动构造事件执行仿真
              </div>
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
        <SimulatorForm
          mode={mode}
          onModeChange={setMode}
          eventType={eventType}
          onEventTypeChange={setEventType}
          form={form}
          onFormChange={patchField}
          historyText={historyText}
          onHistoryTextChange={setHistoryText}
          jsonText={jsonText}
          onJsonTextChange={setJsonText}
          running={runMutation.isPending}
          onRun={handleRun}
          onReset={handleReset}
        />
        <SimResultPanel
          result={result}
          running={runMutation.isPending}
          error={runMutation.isError ? runMutation.error : null}
        />
      </div>

      {runMutation.isError && !result && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-[11px] text-rose-300">
          <span>仿真执行失败：{errorMessage(runMutation.error)}</span>
          <Button variant="ghost" size="xs" onClick={() => runMutation.reset()}>
            关闭
          </Button>
        </div>
      )}
    </div>
  )
}
