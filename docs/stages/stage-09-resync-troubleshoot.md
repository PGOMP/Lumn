# 阶段 9：主界面一键排错「重新同步」按钮

- **日期**：2026-12-27
- **状态**：已完成并验证

## 目标与问题重述
- **目标**：在主界面直接放一个显眼但克制的排错按钮（「重新同步」），遇到卡歌、锁死在旧会话、封面没更新或歌词没同步时，点一下（或按 **`R`** 键）即可彻底刷新恢复。
- **解决的问题**：此前若后台探测会话卡住、误锁了某应用或缓存了旧封面/空歌词，用户只能手动重开程序。

## 本阶段改动明细
1. **后端一键排错接口 (`POST /api/resync`)**：
   - `server/services/smtcService.mjs` 新增 `restartBridge()`：安全终止旧的 PowerShell WinRT 桥接进程并立即拉起全新进程，同时清空 `preferredAppId` 解锁会话。
   - `server/services/artworkService.mjs` 与 `lyricsService.mjs` 新增 `clearTrackCache()`，并给 `/api/artwork` 增加 `force=1` 跳过缓存参数。
2. **前端完整重同步链路 (`usePlaybackEngine.js` + `App.jsx`)**：
   - `forceResync()` 清空前端 `fallbackArtwork` 与裁剪缓存、切回 `auto` 模式、调用 `POST /api/resync`、重新建立 SSE `/api/events` 连接、强制重拉当前歌曲高清封面与歌词，并弹出轻提示 Toast（`已重新同步歌曲、封面与歌词`）。
   - 新增快捷键 **`R`**（非 `Ctrl+R` 时触发应用内软排错重同步）。
3. **三处主界面入口**：
   - `MinimalPlayerView.jsx`：顶部状态胶囊旁直接展示 **`重新同步`** 玻璃小按钮（点击旋转反馈）。
   - `BottomDock.jsx`：底部坞增加 **`重新同步`** 图标按钮（展开全屏模式同样一触可达）。
   - `ImmersiveModeView.jsx`：悬浮控制胶囊内加入刷新图标（静止时仍保持纯黑隐身）。
