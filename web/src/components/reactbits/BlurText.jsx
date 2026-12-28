import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { matchDecorationsForTokens } from '../../utils/lyricEmoji.js';
import { FILLED_ICON_NAMES, getLyricIconComponent } from '../../utils/lyricIconMap.js';
import { layoutLyric } from '../../utils/lyricLayout.js';
import WaveChars, { WaveIcon } from './WaveChars.jsx';
import { setWaveEngineConfig } from '../../utils/waveEngine.js';

function InlineLyricBadge({ match, variant = 'icon', accentColor = '#3f5eff' }) {
  if (variant === 'emoji') {
    return (
      <motion.span
        initial={{ opacity: 0, scale: 0.45, rotate: -10, filter: 'blur(8px)' }}
        animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.46, delay: 0.1, type: 'spring', stiffness: 260, damping: 18 }}
        className="mx-[0.18em] inline-block text-[0.78em] leading-none drop-shadow-[0_0_16px_rgba(255,255,255,0.35)]"
        style={{ verticalAlign: '0.02em' }}
      >
        {match.emoji}
      </motion.span>
    );
  }

  const IconComp = getLyricIconComponent(match.icon);
  const filled = FILLED_ICON_NAMES.has(match.icon);
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.55, y: 6, filter: 'blur(8px)' }}
      animate={{ opacity: 0.96, scale: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.46, delay: 0.08, type: 'spring', stiffness: 250, damping: 19 }}
      className="mx-[0.18em] inline-flex items-center justify-center align-middle"
      style={{
        verticalAlign: '-0.08em',
        color: accentColor,
        filter: `drop-shadow(0 0 18px ${accentColor}aa)`,
      }}
    >
      <IconComp className="h-[0.86em] w-[0.86em]" fill={filled ? 'currentColor' : 'none'} strokeWidth={2} />
    </motion.span>
  );
}

/**
 * React Bits style BlurText powered by the multilingual semantic line-breaker.
 * Supports Chinese, English, mixed CJK+English, Japanese, Korean, European languages,
 * and trailing ad-libs without splitting words mid-letter or dropping spaces.
 */
export default function BlurText({
  text = '',
  className = '',
  blurAmount = 14,
  stepDelay = 0.022,
  yOffset = 14,
  glow = false,
  lyricStyle = 'classic',
  emojiVariant = 'icon',
  emojiMax = 2,
  breakMode = 'smart',
  accentColor = '#3f5eff',
  lyricColor = '#eef3fc',
  scrollSpeed = 1.0,
  shakeEnabled = true,
  shakeMode = 'wave',
  shakeIntensity = 0.65,
  shakeSpeed = 1.0,
  transitionStyle = 'impact',
  audioEnergy = 0,
}) {
  const layout = React.useMemo(() => layoutLyric(text, breakMode), [text, breakMode]);

  const charOffsets = React.useMemo(() => {
    const map = new Map();
    let cursor = 0;
    for (const tok of layout.tokens) {
      map.set(tok.globalIndex, cursor);
      cursor += Array.from(tok.text || '').length + 1;
    }
    return map;
  }, [layout.tokens]);

  const decoMap = React.useMemo(() => {
    const map = new Map();
    if (lyricStyle !== 'emoji' || layout.tokens.length === 0) return map;
    const matches = matchDecorationsForTokens(layout.tokens, emojiMax);
    for (const m of matches) {
      map.set(m.tokenIndex, m);
    }
    return map;
  }, [layout.tokens, lyricStyle, emojiMax]);

  const centerIdx = (layout.totalTokens - 1) / 2;
  const safeScrollSpeed = Math.max(0.3, Math.min(3.0, scrollSpeed || 1.0));
  const safeShakeSpeed = Math.max(0.3, Math.min(3.0, shakeSpeed || 1.0));

  const activeShakeMode = shakeEnabled ? shakeMode : 'off';
  const safeShakeIntensity = Math.max(0, Math.min(2.0, shakeIntensity ?? 0.65));
  const isWaveActive = activeShakeMode === 'wave' && safeShakeIntensity > 0.005;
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
  const shakeAnimStyle =
    safeShakeIntensity <= 0.005 || activeShakeMode === 'wave'
      ? undefined
      : activeShakeMode === 'float'
        ? {
            ...shakeVars,
            '--shake-amp': `${floatAmpPx}px`,
            animationName: 'lyricFloatJitter',
            animationDuration: `${(2.8 / safeShakeSpeed).toFixed(2)}s`,
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
          }
        : activeShakeMode === 'beat'
          ? {
              ...shakeVars,
              '--shake-amp': `${beatAmpPx}px`,
              animationName: 'lyricBeatShake',
              animationDuration: `${(0.58 / safeShakeSpeed).toFixed(2)}s`,
              animationTimingFunction: 'ease-in-out',
              animationIterationCount: 'infinite',
            }
          : activeShakeMode === 'glitch'
            ? {
                ...shakeVars,
                '--shake-amp': `${glitchAmpPx}px`,
                animationName: 'lyricGlitchJitter',
                animationDuration: `${(2.1 / safeShakeSpeed).toFixed(2)}s`,
                animationTimingFunction: 'steps(2, end)',
                animationIterationCount: 'infinite',
              }
            : undefined;

  const isImpact = transitionStyle === 'impact';
  const isGlitchCut = transitionStyle === 'glitch-cut';

  const makeTokenInitial = (gIdx) =>
    isImpact
      ? {
          opacity: 0,
          scale: 1.18,
          y: yOffset * 0.9,
          x: 0,
          rotate: ((gIdx % 3) - 1) * 1.4,
          filter: `blur(${Math.max(4, Math.round(blurAmount * 0.7))}px)`,
        }
      : isGlitchCut
        ? {
            opacity: 0,
            x: -18,
            y: 0,
            skewX: -12,
            filter: `blur(${Math.max(3, Math.round(blurAmount * 0.5))}px)`,
          }
        : {
            opacity: 0.12,
            filter: `blur(${blurAmount}px)`,
            y: yOffset,
            scale: 0.97,
          };

  const tokenAnimate = {
    opacity: 1,
    filter: 'blur(0px)',
    x: isImpact ? [0, -2.5, 2, -1, 0] : isGlitchCut ? [0, 5, -3, 1.5, 0] : 0,
    y: 0,
    scale: isImpact ? [1.14, 0.98, 1.03, 1] : 1,
    rotate: 0,
    skewX: 0,
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${text}|${lyricStyle}|${emojiVariant}|${emojiMax}|${breakMode}|${transitionStyle}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={
          isImpact
            ? { opacity: 0, scale: 0.92, y: -12, filter: `blur(${Math.round(blurAmount * 0.75)}px)` }
            : isGlitchCut
              ? { opacity: 0, x: 18, skewX: 10, filter: 'blur(6px)' }
              : { opacity: 0, filter: `blur(${Math.round(blurAmount * 0.7)}px)`, y: -yOffset * 0.4 }
        }
        transition={{ duration: (isGlitchCut ? 0.18 : 0.24) / safeScrollSpeed, ease: [0.22, 1, 0.36, 1] }}
        className={`flex max-w-[92vw] flex-col items-center justify-center text-center ${className}`}
      >
        <p
          style={{
            ...shakeAnimStyle,
            color: lyricColor,
            overflowWrap: 'normal',
            wordBreak: 'normal',
          }}
          className={`m-0 flex flex-col items-center gap-[0.08em] will-change-transform ${glow ? 'lyric-hero-glow' : ''}`}
        >
          {layout.lines.map((lineTokens, li) => (
            <span key={`bl-${li}`} className="block max-w-full text-center">
              {lineTokens.map((tok, ti) => {
                const gIdx = tok.globalIndex;
                const charOffset = charOffsets.get(gIdx) ?? 0;
                const match = decoMap.get(gIdx);
                const showBefore =
                  match &&
                  tok.type === 'word' &&
                  layout.totalTokens >= 2 &&
                  match.icon === 'User' &&
                  gIdx > 0;
                const isLast = ti === lineTokens.length - 1;
                const needsSpace = !isLast && (tok.gapToNext || tok.scriptSwitchAfter);
                return (
                  <React.Fragment key={`${tok.text}-${gIdx}`}>
                    {showBefore && (
                      <WaveIcon
                        charIndex={Math.max(0, charOffset - 1)}
                        enabled={isWaveActive}
                        isEmoji={emojiVariant === 'emoji'}
                      >
                        <InlineLyricBadge match={match} variant={emojiVariant} accentColor={accentColor} />
                      </WaveIcon>
                    )}
                    <motion.span
                      initial={makeTokenInitial(gIdx)}
                      animate={tokenAnimate}
                      transition={{
                        duration: (isImpact ? 0.48 : isGlitchCut ? 0.26 : 0.42) / safeScrollSpeed,
                        delay: Math.min(Math.abs(gIdx - centerIdx) * stepDelay, 0.16) / safeScrollSpeed,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="inline-block whitespace-nowrap will-change-[filter,transform,opacity]"
                    >
                      <WaveChars
                        text={tok.text}
                        startIndex={charOffset}
                        enabled={isWaveActive}
                        intensity={safeShakeIntensity}
                        speed={safeShakeSpeed}
                        audioEnergy={audioEnergy}
                      />
                    </motion.span>
                    {match && !showBefore && (
                      <WaveIcon
                        charIndex={charOffset + Array.from(tok.text).length}
                        enabled={isWaveActive}
                        isEmoji={emojiVariant === 'emoji'}
                      >
                        <InlineLyricBadge match={match} variant={emojiVariant} accentColor={accentColor} />
                      </WaveIcon>
                    )}
                    {needsSpace && (
                      <span style={{ marginRight: tok.scriptSwitchAfter ? '0.06em' : undefined }}>
                        {' '}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </span>
          ))}
        </p>

        {layout.adlib && (
          <motion.span
            initial={{ opacity: 0, y: 8, filter: 'blur(8px)' }}
            animate={{ opacity: 0.56, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.46 / safeScrollSpeed, delay: 0.14 / safeScrollSpeed, ease: [0.16, 1, 0.3, 1] }}
            className="mt-2.5 text-[0.42em] font-normal tracking-[0.02em] text-white/80"
          >
            {layout.adlib}
          </motion.span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
