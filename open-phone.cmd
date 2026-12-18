@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Can Node.js de mo web cho dien thoai cung Wi-Fi.
) else (
  node server.cjs --lan
)
pause
