@echo off
title NexaFinance Jaringan LAN
color 0A

echo ===================================================
echo =           NexaFinance Network Server            =
echo ===================================================
echo.
echo Sedang mencari Alamat IP komputer Anda...
echo.

echo JIKA ADA KOMPUTER LAIN YANG INGIN MENGAKSES APLIKASI INI:
echo Pastikan komputer lain terhubung ke WiFi/Jaringan yang sama.
echo Kemudian, buka browser dan ketikkan salah satu alamat IP berikut:
echo.

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr IPv4') do (
    set "ip=%%a"
    setlocal EnableDelayedExpansion
    set "ip=!ip: =!"
    echo   http://!ip!:5000
    endlocal
)

echo.
echo ===================================================
echo Biarkan jendela hitam ini tetap terbuka untuk melayani akses jaringan.
echo Jangan mematikan komputer ini saat aplikasi sedang digunakan kasir.
echo ===================================================
echo.

:: Pindah ke folder backend
cd dashboard-backend

:: Buka browser secara otomatis ke alamat server di komputer ini sendiri
start "" http://localhost:5000

:: Jalankan server Node.js
node server.js

pause
