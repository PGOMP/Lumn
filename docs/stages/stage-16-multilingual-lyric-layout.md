# Stage 16 · 多语言歌词排版与智能断句引擎重构

## 阶段目标
彻底排查并修复沉浸模式下中、英、中英混排、日韩及欧洲语言歌词出现的**断词、吞空格、生硬折行、单字孤行**与**混排词条误插图标**问题，并提供可自定义的断句风格选项。

## 排查出的 4 大根因 + 1 个繁中细节问题
1. **语言误判导致英文吞空格、按字母切碎**：旧逻辑使用 `/[\u4e00-\u9fff...]/` 判断整行是否为 CJK；只要一句歌词里含有一个汉字（例如 `你想要知道 what's the difference between me and you`），整句就会被 `Array.from()` 按单个字符切开并在渲染时移除所有空格，变成 `what'sthedifferencebetweenmeandyou`。
2. **错误使用 `max-w-[22ch]` / `max-w-[19ch]` 与 `inline-block`**：CSS 的 `ch` 宽度约 `0.52em`（数字宽），而汉字是 `1.0em`，导致 `text-wrap: balance` 在 `inline-block` 碎片下完全失效，出现 `wha / t's`、`b / etween` 等单词腰斩和单字孤行。
3. **缺少语义断句规则**：未识别标点停顿（`，。！？；` 等）、中英文切换边界、中文气口空格（如 `今年豐收農作物 全部售出`）以及英文从句引导词（`between` / `and` / `when` 等）。
4. **字号缩放误用 `.length` 而不是视觉宽度**：相同字符数的英文和中文宽度相差接近一倍，导致短英文偏小、长中英混排挤爆容器。
5. **繁体中文多字词覆盖与区间防拆（浏览器验证时捕获）**：`lyricEmoji.js` 原先仅收录简体 `我们` 且仅锁定单个 `tokenIndex`，导致 `原來的我們不是這樣` 被误拆为 `原來的我 🙋 們不是這樣`。

## 核心改动
- **新增 [lyricLayout.js](../../web/src/utils/lyricLayout.js)**：
  - `tokenizeMultilingual()`：英文/欧语/越南语/希腊语/西里尔语单词保持整体不断开；中文/日文/韩文单字保持可动画 token 并保留显式空格（气口/韩语分词）；紧贴开闭标点（修复 `（你）` 识别）；标记 `gapToNext` 与 `scriptSwitchAfter` 光学间距。
  - `measureVisualUnits()`：按真实视觉宽度计费（CJK=1.0、常规拉丁≈0.5、窄字符≈0.28、宽字符≈0.72）。
  - `splitAdlib()`：支持英文 `(...)` 与中文全角 `（...）` 和声副句独立成行。
  - `breakTokensIntoLines(tokens, mode)`：动态规划均衡断句 + 强防孤字惩罚 + 断句亲和分（标点 `+110`、中英切换 `+96`、中文气口空格 `+92`、英文从句引导词 `+46`、英文词空格 `+18`）。提供三种预设：`smart`（智能断句）、`compact`（紧凑多行）、`wide`（宽屏少行）。
  - `getLyricFontSizeCss()`：基于最长视觉行宽动态计算字号。
- **更新 [lyricEmoji.js](../../web/src/utils/lyricEmoji.js)**：
  - 新增 `matchDecorationsForTokens()`，支持同一句内同时匹配中文与英文关键词（如 `你` 与 `me`）。
  - 补充繁体多字词（`我們`/`你們`/`妳們`/`你的`/`夥伴`/`姊妹` 等），并按 `[startIndex, endIndex]` 区间占位，防止单字规则拆散多字词（如 `我們` 不再变成 `我 🙋 們`）。
- **更新 [VerciLyrics.jsx](../../web/src/components/reactbits/VerciLyrics.jsx)** 与 **[BlurText.jsx](../../web/src/components/reactbits/BlurText.jsx)**：
  - 移除 `max-w-[22ch]` / `max-w-[19ch]` 硬编码宽度限制，改为按 `layout.lines` 显式分行渲染并保留真实空格与中英光学间距。
  - `VerciLyrics` 支持渐显副句 `adlib` 与一致的逐词权重推进；`BlurText` 移除 `Math.random()` 初始旋转抖动。
- **更新 [ImmersiveModeView.jsx](../../web/src/components/views/ImmersiveModeView.jsx)**、`useSettings.js`、`SettingsDrawer.jsx`、`QuickAppearancePanel.jsx`：
  - 新增设置项 `lyricBreakMode`（默认 `'smart'`），在「Settings → 歌词 → 字幕断句排版规则」与沉浸模式「外观速调 → 字幕断句排版」中均可实时切换（`智能断句` / `紧凑多行` / `宽屏少行`）。
  - 经典居中模式的下一句预告同样接入 `layoutLyric()` 分行。

## 验证结果
- **Node 单元测试（15 组多语言用例）**：
  - `你想要知道 what's the difference between me and you` → `smart`: `你想要知道 / what's the difference / between me and you`；`wide`: `你想要知道 what's the difference / between me and you`；图标匹配：`你->👤`, `me->🙋`。
  - `我捲起褲管今年豐收農作物 全部售出` → `smart`: `我捲起褲管今年豐收農作物 / 全部售出`。
  - `清明掃墓回家榮` → 单行完整显示，无孤字 `榮`。
  - `（你）永远都在我心里` → 正常识别 `（你）->👤`、`远->♾️`。
  - `原來的我們不是這樣` → 整体匹配 `我們->🤝`，不再拆词为 `我 🙋 們`。
  - 韩文、日文、法文与中英文括号和声均正常断句且保留空格。
- **前端构建**：`npm --prefix web run build` 通过（2033 模块，0 报错）。
- **浏览器实机验证（`http://localhost:5173/`，1280×800）**：
  - 当前曲目 `都一樣`（Spotify SMTC 同步）实测效果：
    - `這情歌 🎵 再甜再悲傷` / `也讓我最後為你唱`（语义分行自然）
    - `琴聲剛起就紅了眼眶` / `冷 ❄️ 了心房`（气口空格精准分行）
  - 「外观速调 → 字幕断句排版」与「Settings → 歌词 → 字幕断句排版规则」均正常渲染且切换无误。
  - 控制台错误 `0`，网络请求失败 `0`。

## 备注
- 当前 `web/dist` 与本地预览 `http://localhost:5173/` 已包含 Stage 16 改动。
- 根目录独立安装包 `PG.exe` 仍为 Stage 11 版本（不包含 Stage 12–16），需要打包新版时运行 `npm run build:exe` 即可。
