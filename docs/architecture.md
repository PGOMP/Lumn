# 系统架构说明

## 1. 设计目标

打造一套**统一播放内核 + 可扩展音源 + 三种视觉场景 + React Bits 特效层**的本地网页版音乐体验：
- 优先落地 **模式 B（Windows 后台探测）** 与 **模式 C（独立本地播放）**。
- 同步搭建 **模式 A（主流音乐平台直连）** 的注册表、图标入口与后端 OAuth 预留路由。
- 提供与参考图三高度一致的 **「沉浸式音乐模式」（虚拟屏保）**，绕开 Windows 真实系统登录锁屏的安全限制。

## 2. 分层结构

### 后端层（`server/` + `scripts/smtc-bridge.ps1`）
纯 Node.js 原生 HTTP/SSE 服务（默认 `http://127.0.0.1:3001`），零额外 npm 依赖：
- `scripts/smtc-bridge.ps1`：常驻 PowerShell 5.1 桥接进程，通过 WinRT `GlobalSystemMediaTransportControlsSessionManager` 每 400ms 读取当前媒体会话、封面（仅切歌时 Base64 编码）及时间轴，并通过非阻塞 stdin 接收控歌指令（`play/pause/toggle/next/previous/seek/shuffle/repeat/select`）。
- `server/services/smtcService.mjs`：管理桥接进程生命周期与自动重连，经 SSE `/api/events` 推送实时状态。
- `server/services/lyricsService.mjs`：歌词解析与三级获取链（`assets/local-music/*.lrc` → `server/cache/lyrics-cache.json` 缓存 → LRCLIB 在线精确/模糊检索），支持自定义 LRC 保存。
- `server/services/localLibraryService.mjs`：扫描 `assets/local-music/`，支持 HTTP `206 Partial Content` 分段流播放（拖动进度条即时响应）、二进制流上传及删除。
- `server/services/platformRegistry.mjs`：模式 A 平台注册表（Spotify、YouTube Music、Apple Music、网易云音乐、QQ 音乐、SoundCloud），自动与当前 SMTC 会话比对匹配并暴露预留接口 `/api/platforms/:id/connect`。

### 前端层（`web/src/`）
React 18 + Vite + Tailwind CSS + Framer Motion + Lucide Icons：
- **状态与引擎 (`hooks/`)**：
  - `usePlaybackEngine.js`：统一调度模式 B / 模式 C / 内置示例预览，计算平滑插值进度及实时音频能量 `audioEnergy`。
  - `useLyricsSync.js`：调用 `/api/lyrics`，解析 LRC 时间戳并支持 ±0.5s 手动微调与粘贴导入。
  - `useAmbientColor.js`：支持经典蓝紫、专辑封面实时取色与自定义主题色。
  - `useSettings.js`：全参数 `localStorage` 持久化。
- **React Bits 风格特效层 (`components/reactbits/`)**：
  - `AmbientEdgeGlow.jsx`：全屏四周动态呼吸流光边框（三张参考图共同的核心视觉）。
  - `Aurora.jsx`：低分辨率 Canvas2D 流体极光背景。
  - `Silk.jsx`：WebGL 片元着色器丝绸光泽波纹背景。
  - `BlurText.jsx`：逐词/逐字模糊聚焦入场动效（沉浸式大字歌词核心）。
  - `ShinyText.jsx`：金属光泽扫光标题。
  - `StarBorder.jsx`：环绕星光流动描边按钮。
- **三大场景视图 (`components/views/`)**：
  - `MinimalPlayerView.jsx`（极简悬浮）
  - `MirroredAmbientView.jsx`（镜像氛围）
  - `ImmersiveModeView.jsx`（沉浸式音乐模式 / 虚拟屏保）
- **交互抽屉 (`components/overlays/`)**：
  - `SettingsDrawer.jsx`、`LyricsDrawer.jsx`、`PlatformHubModal.jsx`、`LocalLibraryDrawer.jsx`。

## 3. 后续扩展路线（模式 A 升级指引）
1. 在 `server/services/platformRegistry.mjs` 中对应平台填入 Client ID / OAuth 配置与 `/callback` 处理逻辑。
2. 前端 `PlatformHubModal.jsx` 复用现有点击入口发起 OAuth 跳转，授权后将平台会话接入 `usePlaybackEngine.js`。
3. 如后续需要封装桌面客户端（`.exe`），可直接用 Tauri 或 Electron 包裹 `web/dist` 与 `server/`。
