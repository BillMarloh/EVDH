import { useState, useMemo } from 'react'
import { Dialog } from '../ui/Dialog'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'

interface TemplateBuilderProps {
  open: boolean
  onClose: () => void
  template: string
  onApply: (template: string) => void
}

const OUTPUT_FIELDS = [
  { field: 'title', desc: '视频标题', example: 'My Video Title' },
  { field: 'id', desc: '视频 ID', example: 'dQw4w9WgXcQ' },
  { field: 'ext', desc: '文件扩展名', example: 'mp4' },
  { field: 'uploader', desc: '上传者名称', example: 'ChannelName' },
  { field: 'uploader_id', desc: '上传者 ID', example: 'UC...' },
  { field: 'upload_date', desc: '上传日期', example: '20231225' },
  { field: 'duration', desc: '时长(秒)', example: '180' },
  { field: 'view_count', desc: '播放数', example: '1000000' },
  { field: 'like_count', desc: '点赞数', example: '50000' },
  { field: 'resolution', desc: '分辨率', example: '1920x1080' },
  { field: 'format_id', desc: '格式 ID', example: '137' },
  { field: 'format', desc: '格式名称', example: '1080p - mp4' },
  { field: 'playlist', desc: '播放列表标题', example: 'My Playlist' },
  { field: 'playlist_index', desc: '播放列表序号', example: '01' },
  { field: 'playlist_count', desc: '播放列表总数', example: '10' },
  { field: 'playlist_id', desc: '播放列表 ID', example: 'PL...' },
  { field: 'channel', desc: '频道名', example: 'MyChannel' },
  { field: 'channel_id', desc: '频道 ID', example: 'UC...' },
  { field: 'timestamp', desc: '当前时间戳', example: '1703520000' },
  { field: 'epoch', desc: 'UNIX 时间戳', example: '1703520000' },
]

const CATEGORIES: Record<string, { field: string; desc: string }[]> = {
  '基本信息': [
    { field: 'title', desc: '视频标题' },
    { field: 'id', desc: '视频 ID' },
    { field: 'ext', desc: '文件扩展名' },
  ],
  '上传者': [
    { field: 'uploader', desc: '上传者名称' },
    { field: 'uploader_id', desc: '上传者 ID' },
    { field: 'channel', desc: '频道名' },
    { field: 'channel_id', desc: '频道 ID' },
  ],
  '统计': [
    { field: 'view_count', desc: '播放数' },
    { field: 'like_count', desc: '点赞数' },
    { field: 'duration', desc: '时长(秒)' },
    { field: 'upload_date', desc: '上传日期' },
  ],
  '格式': [
    { field: 'format_id', desc: '格式 ID' },
    { field: 'format', desc: '格式名称' },
    { field: 'resolution', desc: '分辨率' },
    { field: 'fps', desc: '帧率' },
  ],
  '播放列表': [
    { field: 'playlist', desc: '播放列表标题' },
    { field: 'playlist_index', desc: '序号' },
    { field: 'playlist_count', desc: '总数' },
    { field: 'playlist_id', desc: 'ID' },
  ],
}

export function TemplateBuilder({ open, onClose, template, onApply }: TemplateBuilderProps) {
  const [current, setCurrent] = useState(template)

  const preview = useMemo(() => {
    return current
      .replace(/%\(title\)s/g, 'My Video Title')
      .replace(/%\(id\)s/g, 'dQw4w9WgXcQ')
      .replace(/%\(ext\)s/g, 'mp4')
      .replace(/%\(uploader\)s/g, 'ChannelName')
      .replace(/%\(upload_date\)s/g, '20231225')
      .replace(/%\(resolution\)s/g, '1920x1080')
      .replace(/%\(duration\)s/g, '180')
      .replace(/%\(playlist_index\)s/g, '01')
      .replace(/%\([a-z_]+\)\d*d/g, '1')  // 数字占位
  }, [current])

  const insertField = (field: string) => {
    setCurrent((c) => c + `%( ${field} )s`)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }} title="输出模板构建器">
      <div className="space-y-4">
        {/* 模板输入 */}
        <Input
          label="模板字符串"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />

        {/* 实时预览 */}
        <div className="p-3 rounded-xl bg-surface-highlight border border-border-subtle">
          <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">预览</p>
          <p className="text-sm font-mono text-text-primary break-all">{preview}</p>
        </div>

        {/* 字段选择器 */}
        {Object.entries(CATEGORIES).map(([cat, fields]) => (
          <div key={cat}>
            <p className="text-xs font-medium text-text-muted mb-2">{cat}</p>
            <div className="flex flex-wrap gap-1.5">
              {fields.map(({ field, desc }) => (
                <button
                  key={field}
                  onClick={() => insertField(field)}
                  className="px-2 py-1 rounded-lg text-xs bg-surface-elevated border border-border-subtle
                           text-text-secondary hover:text-accent-light hover:border-accent/30
                           transition-all duration-150 cursor-pointer"
                  title={desc}
                >
                  %({field})s
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* 操作 */}
        <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
          <Button variant="ghost" onClick={onClose}>取消</Button>
          <Button onClick={() => { onApply(current); onClose() }}>应用模板</Button>
        </div>
      </div>
    </Dialog>
  )
}
