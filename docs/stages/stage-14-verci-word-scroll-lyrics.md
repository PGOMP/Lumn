# 阶段 14：复刻 IG 热门 `Verci` 逐词上推模糊歌词滚动模式

- **日期**：2026-12-27
- **状态**：已完成并验证

## 目标与问题重述
- **目标**：把用户在 Instagram Reel（`instagram.com/reel/DhbBuBfgfJx/`，作者 `@arkcurates` 展示的 **Verci** 动态歌词）中看到的歌词滚动质感，作为一个**独立可选模式（`Verci 逐词上推`）**集成到 `PG` 沉浸模式中。
- **解决的问题**：此前沉浸模式仅支持整句居中淡入 + 下方预告下一句；新增 `Verci` 模式后拥有「上一句上移变暗强模糊淡出 + 当前句从左到右逐词显现 + 焦点词冷雾白微光、前词微暗 + 小写克制排版 + 内嵌单色图标」的高级质感。

## 本阶段改动明细
1. **新增 `web/src/components/reactbits/VerciLyrics.jsx`**：
   - 上一句残影（`prevLine`）：向上平移并叠加 `blur(7px→16px)` 与低透明度深灰渐变淡出。
   - 当前句逐词显现：依据实时 `positionMs + offsetMs` 与 `nextLine.timeMs - currentLine.timeMs` 句内时间窗，按词长加权平滑插值推进；未唱词隐藏模糊、正在唱词冷雾白柔光聚焦、已唱词柔和收暗半档。
   - 保留 `icon`（单色剪影）与 `emoji`（彩色 Emoji）混排，并补充 `can't / lose / stop` → `XCircle` 规则（呼应参考视频 `I can't ⊗ lose`）。
2. **扩展 `useLyricsSync.js` 与 `ImmersiveModeView.jsx`**：
   - `useLyricsSync.js` 新增导出 `prevLine`。
   - `ImmersiveModeView.jsx` 接收 `positionMs`，支持在 `Verci 逐词上推` 与 `经典居中` 间无缝切换。
3. **设置与速调入口（不覆盖旧配置）**：
   - `QuickAppearancePanel.jsx` 与 `SettingsDrawer.jsx` 新增 `歌词滚动方式` 切换，以及 `上一句上移模糊残影`、`英文克制小写排版`、`逐词推进节奏` 三项独立细调参数。

## 实测验证与热修复（已通过）
- `npm --prefix web run build` 通过（`vite v6.4.6`，2031 模块，0 报错）。
- **实机浏览器连续帧巡检（`Pump It - Black Eyed Peas`）**：
  - 精准还原了 IG 参考里的核心质感：上一句上移变暗并呈强高斯模糊残影；当前句从左到右逐词显现，已唱词微暗、正在唱词冷雾白柔光聚焦、未唱词模糊隐藏；右侧 `外观` 面板按钮清晰无重叠。
  - 巡检抓到切句瞬间因 `AnimatePresence mode="wait"` 退场延迟导致上下同时短暂出现同一句残影，已改为当前句切入即替换（无阻塞退场），上一句从原位置无缝上移模糊淡出；同步将行宽微放至 `max-w-[22ch]` 并显式居中，防止短句左偏换行。
  - 全程 **0 控制台报错、0 失败请求**。
