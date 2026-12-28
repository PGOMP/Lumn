# Stage 26 · 独立短片导出目录 `exports/` 与歌词抽屉一键打开定位

## 阶段目标
为导出的歌词 MP4/WebM 短片提供独立的专属文件夹（`exports/`），并在「同步歌词抽屉」内直接提供「打开文件夹定位」入口（桌面端 `PG.exe` 与浏览器预览双端可用，支持直接高亮选中刚导出的 MP4 文件）。

## 核心改动
1. **独立专属导出文件夹**：统一存放于项目根目录 / `PG.exe` 同级的 [exports/](../../exports) 目录（已预先创建）。
2. **桌面端精准高亮定位（[main.cjs](../../desktop/main.cjs)、[preload.cjs](../../desktop/preload.cjs)）**：
   - 增强 `pg:open-exports(filename)`：传入文件名且文件存在时调用 `shell.showItemInFolder(full)` 直接在资源管理器中选中高亮该 `.mp4`；未传文件名时直接打开 `exports/` 文件夹。
3. **浏览器预览双端打开接口（[server/index.mjs](../../server/index.mjs)）**：
   - 新增 `POST /api/clips/open-folder?filename=...`（Windows 调用 `explorer.exe /select,...` 或直接打开 `exports/`，macOS/Linux 自动兼容，使用 `spawn` 无 shell 拼接防注入）。
   - 新增 `GET /api/clips/list`，按修改时间倒序列出 `exports/` 内的 `.mp4`/`.webm` 短片。
4. **歌词抽屉定位按钮（[LyricsDrawer.jsx](../../web/src/components/overlays/LyricsDrawer.jsx)、[useClipExporter.js](../../web/src/hooks/useClipExporter.js)、[App.jsx](../../web/src/App.jsx)）**：
   - `同步歌词` 标题栏新增文件夹图标按钮（随时一键打开 `exports/`）。
   - 选词导出底部栏新增 `导出目录：exports/` 提示与 **「打开文件夹定位」** 按钮。
   - 导出完成通知条按钮升级为 **「打开并定位文件」**，点击直接高亮刚生成的 `.mp4`。

## 验证与打包结果
- **语法与前端构建**：`node --check desktop/main.cjs`、`node --check server/index.mjs`、`npm --prefix web run build`（2035 模块，0 报错）均通过。
- **浏览器 UI 实测（`http://localhost:5173/`，1020×984）**：标题栏 `FolderOpen` 按钮、底部导出栏 `导出目录：exports/` 与 `打开文件夹定位` 均对齐整洁无重叠；控制台报错 `0`（初始加载时因 `PG.exe` 未启动有 3 次后台代理中断/500，抽屉交互阶段 0 失败）。
- **新版 `PG.exe` 部署与实测（[PG.exe](../../PG.exe)，`111,767,470` 字节，`2026/12/27 22:50:55`）**：`4s` 启动并通过 `/api/health`（`smtcBridgeStatus: "ready"`）；`GET /api/clips/list` 返回 `{"exportsDir":"C:\\Users\\user\\Desktop\\music\\exports","clips":[]}`（已清理测试实例）。
