<p align="center">
  <img src="assets/branding/lumn-icon.png" width="112" height="112" alt="Lumn Icon" />
</p>

<h1 align="center">Lumn</h1>

<p align="center">
  <strong>沉浸式氛围音乐播放器与动态歌词舞台 · v1.0.0</strong><br/>
  Windows 后台媒体同步 · 本地无损播放 · 连续相位海浪歌词 · 智能乐段灯光导演 · 桌面悬浮纯歌词
</p>

<p align="center">
  <a href="https://github.com/PGOMP/Lumn/releases/latest"><strong>下载最新 Windows 安装包 (Releases)</strong></a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md">更新日志</a>
  &nbsp;·&nbsp;
  <a href="docs/architecture.md">架构说明</a>
</p>

---

## 安装与使用（普通用户）

1. 前往 [**Releases**](https://github.com/PGOMP/Lumn/releases/latest) 下载最新的安装包 **`Lumn-Setup-1.0.0.exe`**。
2. 双击运行安装向导（支持自定义安装目录，自动创建桌面与开始菜单快捷方式）。
3. 启动 **Lumn**：
   - 无需任何 API Key，打开 Spotify、YouTube Music（浏览器）、Apple Music、网易云等播放音乐即可自动同步歌名、高清封面与逐句/逐词歌词。
   - 桌面端启动时会自动静默捕捉系统音频（WASAPI loopback），驱动声纹频谱、随鼓点闪光与智能乐段高潮识别。
4. **内置版本更新检测**：启动时自动检查 GitHub Releases 最新版本；若有新版本，会自动弹窗展示更新日志并提供一键下载入口。你也可以随时在 **`Settings · 控制中心`** 底部点击 **「检查更新」**。

---

## 核心特性

- **三模统一音源调度**
  - **模式 B · 后台媒体探测（已实现）**：通过 Windows 原生 SMTC 探测正在播放的音乐，自动拉取高清专辑封面并按 `Kugou → NetEase → LRCLIB`（中文）/ `LRCLIB → Kugou → NetEase`（外语）级联匹配同步歌词。
  - **模式 C · 独立本地播放器（已实现）**：将音频（`.mp3/.flac/.wav/.ogg/.m4a/.aac`）与同名 `.lrc` 歌词放入 `assets/local-music/` 或直接拖入曲库，享受真实 WebAudio FFT 频谱与自定义队列。
  - **模式 A · 平台直连接口中心（预留架构）**：内置 Spotify、YouTube Music、Apple Music、网易云、QQ 音乐、SoundCloud 入口槽位。
  - **开箱即用示例音轨**：未播放外部音乐时，可一键启动内置 WebAudio 氛围合成音轨体验全部光效与海浪歌词。

- **四大舞台视觉模式 & React Bits 特效**
  - **极简悬浮 / 镜像氛围 / 沉浸剧场 / 纯黑剧场 (Obsidian)** 四档氛围。
  - **连续相位 rAF 海浪歌词引擎 (`waveEngine.js`)**：60/120fps 直写 DOM、双谐波涌浪与斜率倾角、零跳帧，Emoji 仅垂直浮动防模糊闪烁；保留经典 `Verci 逐词`、`Star Wars 透视滚动`、`模糊聚焦`、`飘浮 / 节拍 / 故障` 等样式。
  - **307 条去重歌词装饰库**：支持矢量图标与 Windows 10 安全 Emoji 双模式，可自定义每句数量与智能多语言断句。
  - **光环游走与三套音乐随动闪光**：高精度 Canvas 圆角光团环游 (`AmbientEdgeGlow`) 与 `四边光瀑 / 氛围光场 / 电音频闪` (`MusicLightFlash`)，叠加 React Bits `RippleDistortion` 水波折射。
  - **智能乐段导演模式**：3 分钟记忆整曲包络 + 1.5s 乐句响度 + 1.6s 驻留防抖状态机，稳定区分 `舒缓主歌 / 情绪推进 / 副歌高潮`，灯光保持强对比而海浪歌词温柔呼吸。

- **桌面端专属形态**
  - **无缝窗口化 / 标准窗口化 / 全屏化 (`F11`) / 透明圆角迷你悬浮条**。
  - **桌面悬浮纯歌词 (`#desktop-lyrics`)**：透明无边框、丝绸写实海浪 + 镜面频谱、锁定后 100% 鼠标穿透，全局快捷键 **`Ctrl+Shift+L`** 随时解锁/锁定。
  - **歌词短片录制导出**：类似苹果笔记选句交互，录制沉浸式舞台并导出高清 MP4/WebM 到 `exports/`，支持淡入淡出。

---

## 目录结构

```text
Lumn/
├── package.json              # 主工程与 electron-builder NSIS 安装包配置
├── CHANGELOG.md              # 版本变更记录
├── assets/
│   ├── branding/             # Lumn 专属无文字黑曜石光环图标 (.png / .ico)
│   └── local-music/          # 本地音乐与 .lrc 目录说明
├── desktop/                  # Electron 桌面外壳、自动恢复看门狗、GitHub 更新检测
├── server/                   # 零依赖 Node.js 本地服务（SMTC / 歌词 / 高清封面 / 更新接口）
├── scripts/                  # 启动脚本、SMTC 桥接 (smtc-bridge.ps1) 与图标生成脚本
├── web/                      # React 18 + Vite + Tailwind + Framer Motion 前端
└── docs/                     # 架构与各阶段演进记录
```

---

## 常用快捷键

| 快捷键 | 功能 |
| :--- | :--- |
| `Space` | 播放 / 暂停 |
| `←` / `→` | 上一首 / 下一首 |
| `I` | 进入 / 退出沉浸式剧场模式 |
| `L` | 展开 / 收起同步歌词与短片导出抽屉 |
| `R` | 重新同步后台歌曲与高清封面 |
| `F11` | 切换全屏模式 |
| `Ctrl + Shift + L` | 全局锁定 / 解锁桌面悬浮纯歌词鼠标穿透 |
| `Esc` | 关闭抽屉 / 退出沉浸模式（锁定时连按两次 `Esc` 解锁） |

---

## 开发者构建

```bash
# 安装根目录与前端依赖
npm install
npm --prefix web install

# 本地开发预览（后端 3001 + 前端 5173）
npm run dev

# 构建 Windows 安装包（产物位于 release/Lumn-Setup-1.0.0.exe）
npm run build:installer

# 构建免安装便携版（产物位于 release/Lumn-1.0.0-Portable.exe）
npm run build:portable
```

---

## 反馈与后续更新

欢迎通过 GitHub Issues 提交建议或问题反馈。后续新版本只需在 GitHub Releases 发布新的 `vX.Y.Z` 并上传安装包，所有已安装的 **Lumn** 客户端即可自动收到弹窗更新提醒。
