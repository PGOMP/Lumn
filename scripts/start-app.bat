@echo off
chcp 65001 >nul
title PG 桌面播放器
cd /d "%~dp0.."

node scripts/start-app.mjs
if %ERRORLEVEL% NEQ 0 pause
