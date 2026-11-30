import { OPERATORS, RULE_FIELDS } from '../../lib/constants'
import type { ConditionGroup, ConditionLeaf, ConditionNode, ConditionValue } from '../../api/types'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { IconPlus, IconTrash } from '../ui/Icons'

/** 新建空条件组 */
export function createEmptyGroup(): ConditionGroup {
  return { logic: 'AND', children: [] }
}

/** 将后端可能返回的单条件/异常结构统一包装为根条件组 */
export function toConditionGroup(condition: unknown): ConditionGroup {
  if (condition && typeof condition === 'object') {
    const obj = condition as Record<string, unknown>
    if (Array.isArray(obj.children)) {
      return {
        logic: obj.logic === 'OR' ? 'OR' : 'AND',
        children: obj.children as ConditionNode[],
      }
    }
    if (obj.field) return { logic: 'AND', children: [obj as unknown as ConditionLeaf] }
  }
  return createEmptyGroup()
}

function fieldMeta(key: string) {
  return RULE_FIELDS.find((field) => field.key === key)
}

function coerceScalar(field: string, value: ConditionValue): string | number | boolean {
  const meta = fieldMeta(field)
  if (!meta) return typeof value === 'boolean' ? value : String(value ?? '')
  if (meta.type === 'boolean') return value === true || value === 'true'
  if (meta.type === 'number') {
    const num = Number(value)
    return Number.isFinite(num) && String(value).trim() !== '' ? num : String(value ?? '')
  }
  return String(value ?? '')
}

function coerceValue(field: string, op: string, value: ConditionValue): ConditionValue {
  if (op === 'in' || op === 'not_in') {
    const list = Array.isArray(value)
      ? value
      : String(value ?? '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
    return list.map((item) => {
      const scalar = coerceScalar(field, item)
      return typeof scalar === 'boolean' ? String(scalar) : scalar
    })
  }
  if (op === 'contains') return String(value ?? '')
  return coerceScalar(field, value)
}

/** 提交前归一化：把输入框字符串按字段类型转成数字 / 布尔 / 数组 */
export function normalizeConditionValue(node: ConditionNode): ConditionNode {
  if ('children' in node) {
    return {
      logic: node.logic,
      children: node.children.map((child) => normalizeConditionValue(child)),
    }
  }
  return { ...node, value: coerceValue(node.field, node.op, node.value) }
}

/** 统计叶子条件数量，用于提交校验 */
export function countLeaves(node: ConditionNode): number {
  if ('children' in node) {
    return node.children.reduce((sum, child) => sum + countLeaves(child), 0)
  }
  return 1
}

/** 校验是否存在空取值条件 */
export function hasEmptyConditionValue(node: ConditionNode): boolean {
  if ('children' in node) {
    return node.children.some((child) => hasEmptyConditionValue(child))
  }
  if (node.value === null || node.value === undefined || node.value === '') return true
  return Array.isArray(node.value) && node.value.length === 0
}

function valueToInput(value: ConditionValue): string {
  return Array.isArray(value) ? value.join(',') : String(value ?? '')
}

interface BuilderProps {
  value: ConditionGroup
  onChange: (next: ConditionGroup) => void
  onRemove?: () => void
  disabled?: boolean
  depth?: number
}

/** 条件树构建器：根组 AND/OR，支持嵌套子组与条件行 */
export function ConditionBuilder({ value, onChange, onRemove, disabled = false, depth = 0 }: BuilderProps) {
  const group: ConditionGroup = {
    logic: value?.logic === 'OR' ? 'OR' : 'AND',
    children: Array.isArray(value?.children) ? value.children : [],
  }

  const patchChild = (index: number, next: ConditionNode) => {
    const children = [...group.children]
    children[index] = next
    onChange({ ...group, children })
  }

  const removeChild = (index: number) => {
    onChange({ ...group, children: group.children.filter((_, i) => i !== index) })
  }

  const addLeaf = () => {
    onChange({
      ...group,
      children: [...group.children, { field: 'device_order_1h', op: '>=', value: '' }],
    })
  }

  const addGroup = () => {
    onChange({ ...group, children: [...group.children, createEmptyGroup()] })
  }

  return (
    <div
      className={cn(
        'rounded-lg border p-3',
        depth === 0 ? 'border-line bg-ink-950/40' : 'border-line bg-white/[0.015]',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            {depth === 0 ? '根条件组' : `子条件组 L${depth}`}
          </span>
          <div className="flex overflow-hidden rounded-md border border-line">
            {(['AND', 'OR'] as const).map((logic) => (
              <button
                key={logic}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...group, logic })}
                className={cn(
                  'px-2.5 py-0.5 text-[10px] font-medium transition',
                  group.logic === logic
                    ? 'bg-brand/15 text-brand'
                    : 'text-slate-500 hover:text-slate-300',
                )}
              >
                {logic === 'AND' ? '且 AND' : '或 OR'}
              </button>
            ))}
          </div>
        </div>
        {!disabled && (
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="xs" icon={<IconPlus className="h-3 w-3" />} onClick={addLeaf}>
              条件
            </Button>
            {depth < 3 && (
              <Button variant="ghost" size="xs" icon={<IconPlus className="h-3 w-3" />} onClick={addGroup}>
                子组
              </Button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="rounded p-1 text-slate-600 transition hover:bg-danger/10 hover:text-rose-300"
                title="删除子组"
              >
                <IconTrash className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-2.5 space-y-2">
        {group.children.length === 0 && (
          <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11px] text-slate-600">
            暂无条件，点击「条件」或「子组」开始构建
          </div>
        )}

        {group.children.map((child, index) =>
          'children' in child ? (
            <ConditionBuilder
              key={index}
              value={child}
              onChange={(next) => patchChild(index, next)}
              onRemove={() => removeChild(index)}
              disabled={disabled}
              depth={depth + 1}
            />
          ) : (
            <ConditionRow
              key={index}
              leaf={child}
              disabled={disabled}
              onChange={(next) => patchChild(index, next)}
              onRemove={() => removeChild(index)}
            />
          ),
        )}
      </div>
    </div>
  )
}

function ConditionRow({
  leaf,
  onChange,
  onRemove,
  disabled,
}: {
  leaf: ConditionLeaf
  onChange: (next: ConditionLeaf) => void
  onRemove: () => void
  disabled?: boolean
}) {
  const meta = fieldMeta(leaf.field)

  const handleFieldChange = (field: string) => {
    const nextMeta = fieldMeta(field)
    const op = nextMeta?.type === 'boolean' ? '==' : nextMeta?.type === 'string' ? 'contains' : '>='
    onChange({ field, op, value: '' })
  }

  return (
    <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)_minmax(0,1fr)_28px] items-center gap-1.5">
      <select
        className="input h-8 px-2 text-[11px]"
        value={leaf.field}
        disabled={disabled}
        onChange={(e) => handleFieldChange(e.target.value)}
      >
        {RULE_FIELDS.map((field) => (
          <option key={field.key} value={field.key}>
            {field.label}
          </option>
        ))}
      </select>
      <select
        className="input h-8 px-2 text-[11px]"
        value={leaf.op}
        disabled={disabled}
        onChange={(e) => onChange({ ...leaf, op: e.target.value })}
      >
        {OPERATORS.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>

      {meta?.type === 'boolean' ? (
        <select
          className="input h-8 px-2 text-[11px]"
          value={valueToInput(leaf.value)}
          disabled={disabled}
          onChange={(e) => onChange({ ...leaf, value: e.target.value })}
        >
          <option value="">请选择</option>
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
      ) : (
        <input
          className="input h-8 px-2 text-[11px]"
          value={valueToInput(leaf.value)}
          disabled={disabled}
          placeholder={
            leaf.op === 'in' || leaf.op === 'not_in'
              ? '多个值用英文逗号分隔'
              : meta?.hint ?? '输入取值'
          }
          onChange={(e) => onChange({ ...leaf, value: e.target.value })}
        />
      )}

      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        className="flex h-8 items-center justify-center rounded-md text-slate-600 transition hover:bg-danger/10 hover:text-rose-300 disabled:opacity-30"
        title="删除条件"
      >
        <IconTrash className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
