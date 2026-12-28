# 阶段 10：根治 Windows Spotify SMTC 锁歌错位 & 中文区高清封面补全

- **日期**：2026-12-27
- **状态**：已完成并实测验证

## 现象与根因定位
- **现象**：用户 Spotify 正在播 `半島鐵盒 - 周杰倫`（总时长 `5:17`），PG 的时长已经同步成 `5:17`，但歌名、歌手、封面和歌词却一直锁死在上一首 `不說 - 周公`。
- **实测抓到的根因**：Windows 版 `Spotify.exe` 存在已知缺陷——切歌后有时只更新了 SMTC 时间轴（`DUR_MS: 317400` = `5:17`）和窗口标题，但 **`TryGetMediaPropertiesAsync()` 的歌名/歌手/封面会卡死在上一首**。
  - 当时实测对比：
    - SMTC 返回：`TITLE: 不說 | ARTIST: 周公 | DUR_MS: 317400`
    - Spotify 真实窗口标题：`周杰倫 - 半島鐵盒`
- **附带发现**：iTunes Search API 默认查美区（`US`），搜中文歌曲如 `周杰倫 半島鐵盒` 会返回空/翻唱版；加查台区（`TW`）/ 港区（`HK`）即可精准返回原版 `八度空間` 1200×1200 高清封面。

## 修复内容
1. **Spotify 真实窗口标题实时校验纠偏 (`scripts/smtc-bridge.ps1`)**：
   - 新增 `Get-SpotifyWindowTrack`：每次轮询读取 `Spotify.exe` 的实时 `MainWindowTitle`（`"歌手 - 歌名"`）。
   - 当发现 SMTC 元数据与 Spotify 真实窗口标题不一致时，立即以窗口标题覆盖 `title` / `artist`，**同时丢弃旧的 SMTC 缩略图**（避免拿上一首的错误封面），并标记 `metadataSource: 'spotify-window-sync'`。
2. **中/港/台/美多区 iTunes 高清封面检索 (`server/services/artworkService.mjs`)**：
   - 检测到歌名/歌手含中日韩字符时，优先检索 `TW → HK → US` 商店，确保华语经典与新歌也能精准拿到 `1200×1200` 官方原版高清封面。
