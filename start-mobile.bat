@echo off
title REVIVO Mobile (Expo)
color 0B
echo.
echo  =======================================
echo    REVIVO Mobile App - Expo
echo  =======================================
echo.

cd /d "%~dp0mobile"

if not exist node_modules (
    echo  [!] Устанавливаем зависимости...
    npm install
)

echo  [*] Получаем IP вашего компьютера...
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
    set IP=%%a
    goto :found
)
:found
set IP=%IP: =%
echo.
echo  [!] Ваш IP: %IP%
echo  [!] Убедитесь что в mobile\.env указан этот IP:
echo      EXPO_PUBLIC_API_URL=http://%IP%:5001/api/v1
echo      EXPO_PUBLIC_SOCKET_URL=http://%IP%:5001
echo.
echo  [*] Запускаем Expo...
echo  [*] Отсканируйте QR-код в приложении Expo Go
echo.
npx expo start --clear
pause
