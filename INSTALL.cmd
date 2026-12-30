@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node is missing. Install it from https://nodejs.org then run this again.
  pause
  exit /b 1
)
node install.js
pause
