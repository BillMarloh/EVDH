import { useState, useMemo } from 'react'
import { Card, CardHeader, CardContent } from '../ui/Card'
import { Button } from '../ui/Button'
import { Switch } from '../ui/Switch'
import { Badge } from '../ui/Badge'
import type { ExtractResult } from '../../lib/api'

interface PlaylistBrowserProps {
  result: ExtractResult
  onAddToQueue: (urls: string[]) => void
}

export function PlaylistBrowser({ result, onAddToQueue }: PlaylistBrowserProps) {
  const entries = result.playlist_entries || []
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [selectAll, setSelectAll] = useState(false)

  const toggleAll = () => {
    if (selectAll) {
      setSelected(new Set())
    } else {
      setSelected(new Set(entries.map((_, i) => i)))
    }
    setSelectAll(!selectAll)
  }

  const toggleOne = (index: number) => {
    const next = new Set(selected)
    if (next.has(index)) {
      next.delete(index)
    } else {
      next.add(index)
    }
    setSelected(next)
    setSelectAll(next.size === entries.length)
  }

  const selectedUrls = useMemo(() => {
    return entries
      .filter((_, i) => selected.has(i))
      .map((e) => e.url as string)
      .filter(Boolean)
  }, [selected, entries])

  const totalDuration = useMemo(() => {
    return entries
      .filter((_, i) => selected.has(i) || selected.size === 0)
      .reduce((sum, e) => sum + (e.duration as number || 0), 0)
  }, [selected, entries])

  if (!result.is_playlist || !entries.length) return null

  return (
    <Card className="animate-slide-up">
      <CardHeader>
        <div className="flex items-center gap-3">
          <h3 className="font-semibold">播放列表内容</h3>
          <Badge variant="info" size="md">
            {result.playlist_count || entries.length} 个视频
          </Badge>
          {selected.size > 0 && (
            <Badge variant="accent" size="md">
              已选 {selected.size} 个
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={toggleAll}>
            {selectAll ? '取消全选' : '全选'}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const urls = selectedUrls.length > 0
                ? selectedUrls
                : entries.map((e) => e.url as string).filter(Boolean)
              onAddToQueue(urls)
            }}
            icon={
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
              </svg>
            }
          >
            加入下载队列
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="max-h-[400px] overflow-y-auto space-y-1">
          {entries.map((entry, i) => (
            <label
              key={i}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer
                transition-all duration-150
                ${selected.has(i)
                  ? 'bg-accent/10 border border-accent/20'
                  : 'hover:bg-surface-highlight border border-transparent'
                }
              `}
            >
              <div className="shrink-0 w-4 h-4 rounded-md border-2 flex items-center justify-center
                            transition-all duration-150"
                style={{
                  borderColor: selected.has(i) ? '#7c3aed' : '#3a3a4e',
                  backgroundColor: selected.has(i) ? '#7c3aed' : 'transparent',
                }}
              >
                {selected.has(i) && (
                  <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <input
                type="checkbox"
                checked={selected.has(i)}
                onChange={() => toggleOne(i)}
                className="hidden"
              />
              <span className="text-xs text-text-muted font-mono w-6">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{String(entry.title || '未知')}</p>
                {entry.duration ? (
                  <p className="text-[10px] text-text-muted">{formatDuration(entry.duration as number)}</p>
                ) : null}
              </div>
            </label>
          ))}
        </div>
      </CardContent>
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
