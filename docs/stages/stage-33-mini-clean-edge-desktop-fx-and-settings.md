# Stage 33 — 迷你悬浮条纯净无影 & 全局字体色 & 桌词写实海浪/镜面声纹 & Settings 五页重整

## 1. 本阶段解决的 4 项核心需求

1. **去除迷你悬浮条周围的黑影黑边**（浅色壁纸上旧版外阴影形成脏暗边）
   - 默认改为 **`纯净无影`（`miniShadowStyle: 'none'`）**：去掉所有外扩散黑阴影，仅留精致内高光玻璃细边与紧致 `p-1` 边距。
   - 同时保留并新增 **3 档阴影模式**（`纯净无影` / `微光边`（专辑色调细光晕）/ `柔和暗影`（适合暗色壁纸））与 **`迷你卡片不透明度`（`45%–100%`）**。

2. **全局歌词字体颜色（主界面、沉浸模式、迷你条、桌面悬浮歌词全同步）**
   - 新增 `lyricColorMode`（`冷雾白` / `随封面柔染` / `自定义色`）与 `lyricCustomColor`（含 6 款精选色盘：冷雾白、香槟金 `#f7e2b5`、冰川蓝 `#c8e4ff`、樱雾粉 `#ffd8e8`、薄荷玉 `#cbf7ea`、琥珀橙 `#ffd09b` 及自由取色器）。
   - 统一在 [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx) 计算 `resolvedLyricColor` 并透传到 `VerciLyrics`、`BlurText`、`PerspectiveLyrics`、`MinimalPlayerView`、`MirroredAmbientView`、`MiniPlayerView` 以及桌面悬浮歌词窗口。

3. **桌面悬浮歌词扩展设置 + 写实风奢华特效（零卡通感）**
   - 新增高 DPI `<canvas>` 特效层 [DesktopLyricsCanvas.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/DesktopLyricsCanvas.jsx)：
     - **写实丝绸海浪（`ocean`）**：6 层交错谐波液态丝带 + 左右羽化透明渐隐 + `0.75–1.6px` 菲涅尔珠光浪峰高光 + 鼓点焦散微闪（无硬边界、无卡通圆弧）。
     - **奢华极细镜面声纹（`visualizer`）**：44 根对称 `2px` 细光柱 + 高斯边缘收尖 + 悬浮微峰点 + 下方倒影渐隐，在 `PG.exe` 中由 `~20fps` 轻量化 `pg:desktop-lyrics-audio` IPC 实时驱动（改用 `audioTelemetryRef` 避免定时器反复重建）。
     - 可选 `纯净 / 声纹 / 海浪 / 双效`、`特效浓度`、`桌词字号`、`整体透明度`、`文字描边阴影`（`极细清晰 / 柔光弥散 / 纯净无影`）与 `显示下一句小字预告`。
   - 桌面歌词窗口高度微增至 `196px`（留足呼吸空间），未锁定状态下右上角 `X` 按钮改用 `bg-black/45` 提升浅色壁纸对比度。

4. **再次重整 `Settings · 控制中心`（零功能删减，更清晰有条理）**
   - 从原本 4 页拥挤堆叠升级为 **5 个清爽分类页**：**`外观` / `歌词` / `桌面` / `特效` / `音源`**。
   - 新增可折叠 **`Collapsible`（高级参数）** 模块，把光带粗细/耀斑、排版/时钟细节、切句光晕与 WebGL 水波着色器微调收纳起来，常用开关一眼直达。

---

## 2. 本阶段改动文件

- [useSettings.js](file:///c:/Users/user/Desktop/music/web/src/hooks/useSettings.js)
- [preload.cjs](file:///c:/Users/user/Desktop/music/desktop/preload.cjs)、[main.cjs](file:///c:/Users/user/Desktop/music/desktop/main.cjs)
- [MiniPlayerView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/MiniPlayerView.jsx)
- [DesktopLyricsCanvas.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/DesktopLyricsCanvas.jsx)、[DesktopLyricsOverlay.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/DesktopLyricsOverlay.jsx)
- [SettingsDrawer.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/SettingsDrawer.jsx)
- [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx)
- [ImmersiveModeView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/ImmersiveModeView.jsx)、[MinimalPlayerView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/MinimalPlayerView.jsx)、[MirroredAmbientView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/MirroredAmbientView.jsx)
- [VerciLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/VerciLyrics.jsx)、[BlurText.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/BlurText.jsx)、[PerspectiveLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/PerspectiveLyrics.jsx)

---

## 3. 验证结果

- **语法与构建**：`node --check desktop/main.cjs`、`node --check desktop/preload.cjs`、`npm --prefix web run build`（`2046` modules，`3.00s`）均 0 报错。
- **浏览器实测（`1280×800`，0 控制台报错、0 非后端请求失败）**：
  - `Settings · 控制中心` 确认 5 页清晰呈现：`外观 / 歌词 / 桌面 / 特效 / 音源`，折叠分组与所有新旧参数齐全。
  - `歌词` 页选择 **`香槟金 (#F7E2B5)`** 后，主界面预览与沉浸模式 `Verci` 歌词（`soft waves 🌊 mirror / every silver note`）同步呈现温暖香槟金色。
  - `#desktop-lyrics` 确认 `<canvas>` 正常渲染 6 层丝绸海浪渐隐丝带与极细对称声纹，右上角 `bg-black/45` 的 `X` 按钮在纯白背景下清晰可读。
  - *诚实记录*：迷你模式截图时机落在还原主视图后的瞬间（`step_485`），未直接留存到缩小瞬间的纯白底帧；其零外阴影样式已通过代码确认（`p-1` + 纯内高光 `boxShadow`，默认 `'none'`），可在实机 `PG.exe` 中直接确认效果。
- **便携版打包与根目录部署**：`npx electron-builder --win portable` 成功（`1m41s`，退出码 `0`），最终文件大小与健康检查状态见部署输出。
