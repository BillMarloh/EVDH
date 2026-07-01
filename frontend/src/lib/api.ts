/** REST API 客户端 */

const BASE = '/api/v1'
const TIMEOUT = 90000 // 90 秒超时（通过代理提取信息可能较慢）

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(new Error('请求超时（90秒），请检查网络或代理连接')), TIMEOUT)

  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      ...options,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }))
      throw new Error(err.detail || `请求失败: ${res.status}`)
    }
    return res.json()
  } catch (e: unknown) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error('请求超时（90秒），请检查网络或代理连接')
    }
    if (e instanceof TypeError && e.message.includes('fetch')) {
      throw new Error('无法连接到后端服务，请确认服务已启动 (http://127.0.0.1:8765)')
    }
    throw e
  } finally {
    clearTimeout(timeoutId)
  }
}

export interface StatusResponse {
  status: string
  version: string
  yt_dlp_version: string
}

export interface FormatInfo {
  format_id: string
  ext: string
  resolution: string
  width: number | null
  height: number | null
  fps: number | null
  vcodec: string
  acodec: string
  abr: number | null
  vbr: number | null
  tbr: number | null
  filesize: number | null
  filesize_approx: number | null
  format_note: string
  protocol: string
  has_video: boolean
  has_audio: boolean
}

export interface ExtractResult {
  url: string
  title: string | null
  extractor: string | null
  thumbnail: string | null
  duration: number | null
  description: string | null
  uploader: string | null
  upload_date: string | null
  view_count: number | null
  like_count: number | null
  formats: FormatInfo[]
  subtitles: Record<string, { ext: string; url: string; name: string }[]>
  thumbnails: { id: string; url: string; width: number | null; height: number | null }[]
  chapters: Record<string, unknown>[] | null
  webpage_url: string | null
  is_playlist: boolean
  playlist_count: number | null
  playlist_entries: Record<string, unknown>[] | null
}

export interface ProgressEvent {
  status: string
  filename: string | null
  downloaded_bytes: number
  total_bytes: number | null
  total_bytes_estimate: number | null
  speed: number | null
  speed_str: string
  eta: number | null
  eta_str: string
  elapsed: number
  fragment_index: number | null
  fragment_count: number | null
  percent: number
  percent_str: string
}

export interface QueueItem {
  job_id: string
  urls: string[]
  status: 'queued' | 'extracting' | 'waiting' | 'downloading' | 'processing' | 'completed' | 'paused' | 'cancelled' | 'error'
  title: string | null
  extractor: string | null
  thumbnail: string | null
  duration: number | null
  progress: ProgressEvent | null
  error_message: string | null
  output_path: string | null
  file_size: number | null
  created_at: string
  completed_at: string | null
  priority: number
}

export interface DownloadOptions {
  format?: string
  output_template?: string
  output_dir?: string
  extract_audio?: boolean
  audio_format?: string
  audio_quality?: string
  write_subs?: boolean
  write_auto_subs?: boolean
  sub_langs?: string[]
  embed_metadata?: boolean
  embed_thumbnail?: boolean
  embed_subs?: boolean
  embed_chapters?: boolean
  no_playlist?: boolean
  playlist_start?: number
  playlist_end?: number
  proxy?: string
  username?: string
  password?: string
  limit_rate?: string
  concurrent_fragments?: number
  retries?: number
  remux_video?: string
  recode_video?: string
  split_chapters?: boolean
  sponsorblock_mark?: string
  sponsorblock_remove?: string
  quiet?: boolean
  verbose?: boolean
  cookies_from_browser?: string
  sub_format?: string
  impersonate?: string
  external_downloader?: string
  // 缩略图
  write_thumbnail?: boolean
  write_all_thumbnails?: boolean
  // 网络快捷方式
  write_link?: boolean
  write_url_link?: boolean
  write_webloc_link?: boolean
  write_desktop_link?: boolean
  // 地理限制
  geo_bypass?: string
  geo_bypass_country?: string
  // 兼容
  encoding?: string
  no_check_certificates?: boolean
  prefer_insecure?: boolean
  user_agent?: string
  referer?: string
  add_headers?: Record<string, string>
  // 睡眠
  sleep_requests?: number
  sleep_interval?: number
  max_sleep_interval?: number
  // 其他
  playlist_items?: string
  age_limit?: number
  download_archive?: string
  max_downloads?: number
  break_on_existing?: boolean
  source_address?: string
  socket_timeout?: number
  keep_video?: boolean
  write_description?: boolean
  write_info_json?: boolean
  write_comments?: boolean
  restrict_filenames?: boolean
  windows_filenames?: boolean
  continue_dl?: boolean
  no_part?: boolean
  date?: string
  datebefore?: string
  dateafter?: string
  min_filesize?: string
  max_filesize?: string
  match_filters?: string
  hls_use_mpegts?: boolean
  skip_unavailable_fragments?: boolean
  keep_fragments?: boolean
  fragment_retries?: number
  file_access_retries?: number
  netrc?: boolean
  video_password?: string
  xattrs?: boolean
  concat_playlist?: string
  fixup?: string
  convert_subs?: string
  convert_thumbnails?: string
  remove_chapters?: string
  force_keyframes_at_cuts?: boolean
  exec_cmd?: string
  exec_before_dl_cmd?: string
  compat_opts?: string
  extractor_args?: string
  download_sections?: string
  [key: string]: unknown
}

// === API 函数 ===

export const api = {
  getStatus: () => request<StatusResponse>('/status'),

  extractInfo: (urls: string[], options?: DownloadOptions) =>
    request<ExtractResult>('/extract/info', {
      method: 'POST',
      body: JSON.stringify({ urls, options: options || {} }),
    }),

  startDownload: (urls: string[], options?: DownloadOptions, queuePosition?: number) =>
    request<{ jobId: string; status: string; urls: string[] }>('/download', {
      method: 'POST',
      body: JSON.stringify({ urls, options: options || {}, queue_position: queuePosition }),
    }),

  startBatchDownload: (content: string, options?: DownloadOptions) =>
    request<{ count: number; jobs: { jobId: string; url: string }[] }>('/download/batch', {
      method: 'POST',
      body: JSON.stringify({ content, options: options || {} }),
    }),

  getQueue: () => request<QueueItem[]>('/queue'),

  updateQueueItem: (jobId: string, action: string, position?: number) =>
    request<{ status: string }>(`/queue/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action, position }),
    }),

  removeQueueItem: (jobId: string) =>
    request<{ status: string }>(`/queue/${jobId}`, { method: 'DELETE' }),

  clearQueue: () =>
    request<{ status: string }>('/queue/clear', { method: 'POST' }),

  getHistory: (page = 1, limit = 50, search = '') =>
    request<{ total: number; page: number; limit: number; items: QueueItem[] }>(
      `/history?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`
    ),

  clearHistory: () =>
    request<{ status: string }>('/history', { method: 'DELETE' }),

  getSettings: () => request<Record<string, unknown>>('/settings'),

  updateSettings: (settings: Record<string, unknown>) =>
    request<Record<string, unknown>>('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  listExtractors: () =>
    request<{ count: number; extractors: { name: string; working: boolean; description: string }[] }>('/extractors'),
}
