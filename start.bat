@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js from https://nodejs.org then try again. & pause & exit /b 1)
if not exist node_modules\.package-lock.json call npm ci
call npm run local
pause
