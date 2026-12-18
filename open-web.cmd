@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto python
node server.cjs --open
goto end
:python
where py >nul 2>nul
if errorlevel 1 goto pyfull
start "" "http://127.0.0.1:8044/"
py -m http.server 8044 --bind 127.0.0.1
goto end
:pyfull
where python >nul 2>nul
if errorlevel 1 goto missing
start "" "http://127.0.0.1:8044/"
python -m http.server 8044 --bind 127.0.0.1
goto end
:missing
echo Can Node.js hoac Python 3 de mo web cuc bo.
:end
pause
