# Stage 20 · 修复 PG.exe 无法打开并构建四层防崩溃与自愈保护

## 问题排查与直接原因
用户反馈更新后的 `PG.exe` 无法打开。经现场诊断：
- **残留僵死实例锁住单实例**：后台存在 4 个 `PG.exe` 进程（其中 `PID 24148` 持有窗口句柄 `MainWindowHandle: 985768`），但 **`3001` 端口本地后端服务已消失**（`Get-NetTCPConnection -LocalPort 3001` 为空）。
- 用户再次双击 `PG.exe` 时，`app.requestSingleInstanceLock()` 直接让新进程退出，旧进程又没有后端心跳检测与自愈重启逻辑，也没有日志，导致打不开且看不到报错。
- 同时发现旧版存在多个潜在崩溃点：后端缺少全局异常捕获与 `res.headersSent` 防护、`window-state.json` 若损坏或跨屏拔掉显示器会隐藏窗口、前端缺少 React `ErrorBoundary`、`stdio: 'ignore'` 吞掉了所有错误信息。

## 四层防崩溃与自愈保护设计

### 1. 桌面端主进程装甲（[desktop/main.cjs](../../desktop/main.cjs)）
- **滚动运行日志**：写入 `logs/pg-app.log`（超过 `512 KB` 自动截断保留后半段），记录启动、后端启停/报错、崩溃与恢复事件。
- **全局异常拦截**：`uncaughtException` / `unhandledRejection` 只记录日志，不闪退。
- **智能端口与后端自愈看门狗**：
  - 健康检查校验 `service === 'pg-music-server'`；若 `3001` 被其他软件占用，自动切换到空闲随机端口。
  - 捕获 `serverProc` 的 `stdout` / `stderr` 到日志；监听 `exit` 并结合每 `8s` 一次心跳检测，发现后端挂掉后自动按退避策略重启（60 秒内最多 5 次防止死循环）。
- **页面与渲染进程自动恢复**：
  - `did-fail-load`：显示深色中文自动恢复提示页，自动重启后端并重连。
  - `render-process-gone`：自动重连/重载（45 秒内最多 3 次），连续崩溃后弹出防崩保护页面与「立即重试」按钮。
  - 增加 `3.8s` 强制 `showSafely` 兜底定时器，确保窗口绝不会永久停留在隐藏状态。
- **多屏防跑偏与损坏重置**：`window-state.json` 损坏时自动回退默认值；启动时校验显示器 `workArea`，如果坐标在屏幕外则自动拉回主屏中央。
- **二次启动自救**：再次双击 `PG.exe` 时不再傻退，而是先检查后端、恢复隐藏/最小化窗口，若窗口已销毁则立即重建。
- **系统托盘修复菜单**：新增「重启并修复服务」「重置窗口位置到中央」「打开运行日志目录」。

### 2. 本地后端服务装甲（[server/index.mjs](../../server/index.mjs)）
- 增加全局 `uncaughtException` / `unhandledRejection` 保护（安全忽略 `EPIPE` / `ECONNRESET` / `ERR_STREAM_DESTROYED` / `ERR_HTTP_HEADERS_SENT`）。
- `sendJson()` 增加 `headersSent` / `writableEnded` / `destroyed` 校验，彻底消除二次写头崩溃。
- SSE 补齐 `res.on('error')` 清理，避免连接断开后泄漏或抛错。
- 增加 `clientError`（非法 HTTP 报文返回 400 不崩服务）与 `server.on('error')` 明确退出日志。

### 3. 前端 React 崩溃护盾（[ErrorBoundary.jsx](../../web/src/components/common/ErrorBoundary.jsx)、[main.jsx](../../web/src/main.jsx)）
- 使用 `<ErrorBoundary>` 包裹整个 `<App />`：若任意组件、歌词解析或 WebGL 着色器抛错，不再白屏/黑屏，而是呈现深色恢复卡片，提供：
  1. **立即恢复界面（保留所有设置）**
  2. **安全模式重启（关闭水波与光效）**
  3. **重置默认设置并刷新**

### 4. 清理并严格验证
- 语法检查：`node --check desktop/main.cjs` 与 `node --check server/index.mjs` 通过。
- 前端构建：`npm --prefix web run build` 通过（2034 模块，0 报错）。
- **端到端启动与自愈实测（[PG.exe](../../PG.exe)，`111,756,907` 字节，`2026/12/27 21:40:35`）**：
  - 正常启动：`4s` 内完成解压并启动后端与 SMTC 桥（`{"ok":true,"service":"pg-music-server","platform":"win32","smtcBridgeStatus":"ready"}`）。
  - **强杀后端自愈测试**：故意强杀占用 `3001` 端口的后端进程（`PID 33364`），看门狗立刻捕获 `exit` 并在 `700ms` 后自动重启，**`1s` 内恢复健康**（新进程 `PID 15548`）。
  - `logs/pg-app.log` 完整记录启停、异常与自愈过程。
  - 测试完毕已彻底清理测试进程，确保用户双击即可干净启动。
