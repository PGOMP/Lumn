import React from 'react';
import { Lock, Maximize2, Pause, Play, SkipBack, SkipForward, Subtitles, Unlock, Volume1, Volume2 } from 'lucide-react';
import ElasticSlider from '../reactbits/ElasticSlider.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

/**
 * Refined frameless rounded floating Mini-Player capsule.
 * Defaults to 'none' (ZERO muddy outer black shadow halo over bright wallpapers!),
 * with optional 'rim' (album-tinted luminous glass edge) or 'soft' (diffused drop shadow)
 * and adjustable background translucency right from Settings → 桌面.
 */
export default function MiniPlayerView({
  track,
  isPlaying,
  positionMs = 0,
  durationMs = 0,
  lyrics,
  palette,
  lyricColor = '#eef3fc',
  shadowStyle = 'none', // 'none' | 'rim' | 'soft'
  opacity = 0.92,
  volume = 0.75,
  desktopLyricsOpen = false,
  desktopLyricsLocked = false,
  onChangeVolume,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleDesktopLyrics,
  onToggleDesktopLyricsLock,
  onRestore,
}) {
  const { tr } = useI18n();
  const pct = durationMs > 0 ? Math.max(0, Math.min(100, (positionMs / durationMs) * 100)) : 0;
  const accent = palette?.primary || '#5b7cff';
  const accent2 = palette?.secondary || '#8b5cf6';
  const bgAlpha = Math.max(0.45, Math.min(1, opacity ?? 0.92));

  const outerPadClass = shadowStyle === 'soft' ? 'p-3.5' : shadowStyle === 'rim' ? 'p-2' : 'p-1';
  const cardShadow =
    shadowStyle === 'soft'
      ? '0 8px 20px rgba(0,0,0,0.44), inset 0 1px 0 rgba(255,255,255,0.16)'
      : shadowStyle === 'rim'
        ? `0 0 0 1px ${accent}52, 0 0 14px -4px ${accent}72, inset 0 1px 0 rgba(255,255,255,0.22)`
        : 'inset 0 1px 0 rgba(255,255,255,0.2), inset 0 0 0 1px rgba(255,255,255,0.06)';

  return (
    <div className={`h-full w-full bg-transparent ${outerPadClass}`}>
      <div
        style={{
          WebkitAppRegion: 'drag',
          background: `linear-gradient(135deg, rgba(20, 24, 40, ${bgAlpha.toFixed(2)}) 0%, rgba(10, 13, 23, ${Math.min(1, bgAlpha + 0.02).toFixed(2)}) 58%, rgba(6, 8, 16, ${Math.min(1, bgAlpha + 0.03).toFixed(2)}) 100%)`,
          boxShadow: cardShadow,
          borderColor: shadowStyle === 'rim' ? `${accent}44` : 'rgba(255,255,255,0.14)',
        }}
        className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[26px] border px-4 py-3.5 text-white backdrop-blur-2xl"
      >
        {/* Soft dual-tone album-tinted ambient glow inside the rounded capsule */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full opacity-28 blur-3xl"
          style={{ background: accent }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 -left-10 h-32 w-32 rounded-full opacity-18 blur-3xl"
          style={{ background: accent2 }}
        />

        {/* Top row: artwork + meta + transport */}
        <div className="relative z-10 flex items-center gap-3">
          <button
            type="button"
            onClick={onRestore}
            style={{ WebkitAppRegion: 'no-drag' }}
            title={tr('點擊還原完整視窗', '点击还原完整窗口', 'Restore full window')}
            className="group relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[15px] ring-1 ring-white/20 transition duration-200 hover:scale-[1.04]"
          >
            <img src={track.artwork} alt={track.title} className="h-full w-full object-cover" />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
              <Maximize2 className="h-4 w-4 text-white" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold leading-tight tracking-[-0.01em] text-white">
              {track.title}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-white/58">{track.artist}</div>
            {lyrics?.currentLine?.text && (
              <div
                className="mt-1 truncate text-[10.5px] font-medium"
                style={{ color: lyricColor, opacity: 0.88 }}
              >
                {lyrics.currentLine.text}
              </div>
            )}
          </div>

          <div style={{ WebkitAppRegion: 'no-drag' }} className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onPrev}
              title={tr('上一首', '上一首', 'Previous')}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/68 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <SkipBack className="h-3.5 w-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              title={tr('播放 / 暫停', '播放 / 暂停', 'Play / Pause')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.15] text-white transition hover:bg-white/[0.24] active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              title={tr('下一首', '下一首', 'Next')}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/68 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <SkipForward className="h-3.5 w-3.5 fill-current" />
            </button>
          </div>
        </div>

        {/* Sleek album-tinted live progress rail */}
        <div className="relative z-10 my-2 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.11]">
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-linear"
            style={{
              width: `${pct}%`,
              background: `linear-gradient(90deg, ${accent}, ${accent2})`,
              boxShadow: `0 0 8px ${accent}aa`,
            }}
          />
        </div>

        {/* Bottom row: ElasticSlider + Desktop Lyrics + Lock/Unlock + Restore */}
        <div
          style={{ WebkitAppRegion: 'no-drag' }}
          className="relative z-10 flex items-center justify-between gap-2.5"
        >
          <div className="flex min-w-0 flex-1 items-center text-white/85">
            <ElasticSlider
              value={Math.round(volume * 100)}
              startingValue={0}
              maxValue={100}
              onChange={(val) => onChangeVolume?.(val / 100)}
              leftIcon={<Volume1 className="h-3.5 w-3.5" />}
              rightIcon={<Volume2 className="h-3.5 w-3.5" />}
              valuePosition="none"
              thickness={5}
              activeThickness={9}
              maxStretch={18}
              bounce={0.55}
              rangeColor={accent}
              trackColor="rgba(255,255,255,0.16)"
              className="w-full"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleDesktopLyrics}
              title={desktopLyricsOpen ? tr('關閉桌面懸浮歌詞', '关闭桌面悬浮纯歌词', 'Close Desktop Lyrics') : tr('開啟桌面懸浮歌詞', '开启桌面悬浮纯歌词', 'Desktop Lyrics')}
              className={`flex h-7 items-center gap-1 rounded-full border px-2.5 text-[10.5px] font-medium transition active:scale-95 ${
                desktopLyricsOpen
                  ? 'border-indigo-400/70 bg-indigo-500/30 text-white'
                  : 'border-white/15 bg-white/[0.06] text-white/75 hover:bg-white/14 hover:text-white'
              }`}
            >
              <Subtitles className="h-3 w-3" />
              <span>{tr('桌詞', '桌词', 'Lyrics')}</span>
            </button>

            {desktopLyricsOpen && (
              <button
                type="button"
                onClick={onToggleDesktopLyricsLock}
                title={
                  desktopLyricsLocked
                    ? tr('桌面歌詞已鎖定穿透 · 點此解鎖拖動（Ctrl+Shift+L）', '桌面歌词已锁定穿透 · 点此解锁拖动（快捷键 Ctrl+Shift+L）', 'Locked · Click to unlock (Ctrl+Shift+L)')
                    : tr('桌面歌詞已解鎖 · 點此鎖定穿透（Ctrl+Shift+L）', '桌面歌词已解锁 · 点此锁定穿透（快捷键 Ctrl+Shift+L）', 'Unlocked · Click to lock (Ctrl+Shift+L)')
                }
                className={`flex h-7 w-7 items-center justify-center rounded-full border transition active:scale-95 ${
                  desktopLyricsLocked
                    ? 'border-amber-300/70 bg-amber-500/25 text-amber-200 hover:bg-amber-500/35'
                    : 'border-white/15 bg-white/[0.08] text-white/80 hover:bg-white/18 hover:text-white'
                }`}
              >
                {desktopLyricsLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
              </button>
            )}

            <button
              type="button"
              onClick={onRestore}
              title={tr('展開還原主介面', '展开还原主界面', 'Restore window')}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/75 transition hover:bg-white/16 hover:text-white active:scale-95"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
