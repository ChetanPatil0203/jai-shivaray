@echo off
title Jai Shivaray Badminton Court - Backend Server (MySQL Sync)
cd /d "%~dp0backend"
echo ========================================================
echo   Jai Shivaray Kelivanam Badminton Court - Backend API
echo   Starting MySQL Sync Server on port 5000...
echo ========================================================
node src/server.js
pause
