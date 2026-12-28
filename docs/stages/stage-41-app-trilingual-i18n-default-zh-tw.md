# Stage 41 · 应用本体三语实时切换（默认繁體中文，v1.0.3）

## 1. 目标

为 **Lumn** 应用本体增加完整的三语国际化支持（**繁體中文 `zh-TW`（默认）** / **简体中文 `zh-CN`** / **English `en`**），支持运行中即时切换并自动持久化，同步覆盖 Electron 系统托盘菜单与桌面悬浮歌词窗口。

## 2. 核心架构与变更

- **新增 `web/src/i18n/I18nContext.jsx`**：导出 `LANGUAGES`、`DEFAULT_LANGUAGE = 'zh-TW'`、`normalizeLang`、`pickLang`、`getDateLocale`、`I18nProvider`、`useI18n()`。
- **默认语言与持久化**：`useSettings.js` 默认 `language: 'zh-TW'`（不覆盖老用户已保存的其他偏好）；`web/index.html` 默认 `<html lang="zh-Hant">`。
- **实时联动**：`App.jsx` 将主界面与 Mini Player 均包在 `I18nProvider` 内，切换时即时更新 `document.documentElement.lang`、`document.title`、桌面悬浮歌词 `language` 与 Electron IPC `pg:set-language`。
- **Electron 托盘与悬浮歌词 (`desktop/main.cjs` + `preload.cjs`)**：`appState.language` 默认 `'zh-TW'` 并持久化到 `window-state.json`，托盘菜单、提示文字与桌面歌词就绪横幅均随语言即时重建。
- **全量界面本地化**：覆盖 `BottomDock`、`ControlCluster`、`WindowChrome`、`ErrorBoundary`、`MinimalPlayerView`、`MirroredAmbientView`、`ImmersiveModeView`、`MiniPlayerView`、`DesktopLyricsOverlay`、`UpdateModal`、`PlatformHubModal`、`LocalLibraryDrawer`、`QueueDrawer`、`LyricsDrawer`、`QuickAppearancePanel`、`SettingsDrawer`、`App`、`useAppUpdater`、`useClipExporter` 与 `formatTime`（时钟日期与平台名按语言本地化）。
- **语言切换入口**：`設定 · 控制中心` 标题栏右上角 `繁 / 简 / EN` 胶囊，以及 `外觀速調` 面板顶部三选一按钮。
- **版本更新**：升级至 **`v1.0.3`**，同步更新 `package.json`、`web/package.json`、`CHANGELOG.md`、`releases/v1.0.3/README.md` 与三语 README。
