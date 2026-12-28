# 阶段 8：PG 桌面 App 化（专属图标 + 无缝窗口化 / 窗口化 / 全屏化）

- **日期**：2026-12-27
- **状态**：构建与启动验证中

## 目标与问题重述
- **目标**：为 **`PG`** 设计专属高质感应用图标，并将其升级为可独立启动的 Windows 桌面 App，完整支持**无缝窗口化（无边框）**、**窗口化（系统边框）**、**全屏化（F11）**三种模式自由切换。
- **解决的问题**：摆脱每次都要手动开浏览器的体验，消除系统标题栏对四边流光与极简氛围的割裂，并提供系统托盘、始终置顶与单实例保护。

## 本阶段交付内容
1. **专属 PG 图标设计 (`assets/branding/` + `web/public/pg-icon.png`)**：
   - 因当前生图模型临时 `503` 无算力，改用 Python Pillow 2× 超采样（`2048→1024`）程序化绘制深曜石玻璃圆角图标：钴蓝-青-紫渐变双环 + 底部声波脉冲 + 银白几何 **`PG`** 字标 + 玻璃高光弧。
   - 生成文件：`pg-icon-raw.png`（满幅 1024）、`pg-icon.png`（圆角透明 squircle）、`pg-icon.ico`（`16/24/32/48/64/128/256` 多尺寸 Windows 图标）、`web/public/pg-icon.png`（网页 Favicon）。
2. **Electron 桌面外壳 (`desktop/`)**：
   - `main.cjs`：单实例锁、自动内置/复用 `server/index.mjs` 本地后端（使用 `ELECTRON_RUN_AS_NODE=1`）、三模式窗口切换与几何状态持久化（`desktop/window-state.json`）、Windows 托盘菜单、`F11` 全局全屏热键、外部链接自动交给系统默认浏览器。
   - `preload.cjs`：通过 `contextBridge` 暴露安全 IPC 接口 `window.pgDesktop`。
3. **服务端静态托管 (`server/index.mjs`)**：
   - 新增 `web/dist` 静态资源与 SPA 路由回退托管，桌面端单端口 `http://127.0.0.1:3001/` 直接开箱运行，零跨域问题。
4. **前端无缝窗口控制 (`WindowChrome.jsx` + `SettingsDrawer.jsx` + `QuickAppearancePanel.jsx`)**：
   - 仅在桌面 App 环境显示：顶部极窄隐形拖动条（`-webkit-app-region: drag`）、左上角半透明悬浮窗口胶囊（关闭 / 最小化 / 最大化 / 无缝·窗口·全屏切换 / 置顶；沉浸模式下静置自动隐藏）。
   - 在 `Settings` 与右侧 `外观` 速调面板同步提供「无缝窗口化 / 窗口化 / 全屏化」三键切换与「始终置顶」开关。
5. **一键启动脚本 (`scripts/start-app.mjs` + `scripts/start-app.bat` + `npm run app`)**。
