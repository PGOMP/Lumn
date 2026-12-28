<p align="center">
  <img src="assets/branding/lumn-icon.png" width="104" height="104" alt="Lumn" />
</p>

<h1 align="center">Lumn</h1>

<p align="center">
  Windows 桌面音乐播放器与同步歌词显示工具<br/>
  <strong>简体中文</strong> &nbsp;·&nbsp; <a href="README.zh-TW.md">繁體中文</a> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/PGOMP/Lumn/releases/latest"><strong>下载最新版本 (v1.0.3)</strong></a>
  &nbsp;·&nbsp;
  <a href="#系统要求">系统要求</a>
  &nbsp;·&nbsp;
  <a href="#安装指引">安装指引</a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md">更新日志</a>
</p>

---

## 简介

**Lumn** 是一款面向 Windows 的桌面音乐播放器与歌词展示软件。无需配置 API Key，可自动识别 Spotify、YouTube Music、Apple Music、网易云等正在播放的曲目，同步高清专辑封面与歌词；也支持直接导入本地音频（MP3 / FLAC / WAV / OGG / M4A / AAC）与 `.lrc` 歌词文件。

---

## 版本目录

| 版本 | 发布日期 | 状态 | 说明与下载 |
| :--- | :--- | :--- | :--- |
| [**`releases/v1.0.3/`**](releases/v1.0.3/README.md) | 2026-12-28 | **最新** | 应用本体支持繁體中文（默认）/ 简体中文 / English 三语实时切换 · [下载安装包](https://github.com/PGOMP/Lumn/releases/tag/v1.0.3) |
| [**`releases/v1.0.2/`**](releases/v1.0.2/README.md) | 2026-12-28 | 历史 | 标准文件夹打包安装（默认 `C:\Program Files\Lumn\`，自选盘符自动创建 `Lumn` 目录）、三语文档 · [查看版本](https://github.com/PGOMP/Lumn/releases/tag/v1.0.2) |
| [**`releases/v1.0.1/`**](releases/v1.0.1/README.md) | 2026-12-28 | 历史 | 新增 FFmpeg 封装导出（MP4 H.264 + AAC 320k / MOV PCM 24-bit）与 Win32 WASAPI 32-bit 浮点原声直录 · [查看版本](https://github.com/PGOMP/Lumn/releases/tag/v1.0.1) |
| [**`releases/v1.0.0/`**](releases/v1.0.0/README.md) | 2026-12-28 | 历史 | 首个公开版本（Lumn 品牌、新图标、基础更新检测） · [查看版本](https://github.com/PGOMP/Lumn/releases/tag/v1.0.0) |

> 安装包仅托管于 [GitHub Releases](https://github.com/PGOMP/Lumn/releases)，仓库内仅存放源码与版本说明文件。

---

## 安装指引

1. **下载安装包**  
   前往 [Releases](https://github.com/PGOMP/Lumn/releases/latest) 下载 **`Lumn-Setup-1.0.3.exe`**。
2. **运行安装向导**  
   双击安装包。若 Windows SmartScreen 弹出提示，点击 **「更多信息」→「仍要运行」**（本项目目前未购买商业代码签名证书）。
3. **选择安装盘符与目录**
   - 默认路径：**`C:\Program Files\Lumn\`**
   - 若选择其他盘符或目录（例如 `D:\` 或 `E:\Apps`），安装程序会**自动在其下新建 `Lumn` 文件夹**（如 `D:\Lumn\`、`E:\Apps\Lumn\`），保持目录整洁。
4. **完成安装并启动**  
   向导会自动创建**桌面**与**开始菜单**快捷方式。勾选启动后即可直接打开 **Lumn**。
5. **后续更新**  
   软件启动后会自动检查 GitHub Releases；若有新版本，会弹窗显示更新内容与下载链接。也可在 **设置（Settings）** 底部随时点击 **「检查更新」**。
6. **卸载说明**  
   在 Windows **「设置 → 应用 → 已安装的应用」** 中找到 `Lumn` 卸载即可，默认保留本地设置与导出记录。

**安装后的本地目录结构示例：**

```text
C:\Program Files\Lumn\          # 或用户自选的 D:\Lumn\
├── Lumn.exe                    # 主程序
├── Uninstall Lumn.exe          # 卸载程序
├── resources\
│   └── app\                    # 应用资源、本地服务与内置 ffmpeg.exe
└── ...                         # Electron 运行库
```

用户个人数据与导出短片单独存放在系统用户目录（升级或卸载不丢失）：
- 导出的短片：`exports\`
- 运行日志：`logs\lumn-app.log`

---

## 主要功能

- **多音源支持**
  - **后台媒体同步**：通过 Windows SMTC 自动探测 Spotify、浏览器（YouTube Music / B站 / Apple Music）、网易云等播放状态，支持播放 / 暂停 / 切歌 / 进度控制与高清封面匹配。
  - **本地音乐播放**：支持拖拽或放入 `assets/local-music/`，自动关联同名 `.lrc` 歌词并提供实时音频频谱与播放队列。
  - **主流平台入口**：预留 Spotify、YouTube Music、Apple Music、网易云音乐、QQ 音乐、SoundCloud 快捷入口与 API 扩展槽位。
  - **示例音轨**：未播放外部音乐时，可一键开启内置示例音轨预览全部界面效果。
- **歌词与视觉模式**
  - 提供极简封面、镜像背景、沉浸歌词、纯黑模式四种界面风格。
  - 多语言智能断句（中文、英文、日韩与混排），支持 `Verci` 逐词滚动、透视滚动、模糊聚焦与连续相位海浪动画。
  - 内置 307 条关键词对应的矢量图标与 Emoji 装饰（可自定义数量或关闭）。
  - 可选动态光效调节：根据整曲音量变化平滑调整背景亮度、边缘流光与闪光强度，支持手动关闭。
- **桌面形态**
  - 支持无边框窗口、标准窗口、全屏（`F11`）以及透明圆角迷你悬浮条。
  - 支持独立**桌面悬浮歌词**窗口，开启鼠标穿透锁后不影响操作其他软件，按 **`Ctrl + Shift + L`** 随时解锁或锁定。
- **歌词短片导出**
  - 在「同步歌词」抽屉中选择起止歌词句即可录制当前画面。
  - 内置 FFmpeg，默认输出兼容性良好的 **`.mp4`（H.264 High + AAC 320 kbps, 48 kHz 立体声）**，可选 **`.mov`（H.264 High + 无损 PCM 24-bit）** 或 `WebM VP9`。
  - 本地曲库直接从原文件截取音频；外部播放器通过 Windows WASAPI 32-bit 浮点直录，避免浏览器降噪与低频衰减，并支持淡入淡出与线性响度补偿。

---

## 系统要求

| 项目 | 最低配置 | 推荐配置 |
| :--- | :--- | :--- |
| **操作系统** | Windows 10 64-bit（版本 1903 或更高） | Windows 10 / 11 64-bit（最新更新） |
| **处理器** | 双核 x64 处理器（Intel Core i3 / AMD 同级） | 四核 x64 处理器（Intel Core i5 / AMD Ryzen 5 或更高） |
| **内存** | 4 GB RAM | 8 GB RAM 或更高 |
| **显卡** | 支持 DirectX 11 / WebGL 2.0 的核显 | 现代核显或独立显卡（流畅运行 60 fps 水波光效与录制） |
| **存储空间** | 需要 500 MB 可用空间 | 需要 2 GB 以上可用空间（SSD 更佳，用于导出视频与缓存） |
| **声卡 / 音频** | 兼容 Windows WASAPI 的音频输出设备 | 48 kHz 立体声输出设备 |
| **网络与附注** | 离线可用本地播放；联网用于匹配歌词、高清封面与检查更新 | 导出短片已内置 FFmpeg，无需额外安装 |

---

## 常用快捷键

| 快捷键 | 功能 |
| :--- | :--- |
| `Space` | 播放 / 暂停 |
| `←` / `→` | 上一首 / 下一首 |
| `I` | 进入 / 退出沉浸歌词模式 |
| `L` | 打开 / 关闭同步歌词与导出抽屉 |
| `R` | 重新同步后台歌曲与封面 |
| `F11` | 切换全屏 |
| `Ctrl + Shift + L` | 锁定 / 解锁桌面悬浮歌词鼠标穿透 |
| `Esc` | 关闭面板 / 退出沉浸模式（锁定时连按两次 `Esc` 解锁） |

---

## 仓库目录结构与开发构建

```text
Lumn/
├── README.md                 # 简体中文说明
├── README.zh-TW.md           # 繁體中文說明
├── README.en.md              # English Documentation
├── CHANGELOG.md              # 版本变更记录
├── package.json              # 主工程与 NSIS 安装包配置
├── releases/                 # 按版本号归档的发布说明
│   ├── v1.0.0/
│   ├── v1.0.1/
│   ├── v1.0.2/
│   └── v1.0.3/
├── assets/
│   ├── branding/             # Lumn 应用图标 (.png / .ico)
│   └── local-music/          # 本地音乐目录说明
├── desktop/                  # Electron 桌面外壳、托盘、进程守护与更新检测
├── server/                   # 本地 Node.js 服务（SMTC / 歌词 / 封面 / FFmpeg 导出）
├── scripts/                  # 启动脚本、SMTC 桥接、WASAPI 录音与图标生成脚本
├── web/                      # React 18 + Vite + Tailwind + Framer Motion 前端
└── docs/                     # 架构与阶段记录
```

### 从源码运行与打包

环境要求：Node.js 20+、Windows 10/11。

```bash
# 安装依赖
npm install
npm --prefix web install

# 启动本地开发预览（后端 3001 + 前端 5173）
npm run dev

# 构建 Windows NSIS 安装包（输出至 release/Lumn-Setup-1.0.2.exe）
npm run build:installer

# 构建便携版（输出至 release/Lumn-1.0.2-Portable.exe）
npm run build:portable
```

---

## 反馈

如遇问题或有功能建议，欢迎在 [GitHub Issues](https://github.com/PGOMP/Lumn/issues) 提交反馈。
