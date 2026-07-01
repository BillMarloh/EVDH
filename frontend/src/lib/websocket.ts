/** WebSocket 连接管理器 */

type MessageHandler = (data: WsMessage) => void

interface WsMessage {
  type: string
  jobId: string
  data: Record<string, unknown>
}

class DownloadWebSocket {
  private ws: WebSocket | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private handlers: Map<string, Set<MessageHandler>> = new Map()
  private url: string

  constructor(url = '/ws/progress') {
    this.url = url
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const fullUrl = `${protocol}//${window.location.host}${this.url}`

    try {
      this.ws = new WebSocket(fullUrl)
    } catch {
      this.scheduleReconnect()
      return
    }

    this.ws.onopen = () => {
      console.log('[WS] 已连接')
    }

    this.ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data)
        // 触发全局处理器
        const globalHandlers = this.handlers.get('*') ?? new Set()
        globalHandlers.forEach(fn => fn(msg))
        // 触发特定类型处理器
        const typeHandlers = this.handlers.get(msg.type) ?? new Set()
        typeHandlers.forEach(fn => fn(msg))
        // 触发特定任务处理器
        const jobHandlers = this.handlers.get(`job:${msg.jobId}`) ?? new Set()
        jobHandlers.forEach(fn => fn(msg))
      } catch (e) {
        console.warn('[WS] 消息解析失败:', e)
      }
    }

    this.ws.onclose = () => {
      console.log('[WS] 已断开')
      this.scheduleReconnect()
    }

    this.ws.onerror = () => {
      // onclose 会随后触发
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, 3000)
  }

  on(event: string, handler: MessageHandler): () => void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set())
    }
    this.handlers.get(event)!.add(handler)
    return () => {
      this.handlers.get(event)?.delete(handler)
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.ws?.close()
    this.ws = null
  }
}

export const wsClient = new DownloadWebSocket()
