# Stage 24 · 统一智能动态高潮模式（弱段柔收 / 副歌高潮自动加强）

## 阶段目标
新增一个独立可选的「智能动态高潮模式」（`smartDynamicEnabled`）：不修改用户原有的各项手动滑块值，打开后根据歌曲实时能量（前奏/舒缓段落 vs 推进/副歌高潮），统一动态联动调节背景极光/丝绸浓度、水波折射高光、音乐随动闪光、四边流光与耀斑、暗部压暗深浅以及歌词抖动强度/速度。

## 核心改动
1. **双时间尺度自适应高潮检测（[usePlaybackEngine.js](../../web/src/hooks/usePlaybackEngine.js)）**：
   - 将 FFT 频谱拆分为三段加权：**低音鼓点**（`0.48`）、**人声中频**（`0.34`）、**高频光泽**（`0.18`）。
   - 同时维护快能量（`fastEnergy`）、慢基线（`slowEnergy`，追踪整首歌平均音量）与慢衰减峰值（`peakEnergy`），综合相对爆发比与绝对峰值输出平滑的 `dynamicLevel`（`0..1`），快升慢落（上升 `0.24` / 回落 `0.07`）。
   - 浏览器未接入系统音频回环时提供 `22s` 柔和乐句起伏波作为预览；桌面端 `PG.exe` 默认自动接入真实 WASAPI 系统音频，直接读取真歌强弱与高潮。
2. **非破坏性全局联动缩放（[App.jsx](../../web/src/App.jsx)）**：
   - 在不改动 `settings` 原始滑块值的前提下生成 `effectiveSettings`：
     - **特效缩放 `smartFxMul`**：舒缓低谷约 `0.28x`，常规主歌约 `0.85x`，高潮爆发最高约 `1.7x`（受 `smartDynamicSensitivity` 调节）。
     - **抖动缩放 `smartShakeMul`**：舒缓低谷约 `0.22x`（轻盈克制），高潮爆发最高约 `1.78x`（并同步提速 `0.76x–1.32x`）。
     - **暗部压暗呼吸**：低谷自动再加深（更有寂静感），高潮自动微微打开（仿佛光场绽放）。
3. **顶部一键开关与实时能量条（[QuickAppearancePanel.jsx](../../web/src/components/overlays/QuickAppearancePanel.jsx)、[SettingsDrawer.jsx](../../web/src/components/overlays/SettingsDrawer.jsx)、[useSettings.js](../../web/src/hooks/useSettings.js)）**：
   - 新增 `smartDynamicEnabled`（默认 `false`，不强制覆盖旧偏好）与 `smartDynamicSensitivity`（`0.5x–1.8x`，默认 `1.0x`）。
   - 在「外观速调」与「Settings → 光效」最顶部新增琥珀色渐变卡片，显示实时歌曲情绪（`舒缓低谷` / `推进律动` / `高潮爆发`）、百分比与渐变能量条。

## 验证与打包结果
- **前端构建**：`npm --prefix web run build` 通过（2034 模块，0 报错）。
- **浏览器实测（`http://localhost:5173/`，`零距离的思念 - TINY 7`，1280×800）**：
  - 「外观速调」与 `Settings → 光效` 最顶部均整洁呈现 `智能动态高潮模式` 卡片及渐变能量条；采样期间能量平稳更新（`60% → 62% → 64% → 66%`），状态显示 `推进律动`。
  - 原手动滑块值（`闪光强度 140%`、`背景特效浓度 34%` 等）完全未被修改。
  - 控制台错误 `0`，网络请求失败 `0`。
- **新版 `PG.exe` 部署与实测（[PG.exe](../../PG.exe)，`111,760,770` 字节，`2026/12/27 22:37:59`）**：已替换旧版并自动重新拉起（`4s` 通过 `/api/health`，`smtcBridgeStatus: "ready"`）。
