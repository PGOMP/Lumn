# Stage 17 · 加粗字体匹配桌面端、歌词绝对居中上推淡出与 PG.exe 更新

## 阶段目标
1. 让 Verci 逐词模式的字体粗细与质感对齐用户更喜欢的桌面 App 版本（Stage 11 `PG.exe` 的粗体观感），解决浏览器里中文显得过细的问题。
2. 修复 Verci 模式下「上一句歌词」常驻上方占位、把当前歌词整体往下压的问题：改为当前歌词永远居中，上一句上推后渐隐完全消失。
3. 重新打包并替换根目录的独立可执行文件 `PG.exe`（包含 Stage 12–17 全部功能）。

## 根因说明
- **字体偏细**：桌面端经典模式（`BlurText`）使用 `font-semibold`（字重 `600`），在 Windows 微软雅黑（`Microsoft YaHei UI`）下映射为扎实清晰的粗体；而 `VerciLyrics` 原先写的是 `font-medium`（字重 `500`），微软雅黑只有常规体（400）与粗体（700），`500` 会回退为偏细的 `400`。
- **歌词下偏与残影常驻**：`VerciLyrics` 原先将 `prevLine` 放在正常文档流上方（`min-h-[1.35em] mb-3`）且最终状态停在 `opacity: 0.24`，既浪费顶部空间又把当前歌词整体向下推。

## 核心改动
- **更新 [VerciLyrics.jsx](../../web/src/components/reactbits/VerciLyrics.jsx)**：
  - 将主歌词与上一句过渡层的字重统一提升为 `font-semibold`（`600`）、字距收紧为 `tracking-[-0.03em]`，与桌面端经典模式和 `tailwind.config.js` 的 `"Inter", "SF Pro Display", "PingFang SC", "Microsoft YaHei UI"` 字体栈完全对齐。
  - 移除外层 `min-h-[210px]` 及文档流占位块，将 `prevLine` 改为 `pointer-events-none absolute inset-0 flex items-center justify-center` 悬浮层（占 `0` 高度）。
  - 上推淡出动画改为 `opacity: [0.72, 0.28, 0]`、`y: ['0em', '-1.35em', '-2.35em']`、`filter: ['blur(0px)', 'blur(8px)', 'blur(16px)']`（时长 `0.92s / scrollSpeed`），换句后彻底淡出消失，当前歌词始终居于舞台中心。
- **更新 [SettingsDrawer.jsx](../../web/src/components/overlays/SettingsDrawer.jsx)**：
  - 开关文案由「上一句上移模糊残影」更新为「上一句上推淡出动画」，并注明「换句时上一句向上推开并渐隐消失，不占居中空间」。
- **更新 `PG.exe`**：
  - 重新运行 `npm --prefix web run build`（2033 模块，0 报错）与 `npx electron-builder --win portable`（耗时 `2m11s`，exit code 0）。
  - 关闭正在运行的旧版 `PG.exe`（Stage 11），将 `release/PG.exe` 覆盖至根目录 `PG.exe`（`111,752,549` 字节，`2026/12/27 21:14:28`）。

## 验证结果
- **浏览器实机验证（`http://localhost:5173/`，1280×800）**：
  - 计算样式确认主歌词为 `font-weight: 600`，字体栈 `"Inter", "SF Pro Display", "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif`。
  - 实测换句瞬间 `prevLine` 与当前歌词处于同一垂直中心坐标（`y: 386.5, height: 123`），`prevLine` 以 `position: absolute` 向上推进，约 1s 后完全淡出为空，不再常驻占用空间。
  - `Settings → 歌词` 页正确显示「上一句上推淡出动画」。
  - 控制台错误 `0`，网络请求失败 `0`。
- **桌面端打包实测**：`release/PG.exe` 与根目录 `PG.exe` 均已更新为 Stage 17 版本；实测启动根目录 `PG.exe` 在 `6s` 内完成解压并拉起后端与 SMTC 桥（`/api/health` 返回 `{"ok":true,"service":"pg-music-server","platform":"win32","smtcBridgeStatus":"ready"}`）。
