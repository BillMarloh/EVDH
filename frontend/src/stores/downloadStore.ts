import { create } from 'zustand'
import { api, QueueItem, ProgressEvent, DownloadOptions, ExtractResult } from '../lib/api'
import { wsClient } from '../lib/websocket'

interface DownloadState {
  // URL 分析
  analysisResult: ExtractResult | null
  isAnalyzing: boolean
  analyzeError: string | null

  // 下载选项
  options: DownloadOptions

  // 队列
  queue: QueueItem[]
  isPolling: boolean

  // 历史
  history: QueueItem[]
  historyTotal: number
  historyPage: number

  // 操作
  analyzeUrl: (url: string) => Promise<void>
  clearAnalysis: () => void
  setOptions: (opts: Partial<DownloadOptions>) => void
  startDownload: (urls: string[]) => Promise<string>
  fetchQueue: () => Promise<void>
  pauseJob: (jobId: string) => Promise<void>
  resumeJob: (jobId: string) => Promise<void>
  cancelJob: (jobId: string) => Promise<void>
  removeJob: (jobId: string) => Promise<void>
  clearCompleted: () => Promise<void>
  fetchHistory: (page?: number, search?: string) => Promise<void>
  clearHistory: () => Promise<void>
  updateQueueItem: (jobId: string, updates: Partial<QueueItem>) => void
}

export const useDownloadStore = create<DownloadState>((set, get) => ({
  analysisResult: null,
  isAnalyzing: false,
  analyzeError: null,
  options: {},
  queue: [],
  isPolling: false,
  history: [],
  historyTotal: 0,
  historyPage: 1,

  analyzeUrl: async (url: string) => {
    set({ isAnalyzing: true, analyzeError: null })
    try {
      const result = await api.extractInfo([url], get().options)
      set({ analysisResult: result, isAnalyzing: false })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '分析失败'
      set({ analyzeError: msg, isAnalyzing: false })
    }
  },

  clearAnalysis: () => set({ analysisResult: null, analyzeError: null }),

  setOptions: (opts) => {
    set((s) => ({ options: { ...s.options, ...opts } }))
  },

  startDownload: async (urls: string[]) => {
    const result = await api.startDownload(urls, get().options)
    // 订阅该任务的进度更新
    wsClient.on(`job:${result.jobId}`, (msg) => {
      if (msg.type === 'progress') {
        get().updateQueueItem(result.jobId, {
          progress: msg.data as unknown as ProgressEvent,
        })
      } else if (msg.type === 'status_change') {
        get().updateQueueItem(result.jobId, {
          status: (msg.data.status as QueueItem['status']) || 'queued',
          title: (msg.data.title as string) || undefined,
          extractor: (msg.data.extractor as string) || undefined,
          thumbnail: (msg.data.thumbnail as string) || undefined,
        })
      } else if (msg.type === 'completed') {
        get().updateQueueItem(result.jobId, { status: 'completed' })
      } else if (msg.type === 'error') {
        get().updateQueueItem(result.jobId, {
          status: 'error',
          error_message: msg.data.message as string,
        })
      }
    })
    await get().fetchQueue()
    return result.jobId
  },

  fetchQueue: async () => {
    try {
      const queue = await api.getQueue()
      set({ queue })
    } catch {
      // 忽略轮询错误
    }
  },

  pauseJob: async (jobId: string) => {
    await api.updateQueueItem(jobId, 'pause')
    get().updateQueueItem(jobId, { status: 'paused' })
  },

  resumeJob: async (jobId: string) => {
    await api.updateQueueItem(jobId, 'resume')
    get().updateQueueItem(jobId, { status: 'queued' })
  },

  cancelJob: async (jobId: string) => {
    await api.updateQueueItem(jobId, 'cancel')
    get().updateQueueItem(jobId, { status: 'cancelled' })
  },

  removeJob: async (jobId: string) => {
    await api.removeQueueItem(jobId)
    set((s) => ({ queue: s.queue.filter((i) => i.job_id !== jobId) }))
  },

  clearCompleted: async () => {
    await api.clearQueue()
    set((s) => ({
      queue: s.queue.filter(
        (i) => !['completed', 'error', 'cancelled'].includes(i.status)
      ),
    }))
  },

  fetchHistory: async (page = 1, search = '') => {
    try {
      const result = await api.getHistory(page, 50, search)
      set({
        history: result.items,
        historyTotal: result.total,
        historyPage: result.page,
      })
    } catch {
      // 忽略
    }
  },

  clearHistory: async () => {
    await api.clearHistory()
    set({ history: [], historyTotal: 0 })
  },

  updateQueueItem: (jobId, updates) => {
    set((s) => ({
      queue: s.queue.map((i) => (i.job_id === jobId ? { ...i, ...updates } : i)),
    }))
  },
}))

// 初始化 WebSocket
wsClient.on('*', () => {
  // 全局进度已在 startDownload 中处理
})

wsClient.connect()
