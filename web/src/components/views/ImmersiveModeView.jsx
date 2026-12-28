import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Minimize2, Pause, Play, RefreshCw, SkipBack, SkipForward, SlidersHorizontal, X } from 'lucide-react';
import BlurText from '../reactbits/BlurText.jsx';
import VerciLyrics from '../reactbits/VerciLyrics.jsx';
import PerspectiveLyrics from '../reactbits/PerspectiveLyrics.jsx';
import { formatClock } from '../../utils/formatTime.js';
import { getLyricFontSizeCss, layoutLyric } from '../../utils/lyricLayout.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

function renderPreviewLines(text = '', breakMode = 'smart') {
  const layout = layoutLyric(text, breakMode);
  return (
    <>
      {layout.lines.map((lineTokens, li) => (
        <span key={`nl-${li}`} className="block">
          {lineTokens
            .map((t, i) => t.text + (i < lineTokens.length - 1 ? (t.gapToNext || t.scriptSwitchAfter ? ' ' : '') : ''))
            .join('')}
        </span>
      ))}
    </>
  );
}

/**
 * View 3: 沉浸式音乐模式 / 虚拟屏保 (refined OLED pure black aesthetic).
 * Zero permanent bottom text clutter — controls wake smoothly ONLY on mouse movement.
 */
export default function ImmersiveModeView({
  track,
  isPlaying,
  positionMs = 0,
  lyrics,
  palette,
  lyricColor = '#eef3fc',
  settings,
  audioEnergy,
  onTogglePlay,
  onPrev,
  onNext,
  onExit,
  onResync,
  onOpenQuickPanel,
  isResyncing = false,
  onToggleFullscreen,
  isFullscreen,
  isLocked = false,
  onLock,
  onSkipLockTipChange,
}) {
  const { lang, tr } = useI18n();
  const [now, setNow] = useState(() => new Date());
  const [showHud, setShowHud] = useState(false);
  const [lockModalOpen, setLockModalOpen] = useState(false);
  const [dontRemind, setDontRemind] = useState(false);
  const hideTimerRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Immediately hide HUD & any open confirmation modal once locked
  useEffect(() => {
    if (isLocked) {
      clearTimeout(hideTimerRef.current);
      setShowHud(false);
      setLockModalOpen(false);
    }
  }, [isLocked]);

  useEffect(() => {
    const wakeHud = () => {
      if (isLocked || lockModalOpen) return;
      setShowHud(true);
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => setShowHud(false), 2400);
    };
    window.addEventListener('pointermove', wakeHud, { passive: true });
    return () => {
      clearTimeout(hideTimerRef.current);
      window.removeEventListener('pointermove', wakeHud);
    };
  }, [isLocked, lockModalOpen]);

  // Allow Esc inside the confirmation modal to cancel cleanly
  useEffect(() => {
    if (!lockModalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLockModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [lockModalOpen]);

  const handleLockClick = () => {
    if (settings.skipImmersiveLockTip) {
      onLock?.();
      return;
    }
    setDontRemind(false);
    setShowHud(false);
    setLockModalOpen(true);
  };

  const handleConfirmLock = () => {
    if (dontRemind) {
      onSkipLockTipChange?.(true);
    }
    setLockModalOpen(false);
    onLock?.();
  };

  const clock = formatClock(now, lang);
  const displayTime = settings.clockFormat === '24h' ? clock.time24 : clock.time12;

  const activeText = lyrics.currentLine?.text || track.title || 'Lumn';
  const isLyricText = Boolean(lyrics.currentLine?.text);
  const fontScale = settings.lyricFontScale || 1;
  const breakMode = settings.lyricBreakMode || 'smart';
  const activeLayout = useMemo(() => layoutLyric(activeText, breakMode), [activeText, breakMode]);
  const lyricFontExpr = getLyricFontSizeCss(
    activeLayout.maxLineUnits,
    activeLayout.lines.length,
    fontScale
  );
  const glowSpread = Math.round(64 + audioEnergy * 54);
  const darkness = Math.max(0, Math.min(0.95, settings.darknessLevel ?? 0.55));
  const isObsidian = settings.backgroundEffect === 'obsidian';
  const hasBgEffect = (settings.backgroundEffect || 'aurora') !== 'none' && !isObsidian;

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-8 py-12 ${
        isObsidian ? 'bg-black' : 'bg-transparent'
      } ${isLocked ? 'cursor-none' : ''}`}
    >
      {/* Independent OLED darkness veil (pure pitch-black void in Obsidian mode!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] transition-opacity duration-500"
        style={{
          background: isObsidian
            ? '#000000'
            : 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,2,0.22) 0%, rgba(0,0,2,0.72) 72%, rgba(0,0,2,0.88) 100%)',
          opacity: isObsidian ? 1 : hasBgEffect ? darkness * 0.45 : darkness,
        }}
      />

      {/* Optional brief radial light burst behind lyric on every line change */}
      {settings.lyricFlashOnChange !== false && isLyricText && (
        <div
          key={`flash-${activeText}`}
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-1/2 z-[2] h-[44vh] w-[62vw] rounded-full"
          style={{
            background: `radial-gradient(ellipse, ${palette.primary}55 0%, ${palette.secondary}22 42%, transparent 72%)`,
            filter: 'blur(42px)',
            animation: 'lyricChangeFlash 680ms ease-out forwards',
          }}
        />
      )}

      {/* Delicate ambient backlight behind the lyrics (shifts cleanly with album palette) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700"
        style={{
          width: 'clamp(360px, 64vw, 820px)',
          height: 'clamp(160px, 26vh, 300px)',
          background: `radial-gradient(ellipse, ${palette.primary}${isPlaying ? '2c' : '18'} 0%, ${palette.secondary}12 46%, transparent 74%)`,
          filter: `blur(${glowSpread}px)`,
        }}
      />

      {/* Top Date & Frosted Clock */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 flex flex-col items-center text-center"
      >
        <span
          className="text-base font-medium tracking-[0.04em] sm:text-lg"
          style={{ color: 'rgba(212, 207, 196, 0.72)' }}
        >
          {clock.dateLabel}
        </span>
        <div
          className="mt-1 select-none font-semibold leading-none tracking-[-0.045em] tabular-nums"
          style={{
            color: 'rgba(214, 208, 198, 0.86)',
            fontSize: 'clamp(3.8rem, 9.6vw, 7.0rem)',
            textShadow: '0 8px 36px rgba(0,0,0,0.75)',
          }}
        >
          {displayTime}
        </div>
      </motion.div>

      {/* Centerpiece Editorial Lyric Typography */}
      <div className="relative z-20 flex w-full max-w-[94vw] flex-col items-center justify-center px-4 text-center">
        {(settings.lyricScrollMode || 'verci') === 'crawl' ? (
          <div style={{ fontSize: lyricFontExpr }} className="w-full">
            <PerspectiveLyrics
              lines={lyrics.lines || []}
              activeIndex={lyrics.activeIndex ?? -1}
              fallbackTitle={track.title || 'Lumn'}
              accentColor={palette.primary}
              lyricColor={lyricColor}
              lyricStyle={settings.immersiveLyricStyle || 'emoji'}
              emojiVariant={settings.lyricEmojiVariant || 'icon'}
              emojiMax={settings.lyricEmojiMax ?? 2}
              breakMode={breakMode}
              scrollSpeed={settings.verciScrollSpeed ?? 1.0}
              shakeEnabled={settings.lyricShakeEnabled !== false}
              shakeMode={settings.lyricShakeMode || 'wave'}
              shakeIntensity={settings.lyricShakeIntensity ?? 0.65}
              shakeSpeed={settings.lyricShakeSpeed ?? 1.0}
              audioEnergy={audioEnergy}
            />
          </div>
        ) : (settings.lyricScrollMode || 'verci') === 'verci' ? (
          <div
            style={{
              fontSize: lyricFontExpr,
            }}
            className="w-full"
          >
            <VerciLyrics
              prevLine={lyrics.prevLine}
              currentLine={lyrics.currentLine}
              nextLine={lyrics.nextLine}
              positionMs={positionMs}
              offsetMs={settings.lyricOffsetMs || 0}
              fallbackTitle={track.title || 'Lumn'}
              accentColor={palette.primary}
              lyricColor={lyricColor}
              lyricStyle={settings.immersiveLyricStyle || 'emoji'}
              emojiVariant={settings.lyricEmojiVariant || 'icon'}
              emojiMax={settings.lyricEmojiMax ?? 2}
              breakMode={breakMode}
              lowercase={settings.verciLowercase !== false}
              showPrevTrail={settings.verciShowPrevTrail !== false}
              trailStyle={settings.verciTrailStyle || 'mist-wave'}
              revealRatio={settings.verciRevealRatio ?? 0.85}
              scrollSpeed={settings.verciScrollSpeed ?? 1.0}
              shakeEnabled={settings.lyricShakeEnabled !== false}
              shakeMode={settings.lyricShakeMode || 'wave'}
              shakeIntensity={settings.lyricShakeIntensity ?? 0.65}
              shakeSpeed={settings.lyricShakeSpeed ?? 1.0}
              audioEnergy={audioEnergy}
            />
          </div>
        ) : (
          <>
            <div
              style={{
                fontSize: lyricFontExpr,
              }}
              className="font-semibold leading-[1.24] tracking-[-0.03em] text-white/95"
            >
              <BlurText
                text={activeText}
                blurAmount={settings.lyricBlurAmount ?? 14}
                stepDelay={0.022}
                yOffset={14}
                glow
                lyricStyle={settings.immersiveLyricStyle || 'emoji'}
                emojiVariant={settings.lyricEmojiVariant || 'icon'}
                emojiMax={settings.lyricEmojiMax ?? 2}
                breakMode={breakMode}
                accentColor={palette.primary}
                lyricColor={lyricColor}
                scrollSpeed={settings.verciScrollSpeed ?? 1.0}
                shakeEnabled={settings.lyricShakeEnabled !== false}
                shakeMode={settings.lyricShakeMode || 'wave'}
                shakeIntensity={settings.lyricShakeIntensity ?? 0.65}
                shakeSpeed={settings.lyricShakeSpeed ?? 1.0}
                transitionStyle={settings.lyricTransitionStyle || 'impact'}
                audioEnergy={audioEnergy}
              />
            </div>

            {/* Soft upcoming line preview */}
            {settings.showNextLyricInImmersive && lyrics.nextLine?.text && (
              <motion.p
                key={`${lyrics.nextLine.text}-${breakMode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 0.34, y: 0 }}
                transition={{ duration: 0.55 }}
                className="mt-6 max-w-3xl text-center text-sm font-normal leading-[1.45] tracking-[-0.01em] text-white/75 sm:text-lg"
              >
                {renderPreviewLines(lyrics.nextLine.text, breakMode)}
              </motion.p>
            )}
          </>
        )}

        {!isLyricText && (
          <p className="mt-4 text-sm font-normal tracking-[0.12em] text-white/42">
            {track.artist}
            {lyrics.loading ? tr(' · 正在配對同步歌詞…', ' · 正在匹配同步歌词…', ' · Matching synced lyrics…') : ''}
          </p>
        )}
      </div>

      {/* Pure silence at bottom unless mouse moves — zero ugly permanent text hint */}
      <div className="relative z-20 flex h-12 items-center justify-center">
        <AnimatePresence>
          {showHud && (
            <motion.div
              key="hud"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.24 }}
              className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5"
            >
              <button
                type="button"
                onClick={onPrev}
                title={tr('上一首', '上一首', 'Previous')}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="h-3.5 w-3.5 fill-current" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                title={tr('播放 / 暫停 (Space)', '播放 / 暂停 (Space)', 'Play / Pause (Space)')}
                className="flex h-8 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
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
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5 fill-current" />
              </button>
              <div className="mx-1 h-4 w-px bg-white/15" />
              <span className="max-w-[140px] truncate text-[11px] font-medium text-white/60">
                {track.title}
              </span>
              <button
                type="button"
                onClick={onOpenQuickPanel}
                title={tr('外觀與背景特效速調', '外观与背景特效速调', 'Appearance & Effects')}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onResync}
                disabled={isResyncing}
                title={tr('重新同步（解鎖卡歌、重新整理封面與歌詞 · R）', '重新同步（解锁卡歌、刷新封面与歌词 · R）', 'Resync track & artwork (R)')}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white disabled:opacity-55"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isResyncing ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onToggleFullscreen}
                title={isFullscreen ? tr('退出全螢幕', '退出全屏', 'Exit Fullscreen') : tr('全螢幕', '全屏', 'Fullscreen')}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleLockClick}
                title={tr('鎖定純淨畫面（移動滑鼠不再彈出控制列）', '锁定纯净画面（鼠标移动不再弹出界面）', 'Lock clean screen')}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onExit}
                title={tr('退出沉浸歌詞模式 (Esc)', '退出沉浸式音乐模式 (Esc)', 'Exit Fullscreen Lyrics (Esc)')}
                className="flex h-8 items-center gap-1 rounded-full bg-white/12 px-2.5 text-[11px] font-medium text-white/90 transition hover:bg-white/22"
              >
                <X className="h-3.5 w-3.5" />
                <span>{tr('退出', '退出', 'Exit')}</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Pre-lock double-Esc confirmation dialog (skipped when "下次不再提醒" is checked) */}
      <AnimatePresence>
        {lockModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLockModalOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="glass-panel relative z-10 w-full max-w-[340px] rounded-3xl p-6 text-center"
            >
              <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-400/35 bg-indigo-500/20 text-indigo-200">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-white">
                {tr('鎖定純淨畫面？', '锁定沉浸纯净画面？', 'Lock Clean Screen?')}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/65">
                {tr(
                  '鎖定後無論移動滑鼠或點擊螢幕，控制列都不會再彈出。',
                  '锁定后无论怎么移动鼠标或点击屏幕，控制栏都不会再弹出。',
                  'Controls stay hidden even when moving or clicking the mouse.'
                )}
                <br />
                <span className="font-semibold text-white/92">
                  {tr('連續按兩下 Esc', '连续按两下 Esc', 'Press Esc twice')}
                </span>{' '}
                {tr('即可解鎖並恢復介面。', '即可解锁并恢复界面。', 'to unlock controls.')}
              </p>

              <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 text-[11px] text-white/65 transition hover:text-white/90">
                <input
                  type="checkbox"
                  checked={dontRemind}
                  onChange={(e) => setDontRemind(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-white/25 accent-indigo-500"
                />
                <span>{tr('下次不再提醒', '下次不再提醒', "Don't show again")}</span>
              </label>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLockModalOpen(false)}
                  className="rounded-full border border-white/15 bg-white/[0.05] py-2 text-xs font-medium text-white/75 transition hover:bg-white/12 hover:text-white"
                >
                  {tr('取消', '取消', 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLock}
                  className="rounded-full bg-indigo-500 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
                >
                  {tr('確認鎖定', '确认锁定', 'Lock')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
