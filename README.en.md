<p align="center">
  <img src="assets/branding/lumn-icon.png" width="104" height="104" alt="Lumn" />
</p>

<h1 align="center">Lumn</h1>

<p align="center">
  Desktop music player and synced lyric display for Windows<br/>
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-TW.md">繁體中文</a> &nbsp;·&nbsp; <strong>English</strong>
</p>

<p align="center">
  <a href="https://github.com/PGOMP/Lumn/releases/latest"><strong>Download Latest (v1.0.3)</strong></a>
  &nbsp;·&nbsp;
  <a href="#system-requirements">System Requirements</a>
  &nbsp;·&nbsp;
  <a href="#installation">Installation</a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

---

## Overview

**Lumn** is a Windows desktop music player and synced lyric display. Without requiring API keys, it detects what is currently playing in Spotify, YouTube Music, Apple Music, and other Windows media apps to display high-resolution album artwork and synchronized lyrics. It also supports playing local audio files (MP3 / FLAC / WAV / OGG / M4A / AAC) paired with `.lrc` lyrics.

---

## Release Directories

| Version | Date | Status | Highlights & Download |
| :--- | :--- | :--- | :--- |
| [**`releases/v1.0.3/`**](releases/v1.0.3/README.md) | 2026-12-28 | **Latest** | Built-in live UI switching for Traditional Chinese (default), Simplified Chinese, and English · [Download](https://github.com/PGOMP/Lumn/releases/tag/v1.0.3) |
| [**`releases/v1.0.2/`**](releases/v1.0.2/README.md) | 2026-12-28 | Previous | Standard folder-wrapped installer (`C:\Program Files\Lumn\`, auto-appends `\Lumn` on custom drives), trilingual docs · [View Release](https://github.com/PGOMP/Lumn/releases/tag/v1.0.2) |
| [**`releases/v1.0.1/`**](releases/v1.0.1/README.md) | 2026-12-28 | Previous | Built-in FFmpeg export (`MP4 H.264 + AAC 320k` / `MOV PCM 24-bit`) and Win32 WASAPI 32-bit float capture · [View Release](https://github.com/PGOMP/Lumn/releases/tag/v1.0.1) |
| [**`releases/v1.0.0/`**](releases/v1.0.0/README.md) | 2026-12-28 | Previous | Initial public release (Lumn rebrand, new icon, update checker) · [View Release](https://github.com/PGOMP/Lumn/releases/tag/v1.0.0) |

> Installers are hosted exclusively on [GitHub Releases](https://github.com/PGOMP/Lumn/releases). The repository stores source code and version notes only.

---

## Installation

1. **Download the installer**  
   Go to [Releases](https://github.com/PGOMP/Lumn/releases/latest) and download **`Lumn-Setup-1.0.3.exe`**.
2. **Launch the setup wizard**  
   Run the executable. If Windows SmartScreen appears, click **More info → Run anyway** (the installer is currently unsigned).
3. **Choose an installation drive and folder**
   - Default directory: **`C:\Program Files\Lumn\`**
   - If you select another drive or directory (for example `D:\` or `E:\Apps`), the installer **automatically creates a `Lumn` subfolder** (`D:\Lumn\`, `E:\Apps\Lumn\`).
4. **Finish and launch**  
   Desktop and Start Menu shortcuts are created automatically. Launch **Lumn** directly from the finish screen or shortcut.
5. **Updates**  
   Lumn checks GitHub Releases automatically on launch and shows an in-app prompt with release notes and a download link whenever a newer version is available. You can also click **Check for Updates** at the bottom of **Settings**.
6. **Uninstall**  
   Remove `Lumn` via Windows **Settings → Apps → Installed apps**. Your local preferences and exported videos are preserved by default.

**Installed folder layout:**

```text
C:\Program Files\Lumn\          # Or your chosen path, e.g. D:\Lumn\
├── Lumn.exe                    # Main executable
├── Uninstall Lumn.exe          # Uninstaller
├── resources\
│   └── app\                    # App bundle, local server, and bundled ffmpeg.exe
└── ...                         # Electron runtime files
```

User data and exported clips are kept separately in your user data directory so updates and uninstalls do not delete them:
- Exported clips: `exports\`
- Logs: `logs\lumn-app.log`

---

## Features

- **Flexible Audio Sources**
  - **System Media Sync**: Detects active sessions via Windows SMTC (Spotify, browsers, Apple Music, etc.) with playback controls, high-res artwork lookup, and multi-source lyric matching.
  - **Local Audio Player**: Drop audio files into `assets/local-music/` or import directly in the app with automatic `.lrc` loading, real-time spectrum, and queue management.
  - **Platform Hub**: Built-in shortcuts and extension slots for Spotify, YouTube Music, Apple Music, NetEase Cloud Music, QQ Music, and SoundCloud.
  - **Built-in Demo Track**: Preview all visual modes immediately without playing external music.
- **Lyric & Display Modes**
  - Minimal cover view, mirrored ambient backdrop, fullscreen synced lyrics, and pure black mode.
  - Multilingual line breaking (Chinese, English, Japanese, Korean, and mixed lines) with word-by-word scroll, perspective crawl, blur focus, and continuous-phase wave motion.
  - Optional 307-rule vector icon and Emoji inline decorations (configurable limit or off).
  - Optional dynamic lighting that scales background intensity, edge glow, and flashes smoothly with song loudness.
- **Desktop Window Modes**
  - Frameless, standard windowed, fullscreen (`F11`), and transparent rounded mini player.
  - Dedicated **desktop floating lyrics** window with click-through locking and global hotkey **`Ctrl + Shift + L`**.
- **Lyric Clip Export**
  - Select start and end lyric lines in the Lyrics drawer to record and export the visual stage.
  - Bundled FFmpeg outputs universally compatible **`.mp4` (H.264 High + AAC 320 kbps, 48 kHz stereo)** by default, with optional **`.mov` (H.264 High + uncompressed PCM 24-bit)** and `WebM VP9`.
  - Local tracks slice audio directly from the source file; external apps use Win32 WASAPI 32-bit float loopback capture to avoid browser voice filtering and low-end loss, with offline fades and linear loudness normalization.

---

## System Requirements

| Component | Minimum | Recommended |
| :--- | :--- | :--- |
| **OS** | Windows 10 64-bit (version 1903 or later) | Windows 10 / 11 64-bit (up to date) |
| **Processor** | Dual-core x64 CPU (Intel Core i3 / AMD equivalent) | Quad-core x64 CPU (Intel Core i5 / AMD Ryzen 5 or better) |
| **Memory** | 4 GB RAM | 8 GB RAM or more |
| **Graphics** | DirectX 11 / WebGL 2.0 compatible integrated GPU | Modern integrated or dedicated GPU (for 60 fps shaders and recording) |
| **Storage** | 500 MB available space | 2 GB+ available space (SSD recommended for exports and cache) |
| **Sound Card** | Windows WASAPI-compatible audio output | 48 kHz stereo audio output |
| **Additional Notes** | Local playback works offline; internet is used for lyrics, artwork, and update checks | FFmpeg is bundled with the installer; no extra setup required |

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `←` / `→` | Previous / Next track |
| `I` | Toggle fullscreen lyric mode |
| `L` | Toggle synced lyrics and export drawer |
| `R` | Resync active media session and artwork |
| `F11` | Toggle fullscreen window |
| `Ctrl + Shift + L` | Lock / Unlock desktop floating lyrics click-through |
| `Esc` | Close drawer / Exit lyric mode (press twice when locked) |

---

## Repository Structure & Development

```text
Lumn/
├── README.md                 # Simplified Chinese README
├── README.zh-TW.md           # Traditional Chinese README
├── README.en.md              # English README
├── CHANGELOG.md              # Release changelog
├── package.json              # Root manifest & NSIS installer config
├── releases/                 # Versioned release note directories
│   ├── v1.0.0/
│   ├── v1.0.1/
│   ├── v1.0.2/
│   └── v1.0.3/
├── assets/
│   ├── branding/             # Lumn application icons (.png / .ico)
│   └── local-music/          # Local audio folder guide
├── desktop/                  # Electron shell, tray, watchdog, and updater
├── server/                   # Local Node.js server (SMTC / lyrics / artwork / FFmpeg export)
├── scripts/                  # Launch scripts, SMTC bridge, WASAPI recorder, icon generator
├── web/                      # React 18 + Vite + Tailwind + Framer Motion frontend
└── docs/                     # Architecture and development logs
```

### Build From Source

Requires Node.js 20+ on Windows 10/11.

```bash
# Install dependencies
npm install
npm --prefix web install

# Run dev server (backend 3001 + frontend 5173)
npm run dev

# Build Windows NSIS installer (outputs release/Lumn-Setup-1.0.2.exe)
npm run build:installer

# Build portable executable (outputs release/Lumn-1.0.2-Portable.exe)
npm run build:portable
```

---

## Feedback

Report bugs or suggest improvements via [GitHub Issues](https://github.com/PGOMP/Lumn/issues).
