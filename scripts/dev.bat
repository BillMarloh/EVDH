@echo off
echo ========================================
echo   YT-DLP GUI - Development Mode
echo ========================================
echo.

REM Start backend
echo [1/2] Starting backend server...
start "YT-DLP Backend" cmd /c "cd /d D:\video-download\yt-dlp-gui && python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765 --reload"

REM Wait a moment for backend to start
timeout /t 3 /nobreak > nul

REM Start frontend
echo [2/2] Starting frontend dev server...
cd /d D:\video-download\yt-dlp-gui\frontend
start "YT-DLP Frontend" cmd /c "npm run dev"

echo.
echo Backend:  http://127.0.0.1:8765
echo Frontend: http://localhost:5173
echo API Docs: http://127.0.0.1:8765/docs
echo.
echo Close the terminal windows to stop the servers.
pause
