# Stage 25 · 苹果笔记风歌词选段与 1:1 同款高清短片导出（H.264 MP4）

## 阶段目标
在不改动底栏按钮名称（「同步歌词抽屉」）的前提下，于同步歌词抽屉内加入类似苹果笔记 / Apple Music 歌词分享的连续框选交互，并支持一键选择三种视图（默认推荐「沉浸式歌词」），将与 **PG** 实时画面 **1:1 完全一致**（含 WebGL 极光/丝绸、水波、流光、随动闪光、Verci 粗体歌词与图标/Emoji、真实声纹与声音）的片段录制导出为原生 **H.264/AAC `.mp4` 短片**（浏览器回退 `.webm`）。

## 架构与核心改动
1. **桌面端窗口级精准录制与导出目录（[desktop/main.cjs](../../desktop/main.cjs)、[desktop/preload.cjs](../../desktop/preload.cjs)）**
   - 新增 IPC `pg:get-self-capture-id`（调用 `mainWindow.getMediaSourceId()`），仅捕捉 **PG 自己**的窗口画面，不泄露桌面或其他软件、无弹窗选择框。
   - 新增 IPC `pg:open-exports` 并在系统托盘右键新增「打开导出短片目录」，所有导出文件统一存放于 `exports/` 目录。
2. **后端短片保存接口（[server/index.mjs](../../server/index.mjs)）**
   - 新增 `POST /api/clips/save?filename=...`，严格清洗文件名并限制 `200 MB` 上限，流式写入 `exports/` 目录。
3. **无损克隆音轨（[usePlaybackEngine.js](../../web/src/hooks/usePlaybackEngine.js)）**
   - 新增 `getClipAudioTrack()`：模式 C 优先克隆本地 `<audio>` 音轨，模式 B 克隆系统 WASAPI 回环音轨（停止录制时绝不影响正在驱动声纹和闪光的实时音频流）。
4. **独立录制导出 Hook（[useClipExporter.js](../../web/src/hooks/useClipExporter.js)）**
   - 经 Electron `45.8.2` 实测原生支持 `video/mp4;codecs=avc1.42E01E,mp4a.40.2`（H.264 + AAC，无需外部 `ffmpeg`），以 `30fps`、`8 Mbps` 视频 + `192 kbps` 音频录制，无 MP4 支持的浏览器自动回退 WebM。
   - 完整自动化流程：收起全部抽屉 → 切到选定画面 → 自动隐藏控制栏、窗口顶栏、光标与提示条 → 跳转至起唱句前 `260ms` 并确保播放 → 到结尾句后 `350ms` 自动停录并保存至 `exports/`（录制中按 `Esc` 可提前结束并保存）→ 恢复原视图并弹出带 **「打开导出目录」** 按钮的通知条。
5. **苹果笔记风选段交互（[LyricsDrawer.jsx](../../web/src/components/overlays/LyricsDrawer.jsx)）**
   - 底栏按钮提示名称保持「展开/收起同步歌词抽屉」不变。
   - 抽屉标题栏新增 **`导出短片`** 按钮：进入选词模式后，未选行柔和暗化，已选连续行合并成一体式毛玻璃发光圆角卡片（左侧琥珀色竖条 + 起止时间戳徽章）。
   - 底部导出栏展示：已选句数与总时长、三档画面切换（默认 **`沉浸式歌词 推荐`** / `极简封面` / `展开氛围`）、`含声音 / 静音` 开关、格式标签与 **`录制并导出短片`** 主按钮。

## 前置实测与验证结果
- **Electron `45.8.2` 原生窗口录制与编码实测**：
  - `win.getMediaSourceId()` → `window:1051344:1`；`getUserMedia` 成功获取 `1920x1080 @ 30fps live` 视频轨。
  - `MediaRecorder.isTypeSupported` 确认原生支持 **`video/mp4;codecs=avc1.42E01E,mp4a.40.2`**。
- **语法与前端构建**：`node --check desktop/main.cjs`、`node --check server/index.mjs`、`npm --prefix web run build`（2035 模块，0 报错）均通过。
- **浏览器 UI 实测（`http://localhost:5173/`，1280×800）**：
  - 底栏按钮名称保持「展开/收起同步歌词抽屉」不变。
  - 点击 `导出短片` 后，苹果笔记风连续选词卡片（柔和暗化未选行、一体式毛玻璃圆角框 + 左侧琥珀竖条 + 起止时间戳徽章）、底部导出栏（`已选 3 句 · 16.5 秒`、`MP4 30fps`、`沉浸式歌词 推荐 / 极简封面 / 展开氛围`、`含声音`、`录制并导出短片`）、`重选` 清空与重新框选 2 句全部正常。
  - 控制台错误 `0`；交互阶段网络请求失败 `0`（初始加载时因 `PG.exe` 未在运行有 3 次后端代理中断/500）。
- **新版 `PG.exe` 部署与实测（[PG.exe](../../PG.exe)，`111,766,449` 字节，`2026/12/27 22:46:54`）**：
  - `4s` 启动并通过 `/api/health`。
  - 实测 `POST /api/clips/save?filename=_pg_probe_test.mp4` 成功写入 `exports\_pg_probe_test.mp4`（已自动清理探测文件与测试实例）。
