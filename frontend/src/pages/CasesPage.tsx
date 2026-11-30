import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import { CaseDetailPanel } from '../components/cases/CaseDetailPanel'
import { CaseFilters, EMPTY_CASE_FILTERS, timeRangeParams, type CaseFilterValue } from '../components/cases/CaseFilters'
import { CaseList } from '../components/cases/CaseList'
import { Pagination } from '../components/ui/Pagination'
import { ErrorState } from '../components/ui/States'

const PAGE_SIZE = 8

/** 审核工作台：左侧筛选与案件列表，右侧详情研判 */
export function CasesPage() {
  const [filters, setFilters] = useState<CaseFilterValue>(EMPTY_CASE_FILTERS)
  const [page, setPage] = useState(1)
  const [selectedCaseNo, setSelectedCaseNo] = useState<string | null>(null)

  const listQuery = useQuery({
    queryKey: ['cases', filters, page],
    queryFn: () =>
      api.cases({
        risk_level: filters.riskLevel || undefined,
        scene: filters.scene || undefined,
        status: filters.status || undefined,
        ...timeRangeParams(filters.timeRange),
        page,
        page_size: PAGE_SIZE,
      }),
  })

  const items = listQuery.data?.items ?? []
  const total = listQuery.data?.total ?? 0

  // 列表变化后自动选中首条；当前选中不在列表中时切换
  useEffect(() => {
    if (items.length === 0) {
      setSelectedCaseNo(null)
      return
    }
    if (!selectedCaseNo || !items.some((item) => item.case_no === selectedCaseNo)) {
      setSelectedCaseNo(items[0].case_no)
    }
  }, [items, selectedCaseNo])

  const handleFiltersChange = (next: CaseFilterValue) => {
    setFilters(next)
    setPage(1)
  }

  const handleReset = () => {
    setFilters(EMPTY_CASE_FILTERS)
    setPage(1)
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <aside className="card overflow-hidden">
        <div className="card-hd">
          <div>
            <h2 className="text-[13px] font-semibold text-slate-200">案件筛选</h2>
            <p className="mt-0.5 text-[10px] text-slate-500">复合条件组合查询</p>
          </div>
        </div>
        <CaseFilters value={filters} onChange={handleFiltersChange} onReset={handleReset} />

        <div className="border-t border-line">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[11px] font-medium text-slate-400">案件列表</span>
            <span className="num text-[10px] text-slate-600">{total} 条</span>
          </div>

          {listQuery.isError ? (
            <ErrorState error={listQuery.error} onRetry={() => listQuery.refetch()} />
          ) : (
            <CaseList
              items={items}
              total={total}
              loading={listQuery.isLoading}
              selected={selectedCaseNo}
              onSelect={setSelectedCaseNo}
            />
          )}

          {total > PAGE_SIZE && (
            <div className="border-t border-line px-4 py-3">
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
            </div>
          )}
        </div>
      </aside>

      <CaseDetailPanel caseNo={selectedCaseNo} />
    </div>
  )
}
