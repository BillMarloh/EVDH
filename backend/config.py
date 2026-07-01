"""应用配置管理"""
import json
from pathlib import Path
from typing import Literal
from pydantic import BaseModel


class AppSettings(BaseModel):
    """持久化应用设置"""
    # UI 设置
    theme: Literal['dark', 'light', 'system'] = 'dark'
    language: str = 'zh'
    max_concurrent_downloads: int = 3
    auto_start_download: bool = False
    show_notifications: bool = True
    confirm_before_download: bool = False

    # 默认路径
    default_output_dir: str = str(Path.home() / 'Downloads' / 'yt-dlp')
    default_output_template: str = '%(title)s [%(id)s].%(ext)s'

    # 网络默认值
    default_proxy: str | None = None

    # 高级
    ffmpeg_location: str | None = None
    cache_dir: str | None = None


class ConfigManager:
    """管理持久化配置的读写"""
    CONFIG_DIR = Path.home() / '.yt-dlp-gui'
    CONFIG_FILE = CONFIG_DIR / 'settings.json'
    QUEUE_FILE = CONFIG_DIR / 'queue.json'
    HISTORY_FILE = CONFIG_DIR / 'history.json'

    @classmethod
    def ensure_dirs(cls):
        cls.CONFIG_DIR.mkdir(parents=True, exist_ok=True)

    @classmethod
    def load_settings(cls) -> AppSettings:
        cls.ensure_dirs()
        if cls.CONFIG_FILE.exists():
            try:
                data = json.loads(cls.CONFIG_FILE.read_text(encoding='utf-8'))
                return AppSettings(**data)
            except Exception:
                return AppSettings()
        return AppSettings()

    @classmethod
    def save_settings(cls, settings: AppSettings):
        cls.ensure_dirs()
        cls.CONFIG_FILE.write_text(
            settings.model_dump_json(indent=2, ensure_ascii=False),
            encoding='utf-8'
        )

    @classmethod
    def load_queue(cls) -> list:
        cls.ensure_dirs()
        if cls.QUEUE_FILE.exists():
            try:
                return json.loads(cls.QUEUE_FILE.read_text(encoding='utf-8'))
            except Exception:
                return []
        return []

    @classmethod
    def save_queue(cls, queue_data: list):
        cls.ensure_dirs()
        cls.QUEUE_FILE.write_text(
            json.dumps(queue_data, indent=2, ensure_ascii=False, default=str),
            encoding='utf-8'
        )

    @classmethod
    def load_history(cls) -> list:
        cls.ensure_dirs()
        if cls.HISTORY_FILE.exists():
            try:
                return json.loads(cls.HISTORY_FILE.read_text(encoding='utf-8'))
            except Exception:
                return []
        return []

    @classmethod
    def save_history(cls, history_data: list):
        cls.ensure_dirs()
        cls.HISTORY_FILE.write_text(
            json.dumps(history_data, indent=2, ensure_ascii=False, default=str),
            encoding='utf-8'
        )
