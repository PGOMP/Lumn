# 阶段 7：项目暂更名为 PG

- **日期**：2026-12-27
- **状态**：已完成并验证

## 目标与问题重述
- **目标**：先将项目临时统一命名为 **`PG`**，等后续确定正式名称后再整体替换。
- **解决的问题**：统一前后端包名、浏览器标题、界面面板抬头、启动脚本日志、歌词服务标识与文档标题，并平滑迁移本地设置缓存键名，不丢失用户已有偏好。

## 改动清单
- 配置与脚本：`package.json`、`web/package.json`、`scripts/dev-runner.mjs`、`scripts/start-dev.bat`
- 服务端：`server/index.mjs`（`service: 'pg-music-server'` 与启动日志）、`server/services/lyricsService.mjs`（`User-Agent: PGMusic/0.1`）
- 前端：`web/index.html`（标题 `PG · 氛围音乐播放器`）、`App.jsx`、`QuickAppearancePanel.jsx`（`PG · 外观速调`）、`ImmersiveModeView.jsx`、`synthDemo.js`（`PG Ambient Engine`）、`useSettings.js`（迁移至 `pg-music-settings-v1` 并兼容读取旧键）
- 文档：`README.md`
