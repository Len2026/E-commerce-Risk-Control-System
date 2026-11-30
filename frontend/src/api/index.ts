// 端点封装：严格对齐后端契约，页面只通过这里访问接口

import { request } from './client'
import type {
  AuditResponse,
  CaseDetail,
  CaseListResponse,
  DashboardSummary,
  DisposeResult,
  ListEntry,
  ListImportResult,
  ListPayload,
  ListResponse,
  LoginResponse,
  Rule,
  RulePayload,
  SimResult,
  SimTemplate,
  User,
} from './types'

export interface CaseQuery {
  risk_level?: string
  scene?: string
  status?: string
  start?: string
  end?: string
  page?: number
  page_size?: number
}

export interface RuleQuery {
  scene?: string
  enabled?: boolean
}

export interface ListQuery {
  dimension?: string
  list_type?: string
  keyword?: string
  page?: number
  page_size?: number
}

export interface AuditQuery {
  actor?: string
  action?: string
  page?: number
  page_size?: number
}

export const api = {
  // 认证
  login: (username: string, password: string) =>
    request<LoginResponse>('/auth/login', { method: 'POST', body: { username, password } }),
  me: () => request<User>('/auth/me'),

  // 态势大盘
  dashboardSummary: (hours = 24) =>
    request<DashboardSummary>('/dashboard/summary', { query: { hours } }),

  // 案件
  cases: (query: CaseQuery) => request<CaseListResponse>('/cases', { query: { ...query } }),
  caseDetail: (caseNo: string) =>
    request<CaseDetail>(`/cases/${encodeURIComponent(caseNo)}`),
  updateCaseStatus: (caseNo: string, status: string) =>
    request<{ case_no: string; status: string }>(`/cases/${encodeURIComponent(caseNo)}/status`, {
      method: 'POST',
      body: { status },
    }),
  disposeCase: (caseNo: string, actions: string[], remark: string) =>
    request<DisposeResult>(`/cases/${encodeURIComponent(caseNo)}/dispose`, {
      method: 'POST',
      body: { actions, remark },
    }),

  // 规则
  rules: (query: RuleQuery = {}) => request<{ items: Rule[] }>('/rules', { query: { ...query } }),
  createRule: (payload: RulePayload) => request<Rule>('/rules', { method: 'POST', body: payload }),
  updateRule: (id: number, payload: RulePayload) =>
    request<Rule>(`/rules/${id}`, { method: 'PUT', body: payload }),
  deleteRule: (id: number) => request<void>(`/rules/${id}`, { method: 'DELETE' }),
  toggleRule: (id: number, enabled: boolean) =>
    request<Rule>(`/rules/${id}/toggle`, { method: 'PATCH', body: { enabled } }),

  // 名单库
  lists: (query: ListQuery = {}) => request<ListResponse>('/lists', { query: { ...query } }),
  createList: (payload: ListPayload) =>
    request<ListEntry>('/lists', { method: 'POST', body: payload }),
  updateList: (id: number, payload: ListPayload) =>
    request<ListEntry>(`/lists/${id}`, { method: 'PUT', body: payload }),
  deleteList: (id: number) => request<void>(`/lists/${id}`, { method: 'DELETE' }),
  importList: (file: File, dimension: string, listType: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('dimension', dimension)
    form.append('list_type', listType)
    return request<ListImportResult>('/lists/import', { method: 'POST', body: form })
  },

  // 仿真
  simulatorTemplates: () => request<SimTemplate[]>('/simulator/templates'),
  runSimulator: (payload: { event: Record<string, unknown>; history: Record<string, unknown>[] }) =>
    request<SimResult>('/simulator/run', { method: 'POST', body: payload }),

  // 审计
  audit: (query: AuditQuery) => request<AuditResponse>('/audit', { query: { ...query } }),
}
