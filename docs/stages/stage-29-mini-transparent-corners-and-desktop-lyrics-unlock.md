# Stage 29 — 迷你悬浮条透明圆角重做 & 桌面歌词无痕解锁（`Ctrl+Shift+L`）

## 1. 用户反馈与问题定位

基于用户实机截图（迷你悬浮条 & 桌面悬浮纯歌词）反馈的两个核心问题：

1. **迷你悬浮条有黑底方角且质感偏粗糙**（`缩小有棱有角的。不对，也做得不好。`）
   - 根因 A：`web/index.html` 与 `web/src/index.css` 全局固定设置了 `#020205` 背景色，即使 Electron `BrowserWindow` 启用了 `transparent: true`，网页首帧与圆角外区域仍会透出实心黑色直角。
   - 根因 B：Windows 11 透明窗口同时开启 `hasShadow: true` / `roundedCorners: true` 会叠加系统矩形边框/阴影伪影。
   - 根因 C：旧版卡片内边距偏紧、缺乏层次渐变和实时播放进度条，外部阴影也容易在窗口边缘被裁切。

2. **桌面悬浮歌词开启穿透锁定后无处解锁**（`我一旦锁定我就解锁不了了`，同时认可桌面歌词本身应保持纯净无按钮防误触）
   - 根因：锁定穿透（`setIgnoreMouseEvents(true, { forward: true })`）后，桌面歌词窗口按设计不再显示任何可点按钮，但缺少除了托盘右键之外的直观解锁入口与全局快捷键；此外 `desktopLyricsWin` 的关闭事件未广播 `broadcastWindowState()`，且主窗口/迷你条未在「桌词」旁提供锁头开关。

3. **顺带修复 Stage 28 的两处细节瑕疵**
   - `DesktopLyricsOverlay` 默认就绪提示 `PG · 桌面悬浮歌词已就绪` 误触发关键词匹配插入音符图标（修复为对就绪提示跳过装饰匹配）。
   - `PerspectiveLyrics`（纵深滚动模式）行距偏紧，放宽 `SLOT_STYLE` 上下层级间距。

---

## 2. 本阶段修改明细

| 文件 | 变更说明 |
|------|----------|
| [main.cjs](file:///c:/Users/user/Desktop/music/desktop/main.cjs) | 迷你窗口尺寸微调为 `444×184`（`minWidth: 380, minHeight: 156`），设置 `transparent: true`、`backgroundColor: '#00000000'`、`hasShadow: false`、`roundedCorners: false`，加载 `#mini` 哈希以触发首帧透明（含故障恢复重载路径）；注册全局快捷键 **`CommandOrControl+Shift+L`** 随时锁定/解锁桌面歌词穿透并写入运行日志；托盘菜单更新为「锁定桌面歌词鼠标穿透 (Ctrl+Shift+L)」；在 `setDesktopLyricsOpen()` 及桌词窗口 `closed` 事件中调用 `broadcastWindowState()` 实时同步主界面与迷你条状态。 |
| [index.html](file:///c:/Users/user/Desktop/music/web/index.html) | 在 `<head>` 内加入同步首帧判断脚本：当 `location.hash` 为 `#mini` 或 `#desktop-lyrics` 时立即为 `<html>` 写入 `data-transparent="true"`，杜绝 React 挂载前的黑底闪角。 |
| [index.css](file:///c:/Users/user/Desktop/music/web/src/index.css) | 新增 `html[data-transparent='true']` 透明背景覆盖规则（`background: transparent !important`），不影响正常主窗口。 |
| [MiniPlayerView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/MiniPlayerView.jsx) | 重做为悬浮圆角玻璃胶囊：外层预留 `p-3.5` 透明阴影安全区；`rounded-[26px]` 深曜石渐变玻璃 + 双色专辑晕染 + 未裁切柔和阴影；加大封面至 `52×52`（悬停提示还原）；新增细线专辑色实时播放进度条；保留 `ElasticSlider` 弹簧音量条；在「桌词」右侧新增 `Lock`/`Unlock` 穿透切换按钮（仅当桌词开启时显示，锁定状态呈琥珀色高亮）。 |
| [BottomDock.jsx](file:///c:/Users/user/Desktop/music/web/src/components/player/BottomDock.jsx) | 在「桌词」（`Subtitles`）图标旁新增同步 `Lock`/`Unlock` 按钮（仅当 `desktopLyricsOpen === true` 时显示），提示包含 `Ctrl+Shift+L`。 |
| [DesktopLyricsOverlay.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/DesktopLyricsOverlay.jsx) | 锁定态保持 100% 纯净无任何按钮；解锁态顶部提示更新为 `拖动调整位置 · Ctrl+Shift+L 随时解锁/锁定`；对默认文字 `PG · 桌面悬浮歌词已就绪` 跳过内联图标/Emoji 匹配。 |
| [PerspectiveLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/PerspectiveLyrics.jsx) | 放宽 `SLOT_STYLE` 纵深位移为 `±1.82em` / `±3.1em`，缩放 `0.54 / 0.76 / 1.06`，改善多行歌词纵深呼吸感。 |
| [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx) | 同步 `desktopLyricsLocked` 状态与 `handleToggleDesktopLyricsLock()`，向 `MiniPlayerView` 与 `BottomDock` 透传；迷你模式下同步切换 `data-transparent` 与 `html`/`body`/`#root` 透明背景，并传入 `positionMs` 与 `durationMs` 驱动迷你条进度条；预览容器尺寸同步为 `444×184`。 |

---

## 3. 验证结果

1. **语法检查与前端构建**
   - `node --check desktop/main.cjs`：通过（0 报错）。
   - `npm --prefix web run build`：通过（`2044` modules，`3.31s`，0 报错）。
   - 产物：`dist/index.html` (`1.06 kB`)、`dist/assets/index-nAww51ka.css` (`55.48 kB`)、`dist/assets/index-n6m2ESYW.js` (`637.86 kB`)。

2. **浏览器 UI 实测（`http://localhost:5173/`，0 控制台错误、0 失败请求）**
   - 迷你悬浮条：点击底栏进入迷你模式后，`html[data-transparent="true"]` 生效，`html`/`body`/`#root` 背景均为 `transparent`，外围完全透明无黑底方角；`rounded-[26px]` 圆角胶囊、柔和阴影、专辑进度条、`ElasticSlider`、`桌词` 及还原按钮排版清爽。
   - 桌面悬浮歌词（`#desktop-lyrics`）：背景完全透明；就绪提示严格显示 `PG · 桌面悬浮歌词已就绪`（无误插音符图标）；顶部提示条显示 `拖动调整位置 · Ctrl+Shift+L 随时解锁/锁定` 与 `锁定穿透` / `X` 按钮。
   - 纵深歌词（`纵深`）：行距舒展均衡、无叠字拥挤。
   - 备注：浏览器环境不含 Electron `window.pgDesktop`，因此桌面悬浮歌词仅在 `PG.exe` 桌面端可真实开启；直接输入 `http://localhost:5173/#mini` 访问不会在网页端自动切入迷你态（由 Electron `pg:window-state` 驱动），属预期行为。

3. **便携版打包与根目录实机健康检查**
   - `npx electron-builder --win portable`：成功（`2m43s`，退出码 `0`）。
   - 覆盖部署：[PG.exe](file:///c:/Users/user/Desktop/music/PG.exe)（`111,785,157` 字节，`2026/12/28 下午 03:58:29`）。
   - 实机启动（PID `5848`）：`4s` 内通过 `http://127.0.0.1:3001/api/health` 检查：
     `{"ok":true,"service":"pg-music-server","platform":"win32","smtcBridgeStatus":"ready"}`
   - 运行日志 [pg-app.log](file:///c:/Users/user/Desktop/music/logs/pg-app.log) 确认：
     - `backend healthy on port 3001 after 300ms`
     - **`globalShortcut Ctrl+Shift+L registered=true`**

---

## 4. 已知小瑕疵 / 后续可选优化

- 在纯白桌面壁纸下，解锁态桌面歌词右上角 `X` 关闭按钮（`bg-white/15`）对比度略低，后续如需要可改为 `bg-black/35`。
- 根目录仍保留用户原始文档 `新增 Microsoft Word 文件.docx` 与历史导出视频，未做删除或改动。
