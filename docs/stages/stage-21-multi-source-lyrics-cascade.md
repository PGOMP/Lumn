# Stage 21 · 多源智能歌词引擎（LRCLIB + 酷狗 + 网易云）

## 问题与根因
用户反馈部分歌曲（如截图中的 Spotify 歌曲 **`問愛 - Yamy郭穎`**）无论怎么刷新都搜不到歌词。
经排查：
1. 旧版 [lyricsService.mjs](../../server/services/lyricsService.mjs) **只接入了 LRCLIB 单一欧美社区库**，对华语、粤语、繁中、日韩曲目覆盖率不足；实测 `問愛 - Yamy郭穎` 在 LRCLIB 无论繁体、简体还是仅搜歌名全部返回 `[]`。
2. 缓存中失败结果（miss）锁死 20 分钟，且未做版本隔离。
3. 缺少繁简自动匹配、`(feat. ...)` 剥离回退以及翻唱/专属版过滤。

## 核心改动
1. **升级多源级联引擎（[lyricsService.mjs](../../server/services/lyricsService.mjs)）**
   - **本地 `.lrc` 最高优先**（`assets/local-music/*.lrc`）。
   - **智能语言路由**：
     - 含中/日/韩字符（如 `問愛 - Yamy郭穎`、`半島鐵盒 - 周杰倫`、`Lemon - 米津玄師`）：**酷狗 → 网易云 → LRCLIB**（酷狗与网易云均天然支持繁简互搜，无需 API Key）。
     - 纯欧美/拉丁曲目（如 `Bumpy Road`、`Snooze`、`squabble up`）：**LRCLIB → 酷狗 → 网易云**。
   - **只收有效同步歌词优先**：校验至少 3 行 `[mm:ss]` 时间戳；若某源只有纯文本仍会继续往下找带时间轴的同步歌词。
   - **防串歌与防翻唱评分**：结合时长误差（`±2s` 最高权重）、歌名/歌手匹配、过滤 `DJ/Remix/翻唱/伴奏/Live/专属/剪辑` 等非原版结果，以及未带括号的歌名对括号版轻微降权。
   - **缓存升级**：缓存键升级至 `v2::`，自动绕过旧版 v1 的所有「未找到」缓存；miss TTL 由 20 分钟缩短至 2 分钟。
   - **搜索词清洗**：保留原名首查，回退自动剥离 `(feat. ...)`、`Explicit`、`Remastered` 等噪声词。
2. **歌词抽屉来源文案（[LyricsDrawer.jsx](../../web/src/components/overlays/LyricsDrawer.jsx)）**
   - 新增来源显示：`酷狗在线库`（`kugou`）、`网易云在线库`（`netease`）。

## 实测结果
- **6 首真实曲目全命中（均 `< 1s`）**：
  - `問愛 - Yamy郭穎`（`d=182` / `d=0`）→ `true | kugou | 问爱 - Yamy郭颖`（79 行同步时间戳）
  - `半島鐵盒 - 周杰倫`（`d=317` / `d=0`）→ `true | kugou | 半岛铁盒 - 周杰伦`（92 行同步时间戳）
  - `Bumpy Road (feat. redveil) - Rich Brian` → `true | lrclib`（63 行）
  - `Snooze - SZA` → `true | lrclib`（57 行）
  - `squabble up - Kendrick Lamar` → `true | lrclib`（66 行）
  - `Lemon - 米津玄師` → `true | kugou`（57 行）
- **前端构建**：`npm --prefix web run build` 通过（2034 模块，0 报错）。
- **打包版 `PG.exe` 端到端实测（[PG.exe](../../PG.exe)，`111,759,096` 字节，`2026/12/27 21:46:12`）**：
  - `4s` 启动并通过 `/api/health`（`smtcBridgeStatus: "ready"`）。
  - 实时请求 `/api/lyrics?title=問愛&artist=Yamy郭穎&duration=182&force=1` 返回：`found=True | source=kugou | track=问爱 | artist=Yamy郭颖 | syncedLines=79`。
  - 测试完毕已清理测试实例。
