"""下载队列与进度相关数据模型"""
from datetime import datetime
from typing import Literal
from pydantic import BaseModel

JobStatus = Literal[
    'queued', 'extracting', 'waiting', 'downloading',
    'processing', 'completed', 'paused', 'cancelled', 'error'
]


class ProgressEvent(BaseModel):
    """下载进度事件（从 yt-dlp progress_hooks 转化）"""
    status: Literal['downloading', 'processing', 'finished', 'error'] = 'downloading'
    filename: str | None = None
    downloaded_bytes: int = 0
    total_bytes: int | None = None
    total_bytes_estimate: int | None = None
    speed: float | None = None       # bytes/sec
    speed_str: str | None = None      # 人类可读的速度
    eta: int | None = None           # 预计剩余秒数
    eta_str: str | None = None       # 人类可读的 ETA
    elapsed: float = 0.0
    fragment_index: int | None = None
    fragment_count: int | None = None
    percent: float = 0.0             # 0-100
    percent_str: str = '0%'
    info_dict: dict | None = None    # yt-dlp 返回的额外信息


class QueueItem(BaseModel):
    """下载队列中的单个任务"""
    job_id: str
    urls: list[str]
    status: JobStatus = 'queued'
    title: str | None = None         # 解析后获得
    extractor: str | None = None     # 提取器名称
    thumbnail: str | None = None     # 缩略图 URL
    duration: int | None = None      # 视频时长（秒）
    progress: ProgressEvent | None = None
    error_message: str | None = None
    output_path: str | None = None
    file_size: int | None = None     # 最终文件大小
    created_at: str = ''
    completed_at: str | None = None
    priority: int = 0

    def model_post_init(self, __context):
        if not self.created_at:
            self.created_at = datetime.now().isoformat()


class QueueState(BaseModel):
    """队列整体状态"""
    items: list[QueueItem] = []
    active_count: int = 0
    max_concurrent: int = 3
