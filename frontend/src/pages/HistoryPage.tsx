import { useEffect, useState } from 'react'
import { useDownloadStore } from '../stores/downloadStore'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { StatusBadge } from '../components/ui/Badge'

export function HistoryPage() {
  const { history, historyTotal, fetchHistory, clearHistory } = useDownloadStore()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchHistory(page, search)
  }, [page])

  const handleSearch = () => {
    setPage(1)
    fetchHistory(1, search)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">下载历史</h2>
          <p className="text-sm text-text-muted mt-1">{historyTotal} 条记录</p>
        </div>
        {historyTotal > 0 && (
          <Button variant="ghost" size="sm" onClick={clearHistory}>
            清空历史
          </Button>
        )}
      </div>

      {/* 搜索 */}
      <div className="flex gap-2">
        <Input
          placeholder="搜索标题或 URL..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          className="flex-1"
          icon={
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          }
        />
        <Button variant="secondary" onClick={handleSearch}>搜索</Button>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-surface-highlight flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2">暂无下载记录</h3>
          <p className="text-sm text-text-muted">
            完成下载后，记录将显示在这里
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((item, i) => (
            <Card key={item.job_id || i} hover>
              <div className="flex items-center gap-4">
                {item.thumbnail && (
                  <div className="shrink-0 w-[100px] h-[56px] rounded-lg overflow-hidden bg-surface-highlight">
                    <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{item.title || item.urls?.[0] || '未知'}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusBadge status={item.status} />
                    {item.extractor && (
                      <span className="text-[10px] text-text-muted uppercase">{item.extractor}</span>
                    )}
                    {item.completed_at && (
                      <span className="text-[10px] text-text-muted">
                        {new Date(item.completed_at).toLocaleString('zh-CN')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}

          {/* 分页 */}
          {historyTotal > 50 && (
            <div className="flex justify-center gap-2 pt-4">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                上一页
              </Button>
              <span className="px-3 py-1.5 text-sm text-text-secondary">
                {page} / {Math.ceil(historyTotal / 50)}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= Math.ceil(historyTotal / 50)}
                onClick={() => setPage((p) => p + 1)}
              >
                下一页
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
