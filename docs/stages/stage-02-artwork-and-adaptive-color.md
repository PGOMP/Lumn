# 阶段 2：同步真实歌曲封面 & 周遭氛围色调自动随封面变化

- **日期**：2026-12-27
- **状态**：修复与验证完成

## 目标与问题重述
- **目标**：把播放器正中央（以及镜像背景模式）的封面图案同步成正在播放歌曲的真实专辑封面，同时让周遭光晕、背景极光/丝绸特效、边缘流光边框、进度条和频谱色调全部自动跟随这张封面图平滑变化。
- **解决的问题**：用户在实测播放 Spotify 的 `BURN - ¥$` 时，歌名、进度和歌词都已经同步，但封面位置仍显示默认的海洋示例图，且四周光效停留在固定的经典蓝紫，缺少随歌变色的沉浸氛围。

## 根因定位
1. Windows PowerShell 5.1 调用 `New-Object Windows.Storage.Streams.DataReader($stream)` 读取 SMTC `IRandomAccessStreamWithContentType` 时抛出 WinRT COM 转型异常（`Cannot convert System.__ComObject to Windows.Storage.Streams.IInputStream`），被 `try/catch` 静默吞掉导致 `artwork` 一直为 `null`。
2. `useSettings.js` 默认将 `edgeColorMode` 设为了 `'classic'`（固定蓝紫），未默认开启 `'adaptive'`（随封面取色）。

## 修复与新增内容
1. **SMTC 真实封面提取修复 (`scripts/smtc-bridge.ps1`)**：
   - 改为通过 `[System.IO.WindowsRuntimeStreamExtensions]::AsStream(IRandomAccessStream)` 反射转换为标准 .NET Stream，再拷贝至 `MemoryStream` 并按图片文件头魔数识别 MIME（PNG / JPEG / WebP / GIF）。
   - 实测成功从 `Spotify.exe` 原生提取 `BURN - ¥$` 封面（`83,047` 字节 PNG）。
   - 增加懒加载重试逻辑：如果播放器在切歌瞬间尚未写入缩略图，后续轮询会自动补抓并推送。
2. **高清封面兜底与本地封面支持 (`server/services/artworkService.mjs` + `/api/artwork`)**：
   - 当 SMTC 没给出封面或处于模式 C 播本地音频时，优先查找 `assets/local-music/` 同名图片（`.jpg/.png/.webp`），其次自动从 iTunes Search API 获取 `600×600` 高清官方专辑封面并转 Base64 缓存到 `server/cache/artwork-cache.json`（彻底避免浏览器 Canvas 取色跨域限制）。
3. **默认开启「随封面取色」与色相桶聚类升级 (`web/src/utils/colorExtract.js` + `useSettings.js` + `useAmbientColor.js` + `App.jsx`)**：
   - 将默认 `edgeColorMode` 改为 `'adaptive'`（升级存储键 `luma-music-stage-settings-v2`，刷新即生效）。
   - 采样升级为 `48×48` 12 色相桶加权提取（同时输出 `primary`、`secondary`、`tertiary` 三色），准确还原暖色/红金/深绿/蓝紫等封面色调，黑白/灰阶封面则呈现柔和银灰电影感光晕。
   - **封面光晕、`AmbientEdgeGlow`、极光背景与进度条增加 `700ms` 平滑渐变过渡。**

## 实测验证结果（已通过）
- `npm --prefix web run build` 通过（`vite v6.4.6`，1958 模块，0 报错）。
- **SMTC 原生抓封面实测**：`Spotify.exe` · `BURN - ¥$` 成功返回真实 PNG 封面（`data:image/png;base64,...`，长度 `110,754` 字符）。
- **高清兜底接口实测**：`/api/artwork?title=Snooze&artist=SZA&album=SOS` 成功返回 `600×600` 官方封面 Base64（长度 `230,583` 字符）。
- **启动日志清洁**：重启后零警告、零报错，后端 `bridgeStatus: "ready"`。
