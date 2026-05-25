@echo off
title REVIVO Backend
color 0A
echo.
echo  =======================================
echo    REVIVO Backend Server - Port 5001
echo  =======================================
echo.

cd /d "%~dp0backend"

if not exist node_modules (
    echo  [!] Устанавливаем зависимости...
    npm install
)

echo  [*] Запускаем сервер...
echo  [*] API: http://localhost:5001/api/v1
echo  [*] Health: http://localhost:5001/health
echo.
npx tsx src/index.ts
pause
