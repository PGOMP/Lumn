# Stage 31 — 智能动态高潮模式重写：整曲分位数检测 & 高反差联动

## 1. 根因定位（为何“整首歌都在高潮、低谷和高潮没区别”）

排查 [usePlaybackEngine.js](file:///c:/Users/user/Desktop/music/web/src/hooks/usePlaybackEngine.js)、[App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx)、[MusicLightFlash.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/MusicLightFlash.jsx) 与 [AmbientEdgeGlow.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/AmbientEdgeGlow.jsx) 后，确认了 5 个叠加缺陷：

1. **慢基线遗忘过快**：原 `slowEnergy` 系数 `0.985`（`24fps` 下半衰期仅约 `1.9 秒`），导致 `fast / slow` 在正常流行歌里常年徘徊于 `~1.0`（`relNorm ≈ 0.49`）。
2. **峰值衰减过快**：原 `peakEnergy` 系数 `0.996`（半衰期约 `7 秒`），导致 `absRatio` 常年 `≈ 1.0`；叠加后即便在主歌段，`dynamicLevel` 也持续卡在 **`0.72–0.92`（高潮爆发）**。
3. **切歌不重置统计**：上一首歌副歌残留的基线会污染下一首歌安静前奏。
4. **频带划分粗放**：`48kHz / 512 FFT` 下 `bins 0..6` 覆盖到 `656Hz`，把人声和木吉他扫弦都算进了低音鼓点。
5. **特效缩放区间太窄且保底过亮**：原 `smartFxMul` 与 `smartShakeMul` 仅线性微调，同时 `MusicLightFlash` 带有 `0.22` 硬编码不透明度保底、`AmbientEdgeGlow` 带有 `+0.14` 保底，且 `lightFlashIntensity` 在 `1.55` 被提前钳死，导致低谷暗不下去、高潮也拉不开反差。

---

## 2. 本阶段改动明细

| 文件 | 变更说明 |
|------|----------|
| [usePlaybackEngine.js](file:///c:/Users/user/Desktop/music/web/src/hooks/usePlaybackEngine.js) | ① 依据真实 `sampleRate` 与 `frequencyBinCount` 动态划分 **低音鼓点 (`32–200Hz`) / 人声中频 (`200–2400Hz`) / 空气感高频 (`2400–9200Hz`)**；② 维护 `60 秒`（最多 `240` 样本）的整曲短时响度与**三频几何满度**环形缓冲，实时计算 `p20` 低谷与 `p92` 高峰分位数，并加入 `rawSpread < 0.05` 平直音墙防护（避免恒定响度曲目误报高潮）；③ 融合 `pctPos (62%)` + `fullPos (20%)` + 滚动 6 秒鼓点密度 `beatDensity (18%)` + `beatPulse (6%)`，经 `rawScore^1.32` 对比曲线输出平滑 `dynamicLevel`（快升 `0.32s` / 慢落 `1.15s`）；④ **切歌自动重置**全部动态统计与历史；⑤ 未接系统音频时的预览波同步升级为清晰的主歌↔副歌对比。 |
| [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx) | 重写非破坏性联动倍率：`smartFxMul`（`0.12x–2.0x+`）、`smartFlashMul`（`0.06x–2.1x+`）、`smartShakeMul`（`0.10x–2.0x+`）、抖动速度 `0.58x–1.50x`、暗部压暗呼吸 `±0.42×幅度`；放宽上限（`lightFlashIntensity` 至 `2.0`、`effectIntensity` 至 `0.98`、`edgeGlowIntensity` 至 `1.5`），并将实时 `smartFxMul` 与 `smartShakeMul` 传入设置面板。 |
| [MusicLightFlash.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/MusicLightFlash.jsx) | 按 `intensityGate = clamp01(intensity)` 缩放四边光瀑/脉冲的保底 `opacity` 与径向底色，让主歌低谷真正沉静发暗、副歌瞬间绽放。 |
| [AmbientEdgeGlow.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/AmbientEdgeGlow.jsx) | 按 `intensityGate` 缩放 `+0.10` 保底不透明度，避免低谷边框依旧刺眼。 |
| [QuickAppearancePanel.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/QuickAppearancePanel.jsx) | 能量条统一阈值（`<36%` 舒缓低谷 / `36–72%` 推进律动 / `≥72%` 高潮爆发），加上 `36%` 与 `72%` 刻度线以及实时 **`特效 X.Xx · 抖动 X.Xx`** 读数。 |
| [SettingsDrawer.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/SettingsDrawer.jsx) | 与速调面板对齐阈值刻度与实时倍率读数，直观可见每首歌的动态反差。 |

---

## 3. 数值仿真与构建验证

1. **4 种真实曲风仿真验证（Node 独立运行精确算法）**
   - **响度压缩流行歌 (`SpotifyPopCompressed`)**：
     - `intro`：`dyn=0.41`（推进律动，`fx=0.74x` / `sh=0.70x`）
     - `verse1`：`dyn=0.56`（推进律动，`fx=1.01x` / `sh=0.97x`）
     - `chorus1`：`dyn=1.00`（高潮爆发，`fx=2.03x` / `sh=2.02x`）
     - `verse2`（副歌后回落）：**`dyn=0.08`**（舒缓低谷，**`fx=0.22x` / `sh=0.20x`**）
     - `chorus2`：**`dyn=1.00`**（高潮爆发，**`fx=2.03x` / `sh=2.02x`**）→ **近 9~10 倍反差！**
   - **平直高响度音墙 (`FlatWall`)**：稳定回落至 **`0.44`**（`推进律动`，`fx=0.77x`），不再持续误报高潮。
   - **抒情慢歌 (`Ballad`)**：`intro 0.27` → `verse 0.60` → `chorus 0.90 (fx=1.79x)` → **`outro 0.03 (fx=0.18x)`**。
   - **静音/暂停 (`Silence`)**：**`0.06`**（`fx=0.20x` / `sh=0.18x`）。

2. **打包与实机检查**
   - `npm --prefix web run build`：`2045` modules，`3.06s`，0 报错。
   - `npx electron-builder --win portable`：`2m10s`，退出码 `0`。
   - 部署后根目录 [PG.exe](file:///c:/Users/user/Desktop/music/PG.exe) 健康检查结果见本回合任务输出。
