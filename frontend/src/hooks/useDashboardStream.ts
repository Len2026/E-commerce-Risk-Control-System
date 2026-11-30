import { useEffect, useRef, useState } from 'react'
import { getToken } from '../api/client'
import type { RiskEventView } from '../api/types'

export type StreamStatus = 'connecting' | 'open' | 'reconnecting' | 'closed'

interface StreamMessage {
  type?: string
  event?: RiskEventView
}

/**
 * 大盘 SSE 订阅：断线后 3 秒自动重连，并向外暴露连接状态。
 * EventSource 无法自定义 Header，因此 token 以 query 参数传递。
 */
export function useDashboardStream(
  enabled: boolean,
  onEvent: (event: RiskEventView) => void,
): StreamStatus {
  const callbackRef = useRef(onEvent)
  callbackRef.current = onEvent
  const [status, setStatus] = useState<StreamStatus>('connecting')

  useEffect(() => {
    if (!enabled) {
      setStatus('closed')
      return
    }
    const token = getToken()
    if (!token) {
      setStatus('closed')
      return
    }

    let alive = true
    let source: EventSource | null = null
    let retryTimer: number | undefined

    const connect = () => {
      if (!alive) return
      // 首次连接显示「连接中」，断线后持续显示「重连中」
      setStatus((prev) => (prev === 'open' || prev === 'reconnecting' ? 'reconnecting' : 'connecting'))
      source = new EventSource(`/api/dashboard/stream?token=${encodeURIComponent(token)}`)

      source.onopen = () => {
        if (alive) setStatus('open')
      }

      source.onmessage = (message) => {
        try {
          const payload = JSON.parse(message.data) as StreamMessage
          if (payload.type === 'event' && payload.event) {
            callbackRef.current(payload.event)
          }
        } catch {
          // 忽略心跳/无法解析的消息
        }
      }

      source.onerror = () => {
        if (!alive) return
        setStatus('reconnecting')
        source?.close()
        source = null
        retryTimer = window.setTimeout(connect, 3000)
      }
    }

    connect()

    return () => {
      alive = false
      window.clearTimeout(retryTimer)
      source?.close()
    }
  }, [enabled])

  return status
}
