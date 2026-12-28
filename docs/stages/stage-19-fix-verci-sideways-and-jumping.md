# Stage 19 · 修复 Verci 歌词右偏、挤压折行与高频乱跳

## 阶段目标
修复用户在密集/长英文歌词场景下截图中反馈的两个问题：
1. 上一句过渡歌词**向右偏移**，且被挤压成 6 行窄列（`i tried to push 👤 / you / out my brain 🧠 / was / feeling / claustrophobic`），没有笔直向上推走。
2. 词量较多或切句较快时歌词发生跳动，以及句首单个词（如 `but`）在其余词未显影时显得孤立在屏幕左侧。

## 根因说明
1. **`AnimatePresence` 内并发 `<motion.p>` 被 `flex-row` 水平挤压**：`prevLine` 的 `<motion.p>` 原本没有 `position: absolute`，处于 `display: flex`（默认横向 `flex-row`）容器中。当两句歌词快速交替、上一句尚未退场完而下一句同时进场时，两个 `<motion.p>` 被并排左右排列，左侧旧节点将右侧新节点挤压到屏幕右半边（约 45% 宽度），导致原本 3 行的歌词被压成 6 行并严重右偏。
2. **抖动动画与进场动画冲突**：`style={shakeStyle}`（CSS `@keyframes transform`）之前直接挂在 Framer Motion 的 `<motion.div initial={{ y: 18 }} animate={{ y: 0 }}>` 上，两者同时争抢 `transform`，在高频切句时会产生跳动。
3. **未唱词完全透明导致视觉偏左**：未显影单词原本为 `opacity: 0`，长句刚开始唱第一个词时（如 `but`）右侧全是空白，视觉上看起来像歪在左边。

## 核心改动（[VerciLyrics.jsx](../../web/src/components/reactbits/VerciLyrics.jsx)）
- 将 `prevLine` 每个动画项改为独立的 `<motion.div className="pointer-events-none absolute inset-0 flex w-full items-center justify-center">`，内部 `<p>` 始终占满 `100%` 宽度；同时显式锁定 `x: 0` 并缩短上推淡出时长至 `0.68s / scrollSpeed`，彻底杜绝左右并排挤压与右偏。
- 将 `style={shakeStyle}` 从 Framer Motion `<motion.div>` 下移到内层 `<p>`，进场平移动画与持续微抖各自独立，互不争抢 `transform`。
- 未显影单词改为柔和微显（`opacity: 0.14`, `filter: blur(3px)`，图标同步 `opacity: 0.12`），让整句歌词从第一个词开始就保持视觉居中平衡。
- 外层容器移除冗余的 `max-w-[92vw]` 限制，改为统一 `w-full`。

## 验证与打包结果
- **前端构建**：`npm --prefix web run build` 通过（2033 模块，0 报错）。
- **浏览器实测（`http://localhost:5173/`，示例音轨，1020×984）**：
  - 舞台容器 `x=48, width=924`（中心 `510.00px`）；`prevLine` 外层 `position: absolute`、`x=48, width=924`（中心 `510.00px`）；当前歌词 `<p>` 中心 `510.02px`，水平误差仅 **`0.02px`**，笔直向上推走，彻底消除右偏与挤压折行。
  - 未显影单词实测 `opacity: 0.14; filter: blur(3px)`，整句从第一个词就保持视觉居中。
  - 抖动动画 `lyricFloatJitter` 仅作用于内层 `<p>`，外层 `<motion.div>` 无冲突 CSS `animation`。
  - 控制台错误 `0`；*(注：预览期间因旧 `PG.exe` 刚退出准备重打，`/api/local/tracks` 与 `/api/events` 出现 3 次代理 500；随后新版 `PG.exe` 已重新启动并恢复 `3001` 服务。)*
- **新版 `PG.exe` 打包与启动实测**：已重新打包 `release/PG.exe` 并覆盖至根目录 `PG.exe`（`111,753,199` 字节，`2026/12/27 21:34:29`）；实测启动 `4s` 内完成解压并拉起后端与 SMTC 桥（`/api/health` 返回 `{"ok":true,"service":"pg-music-server","platform":"win32","smtcBridgeStatus":"ready"}`）。
