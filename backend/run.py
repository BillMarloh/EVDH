"""PyInstaller 入口 — 启动 GUI 应用"""
import sys
import os
import webbrowser
import threading
from pathlib import Path


def open_browser():
    """延迟打开浏览器"""
    import time
    time.sleep(1.5)
    webbrowser.open('http://127.0.0.1:8765')


def main():
    """启动 FastAPI 服务器"""
    import uvicorn

    # 启动浏览器
    threading.Thread(target=open_browser, daemon=True).start()

    # 启动服务器
    print("=" * 50)
    print("  YT-DLP GUI v1.0.0")
    print("  地址: http://127.0.0.1:8765")
    print("=" * 50)

    uvicorn.run(
        "backend.main:app",
        host="127.0.0.1",
        port=8765,
        log_level="warning",
    )


if __name__ == "__main__":
    main()
