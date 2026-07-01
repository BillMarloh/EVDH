import { create } from 'zustand'
import { api } from '../lib/api'

interface SettingsState {
  theme: 'dark' | 'light' | 'system'
  maxConcurrentDownloads: number
  defaultOutputDir: string
  defaultOutputTemplate: string
  language: string
  confirmBeforeDownload: boolean
  autoStartDownload: boolean
  showNotifications: boolean
  defaultProxy: string
  ffmpegLocation: string
  loaded: boolean

  loadSettings: () => Promise<void>
  saveSettings: () => Promise<void>
  updateSetting: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  theme: 'dark',
  maxConcurrentDownloads: 3,
  defaultOutputDir: '',
  defaultOutputTemplate: '%(title)s [%(id)s].%(ext)s',
  language: 'zh',
  confirmBeforeDownload: false,
  autoStartDownload: false,
  showNotifications: true,
  defaultProxy: 'http://127.0.0.1:7897',
  ffmpegLocation: '',
  loaded: false,

  loadSettings: async () => {
    try {
      const data = await api.getSettings()
      set({
        theme: (data.theme as SettingsState['theme']) || 'dark',
        maxConcurrentDownloads: (data.max_concurrent_downloads as number) || 3,
        defaultOutputDir: (data.default_output_dir as string) || '',
        defaultOutputTemplate: (data.default_output_template as string) || '%(title)s [%(id)s].%(ext)s',
        language: (data.language as string) || 'zh',
        confirmBeforeDownload: (data.confirm_before_download as boolean) || false,
        autoStartDownload: (data.auto_start_download as boolean) || false,
        showNotifications: (data.show_notifications as boolean) || true,
        defaultProxy: (data.default_proxy as string) || '',
        ffmpegLocation: (data.ffmpeg_location as string) || '',
        loaded: true,
      })
    } catch {
      set({ loaded: true })
    }
  },

  saveSettings: async () => {
    const s = get()
    try {
      await api.updateSettings({
        theme: s.theme,
        max_concurrent_downloads: s.maxConcurrentDownloads,
        default_output_dir: s.defaultOutputDir,
        default_output_template: s.defaultOutputTemplate,
        language: s.language,
        confirm_before_download: s.confirmBeforeDownload,
        auto_start_download: s.autoStartDownload,
        show_notifications: s.showNotifications,
        default_proxy: s.defaultProxy,
        ffmpeg_location: s.ffmpegLocation,
      })
    } catch (e) {
      console.error('保存设置失败:', e)
    }
  },

  updateSetting: (key, value) => {
    set({ [key]: value } as Partial<SettingsState>)
  },
}))
