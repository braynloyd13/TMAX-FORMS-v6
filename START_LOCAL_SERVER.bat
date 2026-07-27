@echo off
cd /d "%~dp0"
echo Starting TMAX BIM Suite v4 at http://localhost:8080
where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8080
  py -m http.server 8080
) else (
  start "" http://localhost:8080
  python -m http.server 8080
)
pause
