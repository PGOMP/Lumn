import React, { useEffect, useState } from 'react';
import { AppWindow, Maximize2, Minimize2, Minus, Pin, Square, X } from 'lucide-react';

/**
 * Custom whisper-minimal desktop window chrome for Electron mode.
 * - Renders ONLY inside the PG desktop app (window.pgDesktop).
 * - In 'frameless' (无缝窗口化) mode: adds a thin invisible drag strip along the top edge
 *   and sleek auto-dimming controls in the top-left corner (keeping top-right clean for '外观').
 * - Clicking the mode cycle button swaps smoothly between 无缝窗口化 / 窗口化 / 全屏化.
 */
export default function WindowChrome({ viewMode = 'minimal', locked = false }) {
  const api = typeof window !== 'undefined' ? window.pgDesktop : null;
  const [winState, setWinState] = useState({
    windowMode: 'frameless',
    isMaximized: false,
    isFullScreen: false,
    alwaysOnTop: false,
  });
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!api) return;
    api.getWindowState().then((s) => s && setWinState(s));
    const unsub = api.onWindowState((s) => s && setWinState(s));
    return () => unsub && unsub();
  }, [api]);

  if (!api || locked) return null;

  const isFrameless = winState.windowMode === 'frameless';
  const isFull = winState.windowMode === 'fullscreen';
  const isImmersive = viewMode === 'immersive';

  const cycleMode = () => {
    const next =
      winState.windowMode === 'frameless'
        ? 'windowed'
        : winState.windowMode === 'windowed'
          ? 'fullscreen'
          : 'frameless';
    api.setWindowMode(next);
  };

  return (
    <>
      {/* Subtle frameless top drag bar (never covers interactive buttons) */}
      {isFrameless && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-30 h-5"
          style={{ WebkitAppRegion: 'drag' }}
        />
      )}

      {/* Sleek whisper-minimal window capsule at top-left (only needed in frameless/fullscreen; hides cleanly in immersive until hover) */}
      {(isFrameless || isFull) && (
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{ WebkitAppRegion: 'no-drag' }}
          className={`fixed left-4 top-4 z-50 flex items-center gap-1 rounded-full border border-white/10 bg-black/35 px-1.5 py-1 backdrop-blur-md transition-all duration-300 ${
            isImmersive && !hovered ? 'opacity-0 hover:opacity-100' : hovered ? 'opacity-100' : 'opacity-45'
          }`}
        >
          <button
            type="button"
            onClick={() => api.close()}
            title="关闭 Lumn"
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/70 transition hover:bg-rose-500/80 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => api.minimize()}
            title="最小化"
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/70 transition hover:bg-white/15 hover:text-white"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => api.toggleMaximize()}
            title={winState.isMaximized ? '还原窗口' : '最大化'}
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/70 transition hover:bg-white/15 hover:text-white"
          >
            <Square className="h-2.5 w-2.5" />
          </button>

          <div className="mx-0.5 h-3.5 w-px bg-white/15" />

          <button
            type="button"
            onClick={cycleMode}
            title={`切换窗口模式（当前：${isFull ? '全屏化' : '无缝窗口化'}）`}
            className="flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-medium text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            {isFull ? <Minimize2 className="h-3 w-3" /> : <AppWindow className="h-3 w-3" />}
            <span>{isFull ? '全屏' : '无缝'}</span>
          </button>

          <button
            type="button"
            onClick={() => api.setWindowMode(isFull ? 'frameless' : 'fullscreen')}
            title="全屏切换 (F11)"
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/70 transition hover:bg-white/15 hover:text-white"
          >
            {isFull ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={() => api.toggleAlwaysOnTop()}
            title={winState.alwaysOnTop ? '取消置顶' : '窗口置顶'}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition ${
              winState.alwaysOnTop
                ? 'bg-indigo-500/50 text-white'
                : 'text-white/65 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Pin className="h-3 w-3" />
          </button>
        </div>
      )}
    </>
  );
}
