// 统一 HTTP 客户端：Token 注入、401 跳转、422 字段错误、错误消息归一化

export const TOKEN_KEY = 'rc_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  status: number
  detail: unknown
  fields?: Record<string, string>

  constructor(status: number, message: string, detail?: unknown, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.fields = fields
  }
}

type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Record<string, QueryValue>
  body?: unknown
}

function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.append(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

// FastAPI 422 返回 [{loc, msg}]，转成「字段: 原因」便于展示
function formatValidationDetail(detail: unknown): { message: string; fields?: Record<string, string> } {
  if (!Array.isArray(detail)) return { message: '提交内容校验失败' }
  const fields: Record<string, string> = {}
  const parts = detail.map((item) => {
    const record = (item ?? {}) as Record<string, unknown>
    const loc = Array.isArray(record.loc) ? record.loc : []
    const field = loc
      .filter((part) => part !== 'body' && part !== 'query' && part !== 'path')
      .join('.')
    const msg = String(record.msg ?? record.message ?? '参数错误')
    if (field) fields[field] = msg
    return field ? `${field}: ${msg}` : msg
  })
  return { message: parts.join('；') || '提交内容校验失败', fields }
}

async function parseError(res: Response): Promise<ApiError> {
  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    // 非 JSON 响应，保留默认文案
  }

  const detail = (data as { detail?: unknown } | null)?.detail ?? data
  let message = `请求失败（${res.status}）`
  let fields: Record<string, string> | undefined

  if (res.status === 422 && Array.isArray(detail)) {
    const formatted = formatValidationDetail(detail)
    message = formatted.message
    fields = formatted.fields
  } else if (typeof detail === 'string' && detail.trim()) {
    message = detail
  } else if (detail && typeof detail === 'object' && typeof (detail as { message?: unknown }).message === 'string') {
    message = String((detail as { message: string }).message)
  } else if (res.status === 403) {
    message = '无权限执行该操作'
  } else if (res.status === 401) {
    // 登录接口的 401 通常为账号或密码错误
    message = '账号或密码错误'
  } else if (res.status >= 500) {
    message = '服务端异常，请稍后重试'
  }

  return new ApiError(res.status, message, detail, fields)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = `/api${path}${buildQuery(options.query)}`
  const headers: Record<string, string> = { Accept: 'application/json' }
  const isForm = options.body instanceof FormData
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: isForm ? (options.body as FormData) : options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, '网络异常，无法连接服务端')
  }

  if (res.status === 401 && !path.startsWith('/auth/login')) {
    clearToken()
    // 避免在登录页重复跳转造成死循环
    if (!window.location.pathname.startsWith('/login')) {
      window.location.replace('/login')
    }
    throw new ApiError(401, '登录已失效，请重新登录')
  }

  if (!res.ok) throw await parseError(res)
  if (res.status === 204) return undefined as T

  try {
    return (await res.json()) as T
  } catch {
    throw new ApiError(res.status, '服务端响应格式异常，请稍后重试')
  }
}
