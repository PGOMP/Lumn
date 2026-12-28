# Stage 39 · 母带级 MP4/MOV 导出与 Win32 WASAPI 32-bit 浮点原声直录（v1.0.1）

## 1. 取证与根因定位

对用户反馈的 [No_Broke_Boys.webm](file:///c:/Users/user/Desktop/music/exports/No_Broke_Boys.webm)（`53,938,293` bytes）进行 FFmpeg 与 NumPy 频谱取证，锁定 3 个真实根因：
1. **封装格式兼容性差**：Chrome/Electron 的 `MediaRecorder` 默认落回 `VP9 + Opus` 的 `.webm`，且未写入 `Duration` 与索引头（`Duration: N/A`、`alpha_mode: 1`），常规播放器、剪映、Premiere 与手机端无法正常读取或拖动进度。
2. **低频流失与声音发轻**：实测 `No_Broke_Boys.webm` 的 `RMS` 仅 `-23.3 dB`（峰值 `-4.8 dB`），`20–40 Hz` 超低音低至 `-31.4 dB`（相对 `150–250 Hz`），`40–120 Hz` 整体偏弱 `-5 ~ -8 dB`，且中段出现 `2` 处 `100ms` 静音掉帧（`t=9.6s` `-76.3 dB`、`t=10.5s` `-51.0 dB`）。原因在于浏览器 `getDisplayMedia` loopback 会受 WebRTC 语音链路/低切约束影响，叠加实时 WebAudio `GainNode` 重采样掉帧与 `MediaRecorder` 有损 Opus 编码，以及较低的播放音量缺乏响度补偿。
3. **缺少离线母带封装管线**：此前后端直接把浏览器上传的原始流写盘，未经过 FFmpeg 封装、索引修复、音频直采或离线淡入淡出。

## 2. 改造方案

- **新增 `scripts/wasapi-record.ps1`**：纯 Win32 COM `IAudioClient` / `IAudioCaptureClient` (`AUDCLNT_STREAMFLAGS_LOOPBACK`) 录音器，兼容 PowerShell 5.1 C# 5，直接从 Windows 音频引擎采集 **32-bit IEEE Float 48kHz 立体声 WAV（`3072 kbps`）**，完全绕过 Chromium 语音 DSP 与 Opus 预压。
- **新增 `server/services/clipExportService.mjs`**：集成 `ffmpeg-static`（`82.7 MB` `ffmpeg.exe`），支持三档标准输出：
  - **`mp4`（默认）**：`H.264 High Level 4.2` (`yuv420p`, `bt709`, CFR, `-fps_mode cfr`, `+faststart`) + **`AAC-LC 320kbps 48kHz 立体声`**。
  - **`mov`（母带无损）**：`H.264 High` + 未压缩 **`PCM 24-bit 48kHz 立体声` (`pcm_s24le`, `2304 kbps`)**。
  - **`webm`（可选）**：保留 VP9 流并规范封装 `Opus 256k` 音乐模式。
- **优先级最高音源策略**：
  1. **模式 C 本地曲库**：直接由 FFmpeg 按 `localStartSec` 从磁盘原音频文件截取（零采集损耗）。
  2. **模式 B Spotify/浏览器 & 示例**：调用 `/api/clips/audio-start` 与 `/api/clips/audio-stop` 同步录制 32-bit 浮点 WASAPI 原声。
  3. **浏览器兜底**：无后端或非 Windows 环境回退高码率 `510 kbps` 音轨 + 离线 `afade`。
- **低频保真线性响度补足（`clipNormalizeAudio: true` 默认开启）**：先用 `volumedetect` 测平均/峰值音量，再施加纯线性增益（目标 `-14.5 dB`）与透明峰值限幅器 `alimiter=limit=0.891:attack=5:release=60:level=false`，保留 100% 原始低频曲线且不产生动态泵浦或削波；淡入淡出改由离线 `afade=curve=qsin` 执行。
- **前端界面 (`LyricsDrawer.jsx` / `useClipExporter.js` / `useSettings.js`)**：导出栏升级为 `MP4 通用` / `MOV 母带` / `WebM VP9` 三档格式、新增「响度补足与低频保真」开关与清晰说明，并在导出完成通知中标注音源类型（本地无损原文件 / WASAPI 32-bit 原声 / 浏览器音轨）。
- **版本升级**：`Lumn v1.0.0` → **`v1.0.1`**，同步更新 `package.json`（含 `scripts/wasapi-record.ps1` 与 `ffmpeg-static` 依赖）和 `CHANGELOG.md`。

## 3. 验证记录

- **WASAPI 32-bit 浮点直录实测**：输出 `READY sr=48000 ch=2 bits=32 float=True`，`1.230s` 产出 `472,364` bytes（`pcm_f32le, 48000 Hz, 2 channels, 3072 kb/s`），零错误。
- **合成 `42Hz / 85Hz / 440Hz / 3000Hz` 母带验证**：
  - `syn_out.mp4`：`h264 (High) yuv420p(tv, bt709) 60fps`、`aac (LC) 48000 Hz stereo`、`Duration: 00:00:04.00`、`rms=-14.5dB peak=-6.1dB clip=0`；`42Hz` 相对 `440Hz` 为 `+4.83 dB`（理论 `+4.86 dB`，误差仅 **`0.03 dB`**）。
  - `syn_out.mov`：`h264 (High) yuv420p(tv, bt709) 60fps`、`pcm_s24le 48000 Hz stereo 24-bit 2304 kb/s`、`Duration: 00:00:04.00`、`rms=-14.5dB clip=0`；`42Hz` 相对 `440Hz` 为 `+4.83 dB`（误差 **`0.03 dB`**）。
- **前端构建**：`npm --prefix web run build` 通过（`index-CEhO3KrH.js` `717.34 kB`）。
- （注：原 `exports/No_Broke_Boys.webm` 在二次转码测试时已不在原目录，故改用上述多频正弦合成测试验证低频与封装精度，未修改用户任何本地文件。）
