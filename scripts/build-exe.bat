@echo off
chcp 65001 > nul
cd /d "%~dp0.."

echo ========================================
echo   YT-DLP GUI - PyInstaller 打包
echo ========================================
echo.

REM 1. 构建前端
echo [1/3] 构建前端...
cd frontend
call npm run build
if %errorlevel% neq 0 (
    echo [!] 前端构建失败
    pause
    exit /b 1
)
cd ..

REM 2. 安装 PyInstaller
echo [2/3] 检查 PyInstaller...
pip install pyinstaller --quiet 2>nul

REM 3. 打包
echo [3/3] 打包为 exe...
pyinstaller --onedir --windowed ^
    --name "YT-DLP-GUI" ^
    --icon frontend/public/icon.svg ^
    --add-data "frontend/dist;frontend/dist" ^
    --add-data "yt-dlp/yt_dlp;yt_dlp" ^
    --hidden-import uvicorn ^
    --hidden-import fastapi ^
    --hidden-import websockets ^
    --hidden-import yt_dlp ^
    --collect-all yt_dlp ^
    backend/run.py

if %errorlevel% neq 0 (
    echo [!] 打包失败
    pause
    exit /b 1
)

echo.
echo ========================================
echo   打包完成!
echo   输出目录: dist\YT-DLP-GUI\
echo ========================================
pause
