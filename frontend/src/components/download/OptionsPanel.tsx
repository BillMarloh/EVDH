import { useState } from 'react'
import type { DownloadOptions } from '../../lib/api'
import { Input, Textarea } from '../ui/Input'
import { Select } from '../ui/Select'
import { Switch } from '../ui/Switch'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'

interface OptionsPanelProps {
  options: DownloadOptions
  onChange: (opts: Partial<DownloadOptions>) => void
  onOpenTemplateBuilder?: () => void
}

// === 数据常量 ===
const audioFormats = [
  { value: 'best', label: '最佳质量' }, { value: 'mp3', label: 'MP3' },
  { value: 'aac', label: 'AAC' }, { value: 'm4a', label: 'M4A' },
  { value: 'opus', label: 'Opus' }, { value: 'flac', label: 'FLAC (无损)' },
  { value: 'wav', label: 'WAV (无损)' }, { value: 'vorbis', label: 'Ogg Vorbis' },
]
const audioQualities = [
  { value: '0', label: '最佳 (0)' }, { value: '2', label: '高 (2)' },
  { value: '5', label: '标准 (5)' }, { value: '7', label: '中 (7)' }, { value: '10', label: '低 (10)' },
]
const remuxFormats = [
  { value: '', label: '不转换' }, { value: 'mp4', label: 'MP4' }, { value: 'mkv', label: 'MKV' },
  { value: 'mov', label: 'MOV' }, { value: 'avi', label: 'AVI' },
  { value: 'flv', label: 'FLV' }, { value: 'webm', label: 'WebM' },
]
const recodeFormats = [
  { value: '', label: '不重新编码' }, { value: 'mp4', label: 'MP4 (H.264)' },
  { value: 'mkv', label: 'MKV (H.264)' }, { value: 'webm', label: 'WebM (VP9)' },
]
const subFormats = [
  { value: 'best', label: '最佳' }, { value: 'srt', label: 'SRT' },
  { value: 'ass', label: 'ASS' }, { value: 'vtt', label: 'WebVTT' },
]
const impersonateTargets = [
  { value: '', label: '不使用' }, { value: 'chrome', label: 'Chrome' },
  { value: 'chrome:windows', label: 'Chrome (Windows)' },
  { value: 'firefox', label: 'Firefox' }, { value: 'edge', label: 'Edge' },
  { value: 'safari', label: 'Safari' },
]
const externalDownloaders = [
  { value: '', label: '原生 (推荐)' }, { value: 'aria2c', label: 'aria2c' },
  { value: 'ffmpeg', label: 'FFmpeg' }, { value: 'curl', label: 'curl' }, { value: 'wget', label: 'wget' },
]
const fixupPolicies = [
  { value: '', label: '自动检测' }, { value: 'never', label: '不修复' },
  { value: 'warn', label: '警告' }, { value: 'detect_or_warn', label: '检测或警告' },
  { value: 'force', label: '强制修复' },
]
const concatPolicies = [
  { value: 'never', label: '不合拼' }, { value: 'always', label: '始终合拼' },
  { value: 'multi_video', label: '仅多视频合拼' },
]

const PRESETS: Record<string, Partial<DownloadOptions>> = {
  'audio-mp3': { extract_audio: true, audio_format: 'mp3', audio_quality: '0' },
  'audio-flac': { extract_audio: true, audio_format: 'flac', audio_quality: '0' },
  '1080p-mp4': { format: 'bv[height<=1080]+ba/b', remux_video: 'mp4' },
  '4k-mkv': { format: 'bv[height<=2160]+ba/b', remux_video: 'mkv' },
  'subs-only': { write_subs: true, write_auto_subs: true, skip_download: true },
}

// === 折叠区块组件 ===
function OptionSection({ title, children, defaultOpen = false }: {
  title: string; children: React.ReactNode; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-border-subtle last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-5 py-3 text-sm font-medium
                   text-text-primary hover:bg-surface-highlight/50 transition-colors"
      >
        <span>{title}</span>
        <svg className={`w-4 h-4 text-text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="px-5 pb-4 space-y-3 animate-slide-down">{children}</div>}
    </div>
  )
}

export function OptionsPanel({ options, onChange, onOpenTemplateBuilder }: OptionsPanelProps) {
  const [presetName, setPresetName] = useState('')

  const applyPreset = (key: string) => {
    const preset = PRESETS[key]
    if (preset) {
      onChange(preset)
      setPresetName(key)
    }
  }

  return (
    <Card className="!p-0 overflow-hidden">
      {/* 预设快捷栏 */}
      <div className="px-5 py-3 border-b border-border-subtle bg-surface-highlight/30">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-text-muted mr-1">快捷预设:</span>
          {Object.entries(PRESETS).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => applyPreset(key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-200
                ${presetName === key
                  ? 'bg-accent/20 text-accent-light border border-accent/30'
                  : 'bg-surface-elevated text-text-secondary border border-border-subtle hover:border-border-default'
                }`}
            >
              {key === 'audio-mp3' ? '🎵 MP3' :
               key === 'audio-flac' ? '🎼 无损' :
               key === '1080p-mp4' ? '📺 1080p' :
               key === '4k-mkv' ? '🎬 4K' : '💬 字幕'}
            </button>
          ))}
          {presetName && (
            <button onClick={() => { onChange({}); setPresetName('') }}
              className="text-[10px] text-text-muted hover:text-text-secondary ml-1">
              清除
            </button>
          )}
        </div>
      </div>

      {/* === 1. 输出设置 === */}
      <OptionSection title="📁 输出设置" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <Input label="输出目录" placeholder="C:\Downloads"
            value={options.output_dir || ''}
            onChange={(e) => onChange({ output_dir: e.target.value })} />
          <div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input label="输出模板" placeholder="%(title)s [%(id)s].%(ext)s"
                  value={options.output_template || ''}
                  onChange={(e) => onChange({ output_template: e.target.value })} />
              </div>
              {onOpenTemplateBuilder && (
                <button
                  type="button"
                  onClick={onOpenTemplateBuilder}
                  className="shrink-0 px-3 py-2 text-xs rounded-xl border border-border-default
                           text-text-secondary hover:text-accent-light hover:border-accent/30
                           transition-all duration-200 bg-surface-elevated"
                >
                  模板助手
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Switch label="限制文件名(ASCII)" checked={!!options.restrict_filenames}
            onCheckedChange={(v) => onChange({ restrict_filenames: v })} />
          <Switch label="Windows 兼容文件名" checked={options.windows_filenames !== false}
            onCheckedChange={(v) => onChange({ windows_filenames: v })} />
          <Switch label="禁止覆盖已有文件" checked={!!options.no_overwrites}
            onCheckedChange={(v) => onChange({ no_overwrites: v })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Switch label="断点续传" checked={options.continue_dl !== false}
            onCheckedChange={(v) => onChange({ continue_dl: v })} />
          <Switch label="写入 .description" checked={!!options.write_description}
            onCheckedChange={(v) => onChange({ write_description: v })} />
          <Switch label="写入 info.json" checked={!!options.write_info_json}
            onCheckedChange={(v) => onChange({ write_info_json: v })} />
        </div>
      </OptionSection>

      {/* === 2. 格式选择 === */}
      <OptionSection title="🎯 格式选择">
        <Select label="合并输出格式"
          value={options.remux_video || ''}
          onValueChange={(v) => onChange({ remux_video: v || undefined })}
          options={remuxFormats} />
        <Select label="重新编码为"
          value={options.recode_video || ''}
          onValueChange={(v) => onChange({ recode_video: v || undefined })}
          options={recodeFormats} />
        <Input label="自定义格式字符串 (-f)"
          placeholder="bv*+ba/b"
          value={options.format || ''}
          onChange={(e) => onChange({ format: e.target.value || undefined })} />
      </OptionSection>

      {/* === 3. 音频提取 === */}
      <OptionSection title="🎵 音频提取">
        <Switch label="提取音频" checked={!!options.extract_audio}
          onCheckedChange={(v) => onChange({ extract_audio: v })} />
        {options.extract_audio && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Select label="音频格式" value={options.audio_format || 'best'}
              onValueChange={(v) => onChange({ audio_format: v })} options={audioFormats} />
            <Select label="音频质量" value={options.audio_quality || '5'}
              onValueChange={(v) => onChange({ audio_quality: v })} options={audioQualities} />
          </div>
        )}
        <Switch label="保留原始视频文件" checked={!!options.keep_video}
          onCheckedChange={(v) => onChange({ keep_video: v })} />
      </OptionSection>

      {/* === 4. 容器转换 === */}
      <OptionSection title="🔄 后期处理">
        <div className="grid grid-cols-2 gap-3">
          <Switch label="嵌入元数据" checked={!!options.embed_metadata}
            onCheckedChange={(v) => onChange({ embed_metadata: v })} />
          <Switch label="嵌入缩略图" checked={!!options.embed_thumbnail}
            onCheckedChange={(v) => onChange({ embed_thumbnail: v })} />
          <Switch label="嵌入字幕" checked={!!options.embed_subs}
            onCheckedChange={(v) => onChange({ embed_subs: v })} />
          <Switch label="嵌入章节" checked={!!options.embed_chapters}
            onCheckedChange={(v) => onChange({ embed_chapters: v })} />
          <Switch label="按章节分割" checked={!!options.split_chapters}
            onCheckedChange={(v) => onChange({ split_chapters: v })} />
          <Switch label="写入 xattrs" checked={!!options.xattrs}
            onCheckedChange={(v) => onChange({ xattrs: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label="自动修复策略" value={options.fixup || ''}
            onValueChange={(v) => onChange({ fixup: v || undefined })} options={fixupPolicies} />
          <Select label="播放列表合拼" value={options.concat_playlist || 'never'}
            onValueChange={(v) => onChange({ concat_playlist: v })} options={concatPolicies} />
        </div>
        <Input label="删除章节 (正则)" placeholder="例如: sponsor|intro"
          value={options.remove_chapters || ''}
          onChange={(e) => onChange({ remove_chapters: e.target.value || undefined })} />
        <Switch label="在切割点强制关键帧" checked={!!options.force_keyframes_at_cuts}
          onCheckedChange={(v) => onChange({ force_keyframes_at_cuts: v })} />
      </OptionSection>

      {/* === 5. 字幕 === */}
      <OptionSection title="💬 字幕">
        <div className="grid grid-cols-2 gap-3">
          <Switch label="下载字幕" checked={!!options.write_subs}
            onCheckedChange={(v) => onChange({ write_subs: v })} />
          <Switch label="下载自动生成字幕" checked={!!options.write_auto_subs}
            onCheckedChange={(v) => onChange({ write_auto_subs: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label="字幕格式" value={options.sub_format || 'best'}
            onValueChange={(v) => onChange({ sub_format: v })} options={subFormats} />
          <Select label="字幕格式转换" value={options.convert_subs || ''}
            onValueChange={(v) => onChange({ convert_subs: v || undefined })} options={[
              { value: '', label: '不转换' }, { value: 'srt', label: 'SRT' },
              { value: 'ass', label: 'ASS' }, { value: 'vtt', label: 'WebVTT' },
              { value: 'lrc', label: 'LRC' },
            ]} />
        </div>
        <Input label="字幕语言" placeholder="en,zh-Hans,ja (逗号分隔)"
          value={(options.sub_langs || []).join(',')}
          onChange={(e) => onChange({ sub_langs: e.target.value.split(',').filter(Boolean) })} />
      </OptionSection>

      {/* === 6. 缩略图 === */}
      <OptionSection title="🖼️ 缩略图">
        <div className="grid grid-cols-2 gap-3">
          <Switch label="下载缩略图" checked={!!options.write_thumbnail}
            onCheckedChange={(v) => onChange({ write_thumbnail: v })} />
          <Switch label="下载所有缩略图" checked={!!options.write_all_thumbnails}
            onCheckedChange={(v) => onChange({ write_all_thumbnails: v })} />
        </div>
        <Select label="缩略图格式转换" value={options.convert_thumbnails || ''}
          onValueChange={(v) => onChange({ convert_thumbnails: v || undefined })}
          options={[{ value: '', label: '不转换' }, { value: 'jpg', label: 'JPG' },
            { value: 'png', label: 'PNG' }, { value: 'webp', label: 'WebP' }]} />
      </OptionSection>

      {/* === 7. 网络快捷方式 === */}
      <OptionSection title="🔗 快捷方式">
        <div className="grid grid-cols-2 gap-3">
          <Switch label="创建 .url (Windows)" checked={!!options.write_url_link}
            onCheckedChange={(v) => onChange({ write_url_link: v })} />
          <Switch label="创建 .webloc (Mac)" checked={!!options.write_webloc_link}
            onCheckedChange={(v) => onChange({ write_webloc_link: v })} />
          <Switch label="创建 .desktop (Linux)" checked={!!options.write_desktop_link}
            onCheckedChange={(v) => onChange({ write_desktop_link: v })} />
          <Switch label="创建系统快捷方式" checked={!!options.write_link}
            onCheckedChange={(v) => onChange({ write_link: v })} />
        </div>
      </OptionSection>

      {/* === 8. 视频筛选 === */}
      <OptionSection title="🎬 视频筛选">
        <Switch label="仅下载视频(跳过播放列表)" checked={!!options.no_playlist}
          onCheckedChange={(v) => onChange({ no_playlist: v })} />
        <div className="grid grid-cols-3 gap-3">
          <Input label="起始序号" type="number" placeholder="1"
            value={options.playlist_start?.toString() || ''}
            onChange={(e) => onChange({ playlist_start: e.target.value ? parseInt(e.target.value) : undefined })} />
          <Input label="结束序号" type="number" placeholder="全部"
            value={options.playlist_end?.toString() || ''}
            onChange={(e) => onChange({ playlist_end: e.target.value ? parseInt(e.target.value) : undefined })} />
          <Input label="指定项目" placeholder="1,3,5-10"
            value={options.playlist_items || ''}
            onChange={(e) => onChange({ playlist_items: e.target.value || undefined })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Input label="日期" placeholder="YYYYMMDD"
            value={options.date || ''}
            onChange={(e) => onChange({ date: e.target.value || undefined })} />
          <Input label="日期不早于" placeholder="YYYYMMDD"
            value={options.datebefore || ''}
            onChange={(e) => onChange({ datebefore: e.target.value || undefined })} />
          <Input label="日期不晚于" placeholder="YYYYMMDD"
            value={options.dateafter || ''}
            onChange={(e) => onChange({ dateafter: e.target.value || undefined })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="最小文件大小" placeholder="例如: 10M"
            value={options.min_filesize || ''}
            onChange={(e) => onChange({ min_filesize: e.target.value || undefined })} />
          <Input label="最大文件大小" placeholder="例如: 1G"
            value={options.max_filesize || ''}
            onChange={(e) => onChange({ max_filesize: e.target.value || undefined })} />
        </div>
        <Input label="匹配筛选" placeholder='例如: duration < 600 & height >= 720'
          value={options.match_filters || ''}
          onChange={(e) => onChange({ match_filters: e.target.value || undefined })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="年龄限制" type="number" placeholder="不限制"
            value={options.age_limit?.toString() || ''}
            onChange={(e) => onChange({ age_limit: e.target.value ? parseInt(e.target.value) : undefined })} />
          <Input label="最大下载数" type="number" placeholder="不限"
            value={options.max_downloads?.toString() || ''}
            onChange={(e) => onChange({ max_downloads: e.target.value ? parseInt(e.target.value) : undefined })} />
        </div>
        <Input label="下载存档文件" placeholder="已下载记录的文本文件路径"
          value={options.download_archive || ''}
          onChange={(e) => onChange({ download_archive: e.target.value || undefined })} />
        <Switch label="遇到已存在则停止" checked={!!options.break_on_existing}
          onCheckedChange={(v) => onChange({ break_on_existing: v })} />
      </OptionSection>

      {/* === 9. 下载选项 === */}
      <OptionSection title="📥 下载选项">
        <div className="grid grid-cols-2 gap-3">
          <Select label="外部下载器" value={options.external_downloader || ''}
            onValueChange={(v) => onChange({ external_downloader: v || undefined })} options={externalDownloaders} />
          <Input label="并发分片数" type="number"
            value={options.concurrent_fragments?.toString() || '1'}
            onChange={(e) => onChange({ concurrent_fragments: Math.max(1, parseInt(e.target.value) || 1) })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Input label="下载重试" type="number" value={options.retries?.toString() || '10'}
            onChange={(e) => onChange({ retries: parseInt(e.target.value) || 10 })} />
          <Input label="分片重试" type="number" value={options.fragment_retries?.toString() || '10'}
            onChange={(e) => onChange({ fragment_retries: parseInt(e.target.value) || 10 })} />
          <Input label="文件访问重试" type="number" value={options.file_access_retries?.toString() || '3'}
            onChange={(e) => onChange({ file_access_retries: parseInt(e.target.value) || 3 })} />
        </div>
        <Input label="下载限速" placeholder="例如: 10M (不限速留空)"
          value={options.limit_rate || ''}
          onChange={(e) => onChange({ limit_rate: e.target.value || undefined })} />
        <div className="grid grid-cols-2 gap-3">
          <Switch label="跳过不可用分片" checked={options.skip_unavailable_fragments !== false}
            onCheckedChange={(v) => onChange({ skip_unavailable_fragments: v })} />
          <Switch label="保留临时分片" checked={!!options.keep_fragments}
            onCheckedChange={(v) => onChange({ keep_fragments: v })} />
          <Switch label="使用 mpegts (HLS)" checked={!!options.hls_use_mpegts}
            onCheckedChange={(v) => onChange({ hls_use_mpegts: v })} />
          <Switch label="不使用 .part 文件" checked={!!options.no_part}
            onCheckedChange={(v) => onChange({ no_part: v })} />
        </div>
        <Input label="下载片段 (时间/章节)" placeholder='例如: "*10:15-20:00" 或章节正则'
          value={options.download_sections || ''}
          onChange={(e) => onChange({ download_sections: e.target.value || undefined })} />
      </OptionSection>

      {/* === 10. 网络 === */}
      <OptionSection title="🌐 网络">
        <div className="grid grid-cols-2 gap-3">
          <Input label="代理服务器" placeholder="http://127.0.0.1:7890"
            value={options.proxy || ''}
            onChange={(e) => onChange({ proxy: e.target.value || undefined })} />
          <Input label="源地址绑定" placeholder="例如: 0.0.0.0"
            value={options.source_address || ''}
            onChange={(e) => onChange({ source_address: e.target.value || undefined })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label="浏览器伪装" value={options.impersonate || ''}
            onValueChange={(v) => onChange({ impersonate: v || undefined })} options={impersonateTargets} />
          <Input label="连接超时(秒)" type="number" placeholder="默认"
            value={options.socket_timeout?.toString() || ''}
            onChange={(e) => onChange({ socket_timeout: e.target.value ? parseFloat(e.target.value) : undefined })} />
        </div>
      </OptionSection>

      {/* === 11. 地理限制 === */}
      <OptionSection title="🗺️ 地理限制绕过">
        <Input label="X-Forwarded-For" placeholder="国家代码 (如 JP, US) 或 default/never"
          value={options.geo_bypass || ''}
          onChange={(e) => onChange({ geo_bypass: e.target.value || undefined })} />
        <Input label="Geo 验证代理" placeholder="用于绕过地区限制的代理"
          value={options.geo_bypass_country || ''}
          onChange={(e) => onChange({ geo_bypass_country: e.target.value || undefined })} />
      </OptionSection>

      {/* === 12. 认证 === */}
      <OptionSection title="🔐 认证">
        <div className="grid grid-cols-2 gap-3">
          <Input label="用户名" placeholder="需要登录时填写"
            value={options.username || ''}
            onChange={(e) => onChange({ username: e.target.value || undefined })} />
          <Input label="密码" type="password" placeholder="需要登录时填写"
            value={options.password || ''}
            onChange={(e) => onChange({ password: e.target.value || undefined })} />
        </div>
        <Input label="从浏览器导入 Cookies" placeholder="chrome, firefox, edge"
          value={options.cookies_from_browser || ''}
          onChange={(e) => onChange({ cookies_from_browser: e.target.value || undefined })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="视频密码" type="password" placeholder="加密视频的密码"
            value={options.video_password || ''}
            onChange={(e) => onChange({ video_password: e.target.value || undefined })} />
          <Switch label="使用 .netrc" checked={!!options.netrc}
            onCheckedChange={(v) => onChange({ netrc: v })} />
        </div>
      </OptionSection>

      {/* === 13. SponsorBlock === */}
      <OptionSection title="🚫 SponsorBlock">
        <Input label="标记片段 (类别列表)" placeholder="sponsor, intro, outro, selfpromo, interaction, music_offtopic"
          value={options.sponsorblock_mark || ''}
          onChange={(e) => onChange({ sponsorblock_mark: e.target.value || undefined })} />
        <Input label="移除片段 (类别列表)" placeholder="sponsor"
          value={options.sponsorblock_remove || ''}
          onChange={(e) => onChange({ sponsorblock_remove: e.target.value || undefined })} />
      </OptionSection>

      {/* === 14. 执行命令 === */}
      <OptionSection title="⚡ 执行命令">
        <Input label="下载完成后执行" placeholder='例如: echo "下载完成: %(title)s"'
          value={options.exec_cmd || ''}
          onChange={(e) => onChange({ exec_cmd: e.target.value || undefined })} />
        <Input label="下载前执行" placeholder='例如: mkdir -p output'
          value={options.exec_before_dl_cmd || ''}
          onChange={(e) => onChange({ exec_before_dl_cmd: e.target.value || undefined })} />
      </OptionSection>

      {/* === 15. 高级/兼容 === */}
      <OptionSection title="🔧 高级选项">
        <div className="grid grid-cols-3 gap-3">
          <Switch label="静默模式" checked={!!options.quiet}
            onCheckedChange={(v) => onChange({ quiet: v, verbose: v ? false : options.verbose })} />
          <Switch label="详细日志" checked={!!options.verbose}
            onCheckedChange={(v) => onChange({ verbose: v, quiet: v ? false : options.quiet })} />
          <Switch label="模拟运行" checked={!!options.simulate}
            onCheckedChange={(v) => onChange({ simulate: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="强制编码" placeholder="例如: utf-8"
            value={options.encoding || ''}
            onChange={(e) => onChange({ encoding: e.target.value || undefined })} />
          <Input label="User-Agent" placeholder="自定义 UA"
            value={options.user_agent || ''}
            onChange={(e) => onChange({ user_agent: e.target.value || undefined })} />
        </div>
        <Input label="Referer" placeholder="自定义 Referer"
          value={options.referer || ''}
          onChange={(e) => onChange({ referer: e.target.value || undefined })} />
        <div className="grid grid-cols-2 gap-3">
          <Switch label="跳过 SSL 证书验证" checked={!!options.no_check_certificates}
            onCheckedChange={(v) => onChange({ no_check_certificates: v })} />
          <Switch label="优先使用 HTTP" checked={!!options.prefer_insecure}
            onCheckedChange={(v) => onChange({ prefer_insecure: v })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Input label="请求间隔(秒)" type="number" placeholder="不限制"
            value={options.sleep_requests?.toString() || ''}
            onChange={(e) => onChange({ sleep_requests: e.target.value ? parseFloat(e.target.value) : undefined })} />
          <Input label="下载前睡眠(秒)" type="number" placeholder="不睡眠"
            value={options.sleep_interval?.toString() || ''}
            onChange={(e) => onChange({ sleep_interval: e.target.value ? parseFloat(e.target.value) : undefined })} />
          <Input label="最大随机睡眠(秒)" type="number" placeholder="不限"
            value={options.max_sleep_interval?.toString() || ''}
            onChange={(e) => onChange({ max_sleep_interval: e.target.value ? parseFloat(e.target.value) : undefined })} />
        </div>
        <Textarea label="自定义请求头 (每行一个 KEY:VALUE)"
          placeholder="Accept-Language: zh-CN,zh;q=0.9"
          rows={3}
          value={options.add_headers
            ? Object.entries(options.add_headers).map(([k, v]) => `${k}: ${v}`).join('\n')
            : ''}
          onChange={(e) => {
            const headers: Record<string, string> = {}
            e.target.value.split('\n').forEach((line) => {
              const [k, ...v] = line.split(':')
              if (k.trim() && v.length) headers[k.trim()] = v.join(':').trim()
            })
            onChange({ add_headers: Object.keys(headers).length > 0 ? headers : undefined })
          }} />
        <Input label="兼容选项" placeholder="例如: filename,format-sort (逗号分隔)"
          value={options.compat_opts || ''}
          onChange={(e) => onChange({ compat_opts: e.target.value || undefined })} />
        <Input label="提取器参数" placeholder='例如: youtube:skip=hls,dash'
          value={options.extractor_args || ''}
          onChange={(e) => onChange({ extractor_args: e.target.value || undefined })} />
      </OptionSection>
    </Card>
  )
}
