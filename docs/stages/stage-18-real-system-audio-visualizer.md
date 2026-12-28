# Stage 18 · 全局真实音频声纹与随歌律动（Windows WASAPI Loopback）

## 阶段目标
让整个软件（声纹波形条 `VisualizerCanvas`、音乐随动闪光 `MusicLightFlash`、四边流光、极光/丝绸背景光效与歌词节拍震颤）真正跟着正在播放的歌曲（Spotify / YouTube Music / Apple Music 等）实时跳动，而不再在模式 B 下默认使用模拟正弦波。

## 改动内容
1. **桌面端 `PG.exe` 免弹窗自动系统音频回环（[desktop/main.cjs](../../desktop/main.cjs)）**
   - 启用 `autoplay-policy=no-user-gesture-required`。
   - 使用 Electron 官方 API `session.defaultSession.setDisplayMediaRequestHandler()` 搭配 `desktopCapturer.getSources({ types: ['screen'] })`，返回 `{ video: sources[0], audio: 'loopback' }`。
   - 在 Windows `PG.exe` 内无需弹出屏幕共享选择框，自动静默读取系统默认播放设备（扬声器 / 耳机 / 蓝牙 / DAC）的真实音频流（仅接入 `AnalyserNode`，不连回扬声器，**零回声 / 零啸叫**）。
2. **播放引擎与自动同步（[usePlaybackEngine.js](../../web/src/hooks/usePlaybackEngine.js)、[useSettings.js](../../web/src/hooks/useSettings.js)）**
   - 新增设置项 `autoSystemAudioSync`（默认 `true`）：在 `PG.exe` 启动后自动静默开启系统音频同步。
   - 将本地 `<audio>` 与系统回环的 `AnalyserNode` 升级至 **`fftSize = 512`（256 频段）**、`smoothingTimeConstant = 0.62`，低音/人声/高频鼓点分离更锐利。
   - 优化分析器优先级：模式 C（本地文件）优先走纯净 `<audio>` FFT，示例模式走内置合成器 FFT，模式 B（SMTC）走系统回环 FFT。
3. **纯净真实频谱声纹（[VisualizerCanvas.jsx](../../web/src/components/player/VisualizerCanvas.jsx)）**
   - 移除有真实频谱时叠加的假正弦波抖动，动态匹配 `analyser.frequencyBinCount`。
   - 采用中心对称声纹分布：中间响应低音鼓点（kick/808），两侧延展至人声与高频镲片；采用快起慢落包络（`attack = 0.52` / `decay = 0.20`），并加入轻柔软膝增益与静音自然回落，贴合截图的声纹轮廓。
   - 在 [MinimalPlayerView.jsx](../../web/src/components/views/MinimalPlayerView.jsx)、[MirroredAmbientView.jsx](../../web/src/components/views/MirroredAmbientView.jsx) 中支持直接点击声纹条切换系统音频同步（并带有中文状态提示）。
4. **设置与提示文案（[SettingsDrawer.jsx](../../web/src/components/overlays/SettingsDrawer.jsx)、[QuickAppearancePanel.jsx](../../web/src/components/overlays/QuickAppearancePanel.jsx)、[App.jsx](../../web/src/App.jsx)）**
   - 在 `Settings → 光效 → 音乐随动闪光` 新增「桌面端自动同步系统音频」独立开关，仅在 `PG.exe` 桌面端显示；同时更新按钮与 Toast 提示文案，说明声纹与闪光联动。

## 实测结果
- **Electron 真实系统音频回环实测**（`npx electron` 加载 `http://localhost:5173/`）：
  - `handlerCalled: true`、`sourceCount: 1`、`audioTracks: 1`、`audioState: "live"`、`audioLabel: "System audio"`、`ctxState: "running"`、`binCount: 256`、`maxBin: 167`、`sumBins: 2981`——无弹窗直接捕获真实系统音乐频谱。
- **前端构建**：`npm --prefix web run build` 通过（2033 模块，0 报错）。
- **浏览器预览验证（`http://localhost:5173/`，1280×800）**：声纹可点击按钮及中文提示、`Settings → 光效` 新按钮文案均正常单行呈现，控制台错误 `0`，网络请求失败 `0`。
- **打包部署结果**：已重新打包 `release/PG.exe` 并覆盖至根目录 `PG.exe`（`111,752,701` 字节，`2026/12/27 21:29:49`）；实测启动后 `4s` 完成解压并拉起后端与 SMTC 桥（`/api/health` 返回 `{"ok":true,"service":"pg-music-server","platform":"win32","smtcBridgeStatus":"ready"}`）。
