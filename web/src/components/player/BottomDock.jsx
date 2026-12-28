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

/**
 * Slimmed-down Floating Bottom Dock: keeps ONLY core daily view switches & playback tools.
 * Settings, platform hub, effect switching, troubleshooting resync, and fullscreen
 * now live cleanly in the top bar (zero clutter, zero duplicate buttons!).
 */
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
  return (
    <div className="glass-pill pointer-events-auto flex items-center gap-1.5 rounded-full px-2.5 py-1.5">
      {/* Core View Switcher: Minimal / Mirrored / Immersive */}
      <button
        type="button"
        onClick={() => onChangeView('minimal')}
        title="极简悬浮模式"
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
        title="镜像氛围模式"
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
        title="沉浸式音乐模式 / 虚拟屏保（快捷键 I）"
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
          viewMode === 'immersive'
            ? 'bg-white/20 text-white ring-1 ring-white/35'
            : 'text-white/65 hover:bg-white/10 hover:text-white'
        }`}
      >
        <MoonStar className="h-4 w-4" />
      </button>

      {/* Hairline divider */}
      <div className="mx-1 h-4 w-px bg-white/15" />

      {/* Daily playback & desktop controls */}
      <button
        type="button"
        onClick={onOpenLibrary}
        title="本地音乐库（模式 C）"
        className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-all hover:bg-white/10 hover:text-white active:scale-95"
      >
        <ListMusic className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onToggleQueue}
        title="播放队列与最近播放"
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
        title="展开/收起同步歌词抽屉"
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
        title={desktopLyricsOpen ? '关闭桌面悬浮纯歌词' : '桌面悬浮纯歌词'}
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
              ? '桌面歌词已锁定穿透 · 点此解锁拖动（Ctrl+Shift+L）'
              : '桌面歌词已解锁 · 点此锁定穿透（Ctrl+Shift+L）'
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
        title="缩小为桌面迷你悬浮条"
        className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-all hover:bg-white/10 hover:text-white active:scale-95"
      >
        <PictureInPicture2 className="h-4 w-4" />
      </button>
    </div>
  );
}
