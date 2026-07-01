@echo off
title YT-DLP GUI
chcp 65001 > nul

cd /d "%~dp0.."

echo ========================================
echo   YT-DLP GUI v1.0.0
echo ========================================
echo.
echo   启动服务器...
echo   浏览器将自动打开 http://127.0.0.1:8765
echo.

REM 检查前端是否已构建
if not exist "frontend\dist\index.html" (
    echo   [!] 前端未构建，正在构建...
    cd frontend
    call npm run build
    cd ..
    if %errorlevel% neq 0 (
        echo   [X] 构建失败，请检查错误信息
        pause
        exit /b 1
    )
)

REM 启动服务器（自动打开浏览器）
start "" http://127.0.0.1:8765

python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765

pause
