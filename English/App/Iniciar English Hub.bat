@echo off
chcp 65001 >nul
title English Hub
cd /d "%~dp0"
node --no-warnings servidor.mjs
pause
