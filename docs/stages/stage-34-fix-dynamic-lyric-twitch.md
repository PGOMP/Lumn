# Stage 34 — 修复动态高潮模式下歌词抖动“抽搐”问题

## 1. 根因定位

开启「智能动态高潮模式」后，歌词在动态切换或副歌段出现明显“抽搐”的真实原因有两个叠加 bug：

1. **核心致命 Bug：`24fps` 动态修改 CSS `animation-duration` 与 `animation-delay` 导致相位硬跳变**
   - 原 [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx) 随 `dynamicLevel` 每 `42ms` 改变 `effectiveSettings.lyricShakeSpeed`。
   - [WaveChars.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/WaveChars.jsx) 以及 `VerciLyrics` / `BlurText` / `PerspectiveLyrics` 把 `safeShakeSpeed` 直接算进了 CSS `animationDuration` 和负值 `animationDelay`。在 Chromium/Electron 中，**运行中的 `@keyframes` 每改变一次周期或延迟，每个字都会瞬间瞬移到另一处波浪相位**，视觉上就是高频抽搐。
2. **副歌振幅叠加过猛且无缓动过渡**
   - 原 `--wave-amp`、`--shake-amp` 是未注册的普通 CSS 变量，无法做 `transition` 缓动，鼓点脉冲直接引起阶梯跳变；且副歌高潮下叠加上限高达 `13.2px` 位移 + `4.2°` 旋转。

---

## 2. 修复明细

| 文件 | 变更说明 |
|------|----------|
| [index.css](file:///c:/Users/user/Desktop/music/web/src/index.css) | 使用 **`@property`** 注册 `--wave-amp`、`--wave-rot`、`--wave-scale` 与 `--shake-amp`，让浏览器 GPU 原生支持振幅/倾角/缩放变量的丝滑插值过渡。 |
| [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx) | **锁死 `effectiveSettings.lyricShakeSpeed = settings.lyricShakeSpeed`**，彻底杜绝 `24fps` 修改动画周期导致的相位抽搐；动态高潮仅柔和调节幅度（`smartShakeMul` 收敛为 **`0.18x–1.38x`**，上限软钳在 `1.35`），保留灯光/闪光的大反差爆发（`0.12x–2.0x`）。 |
| [WaveChars.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/WaveChars.jsx) | 为 `--wave-amp / --wave-rot / --wave-scale` 加上 **`280ms ease-out`** 平滑过渡；收柔瞬时 `audioEnergy` 抖动系数（`3.6 → 1.35`）并限制柔美上限（位移 `≤ 9.5px`，旋转 `≤ 4.2°`），保持全曲同一条连续相位时间轴不断跳。 |
| [VerciLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/VerciLyrics.jsx)、[BlurText.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/BlurText.jsx)、[PerspectiveLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/PerspectiveLyrics.jsx) | 全部拆分为独立 `animationName` / `animationDuration` / `animationTimingFunction` 属性，加上 **`--shake-amp 260ms ease-out`** 过渡并收柔瞬时音频尖峰系数，确保 `微抖 / 震颤 / 故障` 三种旧模式同样零抽搐。 |

---

## 3. 验证与部署

- **前端构建与便携版打包**：由本回合 `vite build` 与 `electron-builder --win portable` 完成并覆盖部署根目录 [PG.exe](file:///c:/Users/user/Desktop/music/PG.exe)，启动后通过 `/api/health` 检查。
