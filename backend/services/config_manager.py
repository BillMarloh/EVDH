"""配置服务 — 管理应用设置的存取"""
import logging
from backend.config import ConfigManager, AppSettings

logger = logging.getLogger(__name__)


class ConfigService:
    """配置服务（封装 ConfigManager）"""

    def __init__(self):
        self._settings: AppSettings | None = None

    @property
    def settings(self) -> AppSettings:
        if self._settings is None:
            self._settings = ConfigManager.load_settings()
        return self._settings

    def get_settings(self) -> AppSettings:
        return self.settings

    def update_settings(self, new_settings: AppSettings) -> AppSettings:
        """更新并持久化设置"""
        self._settings = new_settings
        ConfigManager.save_settings(new_settings)
        return self._settings

    def get_defaults(self) -> AppSettings:
        """获取默认设置"""
        return AppSettings()

    def reset_to_defaults(self) -> AppSettings:
        """重置为默认设置"""
        self._settings = AppSettings()
        ConfigManager.save_settings(self._settings)
        return self._settings


# 全局单例
config_service = ConfigService()
