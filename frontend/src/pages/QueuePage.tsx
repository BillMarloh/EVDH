import { useEffect, useRef, useCallback } from 'react'
import { useDownloadStore } from '../stores/downloadStore'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { StatusBadge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { SpeedChart } from '../components/progress/SpeedChart'
import type { QueueItem, ProgressEvent } from '../lib/api'

export function QueuePage() {
  const { queue, fetchQueue, pauseJob, cancelJob, removeJob, clearCompleted } = useDownloadStore()

  useEffect(() => {
    fetchQueue()
    const interval = setInterval(fetchQueue, 2000)
    return () => clearInterval(interval)
  }, [fetchQueue])

  const activeQueue = queue.filter(
    (q) => !['completed', 'error', 'cancelled'].includes(q.status)
  )
  const completedQueue = queue.filter(
    (q) => ['completed', 'error', 'cancelled'].includes(q.status)
  )

  const totalSpeed = activeQueue.reduce((sum, q) =>
    sum + (q.progress?.speed || 0), 0
  )

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">下载队列</h2>
          <p className="text-sm text-text-muted mt-1">
            {activeQueue.length} 个进行中
            {totalSpeed > 0 && (
              <span className="ml-3 text-accent-light font-mono">
                {(totalSpeed / 1048576).toFixed(1)} MB/s
              </span>
            )}
            <span className="mx-2">·</span>
            {completedQueue.length} 个已完成
          </p>
        </div>
        <div className="flex gap-2">
          {completedQueue.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearCompleted}>
              清除已完成
            </Button>
          )}
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-surface-highlight flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2">队列为空</h3>
          <p className="text-sm text-text-muted">去首页添加视频链接，开始下载</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* 活动任务 */}
          {activeQueue.map((item) => (
            <QueueJobCard
              key={item.job_id}
              item={item}
              onPause={pauseJob}
              onCancel={cancelJob}
              onRemove={removeJob}
            />
          ))}

          {/* 已完成 */}
          {completedQueue.length > 0 && (
            <>
              <h3 className="text-sm font-medium text-text-muted pt-4 pb-1 uppercase tracking-wider">
                已完成 ({completedQueue.length})
              </h3>
              {completedQueue.map((item) => (
                <QueueJobCard
                  key={item.job_id}
                  item={item}
                  onPause={pauseJob}
                  onCancel={cancelJob}
                  onRemove={removeJob}
                  done
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// 每个下载任务的速度历史记录
const speedHistories: Record<string, number[]> = {}

function QueueJobCard({
  item, onPause, onCancel, onRemove, done = false,
}: {
  item: QueueItem
  onPause: (id: string) => void
  onCancel: (id: string) => void
  onRemove: (id: string) => void
  done?: boolean
}) {
  const progress = item.progress

  // 记录速度历史
  if (progress?.speed && item.status === 'downloading') {
    if (!speedHistories[item.job_id]) {
      speedHistories[item.job_id] = []
    }
    const history = speedHistories[item.job_id]
    if (history.length === 0 || history[history.length - 1] !== progress.speed) {
      history.push(progress.speed)
      if (history.length > 60) history.shift()
    }
  }

  // 完成后清理
  if (done && speedHistories[item.job_id]) {
    delete speedHistories[item.job_id]
  }

  const speedData = speedHistories[item.job_id] || []
  const progressVariant = item.status === 'completed' ? 'success' : item.status === 'error' ? 'error' : 'accent'

  return (
    <Card className={`${done ? 'opacity-60' : ''} transition-all duration-300`}>
      {/* 主行 */}
      <div className="flex gap-4">
        {/* 缩略图 */}
        {item.thumbnail && (
          <div className="shrink-0 w-[140px] h-[78px] rounded-xl overflow-hidden bg-surface-highlight relative">
            <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />
            {item.duration && (
              <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-[10px] text-white font-mono">
                {formatDuration(item.duration)}
              </span>
            )}
          </div>
        )}

        {/* 信息区 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <h3 className="font-semibold text-sm truncate max-w-[400px]">
              {item.title || item.urls?.[0] || '未知'}
            </h3>
            <StatusBadge status={item.status} />
            {item.extractor && (
              <span className="text-[10px] text-text-muted uppercase bg-surface-highlight px-1.5 py-0.5 rounded">
                {item.extractor}
              </span>
            )}
          </div>

          {/* 进度条 */}
          {item.status === 'downloading' && progress && (
            <div className="space-y-2">
              <Progress value={progress.percent} variant="accent" size="md" animated />
              <div className="flex items-center gap-4 text-xs">
                <span className="text-text-primary font-mono font-medium">{progress.percent_str}</span>
                <span className="text-text-muted font-mono">{progress.speed_str || '--'}</span>
                <span className="text-text-muted">ETA <span className="font-mono">{progress.eta_str || '...'}</span></span>
                {progress.total_bytes && (
                  <span className="text-text-muted font-mono">
                    {formatBytes(progress.downloaded_bytes)} / {formatBytes(progress.total_bytes)}
                  </span>
                )}
              </div>
              {/* 速度迷你图 */}
              {speedData.length > 2 && (
                <div className="mt-1 pt-2 border-t border-border-subtle">
                  <div className="flex items-center gap-2 text-[10px] text-text-muted mb-1">
                    <span>速度趋势</span>
                    <span className="font-mono">
                      {(speedData[speedData.length - 1] / 1048576).toFixed(1)} MB/s
                    </span>
                  </div>
                  <SpeedChart dataPoints={speedData} height={36} />
                </div>
              )}
              {/* 分片进度 */}
              {progress.fragment_count && progress.fragment_count > 1 && (
                <div className="text-[10px] text-text-muted">
                  分片: {progress.fragment_index} / {progress.fragment_count}
                </div>
              )}
            </div>
          )}

          {/* 提取中 */}
          {item.status === 'extracting' && (
            <div className="mt-2">
              <Progress value={30} animated variant="default" size="sm" />
              <p className="text-xs text-text-muted mt-1 animate-pulse">正在解析视频信息...</p>
            </div>
          )}

          {/* 排队中 */}
          {item.status === 'queued' && (
            <p className="text-xs text-text-muted mt-1">等待下载...</p>
          )}

          {/* 暂停 */}
          {item.status === 'paused' && (
            <p className="text-xs text-amber-400 mt-1">已暂停</p>
          )}

          {/* 错误 */}
          {item.status === 'error' && item.error_message && (
            <div className="mt-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
              <p className="text-xs text-red-400 break-all">{item.error_message}</p>
            </div>
          )}

          {/* 完成信息 */}
          {item.status === 'completed' && (
            <p className="text-xs text-emerald-400 mt-1">
              ✓ 下载完成
              {item.completed_at && ` · ${new Date(item.completed_at).toLocaleString('zh-CN')}`}
            </p>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex items-start gap-1 shrink-0">
          {!done && item.status === 'downloading' && (
            <Button variant="ghost" size="sm" onClick={() => onPause(item.job_id)} title="暂停">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6" />
              </svg>
            </Button>
          )}
          {!done && item.status === 'paused' && (
            <Button variant="ghost" size="sm" onClick={() => onPause(item.job_id)} title="继续">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              </svg>
            </Button>
          )}
          {!done && (
            <Button variant="ghost" size="sm" onClick={() => onCancel(item.job_id)} title="取消">
              <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          )}
          {done && (
            <Button variant="ghost" size="sm" onClick={() => onRemove(item.job_id)} title="移除">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatBytes(bytes: number): string {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${bytes} B`
}
