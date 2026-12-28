# Stage 36 — 扩充至 `307` 个不重复常用 Emoji 词库 & 命中频率优化

## 1. 用户需求

将歌词内联 Emoji 关键词库大幅扩充至 **至少 200 个以上**，优先挑选高频常用中英文（含繁体/简体）歌词词汇，提高整句台词出现 Emoji 的丰富度与命中率。

---

## 2. 改动明细

| 文件 | 变更说明 |
|------|----------|
| [lyricEmoji.js](file:///c:/Users/user/Desktop/music/web/src/utils/lyricEmoji.js) | 从原本约 `76` 条扩充至 **`307` 条规则 / `307` 个完全不重复的常用 Unicode Emoji**（覆盖人物/关系/情绪/表情/手势/爱心变体/天气星空/自然植物/动物/音乐舞台/酒水甜点/财富时尚/交通城市/时间物件/超自然与常用动词，全部兼顾英文 + 简体 + 繁体高频歌词词）。<br>• **兼容 Windows 10/11 零方框**：通过审计脚本剔除了 4 个 Unicode 14/15 高风险表情（`🫠`、`🪷`、`🪩`、`🪽`），替换为 Windows 10 原生安全表情。<br>• **提高丰富度且防重复刷屏**：放宽 `limit >= 2` 时英文相邻词可同时匹配（命中更密），并在 `maxItems < 99` 时按 `icon|emoji` 全局去重，避免同句出现 `✖️ ✖️` 或 `👩 👩`。<br>• 导出 `KEYWORD_RULE_COUNT` 实时提供词库总数。 |
| [SettingsDrawer.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/SettingsDrawer.jsx) | 将 `Emoji / 剪影图标混排` 卡片徽章由写死的 `140+ 词库` 改为动态显示 **`307 词库`**。 |

---

## 3. 自动化审计与实测结果

使用独立审计脚本（`scratch/audit_emoji.mjs`）校验通过：
- **`KEYWORD_RULE_COUNT = 307`**
- **`uniqueEmojis = 307`**（`dups: []`，`badIcons: []`，`riskyFound: []`）
- **实测中英文歌词命中样例（上限 5 个）**：
  - `I can't lose when I'm with you tonight under the stars` → `✨ 🌃 ✖️ 👤 🙋`
  - `Drinking champagne in the midnight city dreaming of diamonds` → `💎 🥂 🌙 🏙️ 💭`
  - `眼泪流过心碎的街角 再也没有玫瑰` → `💔 🌹 😢 🛣️`
  - `爱情流动在你走过的空气里` → `❤️ 🚶 🌬️ 👤`
  - `安静听你说话 日落下的篱笆` → `🌇 🤫 👂 👤`
  - `She got that fire in her eyes like lightning` → `🔥 ⚡ 👀 👩`
  - `在雨夜里开车逃离这座霓虹城市` → `🌧️ 🚗 🏙️`
  - `Don't stop 'til you get enough` → `✖️ 👤`

**使用提示**：在 **`设置 → 歌词 → Emoji / 剪影图标混排`** 里把「每句最多数量」调到 **`3` / `5` / `不限`** 即可尽情享受高密度 Emoji 混排效果（未强行覆盖你原本保存的数量设定）。
