# Stage 22 · 全模式独立的歌词抖动强度控制（0%–200%）

## 问题与根因
用户反馈只有「抖动速度」时，把速度拉高后动作显得诡异，需要独立调节「抖动强度」。
经排查发现两处原因：
1. 在 [index.css](../../web/src/index.css) 中，`lyricFloatJitter`（默认模式）与 `lyricGlitchJitter` 原先写死了固定像素偏移（`1.2px` / `-1.5px` / `3px`），**完全忽略了 `lyricShakeIntensity`**，只有 `lyricBeatShake` 读取了 `--shake-amp`。
2. 在沉浸模式右滑快捷面板 [QuickAppearancePanel.jsx](../../web/src/components/overlays/QuickAppearancePanel.jsx) 中之前只放了「滚动速度」与「抖动速度」，漏掉了「抖动强度」滑块。

## 核心改动
- **全模式抖动关键帧参数化（[index.css](../../web/src/index.css)）**：`lyricFloatJitter`、`lyricGlitchJitter`、`lyricBeatShake` 全部改由 CSS 变量 `--shake-amp`（位移像素）、`--shake-rot`（旋转角度）、`--shake-skew`（故障倾斜/色散偏移）、`--shake-scale-delta`（缩放脉冲）驱动。
- **组件联动（[VerciLyrics.jsx](../../web/src/components/reactbits/VerciLyrics.jsx)、[BlurText.jsx](../../web/src/components/reactbits/BlurText.jsx)）**：三种抖动模式均实时计算上述变量（范围 `0`–`2.0`，即 `0%`–`200%`）；设为 `0%` 时彻底关闭抖动动画。
- **快捷面板与完整设置统一（[QuickAppearancePanel.jsx](../../web/src/components/overlays/QuickAppearancePanel.jsx)、[SettingsDrawer.jsx](../../web/src/components/overlays/SettingsDrawer.jsx)）**：
  - 在 `外观速调` 中新增 **`抖动强度`（0%–200%）** 与 **`抖动速度`（0.3x–3.0x）** 并排滑块，并将 `滚动速度` 独立一行展示。
  - 在 `Settings → 歌词` 中将「抖动幅度」统一更名为 **「抖动强度」**，上限扩至 `200%`。

## 验证与打包结果
- **前端构建**：`npm --prefix web run build` 通过（2034 模块，0 报错）。
- **浏览器实测（`http://localhost:5173/`，1280×800）**：
  - `外观速调` 并排呈现 **`抖动强度`（0%–200%）** 与 **`抖动速度`（0.3x–3.0x）**，`Settings → 歌词` 文案统一为 **`抖动强度`**（0%–200%）。
  - 实时调节校验：`60%` → `--shake-amp: 1.86px; --shake-rot: 0.25deg; --shake-skew: 1.44deg`；`150%` → `--shake-amp: 4.81px; --shake-rot: 0.63deg; --shake-skew: 3.60deg`；`0%` → 移除全部抖动变量与 `animation`。
  - 控制台错误 `0`，网络请求失败 `0`。
- **新版 `PG.exe` 部署与实测（[PG.exe](../../PG.exe)，`111,759,288` 字节，`2026/12/27 21:57:21`）**：已替换旧版并自动重新拉起（`4s` 通过 `/api/health`，`smtcBridgeStatus: "ready"`）。
