import React from 'react';
import {
  Disc3,
  ListMusic,
  ListOrdered,
  Lock,
  MoonStar,
  PanelBottomOpen,
  PictureInPicture2,
  Subtitles,
  Unlock,
  Waves,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function BottomDock({
  viewMode,
  onChangeView,
  onOpenLibrary,
  onToggleQueue,
  onToggleLyrics,
  onToggleDesktopLyrics,
  onToggleDesktopLyricsLock,
  onEnterMini,
  queueOpen = false,
  desktopLyricsOpen = false,
  desktopLyricsLocked = false,
  lyricsOpen,
}) {
  const { tr } = useI18n();
  return (
    <div className="glass-pill pointer-events-auto flex items-center gap-1.5 rounded-full px-2.5 py-1.5">
      <button
        type="button"
        onClick={() => onChangeView('minimal')}
        title={tr('極簡懸浮模式', '极简悬浮模式', 'Minimal Mode')}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          viewMode === 'minimal'
            ? 'bg-white/20 text-white ring-1 ring-white/35'
            : 'text-white/65 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Disc3 className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => onChangeView('mirrored')}
        title={tr('展開背景模式', '镜像氛围模式', 'Expanded Backdrop Mode')}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          viewMode === 'mirrored'
            ? 'bg-white/20 text-white ring-1 ring-white/35'
            : 'text-white/65 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Waves className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => onChangeView('immersive')}
        title={tr('沉浸歌詞模式（快捷鍵 I）', '沉浸歌词模式（快捷键 I）', 'Fullscreen Lyrics Mode (I)')}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          viewMode === 'immersive'
            ? 'bg-white/20 text-white ring-1 ring-white/35'
            : 'text-white/65 hover:bg-white/10 hover:text-white'
        }`}
      >
        <MoonStar className="h-4 w-4" />
      </button>

      <div className="mx-1 h-4 w-px bg-white/15" />

      <button
        type="button"
        onClick={onOpenLibrary}
        title={tr('本機音樂庫（模式 C）', '本地音乐库（模式 C）', 'Local Library (Mode C)')}
        className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-all hover:bg-white/10 hover:text-white active:scale-95"
      >
        <ListMusic className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onToggleQueue}
        title={tr('播放佇列與最近播放', '播放队列与最近播放', 'Queue & Recently Played')}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          queueOpen
            ? 'bg-white/20 text-white ring-1 ring-white/35'
            : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        <ListOrdered className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onToggleLyrics}
        title={tr('展開/收起同步歌詞', '展开/收起同步歌词', 'Toggle Synced Lyrics')}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          lyricsOpen
            ? 'bg-white/20 text-white ring-1 ring-white/35'
            : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        <PanelBottomOpen className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onToggleDesktopLyrics}
        title={
          desktopLyricsOpen
            ? tr('關閉桌面懸浮歌詞', '关闭桌面悬浮纯歌词', 'Close Desktop Lyrics')
            : tr('桌面懸浮歌詞', '桌面悬浮纯歌词', 'Desktop Floating Lyrics')
        }
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          desktopLyricsOpen
            ? 'bg-indigo-500/35 text-white ring-1 ring-indigo-300/60'
            : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Subtitles className="h-4 w-4" />
      </button>

      {desktopLyricsOpen && (
        <button
          type="button"
          onClick={onToggleDesktopLyricsLock}
          title={
            desktopLyricsLocked
              ? tr(
                  '桌面歌詞已鎖定穿透 · 點此解鎖拖動（Ctrl+Shift+L）',
                  '桌面歌词已锁定穿透 · 点此解锁拖动（Ctrl+Shift+L）',
                  'Desktop lyrics locked · Click to unlock (Ctrl+Shift+L)'
                )
              : tr(
                  '桌面歌詞已解鎖 · 點此鎖定穿透（Ctrl+Shift+L）',
                  '桌面歌词已解锁 · 点此锁定穿透（Ctrl+Shift+L）',
                  'Desktop lyrics unlocked · Click to lock (Ctrl+Shift+L)'
                )
          }
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
            desktopLyricsLocked
              ? 'bg-amber-500/30 text-amber-200 ring-1 ring-amber-300/60'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          }`}
        >
          {desktopLyricsLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
        </button>
      )}

      <button
        type="button"
        onClick={onEnterMini}
        title={tr('縮小為桌面迷你懸浮條', '缩小为桌面迷你悬浮条', 'Switch to Mini Player')}
        className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-all hover:bg-white/10 hover:text-white active:scale-95"
      >
        <PictureInPicture2 className="h-4 w-4" />
      </button>
    </div>
  );
}
