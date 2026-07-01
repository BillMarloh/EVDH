"""下载管理器 — 核心编排模块，管理下载生命周期"""
import asyncio
import logging
from datetime import datetime
from backend.models.queue import QueueItem
from backend.services.queue_manager import queue_manager
from backend.ws.progress_handler import progress_handler
from backend.utils.ydl_adapter import ydl_runner
from backend.utils.option_mapper import map_options
from backend.config import ConfigManager

logger = logging.getLogger(__name__)


class DownloadManager:
    """下载核心管理器"""

    def __init__(self):
        self._running_tasks: dict[str, asyncio.Task] = {}

    async def start_download(self, item: QueueItem, options):
        """启动单个下载任务"""
        job_id = item.job_id

        # 获取并发槽位
        if not await queue_manager.acquire_slot(job_id):
            return

        async def _run():
            try:
                # 等待（如果被暂停）
                while queue_manager.is_paused(job_id):
                    await asyncio.sleep(0.5)
                    if queue_manager.is_cancelled(job_id):
                        return

                # 阶段 1: 提取信息
                queue_manager.update(job_id, status='extracting')
                await progress_handler.broadcast('status_change', job_id, {
                    'status': 'extracting',
                    'title': '正在获取视频信息...',
                })

                # 提取信息（不下载）
                ydl_opts = map_options(options)
                info = await ydl_runner.run_extract_info(
                    item.urls[0],
                    ydl_opts,
                    progress_cb=None,  # 提取阶段不需要进度
                )

                # 更新任务信息
                title = info.get('title', '未知标题')
                queue_manager.update(
                    job_id,
                    title=title,
                    extractor=info.get('extractor', ''),
                    thumbnail=info.get('thumbnail', ''),
                    duration=info.get('duration'),
                )

                await progress_handler.broadcast('status_change', job_id, {
                    'status': 'extracting',
                    'title': title,
                    'extractor': info.get('extractor', ''),
                    'thumbnail': info.get('thumbnail', ''),
                })

                if queue_manager.is_cancelled(job_id):
                    return

                # 阶段 2: 下载
                queue_manager.update(job_id, status='downloading')

                # 重新准备选项，这次注入进度钩子
                progress_cb = progress_handler.create_progress_hook(job_id)
                ydl_opts = map_options(options)

                await ydl_runner.run_download(
                    item.urls,
                    ydl_opts,
                    progress_cb=progress_cb,
                )

                # 阶段 3: 完成
                queue_manager.update(
                    job_id,
                    status='completed',
                    completed_at=datetime.now().isoformat(),
                )
                await progress_handler.broadcast('completed', job_id, {
                    'title': title,
                    'status': 'completed',
                })

                # 保存到历史记录
                try:
                    history = ConfigManager.load_history()
                    completed_item = queue_manager.get(job_id)
                    if completed_item:
                        history.insert(0, completed_item.model_dump())
                        # 最多保留 500 条历史记录
                        if len(history) > 500:
                            history = history[:500]
                        ConfigManager.save_history(history)
                except Exception as e:
                    logger.warning(f"保存历史记录失败: {e}")

            except asyncio.CancelledError:
                queue_manager.update(job_id, status='cancelled')
                await progress_handler.broadcast('status_change', job_id, {
                    'status': 'cancelled',
                })
            except Exception as e:
                error_msg = str(e)
                logger.error(f"Download error for {job_id}: {error_msg}")
                queue_manager.update(
                    job_id,
                    status='error',
                    error_message=error_msg,
                )
                await progress_handler.broadcast('error', job_id, {
                    'message': error_msg,
                })
            finally:
                queue_manager.release_slot()
                if job_id in self._running_tasks:
                    del self._running_tasks[job_id]

        task = asyncio.create_task(_run())
        self._running_tasks[job_id] = task
        return task

    def cancel_download(self, job_id: str):
        """取消下载"""
        queue_manager.cancel(job_id)
        task = self._running_tasks.get(job_id)
        if task and not task.done():
            task.cancel()

    def pause_download(self, job_id: str):
        """暂停下载"""
        queue_manager.pause(job_id)

    def resume_download(self, job_id: str, options) -> asyncio.Task:
        """恢复下载"""
        queue_manager.resume(job_id)
        item = queue_manager.get(job_id)
        if item:
            return asyncio.create_task(
                self.start_download(item, options)
            )


# 全局单例
download_manager = DownloadManager()
