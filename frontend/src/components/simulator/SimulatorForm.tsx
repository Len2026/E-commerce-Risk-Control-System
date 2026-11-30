import { SCENES } from '../../lib/constants'
import { cn } from '../../lib/utils'
import { Button, Spinner } from '../ui/Button'

export type SimMode = 'form' | 'json'

const COMMON_FIELDS = [
  { key: 'user_id', label: '用户 ID', placeholder: 'U100023' },
  { key: 'device_id', label: '设备 ID', placeholder: 'D-9F2A-77C1' },
  { key: 'ip', label: 'IP 地址', placeholder: '203.0.113.8' },
  { key: 'phone', label: '手机号', placeholder: '13800001234' },
  { key: 'address', label: '收货地址', placeholder: '上海市浦东新区…' },
  { key: 'biz_no', label: '业务单号', placeholder: 'BIZ20261130001' },
]

// 不同事件类型的专属字段（字段名必须与后端事件 Schema 完全一致）
const TYPE_FIELDS: Record<string, Array<{ key: string; label: string; placeholder: string; numeric?: boolean }>> = {
  login: [{ key: 'login_type', label: '登录方式', placeholder: 'password / sms / qr' }],
  coupon_receive: [
    { key: 'coupon_id', label: '优惠券 ID', placeholder: 'CPN-2026-001' },
    { key: 'coupon_amount', label: '券面金额', placeholder: '50', numeric: true },
  ],
  order_create: [
    { key: 'order_no', label: '订单号', placeholder: 'ORDER20261130001' },
    { key: 'sku_id', label: '商品 SKU', placeholder: 'SKU_1001' },
    { key: 'quantity', label: '购买数量', placeholder: '1', numeric: true },
    { key: 'amount', label: '订单金额', placeholder: '299', numeric: true },
  ],
  order_pay: [
    { key: 'order_no', label: '订单号', placeholder: 'ORDER20261130001' },
    { key: 'pay_channel', label: '支付渠道', placeholder: 'alipay / wechat' },
    { key: 'amount', label: '支付金额', placeholder: '299', numeric: true },
  ],
  after_sale_apply: [
    { key: 'order_no', label: '订单号', placeholder: 'ORDER20261130001' },
    { key: 'refund_amount', label: '退款金额', placeholder: '299', numeric: true },
    { key: 'refund_reason', label: '退款原因', placeholder: 'not_received' },
  ],
}

/** 当前事件类型允许提交的字段，避免切换类型后残留无关字段 */
export function eventFieldKeys(eventType: string): string[] {
  return [
    ...COMMON_FIELDS.map((field) => field.key),
    ...(TYPE_FIELDS[eventType] ?? []).map((field) => field.key),
  ]
}

export interface SimulatorFormProps {  mode: SimMode
  onModeChange: (mode: SimMode) => void
  eventType: string
  onEventTypeChange: (type: string) => void
  form: Record<string, string>
  onFormChange: (key: string, value: string) => void
  historyText: string
  onHistoryTextChange: (text: string) => void
  jsonText: string
  onJsonTextChange: (text: string) => void
  running: boolean
  onRun: () => void
  onReset: () => void
}

/** 仿真输入区：事件类型 + 表单/JSON 双模式 + 历史事件 */
export function SimulatorForm({
  mode,
  onModeChange,
  eventType,
  onEventTypeChange,
  form,
  onFormChange,
  historyText,
  onHistoryTextChange,
  jsonText,
  onJsonTextChange,
  running,
  onRun,
  onReset,
}: SimulatorFormProps) {
  const extraFields = TYPE_FIELDS[eventType] ?? []

  return (
    <div className="card overflow-hidden">
      <div className="card-hd">
        <div>
          <h2 className="text-[13px] font-semibold text-slate-200">构造事件</h2>
          <p className="mt-0.5 text-[10px] text-slate-500">仿真数据使用隔离前缀，不会污染线上统计</p>
        </div>
        <div className="inline-flex rounded-md border border-line p-0.5">
          {(['form', 'json'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onModeChange(item)}
              className={cn(
                'rounded px-2.5 py-1 text-[10px] font-medium transition',
                mode === item ? 'bg-brand/15 text-brand' : 'text-slate-500 hover:text-slate-300',
              )}
            >
              {item === 'form' ? '表单模式' : 'JSON 模式'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div>
          <label className="label">事件类型</label>
          <select
            className="input"
            value={eventType}
            onChange={(e) => onEventTypeChange(e.target.value)}
            disabled={mode === 'json'}
          >
            {SCENES.map((scene) => (
              <option key={scene.value} value={scene.value}>
                {scene.label}（{scene.value}）
              </option>
            ))}
          </select>
        </div>

        {mode === 'form' ? (
          <>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[...COMMON_FIELDS, ...extraFields].map((field) => (
                <div key={field.key}>
                  <label className="label">{field.label}</label>
                  <input
                    className="input font-mono text-[11px]"
                    placeholder={field.placeholder}
                    value={form[field.key] ?? ''}
                    onChange={(e) => onFormChange(field.key, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="label mb-0">历史事件（JSON 数组）</label>
                <span className="text-[10px] text-slate-600">用于构造滑动窗口特征</span>
              </div>
              <textarea
                className="textarea min-h-[130px] font-mono text-[11px]"
                spellCheck={false}
                value={historyText}
                onChange={(e) => onHistoryTextChange(e.target.value)}
                placeholder='[{"event_type":"coupon_receive","user_id":"U1","device_id":"D1","created_at":"2026-11-30T10:00:00"}]'
              />
            </div>
          </>
        ) : (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="label mb-0">完整请求体 JSON</label>
              <span className="text-[10px] text-slate-600">{"{ event, history }"}</span>
            </div>
            <textarea
              className="textarea min-h-[340px] font-mono text-[11px] leading-5"
              spellCheck={false}
              value={jsonText}
              onChange={(e) => onJsonTextChange(e.target.value)}
            />
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Button variant="primary" size="md" onClick={onRun} loading={running} className="flex-1">
            {running ? '执行中…' : '执行仿真'}
          </Button>
          <Button variant="secondary" size="md" onClick={onReset} disabled={running}>
            重置
          </Button>
        </div>
        {running && (
          <div className="flex items-center gap-2 text-[10px] text-slate-500">
            <Spinner className="h-3 w-3 text-brand" />
            正在执行特征提取与规则匹配…
          </div>
        )}
      </div>
    </div>
  )
}
