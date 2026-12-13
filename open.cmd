@echo off
cd /d "%~dp0"
where.exe py >nul 2>&1
if errorlevel 1 (
  python scripts\gallery.py --open
) else (
  py -3 scripts\gallery.py --open
)
if errorlevel 1 pause
