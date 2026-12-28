# Stage 38 · Lumn v1.0.0 品牌重塑、自动更新弹窗、安装包与 GitHub 首发

## 1. 目标与变更总览

将项目正式定名为 **Lumn**、版本号定为 **v1.0.0**，完成品牌视觉重塑、内置 GitHub 版本更新检测弹窗、标准 Windows NSIS 安装包构建、目录去杂清理，并发布公开 GitHub 仓库 `PGOMP/Lumn` 与 `v1.0.0` Release。

## 2. 品牌重塑与新图标

- **应用名称 / 标识**：`PG` → **`Lumn`**，`version` → **`1.0.0`**，`appId` → **`com.pgomp.lumn`**，仓库 → **`https://github.com/PGOMP/Lumn`**。
- **新图标（无文字极简声波光环）**：通过 `scripts/make-lumn-icon.py`（`numpy` + `PIL` 程序化光效渲染，`p=5.2` 超椭圆玻璃圆角、深黑曜石暗底、青蓝→靛蓝→兰紫游走光环与三层丝绸谐波曲线，零文字、ACES 色调映射 + 抖动去断层）生成：
  - `assets/branding/lumn-icon.png`（1024×1024 透明圆角）
  - `assets/branding/lumn-icon.ico`（16 / 24 / 32 / 48 / 64 / 128 / 256 多分辨率）
  - `web/public/lumn-icon.png`（256×256 网页 Favicon）
  - （注：本轮 `image-generator` 遇到服务端 `503` 容量错误，改用 `numpy` 数学着色渲染，小尺寸任务栏边缘更锐利。）
- **全链路更名**：更新 `package.json`、`web/package.json`、`web/index.html`、`desktop/main.cjs`、`desktop/preload.cjs`（保留 `window.pgDesktop` 兼容别名并新增 `window.lumnDesktop`）、`server/index.mjs`、`App.jsx`、`SettingsDrawer.jsx`（顺手修正 Stage 37 遗留的“按整曲分位数”旧副标题）、`QuickAppearancePanel.jsx`、`WindowChrome.jsx`、`DesktopLyricsOverlay.jsx`、`ErrorBoundary.jsx`、`ImmersiveModeView.jsx`、`VerciLyrics.jsx`、`PerspectiveLyrics.jsx`、`useClipExporter.js`（导出前缀改为 `Lumn_`）、`synthDemo.js` 与启动脚本。
- **保留用户历史数据兼容性**：`localStorage` 设置键与后端健康检查标识 `pg-music-server` 保持兼容不丢配置。

## 3. 内置 GitHub 版本更新检测与弹窗

- **桌面端 IPC (`desktop/main.cjs` + `preload.cjs`)**：
  - `pg:get-app-info` 返回当前版本（统一读取 `package.json` 单一来源）。
  - `pg:check-update` 请求 `https://api.github.com/repos/PGOMP/Lumn/releases/latest`，执行 semver 对比，优先提取 `*Setup*.exe` 安装包直链，对 `404` / `403` / `429` / 超时 / 断网均安全兜底。
  - `pg:open-external` 仅允许打开 `https://` 链接，防止异常协议执行。
- **服务端回退 (`server/index.mjs`)**：新增 `GET /api/update-check`，供网页开发/预览模式使用。
- **前端 Hook 与弹窗 (`useAppUpdater.js` + `UpdateModal.jsx`)**：
  - 启动 `4.5s` 后自动静默检测一次（尊重 `lumn-ignored-update-version` 本地忽略记录）。
  - 发现新版本时弹出毛玻璃更新窗口：展示新图标、`v1.0.0 → vX.Y.Z` 跳转徽章、发布日期、安装包体积、可滚动更新日志、`下载安装包`、`查看 GitHub Release`、`稍后提醒`、`忽略此版本`。
  - `Settings · 控制中心` 底部新增常驻版本栏（`Lumn v1.0.0` + `PGOMP/Lumn` + **「检查更新」**按钮 + GitHub 仓库入口）。

## 4. 安装包配置与仓库清理

- **`electron-builder` 切换 NSIS 安装向导**：
  - `oneClick: false`、`perMachine: false`、`allowToChangeInstallationDirectory: true`、`createDesktopShortcut: true`、`createStartMenuShortcut: true`、`deleteAppDataOnUninstall: false`。
  - 产物：`release/Lumn-Setup-1.0.0.exe`（**`123,217,397` bytes**，退出码 `0`）。
- **`.gitignore` 严格净化**：排除 `node_modules/`、`web/dist/`、`release/`、`exports/`、`logs/`、`*.exe`、`*.MP4`、`*.mp4`、`*.docx`、`server/cache/*.json`、`desktop/window-state.json`、`assets/local-music/*`（保留 `README.md`）、`assets/reference/`、`assets/branding/pg-icon*`、`*-raw.png`、`scripts/make-pg-icon.py`（用户本地文件均安全保留在原位，不上传仓库）。
- 新增/重写 `README.md` 与 `CHANGELOG.md`。

## 5. 验证结果

- `node --check`（`desktop/main.cjs`、`desktop/preload.cjs`、`server/index.mjs`）通过。
- Semver 对比测试通过（`1.0.1>1.0.0: true`、`1.0.0>1.0.0: false`、`1.1.0>1.0.9: true`、`2.0.0-beta.1>1.9.9: true`、`0.9.9>1.0.0: false`）。
- `npm --prefix web run build` 通过（`index-DgKMX-3c.js` `715.28 kB`、`index-CImEbtHi.css` `58.75 kB`）。
- 浏览器（`http://localhost:5173/`）实测零 JS/React 报错：标题为 `Lumn · 沉浸式氛围音乐舞台`，`/lumn-icon.png` 加载 `200 OK`，`Settings · 控制中心` 底部 `Lumn v1.0.0` / `检查更新` / GitHub 入口排版整齐无溢出；点击「检查更新」在仓库尚未发布时友好提示 `仓库暂无已发布的 Release 版本`。
- `git add --dry-run .` 核验干净，无任何视频/日志/文档草稿/`PG.exe`/`node_modules` 混入。
- `npx electron-builder --win nsis` 构建成功：`release/Lumn-Setup-1.0.0.exe`（`123,217,397` bytes）。
