"""WebSocket 进度管理器 — 广播下载进度给前端"""
import json
import asyncio
import logging
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ProgressHandler:
    """管理 WebSocket 连接并广播进度事件"""

    def __init__(self):
        self._global_connections: set[WebSocket] = set()
        self._job_connections: dict[str, set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket, job_id: str | None = None):
        """注册新的 WebSocket 连接"""
        await ws.accept()
        if job_id:
            async with self._lock:
                if job_id not in self._job_connections:
                    self._job_connections[job_id] = set()
                self._job_connections[job_id].add(ws)
        else:
            async with self._lock:
                self._global_connections.add(ws)

    async def disconnect(self, ws: WebSocket, job_id: str | None = None):
        """移除 WebSocket 连接"""
        async with self._lock:
            if job_id and job_id in self._job_connections:
                self._job_connections[job_id].discard(ws)
                if not self._job_connections[job_id]:
                    del self._job_connections[job_id]
            self._global_connections.discard(ws)

    async def broadcast(self, event_type: str, job_id: str, data: dict):
        """向所有相关连接广播事件"""
        message = json.dumps({
            'type': event_type,
            'jobId': job_id,
            'data': data,
        }, ensure_ascii=False, default=str)

        # 收集所有连接
        connections: list[WebSocket] = []
        async with self._lock:
            connections.extend(self._global_connections)
            if job_id in self._job_connections:
                connections.extend(self._job_connections[job_id])

        # 广播
        dead: list[WebSocket] = []
        for ws in connections:
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(ws)

        # 清理断开的连接
        if dead:
            async with self._lock:
                for ws in dead:
                    self._global_connections.discard(ws)
                    for conns in self._job_connections.values():
                        conns.discard(ws)

    def create_progress_hook(self, job_id: str):
        """创建适配 yt-dlp progress_hooks 的回调函数

        这个函数在下载线程中同步调用，使用 run_coroutine_threadsafe
        将 WebSocket 广播安全的发送到事件循环。
        """
        def hook(d: dict):
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    # 在事件循环线程中执行
                    data = self._normalize_progress(d)
                    asyncio.run_coroutine_threadsafe(
                        self.broadcast('progress', job_id, data),
                        loop
                    )
            except Exception as e:
                logger.warning(f"Progress hook error for {job_id}: {e}")

        return hook

    @staticmethod
    def _normalize_progress(d: dict) -> dict:
        """标准化 yt-dlp 进度数据"""
        status = d.get('status', 'downloading')
        downloaded = d.get('downloaded_bytes', 0)
        total = d.get('total_bytes')
        total_est = d.get('total_bytes_estimate')

        # 计算百分比
        if total:
            percent = (downloaded / total) * 100
        elif total_est:
            percent = (downloaded / total_est) * 100
        else:
            percent = 0

        return {
            'status': status,
            'filename': d.get('filename'),
            'downloaded_bytes': downloaded,
            'total_bytes': total,
            'total_bytes_estimate': total_est,
            'speed': d.get('speed'),
            'speed_str': d.get('_speed_str', ''),
            'eta': d.get('eta'),
            'eta_str': d.get('_eta_str', ''),
            'elapsed': d.get('elapsed', 0),
            'fragment_index': d.get('fragment_index'),
            'fragment_count': d.get('fragment_count'),
            'percent': round(percent, 1),
            'percent_str': d.get('_percent_str', f'{percent:.1f}%'),
            'info_dict': {
                'id': d.get('info_dict', {}).get('id'),
                'title': d.get('info_dict', {}).get('title'),
            } if d.get('info_dict') else None,
        }


# 全局单例
progress_handler = ProgressHandler()
