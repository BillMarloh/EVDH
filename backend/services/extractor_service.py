"""信息提取服务 — 不下载，只获取格式/元数据"""
import sys
import logging
from pathlib import Path
from backend.models.download import ExtractResult

logger = logging.getLogger(__name__)

# 优先使用 pip 安装的 yt-dlp，其次使用本地源码
try:
    from yt_dlp import YoutubeDL
    from yt_dlp.extractor import list_extractor_classes
except ImportError:
    YT_DLP_PATH = Path(__file__).resolve().parent.parent.parent.parent / 'yt-dlp'
    if YT_DLP_PATH.exists() and str(YT_DLP_PATH) not in sys.path:
        sys.path.insert(0, str(YT_DLP_PATH))
    from yt_dlp import YoutubeDL
    from yt_dlp.extractor import list_extractor_classes


class ExtractorService:
    """视频信息提取服务"""

    @staticmethod
    def extract_info(url: str, options: dict | None = None) -> ExtractResult:
        """提取视频信息（不下载）

        Args:
            url: 视频 URL
            options: 可选的 yt-dlp 参数字典

        Returns:
            ExtractResult 包含格式列表、缩略图、字幕等
        """
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
            'skip_download': True,
            **(options or {}),
        }

        with YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)

            if not info:
                raise ValueError(f"无法提取视频信息: {url}")

            # 处理播放列表
            is_playlist = info.get('_type') == 'playlist' or 'entries' in info
            playlist_entries = None
            if is_playlist and 'entries' in info:
                playlist_entries = []
                for entry in info['entries'][:20]:  # 最多返回前 20 个
                    if entry:
                        playlist_entries.append({
                            'id': entry.get('id', ''),
                            'title': entry.get('title', ''),
                            'duration': entry.get('duration'),
                            'url': entry.get('webpage_url', ''),
                        })

            # 格式化列表
            formats = []
            for fmt in (info.get('formats') or []):
                formats.append({
                    'format_id': fmt.get('format_id', ''),
                    'ext': fmt.get('ext', ''),
                    'resolution': fmt.get('resolution', ''),
                    'width': fmt.get('width'),
                    'height': fmt.get('height'),
                    'fps': fmt.get('fps'),
                    'vcodec': fmt.get('vcodec', ''),
                    'acodec': fmt.get('acodec', ''),
                    'abr': fmt.get('abr'),          # 音频码率
                    'vbr': fmt.get('vbr'),          # 视频码率
                    'tbr': fmt.get('tbr'),          # 总码率
                    'filesize': fmt.get('filesize'),
                    'filesize_approx': fmt.get('filesize_approx'),
                    'format_note': fmt.get('format_note', ''),
                    'protocol': fmt.get('protocol', ''),
                    'has_video': fmt.get('vcodec', 'none') != 'none',
                    'has_audio': fmt.get('acodec', 'none') != 'none',
                })

            # 缩略图
            thumbnails = []
            for thumb in (info.get('thumbnails') or []):
                thumbnails.append({
                    'id': thumb.get('id', ''),
                    'url': thumb.get('url', ''),
                    'width': thumb.get('width'),
                    'height': thumb.get('height'),
                })

            # 字幕
            subtitles = {}
            for lang, subs in (info.get('subtitles') or {}).items():
                subtitles[lang] = [{
                    'ext': s.get('ext', ''),
                    'url': s.get('url', ''),
                    'name': s.get('name', lang),
                } for s in subs]

            # 自动字幕
            for lang, subs in (info.get('automatic_captions') or {}).items():
                key = f"{lang} (自动)"
                subtitles[key] = [{
                    'ext': s.get('ext', ''),
                    'url': s.get('url', ''),
                    'name': s.get('name', lang),
                } for s in subs]

            return ExtractResult(
                url=url,
                title=info.get('title', ''),
                extractor=info.get('extractor', ''),
                thumbnail=info.get('thumbnail', ''),
                duration=info.get('duration'),
                description=(info.get('description') or '')[:500],
                uploader=info.get('uploader', ''),
                upload_date=info.get('upload_date', ''),
                view_count=info.get('view_count'),
                like_count=info.get('like_count'),
                formats=formats,
                subtitles=subtitles,
                thumbnails=thumbnails,
                chapters=info.get('chapters'),
                webpage_url=info.get('webpage_url', ''),
                is_playlist=is_playlist,
                playlist_count=info.get('n_entries') if is_playlist else None,
                playlist_entries=playlist_entries,
            )

    @staticmethod
    def list_extractors():
        """列出所有支持的提取器"""
        extractors = []
        for ie_class in list_extractor_classes():
            ie_key = getattr(ie_class, 'IE_NAME', '')
            if ie_key:
                extractors.append({
                    'name': ie_key,
                    'working': getattr(ie_class, '_WORKING', True),
                    'description': (getattr(ie_class, 'IE_DESC', '') or '')[:200],
                })
        return extractors


# 全局单例
extractor_service = ExtractorService()
