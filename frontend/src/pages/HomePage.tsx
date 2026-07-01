import { useState, useCallback, useEffect } from 'react'
import { useDownloadStore } from '../stores/downloadStore'
import { useSettingsStore } from '../stores/settingsStore'
import { Button } from '../components/ui/Button'
import { Input, Textarea } from '../components/ui/Input'
import { Card, CardHeader, CardContent } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Skeleton } from '../components/ui/Skeleton'
import { FormatSelector } from '../components/download/FormatSelector'
import { OptionsPanel } from '../components/download/OptionsPanel'
import { TemplateBuilder } from '../components/download/TemplateBuilder'
import { PlaylistBrowser } from '../components/download/PlaylistBrowser'
import type { FormatInfo } from '../lib/api'

export function HomePage() {
  const {
    analysisResult, isAnalyzing, analyzeError,
    options, analyzeUrl, clearAnalysis,
    startDownload, setOptions,
  } = useDownloadStore()
  const settings = useSettingsStore()

  const [url, setUrl] = useState('')
  const [selectedFormat, setSelectedFormat] = useState('')
  const [isDownloading, setIsDownloading] = useState(false)
  const [showTemplateBuilder, setShowTemplateBuilder] = useState(false)

  // 加载设置
  useEffect(() => { settings.loadSettings() }, [])

  const handleAnalyze = useCallback(async () => {
    const trimmed = url.trim()
    if (!trimmed) return

    const urls = trimmed.split('\n').filter(Boolean)
    if (urls.length === 0) return

    // 自动附加默认代理
    if (!options.proxy && settings.defaultProxy) {
      setOptions({ proxy: settings.defaultProxy })
    }

    console.log('[HomePage] 开始分析:', urls[0])
    try {
      await analyzeUrl(urls[0])
    } catch (e: unknown) {
      console.error('[HomePage] 分析失败:', e)
    }
  }, [url, analyzeUrl, options.proxy, settings.defaultProxy])

  const handleDownload = useCallback(async () => {
    const trimmed = url.trim()
    if (!trimmed) return

    const urls = trimmed.split('\n').filter(Boolean)
    if (urls.length === 0) return

    setIsDownloading(true)
    try {
      const format = selectedFormat || 'bv*+ba/b'
      setOptions({ format })
      await startDownload(urls)
      setUrl('')
      clearAnalysis()
    } catch (e) {
      console.error('下载启动失败:', e)
    } finally {
      setIsDownloading(false)
    }
  }, [url, selectedFormat, options])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 页面标题 */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">下载视频</h2>
        <p className="text-sm text-text-muted mt-1">粘贴链接，选择格式，开始下载</p>
      </div>

      {/* URL 输入区 */}
      <Card className="!p-6 gradient-border">
        <div className="flex gap-3 items-start">
          <div className="flex-1">
            <Textarea
              placeholder="粘贴视频链接...&#10;&#10;支持批量添加，每行一个链接&#10;支持 YouTube、Bilibili、Twitter、TikTok 等 938+ 个网站"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                if (analysisResult) clearAnalysis()
              }}
              rows={3}
              className="text-sm"
            />
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <Button
              onClick={handleAnalyze}
              loading={isAnalyzing}
              size="lg"
              className="min-w-[120px]"
              icon={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            >
              分析链接
            </Button>
            <Button
              onClick={handleDownload}
              loading={isDownloading}
              disabled={!url.trim()}
              variant="secondary"
              size="lg"
              className="min-w-[120px]"
              icon={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 11l5 5m0 0l5-5m-5 5V3" />
                </svg>
              }
            >
              直接下载
            </Button>
          </div>
        </div>

        {/* 错误 */}
        {analyzeError && (
          <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400 animate-slide-up">
            {analyzeError}
          </div>
        )}

        {/* 加载状态 */}
        {isAnalyzing && (
          <div className="mt-4 space-y-3 animate-fade-in">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" lines={3} />
          </div>
        )}
      </Card>

      {/* 分析结果 */}
      {analysisResult && !isAnalyzing && (
        <div className="space-y-6 animate-slide-up">
          {/* 视频信息卡片 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Badge variant="accent" size="md">{analysisResult.extractor}</Badge>
                {analysisResult.is_playlist && (
                  <Badge variant="info" size="md">播放列表 · {analysisResult.playlist_count} 个视频</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-5">
                {/* 缩略图 */}
                {analysisResult.thumbnail && (
                  <div className="shrink-0 w-[200px] h-[112px] rounded-xl overflow-hidden bg-surface-highlight">
                    <img
                      src={analysisResult.thumbnail}
                      alt={analysisResult.title || ''}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold truncate">{analysisResult.title || '未知标题'}</h3>
                  <div className="flex flex-wrap gap-3 mt-2 text-sm text-text-secondary">
                    {analysisResult.uploader && <span>{analysisResult.uploader}</span>}
                    {analysisResult.duration && (
                      <span>{formatDuration(analysisResult.duration)}</span>
                    )}
                    {analysisResult.view_count != null && (
                      <span>{formatNumber(analysisResult.view_count)} 次观看</span>
                    )}
                    {analysisResult.upload_date && (
                      <span>{analysisResult.upload_date}</span>
                    )}
                  </div>
                  {analysisResult.description && (
                    <p className="mt-2 text-sm text-text-muted line-clamp-2">
                      {analysisResult.description}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 播放列表浏览器 */}
          {analysisResult.is_playlist && (
            <PlaylistBrowser
              result={analysisResult}
              onAddToQueue={async (urls) => {
                for (const u of urls) {
                  try { await startDownload([u]) } catch {}
                }
              }}
            />
          )}

          {/* 格式选择器 */}
          {!analysisResult.is_playlist && analysisResult.formats.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold">可用格式</h3>
                <span className="text-xs text-text-muted">{analysisResult.formats.length} 个格式</span>
              </CardHeader>
              <CardContent>
                <FormatSelector
                  formats={analysisResult.formats}
                  selected={selectedFormat}
                  onSelect={setSelectedFormat}
                />
              </CardContent>
            </Card>
          )}

          {/* 选项面板 */}
          <OptionsPanel
            options={options}
            onChange={setOptions}
            onOpenTemplateBuilder={() => setShowTemplateBuilder(true)}
          />

          {/* 模板构建器 */}
          <TemplateBuilder
            open={showTemplateBuilder}
            onClose={() => setShowTemplateBuilder(false)}
            template={options.output_template || '%(title)s [%(id)s].%(ext)s'}
            onApply={(tpl) => setOptions({ output_template: tpl })}
          />

          {/* 下载按钮 */}
          <div className="flex justify-center pb-8">
            <Button
              onClick={handleDownload}
              loading={isDownloading}
              size="lg"
              className="px-12 py-4 text-lg rounded-2xl shadow-xl shadow-accent/30 animate-pulse-glow"
              icon={
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 11l5 5m0 0l5-5m-5 5V3" />
                </svg>
              }
            >
              开始下载
            </Button>
          </div>
        </div>
      )}

      {/* 空状态 */}
      {!analysisResult && !isAnalyzing && !url.trim() && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-accent/10 flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-accent-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2">粘贴视频链接开始</h3>
          <p className="text-sm text-text-muted max-w-md">
            支持 YouTube、Bilibili、Twitter、TikTok、Twitch 等 938+ 个网站。
            <br />可以下载视频、提取音频、下载字幕、缩略图等。
          </p>
        </div>
      )}
    </div>
  )
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatNumber(n: number): string {
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}亿`
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
  return n.toLocaleString()
}
