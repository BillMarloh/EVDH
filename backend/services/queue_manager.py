"""下载队列管理器 — 管理下载任务的排队、暂停、恢复、取消"""
import uuid
import asyncio
import logging
from datetime import datetime
from backend.models.queue import QueueItem, QueueState, ProgressEvent

logger = logging.getLogger(__name__)


class QueueManager:
    """管理下载队列"""

    def __init__(self, max_concurrent: int = 3):
        self._items: dict[str, QueueItem] = {}
        self._order: list[str] = []           # 维护顺序
        self._semaphore = asyncio.Semaphore(max_concurrent)
        self._paused_jobs: set[str] = set()
        self._cancelled_jobs: set[str] = set()
        self.max_concurrent = max_concurrent

    @property
    def items(self) -> list[QueueItem]:
        return [self._items[jid] for jid in self._order]

    @property
    def active_count(self) -> int:
        return len([i for i in self._items.values()
                    if i.status in ('extracting', 'downloading', 'processing')])

    def add(self, urls: list[str], queue_position: int | None = None) -> QueueItem:
        """添加下载任务到队列"""
        job_id = str(uuid.uuid4())[:8]
        item = QueueItem(
            job_id=job_id,
            urls=urls,
            status='queued',
            created_at=datetime.now().isoformat(),
        )
        self._items[job_id] = item
        if queue_position is not None and 0 <= queue_position < len(self._order):
            self._order.insert(queue_position, job_id)
        else:
            self._order.append(job_id)
        logger.info(f"Added job {job_id} to queue: {urls}")
        return item

    def get(self, job_id: str) -> QueueItem | None:
        """获取指定任务"""
        return self._items.get(job_id)

    def update(self, job_id: str, **kwargs):
        """更新任务状态"""
        item = self._items.get(job_id)
        if item:
            for key, value in kwargs.items():
                if hasattr(item, key):
                    setattr(item, key, value)

    def pause(self, job_id: str):
        """暂停任务"""
        self._paused_jobs.add(job_id)
        self.update(job_id, status='paused')

    def resume(self, job_id: str):
        """恢复任务"""
        self._paused_jobs.discard(job_id)
        self.update(job_id, status='queued')

    def cancel(self, job_id: str):
        """取消任务"""
        self._cancelled_jobs.add(job_id)
        self.update(job_id, status='cancelled')

    def remove(self, job_id: str):
        """从队列中移除"""
        if job_id in self._items:
            del self._items[job_id]
        if job_id in self._order:
            self._order.remove(job_id)
        self._paused_jobs.discard(job_id)
        self._cancelled_jobs.discard(job_id)

    def reorder(self, job_id: str, new_position: int):
        """调整任务在队列中的位置"""
        if job_id in self._order:
            self._order.remove(job_id)
            self._order.insert(
                max(0, min(new_position, len(self._order))),
                job_id
            )

    def clear_completed(self):
        """清除已完成/失败的任务"""
        for job_id in list(self._items.keys()):
            item = self._items[job_id]
            if item.status in ('completed', 'error', 'cancelled'):
                self.remove(job_id)

    def is_cancelled(self, job_id: str) -> bool:
        return job_id in self._cancelled_jobs

    def is_paused(self, job_id: str) -> bool:
        return job_id in self._paused_jobs

    async def acquire_slot(self, job_id: str) -> bool:
        """获取并发下载槽位"""
        await self._semaphore.acquire()
        if self.is_cancelled(job_id):
            self._semaphore.release()
            return False
        return True

    def release_slot(self):
        """释放并发槽位"""
        try:
            self._semaphore.release()
        except ValueError:
            pass

    def get_state(self) -> QueueState:
        """获取队列整体状态"""
        return QueueState(
            items=self.items,
            active_count=self.active_count,
            max_concurrent=self.max_concurrent,
        )

    def to_dict_list(self) -> list[dict]:
        """序列化队列为 dict 列表（用于持久化）"""
        return [item.model_dump() for item in self.items]

    def restore_from_list(self, data: list[dict]):
        """从持久化数据恢复队列"""
        for item_data in data:
            item = QueueItem(**item_data)
            # 恢复的任务标记为 paused（需要用户手动恢复）
            if item.status in ('downloading', 'extracting', 'processing', 'waiting'):
                item.status = 'paused'
            self._items[item.job_id] = item
            self._order.append(item.job_id)


# 全局单例
queue_manager = QueueManager()
