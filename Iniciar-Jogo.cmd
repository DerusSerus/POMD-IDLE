@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
    start "PMD Idle Server" /min cmd /c "py -m http.server 8001"
) else (
    start "PMD Idle Server" /min cmd /c "python -m http.server 8001"
)
timeout /t 2 /nobreak >nul
start "" http://localhost:8001/jogo.html
start "" http://localhost:8001/wiki.html
