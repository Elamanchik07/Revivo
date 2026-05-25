@echo off
title Обновить IP в .env
color 0E
echo.
echo  =======================================
echo    Автоматическое обновление IP в .env
echo  =======================================
echo.

:: Получаем IP
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
    set IP=%%a
    goto :found
)
:found
set IP=%IP: =%

echo  Ваш IP: %IP%
echo.

:: Обновляем mobile/.env
set ENV_FILE=%~dp0mobile\.env
echo EXPO_PUBLIC_API_URL=http://%IP%:5001/api/v1> "%ENV_FILE%"
echo EXPO_PUBLIC_SOCKET_URL=http://%IP%:5001>> "%ENV_FILE%"
echo EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxxxxxxxxxxxxx>> "%ENV_FILE%"

echo  [OK] Файл mobile\.env обновлен:
echo       EXPO_PUBLIC_API_URL=http://%IP%:5001/api/v1
echo       EXPO_PUBLIC_SOCKET_URL=http://%IP%:5001
echo.
echo  Теперь запустите start-backend.bat и start-mobile.bat
echo.
pause
