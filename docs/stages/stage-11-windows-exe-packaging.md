# 阶段 11：打包独立 Windows 可执行文件 `PG.exe`

- **日期**：2026-12-27
- **状态**：已完成并实测通过

## 目标与问题重述
- **目标**：在 `music/` 目录下生成可直接双击运行的独立 **`PG.exe`**（自带专属 `PG` 图标，免开命令行、免装依赖即可运行）。
- **解决的问题**：此前启动桌面端仍需双击 `.bat` 或运行 `npm run app`，不方便直接放在目录或桌面使用。

## 本阶段改动明细
1. **安装与配置 `electron-builder` (`package.json`)**：
   - 新增 `"build"` 配置（`productName: "PG"`、`asar: false` 确保 PowerShell SMTC 脚本与静态目录可直接被系统调用、`win.icon: "assets/branding/pg-icon.ico"`、目标 `portable` 单文件 `x64`）。
   - 新增构建命令：`npm run build:exe`。
2. **便携运行路径适配 (`desktop/main.cjs` + `server/index.mjs`)**：
   - 引入 `DATA_DIR`（优先使用 `PORTABLE_EXECUTABLE_DIR`，若打包独立拷贝到其他目录也能正确持久化 `window-state.json`、`server/cache/` 与 `assets/local-music/`，避免写入只读/临时解压目录）。
3. **产物与目录归整**：
   - 打包输出目录：`release/`（含 `release/PG.exe` 与 `release/win-unpacked/`），已加入 `.gitignore`。
   - 同时复制一份独立单文件 [`PG.exe`](../../PG.exe)（约 `106.5 MB`）置于 `music/` 根目录，打开文件夹即可直接双击运行。
