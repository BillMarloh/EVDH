import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { Skeleton } from '../components/ui/Skeleton'

interface Extractor {
  name: string
  working: boolean
  description: string
}

export function ExtractorsPage() {
  const [extractors, setExtractors] = useState<Extractor[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.listExtractors().then((data) => {
      setExtractors(data.extractors || [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const filtered = search.trim()
    ? extractors.filter(
        (e) =>
          e.name.toLowerCase().includes(search.toLowerCase()) ||
          (e.description || '').toLowerCase().includes(search.toLowerCase())
      )
    : extractors

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">支持站点</h2>
        <p className="text-sm text-text-muted mt-1">
          yt-dlp 支持从以下 {extractors.length} 个网站下载视频和音频
        </p>
      </div>

      <Input
        placeholder="搜索站点名称..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        icon={
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        }
      />

      {loading ? (
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 max-h-[calc(100vh-260px)] overflow-y-auto pr-1">
          {filtered.map((ext) => (
            <Card
              key={ext.name}
              hover
              className="!p-3 !rounded-xl"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold font-mono">{ext.name}</span>
                {ext.working ? (
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="可用" />
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400" title="可能有问题" />
                )}
              </div>
              {ext.description && (
                <p className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                  {ext.description}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
