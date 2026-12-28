<p align="center">
  <img src="assets/branding/lumn-icon.png" width="104" height="104" alt="Lumn" />
</p>

<h1 align="center">Lumn</h1>

<p align="center">
  Windows 桌面音樂播放器與同步歌詞顯示工具<br/>
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <strong>繁體中文</strong> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/PGOMP/Lumn/releases/latest"><strong>下載最新版本 (v1.0.3)</strong></a>
  &nbsp;·&nbsp;
  <a href="#系統需求">系統需求</a>
  &nbsp;·&nbsp;
  <a href="#安裝指引">安裝指引</a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md">更新日誌</a>
</p>

---

## 簡介

**Lumn** 是一款適用於 Windows 的桌面音樂播放器與歌詞展示軟體。無需設定 API Key，可自動偵測 Spotify、YouTube Music、Apple Music、網易雲等目前播放的曲目，同步高清專輯封面與歌詞；亦支援匯入本機音訊（MP3 / FLAC / WAV / OGG / M4A / AAC）與 `.lrc` 歌詞檔案。

---

## 版本目錄

| 版本 | 發布日期 | 狀態 | 說明與下載 |
| :--- | :--- | :--- | :--- |
| [**`releases/v1.0.3/`**](releases/v1.0.3/README.md) | 2026-12-28 | **最新** | 應用程式支援繁體中文（預設）/ 简体中文 / English 三語即時切換 · [下載安裝檔](https://github.com/PGOMP/Lumn/releases/tag/v1.0.3) |
| [**`releases/v1.0.2/`**](releases/v1.0.2/README.md) | 2026-12-28 | 歷史 | 標準資料夾打包安裝（預設 `C:\Program Files\Lumn\`，自選磁碟自動建立 `Lumn` 資料夾）、三語說明文件 · [檢視版本](https://github.com/PGOMP/Lumn/releases/tag/v1.0.2) |
| [**`releases/v1.0.1/`**](releases/v1.0.1/README.md) | 2026-12-28 | 歷史 | 新增 FFmpeg 封裝匯出（MP4 H.264 + AAC 320k / MOV PCM 24-bit）與 Win32 WASAPI 32-bit 浮點原聲直錄 · [檢視版本](https://github.com/PGOMP/Lumn/releases/tag/v1.0.1) |
| [**`releases/v1.0.0/`**](releases/v1.0.0/README.md) | 2026-12-28 | 歷史 | 初始公開版本（Lumn 名稱、新圖示、版本更新檢查） · [檢視版本](https://github.com/PGOMP/Lumn/releases/tag/v1.0.0) |

> 安裝檔僅託管於 [GitHub Releases](https://github.com/PGOMP/Lumn/releases)，儲存庫內僅存放原始碼與版本說明文件。

---

## 安裝指引

1. **下載安裝檔**  
   前往 [Releases](https://github.com/PGOMP/Lumn/releases/latest) 下載 **`Lumn-Setup-1.0.3.exe`**。
2. **執行安裝精靈**  
   連點安裝檔。若 Windows SmartScreen 顯示提醒，請點選 **「更多資訊」→「仍要執行」**（本專案目前尚未購買商業程式碼簽章憑證）。
3. **選擇安裝磁碟機與路徑**
   - 預設路徑：**`C:\Program Files\Lumn\`**
   - 若選擇其他磁碟機或資料夾（例如 `D:\` 或 `E:\Apps`），安裝程式會**自動於其下建立 `Lumn` 資料夾**（如 `D:\Lumn\`、`E:\Apps\Lumn\`），保持目錄整齊。
4. **完成安裝並啟動**  
   精靈會自動建立**桌面**與**開始功能表**捷徑。勾選啟動即可開啟 **Lumn**。
5. **後續更新**  
   軟體啟動後會自動檢查 GitHub Releases；若有新版本，會彈出視窗顯示更新內容與下載連結。亦可隨時在 **設定（Settings）** 底部點擊 **「檢查更新」**。
6. **解除安裝**  
   前往 Windows **「設定 → 應用程式 → 已安裝的應用程式」** 移除 `Lumn` 即可，預設保留本機設定與匯出紀錄。

**安裝後的本機資料夾結構範例：**

```text
C:\Program Files\Lumn\          # 或使用者自選的 D:\Lumn\
├── Lumn.exe                    # 主程式
├── Uninstall Lumn.exe          # 解除安裝程式
├── resources\
│   └── app\                    # 應用程式資源、本機服務與內建 ffmpeg.exe
└── ...                         # Electron 執行環境
```

個人設定與匯出的短片獨立存放於使用者資料目錄（更新或解除安裝不會遺失）：
- 匯出短片：`exports\`
- 執行日誌：`logs\lumn-app.log`

---

## 主要功能

- **多音源支援**
  - **背景媒體同步**：透過 Windows SMTC 自動偵測 Spotify、瀏覽器（YouTube Music / Apple Music 等）與桌機播放器狀態，支援播放控制與高清封面自動抓取。
  - **本機音樂播放**：將音訊放入 `assets/local-music/` 或直接拖曳匯入，自動載入同名 `.lrc` 歌詞，並支援即時頻譜與播放佇列。
  - **主流平台入口**：預留 Spotify、YouTube Music、Apple Music、網易雲音樂、QQ 音樂與 SoundCloud 快捷入口與 API 擴充槽位。
  - **內建範例音軌**：未播放外部音樂時，可一鍵體驗介面與動態效果。
- **歌詞與視覺模式**
  - 提供極簡封面、鏡像背景、沉浸歌詞、純黑模式四種版面。
  - 多語言智慧斷句（中文、英文、日韓與混排），支援 `Verci` 逐詞滾動、透視滾動、模糊聚焦與連續相位海浪動畫。
  - 內建 307 組關鍵字對應的向量圖示與 Emoji 裝飾（可調整數量或關閉）。
  - 可選動態光效調節：依整曲音量變化平滑調整背景亮度、邊緣流光與閃光強度，亦可手動關閉。
- **桌面視窗形態**
  - 支援無邊框視窗、標準視窗、全螢幕（`F11`）與透明圓角迷你懸浮條。
  - 支援獨立**桌面懸浮歌詞**視窗，鎖定滑鼠穿透後不干擾其他工作，按 **`Ctrl + Shift + L`** 隨時解鎖或鎖定。
- **歌詞短片匯出**
  - 於「同步歌詞」抽屜中選取起訖歌詞句即可錄製畫面。
  - 內建 FFmpeg，預設輸出相容性高的 **`.mp4`（H.264 High + AAC 320 kbps, 48 kHz 立體聲）**，可選 **`.mov`（H.264 High + 無損 PCM 24-bit）** 或 `WebM VP9`。
  - 本機曲庫直接從原始音檔裁切；外部播放器改走 Windows WASAPI 32-bit 浮點直錄，避免瀏覽器降噪與低頻流失，支援淡入淡出與線性響度補償。

---

## 系統需求

| 項目 | 最低需求 | 建議需求 |
| :--- | :--- | :--- |
| **作業系統** | Windows 10 64-bit（版本 1903 或更新） | Windows 10 / 11 64-bit（最新更新） |
| **處理器** | 雙核心 x64 處理器（Intel Core i3 / AMD 同級） | 四核心 x64 處理器（Intel Core i5 / AMD Ryzen 5 或更新） |
| **記憶體** | 4 GB RAM | 8 GB RAM 或以上 |
| **顯示卡** | 支援 DirectX 11 / WebGL 2.0 的內顯 | 現代內顯或獨立顯示卡（流暢執行 60 fps 特效與錄製） |
| **儲存空間** | 需要 500 MB 可用空間 | 需要 2 GB 以上可用空間（建議 SSD，供匯出影片與快取使用） |
| **音效卡** | 相容 Windows WASAPI 的音訊輸出裝置 | 48 kHz 立體聲輸出裝置 |
| **附註** | 本機播放可離線使用；連網用於歌詞、高清封面與更新檢查 | 短片匯出已內建 FFmpeg，無需額外安裝 |

---

## 常用快捷鍵

| 快捷鍵 | 功能 |
| :--- | :--- |
| `Space` | 播放 / 暫停 |
| `←` / `→` | 上一首 / 下一首 |
| `I` | 進入 / 離開沉浸歌詞模式 |
| `L` | 開啟 / 關閉同步歌詞與匯出抽屜 |
| `R` | 重新同步背景歌曲與封面 |
| `F11` | 切換全螢幕 |
| `Ctrl + Shift + L` | 鎖定 / 解鎖桌面懸浮歌詞滑鼠穿透 |
| `Esc` | 關閉面板 / 離開沉浸模式（鎖定時連按兩次 `Esc` 解鎖） |

---

## 儲存庫目錄結構與開發建置

```text
Lumn/
├── README.md                 # 简体中文说明
├── README.zh-TW.md           # 繁體中文說明
├── README.en.md              # English Documentation
├── CHANGELOG.md              # 版本變更記錄
├── package.json              # 主專案與 NSIS 安裝檔設定
├── releases/                 # 依版本號歸檔的發布說明
│   ├── v1.0.0/
│   ├── v1.0.1/
│   ├── v1.0.2/
│   └── v1.0.3/
├── assets/
│   ├── branding/             # Lumn 應用程式圖示 (.png / .ico)
│   └── local-music/          # 本機音樂目錄說明
├── desktop/                  # Electron 桌面外殼、系統匣、異常守護與更新檢查
├── server/                   # 本機 Node.js 服務（SMTC / 歌詞 / 封面 / FFmpeg 匯出）
├── scripts/                  # 啟動腳本、SMTC 橋接、WASAPI 錄音與圖示產生腳本
├── web/                      # React 18 + Vite + Tailwind + Framer Motion 前端
└── docs/                     # 架構與各階段紀錄
```

### 從原始碼執行與打包

環境需求：Node.js 20+、Windows 10/11。

```bash
# 安裝相依套件
npm install
npm --prefix web install

# 啟動開發預覽（後端 3001 + 前端 5173）
npm run dev

# 建置 Windows NSIS 安裝檔（輸出至 release/Lumn-Setup-1.0.2.exe）
npm run build:installer

# 建置免安裝便攜版（輸出至 release/Lumn-1.0.2-Portable.exe）
npm run build:portable
```

---

## 問題回報

如有問題或建議，歡迎至 [GitHub Issues](https://github.com/PGOMP/Lumn/issues) 回報。
