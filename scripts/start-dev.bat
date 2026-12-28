@echo off
chcp 65001 >nul
title PG - 本地预览启动器
cd /d "%~dp0.."

if not exist "web\node_modules" (
  echo [1/2] 首次启动，正在安装前端依赖...
  call npm --prefix web install
)

echo [2/2] 正在启动后台探测服务 (3001) 与前端网页 (5173)...
start "" http://localhost:5173
node scripts/dev-runner.mjs
pause
