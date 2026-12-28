# 阶段 1：初版原型搭建（模式 B + C + A 预留 + React Bits 特效 + 三大视觉模式）

- **日期**：2026-12-27
- **状态**：初版已完成并通过构建与联调验证

## 目标与问题重述
- **目标**：先做出一个开箱即用、颜值拉满的本地网页初版，让用户立刻看到三张参考图对应的播放效果（极简悬浮、镜像背景、沉浸式大字歌词屏保），并打通后台自动同步（模式 B）和独立本地播放（模式 C），同时为 Spotify / YouTube Music 等主流平台（模式 A）留好图标和跳转接口。
- **解决的问题**：避免一上来就折腾重型桌面端打包和繁琐官方 API 审批，先用最轻快的方式把视觉、特效、歌词同步和双引擎底座跑通验证。

## 本阶段交付内容
1. **目录分类归档**：创建 `assets/`（归档三张参考图与 `local-music/`）、`docs/`（架构、阶段记录、顾问报告目录）、`scripts/`、`server/`、`web/`。
2. **本地后端服务 (`server/` + `scripts/smtc-bridge.ps1`)**：
   - Windows SMTC 常驻桥接进程（非阻塞指令 + SSE 实时推送 + 切歌时提取封面）。
   - 三级歌词服务（本地 `.lrc` → 磁盘缓存 → LRCLIB 在线精确/模糊检索 + 自定义粘贴保存）。
   - 本地曲库扫描、HTTP 206 分段流播放、上传与删除。
   - 模式 A 主流平台注册表与 `/api/platforms` 预留接口。
3. **前端界面与 React Bits 特效 (`web/src/`)**：
   - 特效组件：`AmbientEdgeGlow`、`Aurora`、`Silk`、`BlurText`、`ShinyText`、`StarBorder`。
   - 三大视图：`MinimalPlayerView`（图一）、`MirroredAmbientView`（图二）、`ImmersiveModeView`（图三）。
   - 四大抽屉/弹窗：`SettingsDrawer`、`LyricsDrawer`、`PlatformHubModal`、`LocalLibraryDrawer`。
   - 内置 `synthDemo.js` 氛围演示音轨与程序生成海洋地平线封面，确保首次打开即可体验真 FFT 频谱、流光呼吸与动态歌词。

## 验证记录（已通过）
- **前端构建**：`npm --prefix web run build` 通过（`vite v6.4.6`，1959 模块，0 漏洞，产物 352 kB / gzip 111 kB）。
- **实机浏览器自检与热修复**：通过内置浏览器打开 `http://localhost:5173/`（零控制台报错、46 个网络请求全部成功），逐屏检视后顺手修复了 4 处细节：
  1. `PlatformHubModal.jsx` 居中定位被 Framer Motion `transform` 覆盖的问题（改为外层 Flex 居中容器）。
  2. `ImmersiveModeView.jsx` 顶部时钟颜色透明度写法（恢复参考图三柔和暖灰磨砂质感）。
  3. `BlurText.jsx` 改为由中心向两侧对称聚焦淡入，避免长句过渡时短暂左偏。
  4. `VisualizerCanvas.jsx` 改为中心对称频谱映射，让柔和低音垫乐也能铺满整排律动柱。
- **SMTC 后台探测桥接**：修复了 Windows PowerShell 5.1 下 `[Console]::In.ReadLineAsync()` 在重定向 stdin 时会同步阻塞的经典坑，改为独立 `Runspace` + `ConcurrentQueue` 非阻塞读取；实测 `/api/health` 与 `/api/smtc/state` 均返回 `bridgeStatus: "ready"` 且零错误日志。
- **在线同步歌词**：实测 `/api/lyrics?title=Snooze&artist=SZA&duration=202` 成功从 LRCLIB 返回带时间戳同步歌词（`[00:14.24] ...`）并落盘缓存。
- **目录整洁度**：根目录仅保留 `README.md`、`package.json`、`.gitignore`，其余文件全部归入 `assets/`、`docs/`、`scripts/`、`server/`、`web/`。

## 已知限制（供后续迭代与顾问报告引用）
- 模式 A 目前为跳转入口 + OAuth 槽位预留，尚未接入真实 Spotify Client ID 登录态。
- 模式 B 受 Windows SMTC 协议本身限制，无法直接提取其他软件的原始 PCM 音频流；因此模式 B 的频谱与边缘律动采用柔和模拟曲线，而模式 C 和示例音轨使用真实 WebAudio FFT 分析。
- 部分播放器（如某些网页标签页）可能不上报精确的 `EndTime` 时长或拖动能力。
- 暂未测试大量 `.flac`/中文特殊文件名上传与极端无网环境下的降级提示（待后续根据反馈微调）。
