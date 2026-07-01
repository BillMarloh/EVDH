import { useMemo, useState } from 'react'
import type { FormatInfo } from '../../lib/api'
import { Badge } from '../ui/Badge'

interface FormatSelectorProps {
  formats: FormatInfo[]
  selected: string
  onSelect: (formatId: string) => void
}

export function FormatSelector({ formats, selected, onSelect }: FormatSelectorProps) {
  const [filter, setFilter] = useState<'all' | 'video' | 'audio'>('all')

  const filtered = useMemo(() => {
    if (filter === 'video') return formats.filter((f) => f.has_video)
    if (filter === 'audio') return formats.filter((f) => f.has_audio && !f.has_video)
    return formats
  }, [formats, filter])

  const quickFormats = useMemo(() => {
    // 智能推荐常用格式组合
    const bestVideo = formats.find((f) => f.has_video && f.has_audio && f.height)
    const bestVideoOnly = formats.find((f) => f.has_video && !f.has_audio && f.height)
    const bestAudio = formats.find((f) => f.has_audio && !f.has_video)
    const worst = formats[formats.length - 1]

    return [
      { id: 'bv*+ba/b', label: '最佳质量', desc: '自动选择最佳视频+音频' },
      { id: 'bv*+ba', label: '最佳视频+音频', desc: '分别下载最佳视频和音频然后合并' },
      { id: 'bv[height<=1080]+ba/b', label: '1080p', desc: '最高 1080p' },
      { id: 'bv[height<=720]+ba/b', label: '720p', desc: '最高 720p' },
      { id: 'ba/b', label: '仅音频', desc: '最佳音频' },
      { id: 'wv*+wa/w', label: '最低质量', desc: '最小文件' },
    ]
  }, [formats])

  const formatSize = (f: FormatInfo): string => {
    const size = f.filesize || f.filesize_approx
    if (!size) return '-'
    if (size > 1073741824) return `${(size / 1073741824).toFixed(1)} GB`
    if (size > 1048576) return `${(size / 1048576).toFixed(1)} MB`
    if (size > 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${size} B`
  }

  return (
    <div className="space-y-4">
      {/* 快捷格式选择 */}
      <div className="grid grid-cols-6 gap-2">
        {quickFormats.map((qf) => (
          <button
            key={qf.id}
            onClick={() => onSelect(qf.id)}
            className={`
              p-3 rounded-xl border text-left transition-all duration-200
              ${selected === qf.id
                ? 'border-accent bg-accent/10 shadow-sm'
                : 'border-border-default bg-surface-elevated hover:border-border-strong'
              }
            `}
          >
            <div className="text-sm font-semibold">{qf.label}</div>
            <div className="text-[10px] text-text-muted mt-0.5">{qf.desc}</div>
          </button>
        ))}
      </div>

      {/* 筛选和列表 */}
      <div className="flex items-center gap-2">
        {(['all', 'video', 'audio'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`
              px-3 py-1 text-xs rounded-lg transition-colors
              ${filter === f
                ? 'bg-accent/15 text-accent-light'
                : 'text-text-muted hover:text-text-secondary'
              }
            `}
          >
            {f === 'all' ? '全部' : f === 'video' ? '视频' : '音频'}
          </button>
        ))}
        <span className="ml-auto text-xs text-text-muted">
          共 {filtered.length} 个格式
        </span>
      </div>

      {/* 格式列表 */}
      <div className="max-h-[300px] overflow-y-auto rounded-xl border border-border-subtle">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-surface-elevated/95 backdrop-blur-sm">
            <tr className="text-xs text-text-muted">
              <th className="text-left px-4 py-2.5 font-medium">格式ID</th>
              <th className="text-left px-4 py-2.5 font-medium">扩展名</th>
              <th className="text-left px-4 py-2.5 font-medium">分辨率</th>
              <th className="text-left px-4 py-2.5 font-medium">编码</th>
              <th className="text-left px-4 py-2.5 font-medium">码率</th>
              <th className="text-right px-4 py-2.5 font-medium">大小</th>
              <th className="text-left px-4 py-2.5 font-medium">备注</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((fmt) => {
              const isSelected = selected === fmt.format_id
              return (
                <tr
                  key={fmt.format_id}
                  onClick={() => onSelect(fmt.format_id)}
                  className={`
                    cursor-pointer transition-colors border-t border-border-subtle
                    ${isSelected
                      ? 'bg-accent/10'
                      : 'hover:bg-surface-highlight'
                    }
                  `}
                >
                  <td className="px-4 py-2.5 font-mono text-xs">
                    <span className={isSelected ? 'text-accent-light' : 'text-text-primary'}>
                      {fmt.format_id}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">{fmt.ext}</td>
                  <td className="px-4 py-2.5">
                    {fmt.resolution ? (
                      <Badge variant={fmt.height && fmt.height >= 2160 ? 'accent' : 'default'} size="sm">
                        {fmt.resolution}
                        {fmt.fps && fmt.fps > 30 ? ` ${fmt.fps}fps` : ''}
                      </Badge>
                    ) : (
                      <span className="text-text-muted">-</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-col gap-0.5">
                      {fmt.has_video && (
                        <span className="text-xs text-text-secondary">{fmt.vcodec || 'unknown'}</span>
                      )}
                      {fmt.has_audio && (
                        <span className="text-xs text-text-muted">{fmt.acodec || 'unknown'}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-text-secondary font-mono">
                    {fmt.tbr ? `${Math.round(fmt.tbr)}k` : '-'}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-right text-text-muted font-mono">
                    {formatSize(fmt)}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-text-muted max-w-[140px] truncate">
                    {fmt.format_note || '-'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
