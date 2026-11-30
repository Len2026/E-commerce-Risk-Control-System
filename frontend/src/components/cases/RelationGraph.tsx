import { useEffect, useMemo, useRef, useState } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import type { CaseGraph, GraphNode } from '../../api/types'
import { Chart } from '../ui/Chart'
import { EmptyState } from '../ui/States'
import { cn } from '../../lib/utils'

const TYPE_META: Record<string, { label: string; color: string }> = {
  user: { label: '用户', color: '#22d3ee' },
  device: { label: '设备', color: '#a78bfa' },
  ip: { label: 'IP', color: '#f59e0b' },
  phone: { label: '手机号', color: '#10b981' },
  address: { label: '地址', color: '#f472b6' },
}

function typeMeta(type?: string) {
  return TYPE_META[String(type ?? '').toLowerCase()] ?? { label: type || '实体', color: '#64748b' }
}

function truncate(text: string, len = 12) {
  return text.length > len ? `${text.slice(0, len)}…` : text
}

/**
 * 关联图谱：以用户节点为圆心，按类型分色径向布局；
 * 使用 layout:none 保证中心稳定，不受力导向抖动影响。
 */
export function RelationGraph({ graph }: { graph: CaseGraph }) {
  const nodes = graph?.nodes ?? []
  const edges = graph?.edges ?? []
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(560)

  // 监听容器宽度，使圆心始终位于画布水平中央
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (width && width > 0) setChartWidth(width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const option = useMemo<EChartsCoreOption>(() => {
    const center = nodes.find((n) => n.type === 'user') ?? nodes[0]
    const others = nodes.filter((n) => n.id !== center?.id)
    const cx = chartWidth / 2
    const cy = 168
    const radius = Math.min(135, Math.max(92, chartWidth / 2 - 72))

    const positioned = nodes.map((node) => {
      const isCenter = node.id === center?.id
      const index = others.findIndex((n) => n.id === node.id)
      // 从 -90° 开始均匀分布，视觉更对称
      const angle = -Math.PI / 2 + (index / Math.max(1, others.length)) * Math.PI * 2
      const meta = typeMeta(node.type)
      const selected = node.id === selectedId
      return {
        id: node.id,
        name: node.label || node.id,
        x: isCenter ? cx : cx + Math.cos(angle) * radius,
        y: isCenter ? cy : cy + Math.sin(angle) * radius,
        symbolSize: isCenter
          ? 56
          : Math.min(46, 30 + Math.max(0, node.hit_count ?? 0) * 2),
        itemStyle: {
          color: meta.color,
          borderColor: selected ? '#ffffff' : 'rgba(11,18,32,0.9)',
          borderWidth: selected ? 3 : 2,
          shadowBlur: isCenter ? 22 : 8,
          shadowColor: `${meta.color}66`,
        },
        label: {
          show: true,
          position: 'bottom',
          distance: 6,
          color: isCenter ? '#e2e8f0' : '#94a3b8',
          fontSize: isCenter ? 11 : 10,
          fontWeight: isCenter ? 600 : 400,
          formatter: truncate(node.label || node.id, isCenter ? 14 : 10),
        },
        data: { node },
      }
    })

    const nodeIds = new Set(nodes.map((n) => n.id))
    const links = edges
      .filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target))
      .map((edge) => ({
        source: edge.source,
        target: edge.target,
        relation: edge.relation,
        weight: edge.weight,
        lineStyle: {
          color: 'rgba(148,163,184,0.35)',
          width: Math.min(2.5, 0.8 + (edge.weight ?? 1) * 0.4),
          curveness: 0.08,
        },
      }))

    return {
      tooltip: {
        backgroundColor: 'rgba(15,23,42,0.96)',
        borderColor: 'rgba(148,163,184,0.25)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
        formatter: (params: unknown) => {
          const p = params as { dataType?: string; data?: Record<string, unknown> }
          if (p.dataType === 'edge') {
            return `关联关系：${String(p.data?.relation ?? '—')}`
          }
          const node = (p.data?.node ?? {}) as GraphNode
          return `${node.label ?? ''}<br/>类型：${typeMeta(node.type).label}<br/>风险分：${
            node.risk_score ?? 0
          }｜命中：${node.hit_count ?? 0}`
        },
      },
      series: [
        {
          type: 'graph',
          layout: 'none',
          roam: true,
          zoom: 1,
          edgeSymbol: ['none', 'none'],
          data: positioned,
          links,
          lineStyle: { opacity: 0.9 },
          emphasis: { focus: 'adjacency', lineStyle: { width: 3 } },
        },
      ],
    }
  }, [nodes, edges, selectedId, chartWidth])

  const selectedNode = nodes.find((node) => node.id === selectedId) ?? null
  const legendTypes = Array.from(new Set(nodes.map((node) => String(node.type).toLowerCase())))

  if (nodes.length === 0) {
    return <EmptyState title="暂无关联图谱" hint="该用户还没有形成设备 / IP / 手机号 / 地址关联" />
  }

  const handleClick = (params: { data?: unknown }) => {
    const data = params.data as { node?: GraphNode; source?: string } | undefined
    if (data?.node) setSelectedId(data.node.id)
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
        {legendTypes.map((type) => {
          const meta = typeMeta(type)
          return (
            <span key={type} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
              {meta.label}
            </span>
          )
        })}
        <span className="ml-auto text-slate-600">支持缩放 / 拖拽 · 点击节点查看信息</span>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_210px]">
        <div ref={wrapRef} className="overflow-hidden rounded-lg border border-line bg-ink-950/30">
          <Chart option={option} height={340} onClick={handleClick} />
        </div>

        <div className="rounded-lg border border-line bg-ink-950/30 p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-600">节点信息</div>
          {selectedNode ? (
            <div className="mt-2 space-y-2 text-[11px]">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: typeMeta(selectedNode.type).color }}
                />
                <span className={cn('truncate font-medium text-slate-200')} title={selectedNode.label}>
                  {selectedNode.label}
                </span>
              </div>
              <InfoRow label="类型" value={typeMeta(selectedNode.type).label} />
              <InfoRow label="风险分" value={String(selectedNode.risk_score ?? 0)} />
              <InfoRow label="命中次数" value={String(selectedNode.hit_count ?? 0)} />
              <div>
                <div className="text-slate-600">节点 ID</div>
                <div className="mt-0.5 break-all font-mono text-[10px] text-slate-400">
                  {selectedNode.id}
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[11px] leading-5 text-slate-600">
              点击图谱中的任意节点，查看实体类型、风险分与命中次数。
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600">{label}</span>
      <span className="num text-slate-300">{value}</span>
    </div>
  )
}
