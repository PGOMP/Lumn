# Stage 30 — 主打「逐字海浪波纹」抖动 & Verci「逐词云雾上散」退场轨迹

## 1. 用户需求与设计原则

- **逐字海浪抖动（新主打）**：不再让整句歌词像一块僵硬积木整体抖动，而是让**每一个字/字母**像海浪波纹一样错落起伏；保留全部原有模式（`轻盈微抖`、`节拍震颤`、`故障闪抖`），仅将新的 `海浪波浪`（`wave`）设为主打与默认首选项。
- **精细上一句退场走向（对照 IG 参考 `arkcurates / Verci`）**：回看参考视频帧（`when I'm` → `with`），原整句上推（`slide`）显得生硬且消失过快；新增主打 **`逐词云雾上散`（`mist-wave`）**，同时完整保留原有 **`整句经典上推`（`slide`）** 选项，不删除任何功能。

---

## 2. 本阶段改动明细

| 文件 | 变更说明 |
|------|----------|
| [WaveChars.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/WaveChars.jsx) | 新增共享逐字海浪组件与 `getWaveIconStyle()`：使用 `Array.from(text)` 安全拆解中英文/Unicode 字符；负延迟交错相位使波峰从首帧即自左向右连续起伏；外层保留 `whitespace-nowrap` 确保英文单词永不跨行断裂；振幅/倾角/呼吸缩放同步受 `抖动强度`、`抖动速度` 与实时 `audioEnergy`（及智能高潮模式）驱动。 |
| [index.css](file:///c:/Users/user/Desktop/music/web/src/index.css) | 新增 GPU 合成关键帧 `@keyframes lyricWaveChar`（竖直波浪起伏 + 轻微旋转 + 呼吸微缩放）。 |
| [useSettings.js](file:///c:/Users/user/Desktop/music/web/src/hooks/useSettings.js) | `DEFAULT_SETTINGS.lyricShakeMode` 默认调整为主打 `'wave'`（默认强度 `0.65`）；新增 `verciTrailStyle: 'mist-wave'`（新键自动对所有用户生效）；完整保留 `float`/`beat`/`glitch` 与 `slide` 配置值且不强行覆盖用户已保存的 `localStorage` 选择。 |
| [VerciLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/VerciLyrics.jsx) | ① 接入 `WaveChars`（当 `shakeMode === 'wave'` 时不再对整句 `<p>` 施加刚性抖动），内联剪影/Emoji 同步踏浪起伏；② 新增默认主打退场轨迹 `'mist-wave'`（经实测热调优：起手即避让抬升 `y: -0.72em → -2.58em`、柔雾 `blur: 2.2px → 16px`、余影 `opacity: 0.42 → 0`、轻量外散 `x`、微拱弧形与微倾 `rotate`、收紧交错 `0.018s` 延迟），并完整保留原 `'slide'` 整句上推分支；③ 当前句未唱词升级为柔低雾入场（`translateY(0.22em) blur(4.2px) scale(0.96)`）。 |
| [BlurText.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/BlurText.jsx) | 在「经典居中」模式接入 `WaveChars` 与图标同步波浪，保留原有 `float`/`beat`/`glitch` 与切句动画。 |
| [PerspectiveLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/PerspectiveLyrics.jsx) | 在「剧场纵深」模式接入 `WaveChars`（仅对居中当前句 `rel === 0` 波动，远景歌词保持静谧纵深感）。 |
| [ImmersiveModeView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/ImmersiveModeView.jsx) | 透传 `trailStyle={settings.verciTrailStyle || 'mist-wave'}` 及默认 `'wave'` / `0.65` 给 `VerciLyrics`、`BlurText`、`PerspectiveLyrics`。 |
| [QuickAppearancePanel.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/QuickAppearancePanel.jsx) | 在 `Verci` 滚动模式下新增 `上一句退场走向`（`逐词云雾 · 主打` / `整句上推`）；新增 4 宫格 `抖动样式（海浪为主打）`：`海浪` / `微抖` / `震颤` / `故障`，点击即开启并切换。 |
| [SettingsDrawer.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/SettingsDrawer.jsx) | 在 `歌词` 标签页新增 `上一句消失与走向`（`逐词云雾上散（主打）` / `整句经典上推`），并在 `歌词抖动与切句动效` 中以 2×2 清晰排列全部 4 种样式（`海浪波浪（主打）` / `轻盈微抖` / `节拍震颤` / `故障闪抖`），无任何功能删减。 |

---

## 3. 实测验证与热调优记录

1. **前端构建**：`npm --prefix web run build` 通过（`2045` modules，`3.64s`，0 报错）。
2. **首次浏览器检查发现并修复的关键视觉瑕疵**：
   - **逐字海浪验证通过**：实测 `close` 内每个字母具有独立 `-0.105s` 递进 `animation-delay` 与 `lyricWaveChar`，纵坐标呈连续正弦坡度（`c: 456.37 → l: 456.33 → o: 455.35 → s: 454.18 → e: 453.05`），整句 `<p>` 不再有刚性抖动。
   - **退场初版叠字问题**：首版 `mist-wave` 起手停留在 `y: 0em` 且 `opacity: 0.6 / blur(0px)`，导致换句初期上一句短暂清晰压在新句首词上（`tistay`）。已立刻调优为起手先抬升微糊避让（`y: -0.72em`、`opacity: 0.42`、`blur(2.2px)`）并收紧错峰延迟至 `0.018s`。
3. **二次浏览器复核（0 控制台报错）**：
   - `let the room dissolve` 在 `soft` 进入时已化作银蓝柔雾飘在上方（约 `+58px` 避让距离），主体词清晰无碰撞；多行歌词 `into the song` 在未唱淡词区仅有极柔雾影擦过，观感大幅优于初版。
   - 确认 `外观速调` 与 `Settings → 歌词` 所有新旧选项均完整显示且可切换。
4. **便携版打包与实机检查**：`npx electron-builder --win portable` 成功（`2m5s`，退出码 `0`），最终文件尺寸与启动健康状态见部署输出。

---

## 4. 使用提示

- 因为尊重原有偏好设置、未强行覆盖你本机已保存的 `localStorage`，如果启动新版 [PG.exe](file:///c:/Users/user/Desktop/music/PG.exe) 后仍记住旧的 `轻盈微抖`，只需在 **「外观速调」→ 抖动样式** 或 **「完整 Settings → 歌词」** 点一下 **「海浪」 / 「海浪波浪（主打）」** 即可立即体验（`逐词云雾` 退场为新键，打开即默认生效）。
