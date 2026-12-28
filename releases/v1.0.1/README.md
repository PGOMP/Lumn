# Lumn v1.0.1

- 发布日期：2026-12-28
- GitHub Release：[下载 v1.0.1 安装包](https://github.com/PGOMP/Lumn/releases/tag/v1.0.1)
- 安装包：`Lumn-Setup-1.0.1.exe`（`145,750,598` bytes）

## 变更摘要

- 内置 `ffmpeg-static`，将默认导出格式切换为通用 **`.mp4`（H.264 High + AAC-LC 320 kbps, 48 kHz 立体声）**，写入完整时长与索引头（`+faststart`）。
- 新增可选 **`.mov`（H.264 High + 未压缩 PCM 24-bit 48 kHz 立体声）**。
- 新增 Win32 **WASAPI 32-bit 浮点原声直录**（`scripts/wasapi-record.ps1`），绕过浏览器语音降噪与低频衰减；本地曲库导出时直接从原文件截取音频。
- 新增离线淡入淡出与可选线性响度补偿（低频相对中频误差仅 `0.03 dB`）。
