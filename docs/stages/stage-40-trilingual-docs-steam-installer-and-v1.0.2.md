# Stage 40 · 三语 GitHub 说明、Steam 式系统要求与目录打包安装（v1.0.2）

## 1. 目标

1. 补充简体中文（`README.md`）、繁體中文（`README.zh-TW.md`）、English（`README.en.md`）三语说明文档，并提供顶部语言切换链接。
2. 在三语说明中加入参考 Steam 格式的最低 / 推荐系统要求表，精简仓库与更新文案，移除生硬夸大的表述。
3. 按版本号建立 `releases/v1.0.0/`、`releases/v1.0.1/`、`releases/v1.0.2/` 归档目录展示版本历史，并优化安装、卸载与目录结构指引。
4. 调整 NSIS 安装向导为标准 Windows 文件夹打包模式（参考常见桌面软件 / Steam）：默认 **`C:\Program Files\Lumn\`**，用户选择其他盘符或目录时自动创建独立的 **`Lumn`** 子文件夹；向导支持简体中文 / 繁體中文 / English 自动匹配。

## 2. 关键变更

- **文档与版本归档**：重写 [README.md](file:///c:/Users/user/Desktop/music/README.md)，新增 [README.zh-TW.md](file:///c:/Users/user/Desktop/music/README.zh-TW.md)、[README.en.md](file:///c:/Users/user/Desktop/music/README.en.md)、[releases/v1.0.0/README.md](file:///c:/Users/user/Desktop/music/releases/v1.0.0/README.md)、[releases/v1.0.1/README.md](file:///c:/Users/user/Desktop/music/releases/v1.0.1/README.md)、[releases/v1.0.2/README.md](file:///c:/Users/user/Desktop/music/releases/v1.0.2/README.md)，更新 [CHANGELOG.md](file:///c:/Users/user/Desktop/music/CHANGELOG.md)。
- **NSIS 安装包 (`package.json`)**：
  - `version`: `1.0.2`
  - `description`: `Desktop music player and synced lyric display for Windows`
  - `build.nsis`: `perMachine: true`、`allowElevation: true`、`allowToChangeInstallationDirectory: true`、`createDesktopShortcut: "always"`、`createStartMenuShortcut: true`、`menuCategory: false`、`uninstallDisplayName: "Lumn"`、`runAfterFinish: true`、`installerLanguages: ["zh_CN", "zh_TW", "en_US"]`、`deleteAppDataOnUninstall: false`。
  - 配合 `electron-builder` 内置 `assistedInstaller.nsh` 的 `instFilesPre` 校验逻辑，用户选择任意盘符根目录（如 `D:\`）都会自动追加 `\Lumn`，确保文件整齐打包在独立文件夹内。
- **版本同步**：同步更新 `web/package.json`、`web/src/hooks/useAppUpdater.js`、`web/src/components/overlays/SettingsDrawer.jsx`。
- **GitHub 仓库元数据与历史 Release 文案**：更新 `PGOMP/Lumn` 仓库简介，精简 `v1.0.0` / `v1.0.1` 的 Release 说明并发布 **`v1.0.2`**（挂载 `Lumn-Setup-1.0.2.exe`）。
