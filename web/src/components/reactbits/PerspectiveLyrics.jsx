import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { matchDecorationsForTokens } from '../../utils/lyricEmoji.js';
import { FILLED_ICON_NAMES, getLyricIconComponent } from '../../utils/lyricIconMap.js';
import { layoutLyric } from '../../utils/lyricLayout.js';
import WaveChars, { WaveIcon } from './WaveChars.jsx';
import { setWaveEngineConfig } from '../../utils/waveEngine.js';

function InlineCrawlIcon({ match, variant = 'icon', accentColor = '#6f8eff', active = false }) {
  if (!match) return null;
  if (variant === 'emoji') {
    return (
      <span
        className="mx-[0.16em] inline-block text-[0.78em] leading-none"
        style={{
          verticalAlign: '0.02em',
          opacity: active ? 1 : 0.65,
          filter: active ? 'drop-shadow(0 0 12px rgba(255,255,255,0.35))' : 'none',
        }}
      >
        {match.emoji}
      </span>
    );
  }
  const IconComp = getLyricIconComponent(match.icon);
  const filled = FILLED_ICON_NAMES.has(match.icon);
  return (
    <span
      className="mx-[0.16em] inline-flex items-center justify-center align-middle"
      style={{
        verticalAlign: '-0.08em',
        color: active ? accentColor : 'rgba(180, 194, 218, 0.65)',
        filter: active ? `drop-shadow(0 0 14px ${accentColor}99)` : 'none',
      }}
    >
      <IconComp className="h-[0.84em] w-[0.84em]" fill={filled ? 'currentColor' : 'none'} strokeWidth={2} />
    </span>
  );
}

const SLOT_STYLE = {
  [-2]: { y: '-3.1em', scale: 0.54, rotateX: 36, opacity: 0.14, blur: 3.2, zIndex: 1 },
  [-1]: { y: '-1.82em', scale: 0.76, rotateX: 20, opacity: 0.44, blur: 1.1, zIndex: 2 },
  [0]: { y: '0em', scale: 1.06, rotateX: 0, opacity: 1.0, blur: 0, zIndex: 5 },
  [1]: { y: '1.82em', scale: 0.76, rotateX: -20, opacity: 0.44, blur: 1.1, zIndex: 2 },
  [2]: { y: '3.1em', scale: 0.54, rotateX: -36, opacity: 0.14, blur: 3.2, zIndex: 1 },
};

function renderFormattedText(
  text,
  { breakMode, lyricStyle, emojiVariant, emojiMax, accentColor, isCurrent, waveEnabled, shakeIntensity, shakeSpeed, audioEnergy }
) {
  const layout = layoutLyric(text, breakMode);
  const decoMap = new Map();
  if (lyricStyle === 'emoji' && layout.tokens.length > 0) {
    const matches = matchDecorationsForTokens(layout.tokens, emojiMax);
    for (const m of matches) decoMap.set(m.tokenIndex, m);
  }
  const useWave = Boolean(isCurrent && waveEnabled);
  let cursor = 0;
  const charOffsets = new Map();
  for (const tok of layout.tokens) {
    charOffsets.set(tok.globalIndex, cursor);
    cursor += Array.from(tok.text || '').length + 1;
  }
  return layout.lines.map((lineTokens, li) => (
    <span key={`cr-${li}`} className="block max-w-full text-center">
      {lineTokens.map((tok, ti) => {
        const gIdx = tok.globalIndex;
        const charOffset = charOffsets.get(gIdx) ?? 0;
        const match = decoMap.get(gIdx);
        const showBefore =
          match && tok.type === 'word' && layout.totalTokens >= 2 && match.icon === 'User' && gIdx > 0;
        const isLast = ti === lineTokens.length - 1;
        const needsSpace = !isLast && (tok.gapToNext || tok.scriptSwitchAfter);
        return (
          <React.Fragment key={`${tok.text}-${gIdx}`}>
            {showBefore && (
              <WaveIcon
                charIndex={Math.max(0, charOffset - 1)}
                enabled={useWave}
                isEmoji={emojiVariant === 'emoji'}
              >
                <InlineCrawlIcon match={match} variant={emojiVariant} accentColor={accentColor} active={isCurrent} />
              </WaveIcon>
            )}
            <span className="inline-block whitespace-nowrap">
              <WaveChars
                text={tok.text}
                startIndex={charOffset}
                enabled={useWave}
                intensity={shakeIntensity}
                speed={shakeSpeed}
                audioEnergy={audioEnergy}
              />
            </span>
            {match && !showBefore && (
              <WaveIcon
                charIndex={charOffset + Array.from(tok.text).length}
                enabled={useWave}
                isEmoji={emojiVariant === 'emoji'}
              >
                <InlineCrawlIcon match={match} variant={emojiVariant} accentColor={accentColor} active={isCurrent} />
              </WaveIcon>
            )}
            {needsSpace && <span style={{ marginRight: tok.scriptSwitchAfter ? '0.06em' : undefined }}>{' '}</span>}
          </React.Fragment>
        );
      })}
    </span>
  ));
}

/**
 * Star Wars-inspired Perspective Crawl lyric mode:
 * Narrow top -> wide radiant bold center -> narrow bottom cylinder.
 * Each line glides smoothly upward slot-by-slot as the song progresses.
 */
export default function PerspectiveLyrics({
  lines = [],
  activeIndex = -1,
  fallbackTitle = 'Lumn',
  accentColor = '#6f8eff',
  lyricColor = '#eef3fc',
  lyricStyle = 'emoji',
  emojiVariant = 'icon',
  emojiMax = 2,
  breakMode = 'smart',
  scrollSpeed = 1.0,
  shakeEnabled = false,
  shakeMode = 'wave',
  shakeIntensity = 0.65,
  shakeSpeed = 1.0,
  audioEnergy = 0,
}) {
  const visibleItems = useMemo(() => {
    if (!Array.isArray(lines) || lines.length === 0 || activeIndex < 0) {
      return [{ key: `fallback-${fallbackTitle}`, text: fallbackTitle, rel: 0 }];
    }
    const items = [];
    for (let rel = -2; rel <= 2; rel++) {
      const idx = activeIndex + rel;
      if (idx >= 0 && idx < lines.length && lines[idx]?.text) {
        items.push({
          key: `${idx}-${lines[idx].timeMs}-${lines[idx].text}`,
          text: lines[idx].text,
          rel,
        });
      }
    }
    return items.length > 0 ? items : [{ key: `fallback-${fallbackTitle}`, text: fallbackTitle, rel: 0 }];
  }, [lines, activeIndex, fallbackTitle]);

  const safeScrollSpeed = Math.max(0.3, Math.min(3.0, scrollSpeed || 1.0));
  const moveDur = Number((0.62 / safeScrollSpeed).toFixed(2));

  const safeShakeSpeed = Math.max(0.3, Math.min(3.0, shakeSpeed || 1.0));
  const safeShakeIntensity = Math.max(0, Math.min(2.0, shakeIntensity ?? 0.65));
  const isWaveActive = Boolean(shakeEnabled && shakeMode === 'wave' && safeShakeIntensity > 0.005);
  React.useEffect(() => {
    setWaveEngineConfig({ enabled: isWaveActive, intensity: safeShakeIntensity, speed: safeShakeSpeed, audioEnergy });
  }, [isWaveActive, safeShakeIntensity, safeShakeSpeed, audioEnergy]);
  const floatAmpPx = Math.min(6.5, safeShakeIntensity * 2.6 + audioEnergy * 0.65 * safeShakeIntensity).toFixed(2);
  const beatAmpPx = Math.min(8.5, safeShakeIntensity * 4.4 + audioEnergy * 1.8 * safeShakeIntensity).toFixed(2);
  const glitchAmpPx = Math.min(8.0, safeShakeIntensity * 3.8 + audioEnergy * 1.2 * safeShakeIntensity).toFixed(2);
  const shakeVars = {
    '--shake-rot': `${(safeShakeIntensity * 0.4).toFixed(2)}deg`,
    '--shake-skew': `${(safeShakeIntensity * 2.1).toFixed(2)}deg`,
    '--shake-scale-delta': `${(safeShakeIntensity * 0.015).toFixed(4)}`,
    transition: '--shake-amp 260ms ease-out',
  };
  const shakeStyle =
    !shakeEnabled || shakeMode === 'wave' || safeShakeIntensity <= 0.005
      ? undefined
      : shakeMode === 'float'
        ? {
            ...shakeVars,
            '--shake-amp': `${floatAmpPx}px`,
            animationName: 'lyricFloatJitter',
            animationDuration: `${(2.9 / safeShakeSpeed).toFixed(2)}s`,
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
          }
        : shakeMode === 'beat'
          ? {
              ...shakeVars,
              '--shake-amp': `${beatAmpPx}px`,
              animationName: 'lyricBeatShake',
              animationDuration: `${(0.58 / safeShakeSpeed).toFixed(2)}s`,
              animationTimingFunction: 'ease-in-out',
              animationIterationCount: 'infinite',
            }
          : shakeMode === 'glitch'
            ? {
                ...shakeVars,
                '--shake-amp': `${glitchAmpPx}px`,
                animationName: 'lyricGlitchJitter',
                animationDuration: `${(2.1 / safeShakeSpeed).toFixed(2)}s`,
                animationTimingFunction: 'steps(2, end)',
                animationIterationCount: 'infinite',
              }
            : undefined;

  return (
    <div
      style={{
        perspective: '900px',
        perspectiveOrigin: '50% 50%',
      }}
      className="relative flex h-[7.2em] w-full items-center justify-center overflow-visible text-center"
    >
      <AnimatePresence initial={false}>
        {visibleItems.map((item) => {
          const slot = SLOT_STYLE[item.rel] || SLOT_STYLE[2];
          const isCurrent = item.rel === 0;
          return (
            <motion.div
              key={item.key}
              initial={{
                y: item.rel >= 0 ? '3.3em' : '-3.3em',
                scale: 0.48,
                rotateX: item.rel >= 0 ? -42 : 42,
                opacity: 0,
                filter: 'blur(5px)',
              }}
              animate={{
                y: slot.y,
                scale: slot.scale,
                rotateX: slot.rotateX,
                opacity: slot.opacity,
                filter: `blur(${slot.blur}px)`,
              }}
              exit={{
                y: '-3.4em',
                scale: 0.45,
                rotateX: 46,
                opacity: 0,
                filter: 'blur(6px)',
              }}
              transition={{ duration: moveDur, ease: [0.16, 1, 0.3, 1] }}
              style={{
                zIndex: slot.zIndex,
                transformStyle: 'preserve-3d',
              }}
              className="pointer-events-none absolute inset-x-0 flex w-full items-center justify-center px-3"
            >
              <p
                style={{
                  ...(isCurrent ? shakeStyle : undefined),
                  color: isCurrent ? lyricColor : 'rgba(196, 208, 230, 0.88)',
                  textShadow: isCurrent
                    ? `0 0 24px rgba(255,255,255,0.28), 0 0 52px ${accentColor}77`
                    : 'none',
                  fontSize: isCurrent ? '1em' : '0.82em',
                }}
                className="m-0 flex w-full flex-col items-center gap-[0.04em] text-center font-semibold leading-[1.18] tracking-[-0.03em] will-change-transform"
              >
                {renderFormattedText(item.text, {
                  breakMode,
                  lyricStyle: isCurrent ? lyricStyle : 'classic',
                  emojiVariant,
                  emojiMax,
                  accentColor,
                  isCurrent,
                  waveEnabled: isWaveActive,
                  shakeIntensity: safeShakeIntensity,
                  shakeSpeed: safeShakeSpeed,
                  audioEnergy,
                })}
              </p>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
