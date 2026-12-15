@echo off
chcp 65001 >nul
title Fidel - Amharic AI Agent
cd /d "%~dp0"
set "FIDEL_DIR=%~dp0"

rem Unblock files downloaded from chat/internet (safe, per-file only)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -LiteralPath $env:FIDEL_DIR -Recurse -File | Unblock-File" >nul 2>&1

rem If Fidel is already running, just open the browser
curl.exe -s --max-time 2 http://127.0.0.1:3210/api/status >nul 2>&1
if %errorlevel%==0 (
  echo Fidel is already running. Opening your browser...
  start "" http://localhost:3210
  timeout /t 2 >nul
  exit /b 0
)

rem Find Node: bundled portable runtime first, then system Node
set "NODE_EXE="
if exist "%~dp0runtime\node.exe" set "NODE_EXE=%~dp0runtime\node.exe"
if not defined NODE_EXE (
  where node >nul 2>&1
  if %errorlevel%==0 set "NODE_EXE=node"
)
if not defined NODE_EXE (
  echo.
  echo  Fidel needs Node.js, and it was not found on this computer.
  echo  Two free options:
  echo    1. Install Node.js LTS from https://nodejs.org  ^(2 minutes^)
  echo    2. Or use the Fidel-Windows portable build, which includes Node.
  echo.
  start "" https://nodejs.org
  pause
  exit /b 1
)

echo Starting Fidel...
echo Your browser will open at http://localhost:3210
echo Keep this window open while you use Fidel. Press Ctrl+C to stop.
echo.

rem Open the browser after the server has had a moment to start
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:3210'"

"%NODE_EXE%" src\server.js

echo.
echo Fidel stopped. If you see an error above, take a photo of it and send it for help.
pause
