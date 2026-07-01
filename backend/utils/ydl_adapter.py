"""YoutubeDL 适配器 — 封装 yt-dlp Python API，桥接进度钩子"""
import sys
import asyncio
import threading
from pathlib import Path
from typing import Callable

# 优先使用 pip 安装的 yt-dlp，其次使用本地源码
try:
    from yt_dlp import YoutubeDL
except ImportError:
    YT_DLP_PATH = Path(__file__).resolve().parent.parent.parent.parent / 'yt-dlp'
    if YT_DLP_PATH.exists() and str(YT_DLP_PATH) not in sys.path:
        sys.path.insert(0, str(YT_DLP_PATH))
    from yt_dlp import YoutubeDL


class YdlAdapter:
    """封装 yt-dlp 的 YoutubeDL 类，提供进度钩子桥接"""

    def __init__(self, options: dict, progress_callback: Callable = None):
        """
        Args:
            options: yt-dlp 参数字典
            progress_callback: 进度回调函数 (dict) -> None
        """
        self.options = dict(options)  # 复制以避免修改原始数据
        self.progress_callback = progress_callback
        self._ydl: YoutubeDL | None = None
        self._download_result = None
        self._error = None

    def _build_hook(self) -> list:
        """构建进度钩子列表"""
        hooks = []
        if self.progress_callback:
            hooks.append(self.progress_callback)
        return hooks

    def prepare_options(self):
        """准备 yt-dlp 选项，注入进度钩子"""
        opts = dict(self.options)
        opts['progress_hooks'] = self._build_hook()

        # 分情况处理 format_selection:
        # 1) "best" / "bv*+ba/b" 等 yt-dlp 原生表达式
        # 2) "bv*[ext=mp4]+ba[ext=m4a]" 等复杂表达式
        # 注意: 如果 opts 中没有 'format' 键，yt-dlp 默认 "bv*+ba/b"，这是合理默认值
        #
        # 对于 GUI usage，通常不需要复杂的 format_selection；但当用户指定时不覆盖

        # Windows 文件名兼容
        if opts.get('windows_filenames') is None:
            opts['windows_filenames'] = True

        return opts

    def extract_info(self, url: str, download: bool = False) -> dict:
        """提取视频信息

        Args:
            url: 视频 URL
            download: 是否同时下载

        Returns:
            yt-dlp info_dict
        """
        try:
            opts = self.prepare_options()
            with YoutubeDL(opts) as ydl:
                self._ydl = ydl
                result = ydl.extract_info(url, download=download)
                self._download_result = result
                return result
        except Exception as e:
            self._error = str(e)
            raise

    def download(self, urls: list[str]):
        """下载视频列表"""
        try:
            opts = self.prepare_options()
            with YoutubeDL(opts) as ydl:
                self._ydl = ydl
                result = ydl.download(urls)
                self._download_result = result
                return result
        except Exception as e:
            self._error = str(e)
            raise

    @property
    def ydl(self) -> YoutubeDL | None:
        return self._ydl

    @property
    def error(self) -> str | None:
        return self._error


class AsyncYdlRunner:
    """在线程池中异步运行 yt-dlp 操作"""

    def __init__(self):
        self._loop: asyncio.AbstractEventLoop | None = None

    def set_loop(self, loop: asyncio.AbstractEventLoop):
        self._loop = loop

    async def run_extract_info(self, url: str, options: dict, progress_cb: Callable = None) -> dict:
        """异步提取信息"""
        def _run():
            adapter = YdlAdapter(options, progress_callback=progress_cb)
            return adapter.extract_info(url, download=False)

        loop = self._loop or asyncio.get_event_loop()
        return await loop.run_in_executor(None, _run)

    async def run_download(self, urls: list[str], options: dict, progress_cb: Callable = None):
        """异步下载"""
        def _run():
            adapter = YdlAdapter(options, progress_callback=progress_cb)
            return adapter.download(urls)

        loop = self._loop or asyncio.get_event_loop()
        return await loop.run_in_executor(None, _run)


# 全局单例
ydl_runner = AsyncYdlRunner()
