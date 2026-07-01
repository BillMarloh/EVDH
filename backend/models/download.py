"""下载请求相关数据模型"""
from pydantic import BaseModel
from .options import YdlOptions


class ExtractRequest(BaseModel):
    """信息提取请求（只获取格式/元数据，不下载）"""
    urls: list[str]
    options: YdlOptions = YdlOptions()


class DownloadRequest(BaseModel):
    """下载请求"""
    urls: list[str]
    options: YdlOptions = YdlOptions()
    queue_position: int | None = None  # 插入队列的位置


class BatchDownloadRequest(BaseModel):
    """批量下载请求（从文本内容解析 URL）"""
    content: str                       # 包含 URL 的文本内容
    options: YdlOptions = YdlOptions()


class ExtractResult(BaseModel):
    """信息提取结果"""
    url: str
    title: str | None = None
    extractor: str | None = None
    thumbnail: str | None = None
    duration: int | None = None
    description: str | None = None
    uploader: str | None = None
    upload_date: str | None = None
    view_count: int | None = None
    like_count: int | None = None
    formats: list[dict] = []
    subtitles: dict[str, list[dict]] = {}
    thumbnails: list[dict] = []
    chapters: list[dict] | None = None
    webpage_url: str | None = None
    is_playlist: bool = False
    playlist_count: int | None = None
    playlist_entries: list[dict] | None = None
