"""YT-DLP GUI — FastAPI 后端入口"""
import sys
import logging
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

# 优先通过 pip 导入 yt-dlp，否则使用本地源码
try:
    import yt_dlp
except ImportError:
    YT_DLP_PATH = Path(__file__).resolve().parent.parent.parent / 'yt-dlp'
    if YT_DLP_PATH.exists() and str(YT_DLP_PATH) not in sys.path:
        sys.path.insert(0, str(YT_DLP_PATH))

from backend.models.download import DownloadRequest, ExtractRequest, BatchDownloadRequest, ExtractResult
from backend.models.queue import QueueItem, QueueState
from backend.services.download_manager import download_manager
from backend.services.queue_manager import queue_manager
from backend.services.extractor_service import extractor_service
from backend.services.config_manager import config_service
from backend.ws.progress_handler import progress_handler
from backend.utils.option_mapper import map_options
from backend.config import ConfigManager, AppSettings

# 日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
)
logger = logging.getLogger(__name__)


# === 应用生命周期 ===
@asynccontextmanager
async def lifespan(app: FastAPI):
    """启动/关闭时执行"""
    # 启动时：恢复队列
    logger.info("正在启动 yt-dlp-gui 后端...")
    try:
        queue_data = ConfigManager.load_queue()
        if queue_data:
            queue_manager.restore_from_list(queue_data)
            logger.info(f"已恢复 {len(queue_data)} 个队列任务")
    except Exception as e:
        logger.warning(f"恢复队列失败: {e}")

    # 检查 yt-dlp 版本
    try:
        from yt_dlp.version import __version__
        logger.info(f"yt-dlp 版本: {__version__}")
    except Exception:
        logger.warning("无法获取 yt-dlp 版本")

    yield

    # 关闭时：保存队列和历史
    logger.info("正在关闭 yt-dlp-gui 后端...")
    try:
        ConfigManager.save_queue(queue_manager.to_dict_list())
    except Exception as e:
        logger.warning(f"保存队列失败: {e}")


# === 创建应用 ===
app = FastAPI(
    title="YT-DLP GUI",
    description="yt-dlp 图形界面后端服务",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS 中间件（允许前端开发服务器访问）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# === REST API ===

@app.get("/api/v1/status")
async def get_status():
    """健康检查 + yt-dlp 版本信息"""
    try:
        from yt_dlp.version import __version__ as ytdlp_version
    except Exception:
        ytdlp_version = "unknown"
    return {
        "status": "ok",
        "version": "1.0.0",
        "yt_dlp_version": ytdlp_version,
    }


@app.get("/api/v1/extractors")
async def list_extractors():
    """列出所有提取器"""
    extractors = extractor_service.list_extractors()
    return {"count": len(extractors), "extractors": extractors}


@app.post("/api/v1/extract/info", response_model=ExtractResult)
async def extract_info(req: ExtractRequest):
    """提取视频信息（不下载）"""
    if not req.urls:
        raise HTTPException(status_code=400, detail="请提供至少一个 URL")

    try:
        import asyncio
        loop = asyncio.get_event_loop()

        # 在线程池中运行 yt-dlp 提取（避免阻塞事件循环）
        def _extract():
            options = map_options(req.options) if req.options else {}
            return extractor_service.extract_info(req.urls[0], options)

        result = await loop.run_in_executor(None, _extract)
        return result
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"提取信息失败: {str(e)}")


@app.post("/api/v1/download")
async def start_download(req: DownloadRequest):
    """开始下载"""
    if not req.urls:
        raise HTTPException(status_code=400, detail="请提供至少一个 URL")

    # 添加任务到队列
    item = queue_manager.add(req.urls, req.queue_position)

    # 异步启动下载
    task = await download_manager.start_download(item, req.options)

    return {
        "jobId": item.job_id,
        "status": item.status,
        "urls": item.urls,
    }


@app.post("/api/v1/download/batch")
async def start_batch_download(req: BatchDownloadRequest):
    """批量下载（从文本内容解析 URL）"""
    # 从文本中解析 URL（每行一个，去掉注释）
    urls = []
    for line in req.content.split('\n'):
        line = line.strip()
        if line and not line.startswith('#') and not line.startswith(';') and not line.startswith(']'):
            urls.append(line)

    if not urls:
        raise HTTPException(status_code=400, detail="未找到有效的 URL")

    # 为每个 URL 创建任务
    jobs = []
    for url in urls:
        item = queue_manager.add([url])
        await download_manager.start_download(item, req.options)
        jobs.append({"jobId": item.job_id, "url": url})

    return {"count": len(jobs), "jobs": jobs}


@app.get("/api/v1/queue", response_model=list[QueueItem])
async def get_queue():
    """获取当前队列"""
    return queue_manager.items


@app.patch("/api/v1/queue/{job_id}")
async def update_queue_item(job_id: str, body: dict):
    """更新队列项（暂停/恢复/取消/排序）"""
    item = queue_manager.get(job_id)
    if not item:
        raise HTTPException(status_code=404, detail="任务不存在")

    action = body.get('action', '')
    if action == 'pause':
        download_manager.pause_download(job_id)
    elif action == 'resume':
        # 需要原选项来恢复下载
        pass  # 实际实现从队列中获取原选项
    elif action == 'cancel':
        download_manager.cancel_download(job_id)
    elif action == 'reorder':
        new_pos = body.get('position', 0)
        queue_manager.reorder(job_id, new_pos)
    else:
        raise HTTPException(status_code=400, detail=f"未知操作: {action}")

    return {"status": "ok", "jobId": job_id}


@app.delete("/api/v1/queue/{job_id}")
async def remove_queue_item(job_id: str):
    """从队列中移除"""
    item = queue_manager.get(job_id)
    if item and item.status in ('downloading', 'extracting'):
        download_manager.cancel_download(job_id)
    queue_manager.remove(job_id)
    return {"status": "ok"}


@app.post("/api/v1/queue/clear")
async def clear_queue():
    """清除已完成/失败的任务"""
    queue_manager.clear_completed()
    return {"status": "ok"}


@app.get("/api/v1/history")
async def get_history(page: int = 1, limit: int = 50, search: str = ""):
    """获取下载历史"""
    history = ConfigManager.load_history()
    if search:
        history = [
            h for h in history
            if search.lower() in (h.get('title', '') or '').lower()
            or search.lower() in (h.get('url', '') or '').lower()
        ]
    # 分页
    total = len(history)
    start = (page - 1) * limit
    end = start + limit
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "items": history[start:end],
    }


@app.delete("/api/v1/history")
async def clear_history():
    """清空历史"""
    ConfigManager.save_history([])
    return {"status": "ok"}


@app.get("/api/v1/settings")
async def get_settings():
    """获取当前设置"""
    return config_service.get_settings().model_dump()


@app.put("/api/v1/settings")
async def update_settings(settings: AppSettings):
    """更新设置"""
    return config_service.update_settings(settings).model_dump()


@app.get("/api/v1/settings/defaults")
async def get_default_settings():
    """获取默认设置"""
    return config_service.get_defaults().model_dump()


@app.post("/api/v1/update/check")
async def check_update():
    """检查 yt-dlp 更新"""
    try:
        from yt_dlp.update import run_update
        # 仅检查，不实际更新
        return {"update_available": False, "message": "更新检查功能开发中"}
    except Exception as e:
        return {"update_available": False, "message": f"检查失败: {e}"}


# === WebSocket ===

@app.websocket("/ws/progress")
async def websocket_progress(ws: WebSocket):
    """全局进度 WebSocket"""
    await progress_handler.connect(ws)
    try:
        while True:
            # 保持连接，等待客户端消息（心跳或取消）
            data = await ws.receive_text()
            # 可以处理客户端发来的 ping/pong
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        await progress_handler.disconnect(ws)


@app.websocket("/ws/progress/{job_id}")
async def websocket_job_progress(ws: WebSocket, job_id: str):
    """单任务进度 WebSocket"""
    await progress_handler.connect(ws, job_id=job_id)
    try:
        while True:
            data = await ws.receive_text()
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        await progress_handler.disconnect(ws, job_id=job_id)


# === 静态文件服务（生产模式：托管前端构建产物） ===
FRONTEND_DIR = Path(__file__).resolve().parent.parent / 'frontend'
FRONTEND_DIST = FRONTEND_DIR / 'dist'

if FRONTEND_DIST.exists():
    app.mount('/assets', StaticFiles(directory=FRONTEND_DIST / 'assets'), name='assets')

    @app.get('/{full_path:path}')
    async def serve_frontend(full_path: str):
        """托管前端 SPA"""
        # API 路径不处理
        if full_path.startswith('api/') or full_path.startswith('ws/'):
            raise HTTPException(status_code=404, detail='Not found')

        file_path = FRONTEND_DIST / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)

        # 回退到 index.html (SPA routing)
        index_path = FRONTEND_DIST / 'index.html'
        if index_path.exists():
            return FileResponse(index_path)

        raise HTTPException(status_code=404, detail='Not found')


# === 主入口 ===
if __name__ == "__main__":
    import uvicorn
    print("=" * 50)
    print("  YT-DLP GUI Server")
    print("  地址: http://127.0.0.1:8765")
    print("  API文档: http://127.0.0.1:8765/docs")
    print("=" * 50)
    uvicorn.run(
        "backend.main:app",
        host="127.0.0.1",
        port=8765,
        reload=False,
        log_level="info",
    )
