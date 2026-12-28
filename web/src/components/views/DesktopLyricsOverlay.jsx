import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, X } from 'lucide-react';
import { matchDecorationsForTokens } from '../../utils/lyricEmoji.js';
import { FILLED_ICON_NAMES, getLyricIconComponent } from '../../utils/lyricIconMap.js';
import { layoutLyric } from '../../utils/lyricLayout.js';
import DesktopLyricsCanvas from './DesktopLyricsCanvas.jsx';
import { pickLang } from '../../i18n/I18nContext.jsx';

/**
 * Transparent always-on-top Desktop Lyrics-Only overlay window (route: #desktop-lyrics).
 * Syncs global lyric font color & style live, keeps ZERO clickable clutter when locked,
 * and layers optional photorealistic silk ocean waves + luxury hairline mirror spectrum.
 */
export default function DesktopLyricsOverlay() {
  const api = typeof window !== 'undefined' ? window.pgDesktop : null;
  const audioRef = useRef({ bins: null, energy: 0, beatPulse: 0, isPlaying: false });
  const [payload, setPayload] = useState({
    text: '',
    nextText: '',
    language: 'zh-TW',
    accentColor: '#6f8eff',
    secondaryColor: '#8b5cf6',
    fontColor: '#eef3fc',
    fontScale: 1.0,
    opacity: 0.98,
    showNext: true,
    shadowStyle: 'crisp',
    effectMode: 'both',
    effectIntensity: 0.85,
    lyricStyle: 'emoji',
    emojiVariant: 'icon',
    emojiMax: 2,
    breakMode: 'smart',
    locked: false,
  });

  // Ensure transparent canvas inside this dedicated overlay window
  useEffect(() => {
    document.documentElement.setAttribute('data-transparent', 'true');
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    const root = document.getElementById('root');
    if (root) root.style.background = 'transparent';
  }, []);

  useEffect(() => {
    if (!api?.onDesktopLyricsUpdate) return;
    api.getDesktopLyricsState?.().then((s) => s && setPayload((p) => ({ ...p, ...s })));
    const unsub = api.onDesktopLyricsUpdate((data) => {
      if (data) setPayload((p) => ({ ...p, ...data }));
    });
    const unsubAudio = api.onDesktopLyricsAudio?.((frame) => {
      if (frame) audioRef.current = frame;
    });
    return () => {
      unsub && unsub();
      unsubAudio && unsubAudio();
    };
  }, [api]);

  const lang = payload.language || 'zh-TW';
  const tr = (tw, cn, en) => pickLang(lang, tw, cn, en);
  const isReadyBanner =
    !payload.text ||
    payload.text === 'Lumn · 桌面懸浮歌詞已就緒' ||
    payload.text === 'Lumn · 桌面悬浮歌词已就绪' ||
    payload.text === 'Lumn · Desktop Lyrics Ready';
  const displayText = isReadyBanner
    ? tr('Lumn · 桌面懸浮歌詞已就緒', 'Lumn · 桌面悬浮歌词已就绪', 'Lumn · Desktop Lyrics Ready')
    : payload.text;
  const layout = layoutLyric(displayText || '', payload.breakMode || 'smart');
  const decoMap = new Map();
  if (!isReadyBanner && payload.lyricStyle === 'emoji' && layout.tokens.length > 0) {
    for (const m of matchDecorationsForTokens(layout.tokens, payload.emojiMax ?? 2)) {
      decoMap.set(m.tokenIndex, m);
    }
  }

  const fontScale = Math.max(0.7, Math.min(1.6, payload.fontScale ?? 1.0));
  const opacity = Math.max(0.45, Math.min(1.0, payload.opacity ?? 0.98));
  const fontColor = payload.fontColor || '#eef3fc';
  const shadowCss =
    payload.shadowStyle === 'none'
      ? 'none'
      : payload.shadowStyle === 'glow'
        ? `0 0 18px ${payload.accentColor}cc, 0 0 38px ${payload.accentColor}66`
        : `0 1px 4px rgba(0,0,0,0.82), 0 0 18px ${payload.accentColor}77`;

  const hasBottomFx = (payload.effectMode || 'both') !== 'none';

  return (
    <div
      style={{ WebkitAppRegion: payload.locked ? 'no-drag' : 'drag' }}
      className={`group relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden px-5 select-none ${
        payload.locked
          ? 'bg-transparent'
          : 'rounded-2xl border border-white/15 bg-black/28 backdrop-blur-sm'
      }`}
    >
      {/* Photorealistic ocean horizon waves + luxury studio mirror spectrum */}
      <div className="pointer-events-none absolute inset-0" style={{ opacity }}>
        <DesktopLyricsCanvas
          mode={payload.effectMode || 'both'}
          intensity={payload.effectIntensity ?? 0.85}
          accentColor={payload.accentColor || '#6f8eff'}
          secondaryColor={payload.secondaryColor || '#8b5cf6'}
          fontColor={fontColor}
          audioRef={audioRef}
        />
      </div>

      {/* Subtle unlock/drag controls shown ONLY while unlocked (clearly legible on bright walls too!) */}
      {!payload.locked && (
        <div
          style={{ WebkitAppRegion: 'no-drag' }}
          className="absolute inset-x-3 top-2 z-20 flex items-center justify-between gap-2 opacity-90 transition group-hover:opacity-100"
        >
          <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white/85">
            {tr(
              '拖動調整位置 · Ctrl+Shift+L 隨時解鎖/鎖定',
              '拖动调整位置 · Ctrl+Shift+L 随时解锁/锁定',
              'Drag to move · Ctrl+Shift+L to lock/unlock'
            )}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => api?.setDesktopLyricsLocked?.(true)}
              title={tr('鎖定位置並開啟滑鼠穿透（Ctrl+Shift+L）', '锁定位置并开启鼠标穿透（Ctrl+Shift+L 或在迷你条/底栏解锁）', 'Lock & enable click-through (Ctrl+Shift+L)')}
              className="flex h-6 items-center gap-1 rounded-full bg-indigo-500/80 px-2.5 text-[10px] font-medium text-white hover:bg-indigo-400"
            >
              <Lock className="h-2.5 w-2.5" />
              <span>{tr('鎖定穿透', '锁定穿透', 'Lock')}</span>
            </button>
            <button
              type="button"
              onClick={() => api?.toggleDesktopLyrics?.(false)}
              title={tr('關閉桌面歌詞', '关闭桌面歌词', 'Close Desktop Lyrics')}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white/90 hover:bg-rose-500/85 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={displayText}
          initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
          animate={{ opacity, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className={`relative z-10 flex flex-col items-center text-center ${hasBottomFx ? '-translate-y-4' : ''}`}
        >
          <p
            style={{
              fontSize: `calc(clamp(1.6rem, 4.4vw, 2.45rem) * ${fontScale.toFixed(2)})`,
              color: fontColor,
              textShadow: shadowCss,
            }}
            className="m-0 flex flex-col items-center gap-0.5 font-semibold leading-[1.18] tracking-[-0.025em]"
          >
            {layout.lines.map((lineTokens, li) => (
              <span key={`dl-${li}`} className="block max-w-full text-center">
                {lineTokens.map((tok, ti) => {
                  const gIdx = tok.globalIndex;
                  const match = decoMap.get(gIdx);
                  const isLast = ti === lineTokens.length - 1;
                  const needsSpace = !isLast && (tok.gapToNext || tok.scriptSwitchAfter);
                  return (
                    <React.Fragment key={`${tok.text}-${gIdx}`}>
                      <span className="inline-block whitespace-nowrap">{tok.text}</span>
                      {match && (
                        payload.emojiVariant === 'emoji' ? (
                          <span className="mx-[0.14em] inline-block text-[0.76em]">{match.emoji}</span>
                        ) : (
                          (() => {
                            const IconComp = getLyricIconComponent(match.icon);
                            const filled = FILLED_ICON_NAMES.has(match.icon);
                            return (
                              <span
                                className="mx-[0.14em] inline-flex items-center align-middle"
                                style={{ color: payload.accentColor, verticalAlign: '-0.08em' }}
                              >
                                <IconComp className="h-[0.82em] w-[0.82em]" fill={filled ? 'currentColor' : 'none'} />
                              </span>
                            );
                          })()
                        )
                      )}
                      {needsSpace && ' '}
                    </React.Fragment>
                  );
                })}
              </span>
            ))}
          </p>

          {payload.showNext !== false && payload.nextText && (
            <p
              style={{
                textShadow: payload.shadowStyle === 'none' ? 'none' : '0 1px 6px rgba(0,0,0,0.85)',
                color: fontColor,
                opacity: 0.56,
              }}
              className="mt-1 max-w-[92vw] truncate text-xs font-medium tracking-wide"
            >
              {payload.nextText}
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
