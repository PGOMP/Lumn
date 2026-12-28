# Stage 28 · 播放队列碎纸机（Shredder）、桌面迷你悬浮条（ElasticSlider）、桌面纯歌词浮窗与剧场纵深滚动模式

## 阶段目标
基于用户新增文档 [reactbits-shredder-and-elasticslider.docx](../reference/reactbits-shredder-and-elasticslider.docx)（原文件 `新增 Microsoft Word 文件.docx`）与 Spotify 队列截图，一次性落地四大特性：
1. **Spotify 风播放队列与最近播放抽屉**（集成 React Bits **`<Shredder />`** 拖拽重排 + 拖入碎纸口移除）。
2. **桌面迷你悬浮条**（集成 React Bits **`<ElasticSlider />`** 弹性弹簧音量滑块，Electron 独立 `windowMode: 'mini'` 小窗）。
3. **桌面悬浮纯歌词窗口**（`#desktop-lyrics` 透明置顶鼠标穿透浮窗，办公/游戏时也能只看歌词）。
4. **星战片头灵感「剧场纵深」歌词滚动模式**（`lyricScrollMode: 'crawl'`：上窄、中宽突出、下窄 5 行 3D 透视滚动）。

## 重要平台说明（如实告知）
- Windows SMTC 后台探测 **不提供 Spotify 私有待播队列**（`Biking` / `Bitter Sweet Symphony` 等仅存在 Spotify 客户端内部或需要 OAuth 官方接口）。因此：
  - **模式 C（本地曲库）**：`Shredder` 拖拽排序和碎纸删除会**真实改变下一首播放队列**；
  - **模式 B（Spotify 等）**：「最近播放」会**自动真实记录听过的每首歌**（本地持久化最多 50 首）；「队列」页可自由管理本地/自定义待播列表并体验碎纸互动。
- `ElasticSlider` 原示例依赖 `@hugeicons/*`，已无损替换为项目已安装的 `lucide-react`（`Volume1` / `Volume2`），零额外依赖膨胀。

## 新增与改动文件
- **React Bits 组件**：
  - [Shredder.jsx](../../web/src/components/reactbits/Shredder.jsx) / [Shredder.css](../../web/src/components/reactbits/Shredder.css)
  - [ElasticSlider.jsx](../../web/src/components/reactbits/ElasticSlider.jsx) / [ElasticSlider.css](../../web/src/components/reactbits/ElasticSlider.css)
- **新功能模块**：
  - [PerspectiveLyrics.jsx](../../web/src/components/reactbits/PerspectiveLyrics.jsx)：5 行 3D 透视柱面（`-2` 到 `+2`），当前句放大发光突出、上下句渐小渐虚，随切句整列上跳，兼容 Stage 16 多语言断句、粗体字重与 Stage 22 抖动强度。
  - [QueueDrawer.jsx](../../web/src/components/overlays/QueueDrawer.jsx)：Spotify 风 `队列 / 最近播放` 双标签页 + `现正播放` 绿标卡片 + `Shredder` 碎纸模式 / 普通长列表双视图切换。
  - [MiniPlayerView.jsx](../../web/src/components/views/MiniPlayerView.jsx)：`400×148` 置顶圆角透明悬浮条，内嵌 `ElasticSlider` 弹性音量条、`桌词` 开关与一键还原。
  - [DesktopLyricsOverlay.jsx](../../web/src/components/views/DesktopLyricsOverlay.jsx)：独立 `#desktop-lyrics` 透明置顶悬浮纯歌词窗，支持自由拖动与一键锁定鼠标穿透。
- **桌面端与主控接线**：
  - [desktop/main.cjs](../../desktop/main.cjs) & [desktop/preload.cjs](../../desktop/preload.cjs)：新增 `windowMode: 'mini'`、透明置顶 `desktopLyricsWin`、`setIgnoreMouseEvents` 穿透锁定、IPC 实时歌词同步与托盘菜单入口。
  - [main.jsx](../../web/src/main.jsx)、[usePlaybackEngine.js](../../web/src/hooks/usePlaybackEngine.js)、[ImmersiveModeView.jsx](../../web/src/components/views/ImmersiveModeView.jsx)、[BottomDock.jsx](../../web/src/components/player/BottomDock.jsx)、[SettingsDrawer.jsx](../../web/src/components/overlays/SettingsDrawer.jsx)、[QuickAppearancePanel.jsx](../../web/src/components/overlays/QuickAppearancePanel.jsx)、[App.jsx](../../web/src/App.jsx)。

## 验证与打包结果
- **语法与前端构建**：`node --check desktop/main.cjs` 与 `npm --prefix web run build`（`2044` 模块，0 报错）均通过。
- **浏览器 UI 实测（`http://localhost:5173/`，1280×800）**：
  - **`QueueDrawer` + `<Shredder />`**：`队列 / 最近播放` 双标签切换正常，绿标 `现正播放`、6 条碎纸堆叠卡片与底部碎纸口渲染清晰；`最近播放` 正常记录听歌足迹。
  - **`剧场纵深` 透视滚动**：`City lights fade / into cobalt blue` 在中央放大发光，下方两行渐窄渐虚；*(微调备选：双行主歌词与下一句垂直间距后续可略微拉宽以增加呼吸感。)*
  - **`MiniPlayerView` + `<ElasticSlider />`**：封面、歌名/歌手/当前歌词、控播、`ElasticSlider` 弹性音量条、`桌词` 与还原按钮全部整齐呈现。
  - **`#desktop-lyrics` 路由**：透明纯歌词浮窗渲染正常（`PG · 桌面悬浮歌词已就绪` 与 `锁定穿透` 按钮就位）。
  - 控制台错误 `0`，网络请求失败 `0`。
- **新版 `PG.exe` 部署与实测（[PG.exe](../../PG.exe)，`111,784,187` 字节，`2026/12/27 23:30:05`）**：已替换旧版并自动重新拉起（`4s` 通过 `/api/health`，`smtcBridgeStatus: "ready"`）。
