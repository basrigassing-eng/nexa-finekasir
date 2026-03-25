@echo off
title NexaFinance
color 0B

echo =======================================================
echo.
echo   [NexaFinance Server Aktif]
echo   JANGAN TUTUP JENDELA INI SELAMA APLIKASI DIGUNAKAN
echo.
echo =======================================================
echo.
echo Membuka antarmuka aplikasi...

:: Buka UI Minimal (Mode Aplikasi di Edge)
start msedge --app="http://localhost:5000"

:: Jalankan mesin server utama di terminal ini (Supaya tertutup otomatis jika terminal ini disilang)
NexaFinance-Server.exe

pause
