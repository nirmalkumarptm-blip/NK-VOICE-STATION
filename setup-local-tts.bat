@echo off
setlocal
cd /d "%~dp0"

echo ==========================================
echo NK VOICE STATION - Local Tamil TTS Setup
echo ==========================================

where py >nul 2>nul
if errorlevel 1 (
  echo Python launcher not found. Install Python 3.10 or newer first.
  pause
  exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
  py -3 -m venv .venv
  if errorlevel 1 goto failed
)

".venv\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 goto failed

".venv\Scripts\python.exe" -m pip install fastapi uvicorn huggingface_hub
if errorlevel 1 goto failed

".venv\Scripts\python.exe" -c "from huggingface_hub import snapshot_download; snapshot_download(repo_id='sulabhkatiyar/indic-tiny-tts-tamil', local_dir='.indic-tiny-tts-tamil')"
if errorlevel 1 goto failed

".venv\Scripts\python.exe" -m pip install ".indic-tiny-tts-tamil"
if errorlevel 1 goto failed

echo.
echo Setup complete. Run run-local-tts.bat to start the engine.
pause
exit /b 0

:failed
echo.
echo Setup failed. Check the error above and try again.
pause
exit /b 1
