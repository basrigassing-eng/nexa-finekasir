@echo off
title NexaFinance Server
color 0B

echo ===================================================
echo =           NexaFinance Point of Sales            =
echo =                 Server Control                  =
echo ===================================================
echo.
echo Memulai Mesin Database (SQLite)...
echo Mengakses pengaturan jaringan untuk akses HP/Tablet...
echo.

:: Pindah ke folder backend tempat server.js dan folder public (Frontend) berada
cd dashboard-backend

:: Buka browser secara otomatis ke alamat server
start "" http://localhost:5000

:: Jalankan server Node.js
node server.js

:: Jika server mati karena suatu error, jangan tutup jendelanya
pause
