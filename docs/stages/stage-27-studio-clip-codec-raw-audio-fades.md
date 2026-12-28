# Stage 27 · 录制画质修复（High H.264 / VP9）、48kHz 立体声去糊音、淡入淡出与选词试听

## 排查结论（基于实看用户导出的 `release\exports\PG_零距离的思念_0127-0202.mp4`）
1. **画质破图/色块与拖影根因**：
   - 旧版优先选中了 `avc1.42E01E`（H.264 **Baseline Profile Level 3.0**），官方最高仅支持标清 `480p30`；硬塞 `1080p` @ `8 Mbps` 且无 CABAC / B 帧，导致深蓝色丝绸/极光渐变与模糊转场产生严重色带、块效应与播放器解码异常（破图）。
2. **声音发糊/发闷根因**：
   - `getDisplayMedia({ audio: true })` 默认开启了 Chromium 语音通话 DSP（`echoCancellation`、`noiseSuppression`、`autoGainControl`、`voiceIsolation` 与单声道压限），把音乐压成了电话音质感。
3. **保存位置说明**：
   - 用户刚才启动的是 `release\PG.exe`，便携版 `DATA_DIR` 指向 exe 所在目录，因此文件被保存到了 `release\exports\PG_零距离的思念_0127-0202.mp4`（`37,186,006` 字节）；根目录 `PG.exe` 则保存到根目录 `exports\`。

## 核心改动
1. **编码与画质全面升级（[useClipExporter.js](../../web/src/hooks/useClipExporter.js)）**：
   - 经 Electron `45.8.2` 实测确认支持 **`video/mp4;codecs=avc1.64002A,mp4a.40.2`（H.264 High Profile Level 4.2，支持 `1080p60`）** 与 **`video/webm;codecs=vp9,opus`**。
   - 默认升至 `MP4 High` + `60fps` + **`16 Mbps`**（可选 `12 / 16 / 24 Mbps` 与 `VP9 超清`），暗场渐变干净无破图；音频码率升至 **`320 kbps`**。
2. **48kHz 立体声无损原声抓取（[usePlaybackEngine.js](../../web/src/hooks/usePlaybackEngine.js)、[useClipExporter.js](../../web/src/hooks/useClipExporter.js)）**：
   - 显式关闭 `echoCancellation` / `noiseSuppression` / `autoGainControl` / `googHighpassFilter` / `voiceIsolation`，锁定 `channelCount: 2`、`sampleRate: 48000`（已通过 Electron 实测 `getSettings()` 确认全部生效：`latency: 0.01s`、`sampleSize: 16`）。
3. **声画同步淡入淡出与可调导出参数（[LyricsDrawer.jsx](../../web/src/components/overlays/LyricsDrawer.jsx)、[useSettings.js](../../web/src/hooks/useSettings.js)、[App.jsx](../../web/src/App.jsx)）**：
   - 新增可展开的「导出参数」面板并持久化保存：`开场淡入`（`0–3.0s`，默认 `0.8s`）、`结尾淡出`（`0–3.5s`，默认 `1.2s`）、`开头缓冲`（`0–2.0s`，默认 `0.4s`）、`结尾留白`（`0–3.0s`，默认 `0.8s`）、`MP4 High / VP9 超清`、`30fps / 60fps`、`12 / 16 / 24 Mbps`。
   - 音频通过独立 `GainNode` 平滑淡入淡出（不接回扬声器，不影响用户听歌），画面通过顶层 `z-[90]` 黑色幕布同步渐入渐出，直接烧录进成片。
4. **选词即跳转试听（[LyricsDrawer.jsx](../../web/src/components/overlays/LyricsDrawer.jsx)）**：
   - 选词模式下新增 **`同步试听`** 开关（默认开启）：点选任意歌词立刻跳转到对应秒数并开播试听。
   - 底部新增 **`试听`** 按钮，一键从所选开头句开始试听整段剪辑节奏。

## 验证与打包结果
- **Electron 编解码与声卡前置实测**：确认支持 `avc1.64002A`（High L4.2）与 `vp9,opus`，确认回环音频为 `channelCount: 2, sampleRate: 48000, echoCancellation: false, noiseSuppression: false, autoGainControl: false, voiceIsolation: false`。
- **前端构建**：`npm --prefix web run build` 通过（2035 模块，0 报错）。
- **浏览器 UI 实测（`http://localhost:5173/`，1020×984，示例音轨）**：
  - `同步试听` 默认开启；点击第 3 句歌词后抽屉保持打开，播放器自动跳至对应位置并起播。
  - `MP4 High · 60fps` 徽章、`导出参数（淡入 0.8s / 淡出 1.2s）`、`定位文件`、`原声`、`试听`、`录制并导出` 及展开面板内全部滑块/选项均通过检查。
  - 控制台错误 `0`，网络请求 `50/50` 全部成功。
- **新版 `PG.exe` 部署与实测（[PG.exe](../../PG.exe)，`111,767,317` 字节，`2026/12/27 23:07:17`）**：关闭正在运行的老 `release\PG.exe` 解锁写入后重新打包并覆盖至根目录，已为你拉起根目录 `PG.exe`（`6s` 通过 `/api/health`，`smtcBridgeStatus: "ready"`）。
