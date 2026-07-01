# 🎬 EVDH — Enhanced Video Download Hub

> 基于 [yt-dlp](https://github.com/yt-dlp/yt-dlp) 的专业级图形界面视频下载器，支持 938+ 个网站。

![License](https://img.shields.io/badge/license-Unlicense-blue)
![Python](https://img.shields.io/badge/python-3.10%2B-green)
![React](https://img.shields.io/badge/react-18-61dafb)
![TypeScript](https://img.shields.io/badge/typescript-5.6-3178c6)

## ✨ 功能特性

- 🎯 **完整 yt-dlp 功能** — 15 个选项组覆盖全部 CLI 参数，无遗漏
- 🎨 **专业暗色主题** — 媒体工具风格设计，"视频下载器中的 Lightroom"
- 📊 **实时进度监控** — WebSocket 推送下载进度、速度趋势图、分片状态
- 📋 **智能下载队列** — 并发控制、暂停/恢复/取消、拖拽排序
- 📜 **历史记录** — 持久化存储，支持全文搜索和重新下载
- 🎬 **播放列表浏览器** — 预览内容、多选下载
- 🏗️ **模板构建器** — 可视化自定义输出文件名（字段选择 + 实时预览）
- 🎵 **音频提取** — 一键提取 MP3/FLAC/AAC/Opus/WAV 等格式
- 🚫 **SponsorBlock** — 标记 / 移除视频中的赞助片段
- 🌐 **浏览器伪装** — 支持 Chrome / Firefox / Edge / Safari 指纹伪装
- 🔐 **认证支持** — 用户名密码、Cookies 导入、netrc

## 📸 界面预览

```
┌──────────────────────────────────────────────────────┐
│  🟣 EVDH                  │  粘贴链接...           │
│  ─────────────────────    │  ┌─────────────────┐   │
│  📥 下载                  │  │ YouTube URL      │   │
│  📋 队列 (3)              │  └─────────────────┘   │
│  📜 历史                  │  [分析链接] [直接下载]  │
│  ⚙ 设置                  │                         │
│  🌐 支持站点              │  ┌─ 输出设置 ─────────┐ │
│                           │  │ 目录  模板         │ │
│  ─────────────────────    │  └────────────────────┘ │
│  🟢 v1.0.0               │  ┌─ 音频提取 ─────────┐ │
│                           │  │ ☐提取 格式 质量    │ │
└──────────────────────────────────────────────────────┘
```

## 🚀 快速开始

### 前置要求

- **Python** >= 3.10
- **Node.js** >= 18
- **ffmpeg** (可选，用于视频转换/合并，[下载](https://ffmpeg.org/download.html))

### 安装

```bash
# 1. 克隆仓库
git clone https://github.com/BillMarloh/EVDH.git
cd EVDH

# 2. 安装 Python 依赖
pip install -r requirements.txt

# 3. yt-dlp 会自动作为依赖安装；也可以手动安装最新版
pip install yt-dlp

# 4. 安装前端依赖并构建
cd frontend
npm install
npm run build
cd ..
```

### 启动

```bash
# 开发模式（前后端分离，支持热更新）
# 终端 1 — 启动后端
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765 --reload

# 终端 2 — 启动前端开发服务器
cd frontend && npm run dev
# 浏览器打开 http://localhost:5173

# 生产模式（单进程，后端直接托管前端）
# 先确保已执行 npm run build
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765
# 浏览器打开 http://127.0.0.1:8765
```

或直接双击 `scripts/run.bat`（Windows 一键启动）。

### 打包为 EXE

```bash
scripts/build-exe.bat
```

## 📁 项目结构

```
EVDH/
├── backend/                    # Python FastAPI 后端
│   ├── main.py                 # 应用入口、15 个 REST API + WebSocket
│   ├── config.py               # 配置持久化管理
│   ├── models/                 # Pydantic 数据模型
│   │   ├── download.py         # 下载请求/响应模型
│   │   ├── options.py          # 80+ 字段的 YdlOptions
│   │   └── queue.py            # 队列/进度模型
│   ├── services/               # 核心业务逻辑
│   │   ├── download_manager.py # 下载编排 + 历史记录
│   │   ├── queue_manager.py    # 并发队列管理
│   │   ├── extractor_service.py# 信息提取、格式列表
│   │   └── config_manager.py   # 应用设置存取
│   ├── ws/                     # WebSocket 实时通信
│   │   └── progress_handler.py # 进度广播管理
│   └── utils/                  # 工具层
│       ├── ydl_adapter.py      # YoutubeDL 异步适配器
│       └── option_mapper.py    # UI 选项 → yt-dlp 参数字典
│
├── frontend/                   # React + TypeScript 前端
│   ├── src/
│   │   ├── components/         # UI 组件库
│   │   │   ├── ui/             # 设计系统（Button, Input, Card, etc.）
│   │   │   ├── layout/         # Shell, Sidebar
│   │   │   ├── download/       # URLInput, FormatSelector, OptionsPanel
│   │   │   ├── queue/          # QueueList, QueueItem
│   │   │   ├── progress/       # ProgressCard, SpeedChart
│   │   │   └── history/        # HistoryList
│   │   ├── pages/              # 5 个主要页面
│   │   ├── stores/             # Zustand 状态管理
│   │   └── lib/                # API 客户端、WebSocket、工具
│   └── dist/                   # 生产构建产物
│
├── scripts/                    # 启动/打包脚本
│   ├── run.bat                 # Windows 一键启动
│   ├── dev.bat                 # 开发模式双进程
│   └── build-exe.bat           # PyInstaller 打包
│
├── requirements.txt            # Python 依赖
└── README.md
```

## 🔧 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 下载引擎 | yt-dlp | 938+ 网站支持 |
| 后端框架 | FastAPI + Uvicorn | 异步 Python Web 框架 |
| 实时通信 | WebSocket | 下载进度实时推送 |
| 前端框架 | React 18 + TypeScript | 类型安全的现代 UI |
| 构建工具 | Vite | 极速开发与构建 |
| 样式方案 | Tailwind CSS + Radix UI | 原子化 CSS + 无障碍组件 |
| 状态管理 | Zustand | 轻量、TypeScript 原生 |
| 图表 | Recharts | 速度趋势迷你图 |
| 打包 | PyInstaller | Windows 单文件 EXE |

## 🎨 设计系统

- **风格** — 专业媒体工具审美，"下载器中的 Lightroom"
- **主题** — 暗色优先（深炭灰 `#0b0b10` + 紫色主调 `#7c3aed`）
- **字体** — Outfit（界面）、JetBrains Mono（代码/URL）、Noto Sans SC（中文）
- **动效** — CSS 动画、渐变进度条、骨架屏加载、速度趋势图
- **组件** — Radix UI 无障碍原语 + Tailwind CSS 自定义样式

## 📡 API 文档

启动后端后访问 `http://127.0.0.1:8765/docs` 查看完整 Swagger API 文档。

### 主要接口

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/api/v1/status` | 健康检查 + yt-dlp 版本 |
| `POST` | `/api/v1/extract/info` | 提取视频信息（格式、元数据） |
| `POST` | `/api/v1/download` | 开始下载 |
| `GET` | `/api/v1/queue` | 获取队列状态 |
| `PATCH` | `/api/v1/queue/:id` | 暂停/恢复/取消任务 |
| `GET` | `/api/v1/history` | 获取下载历史 |
| `GET` | `/api/v1/settings` | 获取应用设置 |
| `WS` | `/ws/progress` | 实时下载进度 |

## 🤝 贡献

欢迎提交 Issue 和 Pull Request。

## 📄 许可证

基于 [yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense) 二次开发。

---

**Made with ❤️ by EVDH Team**
