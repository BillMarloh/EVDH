import { useEffect, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Switch } from '../components/ui/Switch'
import { Tabs, TabList, Tab, TabPanel } from '../components/ui/Tabs'

export function SettingsPage() {
  const store = useSettingsStore()
  const [activeTab, setActiveTab] = useState('general')

  useEffect(() => {
    store.loadSettings()
  }, [])

  if (!store.loaded) return null

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">设置</h2>
        <p className="text-sm text-text-muted mt-1">配置应用行为和默认选项</p>
      </div>

      <Card className="!p-0 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="px-5 pt-4">
            <TabList>
              <Tab value="general">通用</Tab>
              <Tab value="network">网络</Tab>
              <Tab value="output">输出</Tab>
              <Tab value="auth">认证</Tab>
              <Tab value="advanced">高级</Tab>
            </TabList>
          </div>

          <div className="px-5 pb-5">
            <TabPanel value="general">
              <div className="space-y-4">
                <Select
                  label="主题"
                  value={store.theme}
                  onValueChange={(v) => store.updateSetting('theme', v as typeof store.theme)}
                  options={[
                    { value: 'dark', label: '暗色 (默认)' },
                    { value: 'light', label: '亮色' },
                    { value: 'system', label: '跟随系统' },
                  ]}
                />
                <Select
                  label="语言"
                  value={store.language}
                  onValueChange={(v) => store.updateSetting('language', v)}
                  options={[
                    { value: 'zh', label: '中文' },
                    { value: 'en', label: 'English' },
                  ]}
                />
                <Input
                  label="最大同时下载数"
                  type="number"
                  value={store.maxConcurrentDownloads.toString()}
                  onChange={(e) => store.updateSetting('maxConcurrentDownloads', Math.max(1, Math.min(10, Number(e.target.value) || 3)))}
                  hint="1-10，默认 3"
                />
                <Switch
                  label="下载前确认"
                  checked={store.confirmBeforeDownload}
                  onCheckedChange={(v) => store.updateSetting('confirmBeforeDownload', v)}
                />
                <Switch
                  label="显示桌面通知"
                  checked={store.showNotifications}
                  onCheckedChange={(v) => store.updateSetting('showNotifications', v)}
                />
              </div>
            </TabPanel>

            <TabPanel value="network">
              <div className="space-y-4">
                <Input
                  label="默认代理"
                  placeholder="http://127.0.0.1:7890"
                  value={store.defaultProxy}
                  onChange={(e) => store.updateSetting('defaultProxy', e.target.value)}
                />
              </div>
            </TabPanel>

            <TabPanel value="output">
              <div className="space-y-4">
                <Input
                  label="默认输出目录"
                  placeholder="C:\Downloads"
                  value={store.defaultOutputDir}
                  onChange={(e) => store.updateSetting('defaultOutputDir', e.target.value)}
                />
                <Input
                  label="默认输出模板"
                  placeholder="%(title)s [%(id)s].%(ext)s"
                  value={store.defaultOutputTemplate}
                  onChange={(e) => store.updateSetting('defaultOutputTemplate', e.target.value)}
                />
              </div>
            </TabPanel>

            <TabPanel value="auth">
              <div className="space-y-4">
                <p className="text-sm text-text-muted">
                  认证信息存储在本地，仅用于向视频网站验证身份。
                </p>
              </div>
            </TabPanel>

            <TabPanel value="advanced">
              <div className="space-y-4">
                <Input
                  label="FFmpeg 路径"
                  placeholder="留空使用系统默认"
                  value={store.ffmpegLocation}
                  onChange={(e) => store.updateSetting('ffmpegLocation', e.target.value)}
                  hint="用于视频/音频转换、合并、元数据处理"
                />
              </div>
            </TabPanel>
          </div>
        </Tabs>
      </Card>

      <div className="flex justify-end">
        <Button onClick={store.saveSettings}>保存设置</Button>
      </div>
    </div>
  )
}
