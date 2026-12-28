# Changelog

## v1.0.2 (2026-12-28)

### 安装体验与文档
- 调整 NSIS 安装包为标准 Windows 目录打包模式：默认安装至 `C:\Program Files\Lumn\`，选择其他盘符或目录时自动创建 `Lumn` 子文件夹（类似常规软件与 Steam 安装方式）。
- 安装向导新增简体中文、繁體中文、English 三语支持（随系统语言自动切换）。
- 补充 `README.md`（简体中文）、`README.zh-TW.md`（繁體中文）、`README.en.md`（English）三语说明、Steam 格式系统要求、优化后的安装指引与按版本号归档的 `releases/` 目录。
- 精简仓库简介与发布说明文案。

## v1.0.1 (2026-12-28)

### 视频导出与音频录制
- 内置 `ffmpeg-static` 与 `server/services/clipExportService.mjs`，默认导出通用 **`.mp4`（H.264 High Level 4.2 + `yuv420p bt709` + `+faststart` + AAC-LC 320 kbps 48 kHz 立体声）**，写入完整时长与寻址索引。
- 新增可选 **`.mov`（H.264 High + 未压缩 PCM 24-bit 48 kHz 立体声）**。
- 新增 Win32 WASAPI 32-bit 浮点原声直录（`scripts/wasapi-record.ps1`），绕过浏览器语音降噪与低频衰减；本地曲库导出直接从原文件截取音频。
- 新增离线淡入淡出与可选线性响度补偿（实测 `42 Hz` 相对中频偏差仅 `0.03 dB`，零削波）。

## v1.0.0 (2026-12-28)

### 初始发布
- 项目正式命名为 **Lumn**，版本定为 **v1.0.0**。
- 设计无文字极简声波光环图标（`assets/branding/lumn-icon.ico` / `.png`）。
- 切换为 Windows NSIS 安装向导分发，内置 GitHub Release 版本更新检测与弹窗提醒。
- 包含功能：Windows SMTC 后台同步、本地音频与 `.lrc` 播放、多模式歌词显示与连续相位海浪动画、307 条关键词图标与 Emoji 装饰、动态光效调节、桌面悬浮歌词（`Ctrl+Shift+L`）、迷你悬浮条与歌词短片导出。
