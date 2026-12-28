import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { matchDecorationsForTokens } from '../../utils/lyricEmoji.js';
import { FILLED_ICON_NAMES, getLyricIconComponent } from '../../utils/lyricIconMap.js';
import { layoutLyric } from '../../utils/lyricLayout.js';
import WaveChars, { WaveIcon } from './WaveChars.jsx';
import { setWaveEngineConfig } from '../../utils/waveEngine.js';

function InlineVerciIcon({ match, variant = 'icon', accentColor = '#7e9cff', active = false }) {
  if (!match) return null;
  if (variant === 'emoji') {
    return (
      <span
        className="mx-[0.18em] inline-block text-[0.78em] leading-none transition-all duration-300"
        style={{
          verticalAlign: '0.02em',
          opacity: active ? 1 : 0.74,
          filter: active ? 'drop-shadow(0 0 14px rgba(255,255,255,0.35))' : 'none',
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
      className="mx-[0.18em] inline-flex items-center justify-center align-middle transition-all duration-300"
      style={{
        verticalAlign: '-0.09em',
        color: active ? accentColor : 'rgba(170, 184, 210, 0.72)',
        filter: active ? `drop-shadow(0 0 16px ${accentColor}aa)` : 'none',
      }}
    >
      <IconComp
        className="h-[0.86em] w-[0.86em]"
        fill={filled ? 'currentColor' : 'none'}
        strokeWidth={2}
      />
    </span>
  );
}

/**
 * Verci-inspired lyric scroll mode powered by the multilingual semantic line-breaker.
 * Supports:
 *  - Per-character travelling ocean-wave shake ('wave', new primary default) plus
 *    preserved whole-line modes ('float' / 'beat' / 'glitch').
 *  - Refined departing trail: 'mist-wave' (per-word lingering upward mist drift
 *    modeled after IG Verci reel) or classic 'slide' (whole-line upward push).
 */
export default function VerciLyrics({
  prevLine = null,
  currentLine = null,
  nextLine = null,
  positionMs = 0,
  offsetMs = 0,
  fallbackTitle = 'Lumn',
  accentColor = '#6f8eff',
  lyricColor = '#eef3fc',
  lyricStyle = 'emoji',
  emojiVariant = 'icon',
  emojiMax = 2,
  breakMode = 'smart',
  lowercase = true,
  showPrevTrail = true,
  trailStyle = 'mist-wave',
  revealRatio = 0.85,
  scrollSpeed = 1.0,
  shakeEnabled = false,
  shakeMode = 'wave',
  shakeIntensity = 0.65,
  shakeSpeed = 1.0,
  audioEnergy = 0,
}) {
  const activeText = currentLine?.text || fallbackTitle;
  const prevText = prevLine?.text || '';

  const activeLayout = useMemo(() => layoutLyric(activeText, breakMode), [activeText, breakMode]);
  const prevLayout = useMemo(() => layoutLyric(prevText, breakMode), [prevText, breakMode]);

  const activeCharOffsets = useMemo(() => {
    const map = new Map();
    let cursor = 0;
    for (const tok of activeLayout.tokens) {
      map.set(tok.globalIndex, cursor);
      cursor += Array.from(tok.text || '').length + 1;
    }
    return map;
  }, [activeLayout.tokens]);

  const decoMap = useMemo(() => {
    const map = new Map();
    if (lyricStyle !== 'emoji' || !currentLine?.text) return map;
    const matches = matchDecorationsForTokens(activeLayout.tokens, emojiMax);
    for (const m of matches) map.set(m.tokenIndex, m);
    return map;
  }, [activeLayout.tokens, currentLine?.text, lyricStyle, emojiMax]);

  const prevDecoMap = useMemo(() => {
    const map = new Map();
    if (lyricStyle !== 'emoji' || !prevText) return map;
    const matches = matchDecorationsForTokens(prevLayout.tokens, emojiMax);
    for (const m of matches) map.set(m.tokenIndex, m);
    return map;
  }, [prevLayout.tokens, prevText, lyricStyle, emojiMax]);

  const wordWindows = useMemo(() => {
    const tokens = activeLayout.tokens;
    if (tokens.length === 0) return [];
    const weights = tokens.map((t) =>
      t.type === 'cjk' ? 1 : Math.max(0.9, Math.pow(t.units || 1, 0.78))
    );
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    return weights.map((w) => {
      const start = acc / total;
      acc += w;
      const end = acc / total;
      return { start, end };
    });
  }, [activeLayout.tokens]);

  let progress = 1;
  if (currentLine && typeof currentLine.timeMs === 'number') {
    const syncedPos = positionMs + offsetMs;
    const elapsed = Math.max(0, syncedPos - currentLine.timeMs);
    const nextStart =
      nextLine && typeof nextLine.timeMs === 'number' ? nextLine.timeMs : currentLine.timeMs + 4200;
    const rawDur = Math.max(1100, Math.min(8200, nextStart - currentLine.timeMs));
    const effectiveDur = Math.max(850, rawDur * Math.max(0.45, Math.min(1, revealRatio)));
    progress = Math.max(0, Math.min(1, elapsed / effectiveDur));
  }

  const safeScrollSpeed = Math.max(0.3, Math.min(3.0, scrollSpeed || 1.0));
  const prevSlideDur = Number((0.72 / safeScrollSpeed).toFixed(2));
  const prevMistDur = Number((1.16 / safeScrollSpeed).toFixed(2));
  const curDur = Number((0.34 / safeScrollSpeed).toFixed(2));
  const wordTransMs = Math.max(95, Math.round(330 / safeScrollSpeed));

  const safeShakeSpeed = Math.max(0.3, Math.min(3.0, shakeSpeed || 1.0));
  const safeShakeIntensity = Math.max(0, Math.min(2.0, shakeIntensity ?? 0.65));
  const isWaveActive = shakeEnabled && shakeMode === 'wave' && safeShakeIntensity > 0.005;
  React.useEffect(() => {
    setWaveEngineConfig({ enabled: isWaveActive, intensity: safeShakeIntensity, speed: safeShakeSpeed, audioEnergy });
    return () => {
      if (!isWaveActive) setWaveEngineConfig({ enabled: false });
    };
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
  const wholeLineShakeStyle =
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

  const textTransform = lowercase ? 'lowercase' : 'none';
  const showAdlib = Boolean(activeLayout.adlib);
  const adlibVisible = progress >= 0.58 || !currentLine;
  const prevCenterIdx = (prevLayout.totalTokens - 1) / 2;
  const prevHalfSpan = Math.max(1, prevLayout.totalTokens / 2);

  return (
    <div className="relative flex w-full flex-col items-center justify-center px-2 text-center">
      {showPrevTrail && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
          <AnimatePresence>
            {prevText && prevLayout.lines.length > 0 && trailStyle === 'mist-wave' && (
              <motion.div
                key={`prev-mist-${prevLine?.timeMs ?? ''}-${prevText}-${breakMode}`}
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
                className="pointer-events-none absolute inset-0 flex w-full items-center justify-center"
              >
                <p
                  style={{
                    textTransform,
                    color: 'rgba(198, 214, 238, 0.84)',
                  }}
                  className="m-0 flex w-full flex-col items-center gap-[0.06em] px-2 text-center font-semibold leading-[1.24] tracking-[-0.03em]"
                >
                  {prevLayout.lines.map((lineTokens, li) => (
                    <span key={`pml-${li}`} className="block max-w-full text-center">
                      {lineTokens.map((tok, ti) => {
                        const gIdx = tok.globalIndex;
                        const normPos = (gIdx - prevCenterIdx) / prevHalfSpan; // -1..1
                        const archLift = (1 - Math.min(1, Math.abs(normPos))) * -0.18;
                        const driftMidX = (normPos * 0.12).toFixed(3);
                        const driftFarX = (normPos * 0.30).toFixed(3);
                        const driftEndX = (normPos * 0.48).toFixed(3);
                        const tokenDelay = Math.min(0.14, gIdx * 0.018) / safeScrollSpeed;

                        const match = prevDecoMap.get(gIdx);
                        const showBefore =
                          match &&
                          tok.type === 'word' &&
                          prevLayout.totalTokens >= 2 &&
                          match.icon === 'User' &&
                          gIdx > 0;
                        const isLast = ti === lineTokens.length - 1;
                        const needsSpace = !isLast && (tok.gapToNext || tok.scriptSwitchAfter);

                        return (
                          <React.Fragment key={`pm-${tok.text}-${gIdx}`}>
                            <motion.span
                              initial={{
                                opacity: 0.42,
                                x: '0em',
                                y: '-0.72em',
                                scale: 0.96,
                                rotate: 0,
                                filter: 'blur(2.2px)',
                              }}
                              animate={{
                                opacity: [0.42, 0.25, 0.1, 0],
                                x: ['0em', `${driftMidX}em`, `${driftFarX}em`, `${driftEndX}em`],
                                y: [
                                  '-0.72em',
                                  `${(-1.48 + archLift * 0.6).toFixed(3)}em`,
                                  `${(-2.08 + archLift).toFixed(3)}em`,
                                  `${(-2.58 + archLift * 1.15).toFixed(3)}em`,
                                ],
                                scale: [0.96, 0.92, 0.88, 0.83],
                                rotate: [0, normPos * 0.9, normPos * 1.8, normPos * 2.5],
                                filter: ['blur(2.2px)', 'blur(5.2px)', 'blur(10px)', 'blur(16px)'],
                              }}
                              transition={{
                                duration: prevMistDur,
                                delay: tokenDelay,
                                times: [0, 0.28, 0.66, 1],
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="inline-block whitespace-nowrap will-change-[opacity,transform,filter]"
                            >
                              {showBefore && (
                                <InlineVerciIcon
                                  match={match}
                                  variant={emojiVariant}
                                  accentColor={accentColor}
                                  active={false}
                                />
                              )}
                              {tok.text}
                              {match && !showBefore && (
                                <InlineVerciIcon
                                  match={match}
                                  variant={emojiVariant}
                                  accentColor={accentColor}
                                  active={false}
                                />
                              )}
                            </motion.span>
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
              </motion.div>
            )}

            {prevText && prevLayout.lines.length > 0 && trailStyle === 'slide' && (
              <motion.div
                key={`prev-slide-${prevLine?.timeMs ?? ''}-${prevText}-${breakMode}`}
                initial={{ opacity: 0.68, x: 0, y: '0em', filter: 'blur(0px)', scale: 1 }}
                animate={{
                  opacity: [0.68, 0.24, 0],
                  x: 0,
                  y: ['0em', '-1.25em', '-2.25em'],
                  filter: ['blur(0px)', 'blur(8px)', 'blur(16px)'],
                  scale: [1, 0.96, 0.91],
                }}
                exit={{ opacity: 0, x: 0, y: '-2.6em', filter: 'blur(18px)', scale: 0.88 }}
                transition={{ duration: prevSlideDur, times: [0, 0.42, 1], ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 flex w-full items-center justify-center"
              >
                <p
                  style={{
                    textTransform,
                    color: 'rgba(196, 208, 228, 0.86)',
                  }}
                  className="m-0 flex w-full flex-col items-center gap-[0.06em] px-2 text-center font-semibold leading-[1.24] tracking-[-0.03em]"
                >
                  {prevLayout.lines.map((lineTokens, li) => (
                    <span key={`pl-${li}`} className="block max-w-full text-center">
                      {lineTokens.map((tok, ti) => {
                        const gIdx = tok.globalIndex;
                        const match = prevDecoMap.get(gIdx);
                        const showBefore =
                          match &&
                          tok.type === 'word' &&
                          prevLayout.totalTokens >= 2 &&
                          match.icon === 'User' &&
                          gIdx > 0;
                        const isLast = ti === lineTokens.length - 1;
                        const needsSpace = !isLast && (tok.gapToNext || tok.scriptSwitchAfter);
                        return (
                          <React.Fragment key={`p-${tok.text}-${gIdx}`}>
                            {showBefore && (
                              <InlineVerciIcon
                                match={match}
                                variant={emojiVariant}
                                accentColor={accentColor}
                                active={false}
                              />
                            )}
                            <span className="inline-block whitespace-nowrap">{tok.text}</span>
                            {match && !showBefore && (
                              <InlineVerciIcon
                                match={match}
                                variant={emojiVariant}
                                accentColor={accentColor}
                                active={false}
                              />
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <motion.div
        key={`cur-${currentLine?.timeMs ?? ''}-${activeText}-${breakMode}`}
        initial={{ opacity: 0.14, x: 0, y: 16 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: curDur, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex w-full flex-col items-center justify-center will-change-transform"
      >
        <p
          style={{
            ...wholeLineShakeStyle,
            textTransform,
            overflowWrap: 'normal',
            wordBreak: 'normal',
          }}
          className="m-0 flex w-full flex-col items-center gap-[0.06em] text-center font-semibold leading-[1.24] tracking-[-0.03em] will-change-transform"
        >
          {activeLayout.lines.map((lineTokens, li) => (
            <span key={`cl-${li}`} className="block max-w-full text-center">
              {lineTokens.map((tok, ti) => {
                const gIdx = tok.globalIndex;
                const charOffset = activeCharOffsets.get(gIdx) ?? 0;
                const win = wordWindows[gIdx] || { start: 0, end: 1 };
                const isRevealed = progress >= win.start - 0.01;
                const isCurrent = isRevealed && progress <= win.end + 0.08;
                const match = decoMap.get(gIdx);
                const showBefore =
                  match &&
                  tok.type === 'word' &&
                  activeLayout.totalTokens >= 2 &&
                  match.icon === 'User' &&
                  gIdx > 0;
                const isLast = ti === lineTokens.length - 1;
                const needsSpace = !isLast && (tok.gapToNext || tok.scriptSwitchAfter);

                const wordStyle = !isRevealed
                  ? {
                      opacity: 0.14,
                      filter: 'blur(4.2px)',
                      transform: 'translateY(0.22em) scale(0.96)',
                      color: 'rgba(205, 218, 238, 0.85)',
                      textShadow: 'none',
                      transitionDuration: `${wordTransMs}ms`,
                    }
                  : isCurrent
                    ? {
                        opacity: 1,
                        filter: 'blur(0px)',
                        transform: 'translateY(0px) scale(1)',
                        color: lyricColor,
                        textShadow: `0 0 22px rgba(214, 228, 255, 0.48), 0 0 46px ${accentColor}66`,
                        transitionDuration: `${wordTransMs}ms`,
                      }
                    : {
                        opacity: 0.72,
                        filter: 'blur(0px)',
                        transform: 'translateY(0px) scale(1)',
                        color: lyricColor,
                        textShadow: `0 0 18px ${accentColor}26`,
                        transitionDuration: `${wordTransMs}ms`,
                      };

                // Gentle, fluid emphasis (never harsh 0.16 -> 1.55 whip!) and keep unrevealed blurred words still
                const wordEmphasis = !isRevealed ? 0.2 : isCurrent ? 1.24 : 0.72;
                const wordWaveOn = isWaveActive && isRevealed;

                return (
                  <React.Fragment key={`c-${tok.text}-${gIdx}`}>
                    {showBefore && (
                      <span
                        className="inline-block transition-all"
                        style={{
                          opacity: isRevealed ? 1 : 0.12,
                          filter: isRevealed ? 'blur(0px)' : 'blur(3.5px)',
                          transform: isRevealed ? 'translateY(0px)' : 'translateY(0.2em)',
                          transitionDuration: `${wordTransMs}ms`,
                        }}
                      >
                        <WaveIcon
                          charIndex={Math.max(0, charOffset - 1)}
                          enabled={wordWaveOn}
                          emphasis={wordEmphasis}
                          isEmoji={emojiVariant === 'emoji'}
                        >
                          <InlineVerciIcon
                            match={match}
                            variant={emojiVariant}
                            accentColor={accentColor}
                            active={isCurrent}
                          />
                        </WaveIcon>
                      </span>
                    )}
                    <span
                      className="inline-block whitespace-nowrap transition-[opacity,filter,transform,color,text-shadow] ease-out will-change-[opacity,filter,transform]"
                      style={wordStyle}
                    >
                      <WaveChars
                        text={tok.text}
                        startIndex={charOffset}
                        enabled={wordWaveOn}
                        intensity={safeShakeIntensity}
                        emphasis={wordEmphasis}
                        speed={safeShakeSpeed}
                        audioEnergy={audioEnergy}
                      />
                    </span>
                    {match && !showBefore && (
                      <span
                        className="inline-block transition-all"
                        style={{
                          opacity: isRevealed ? 1 : 0.12,
                          filter: isRevealed ? 'blur(0px)' : 'blur(3.5px)',
                          transform: isRevealed ? 'translateY(0px)' : 'translateY(0.2em)',
                          transitionDuration: `${wordTransMs}ms`,
                        }}
                      >
                        <WaveIcon
                          charIndex={charOffset + Array.from(tok.text).length}
                          enabled={wordWaveOn}
                          emphasis={wordEmphasis}
                          isEmoji={emojiVariant === 'emoji'}
                        >
                          <InlineVerciIcon
                            match={match}
                            variant={emojiVariant}
                            accentColor={accentColor}
                            active={isCurrent}
                          />
                        </WaveIcon>
                      </span>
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

        {showAdlib && (
          <motion.span
            initial={false}
            animate={{
              opacity: adlibVisible ? 0.54 : 0,
              y: adlibVisible ? 0 : 8,
              filter: adlibVisible ? 'blur(0px)' : 'blur(6px)',
            }}
            transition={{ duration: 0.36 / safeScrollSpeed, ease: [0.16, 1, 0.3, 1] }}
            style={{ textTransform }}
            className="mt-2.5 text-[0.42em] font-normal tracking-[0.02em] text-white/80"
          >
            {activeLayout.adlib}
          </motion.span>
        )}
      </motion.div>
    </div>
  );
}
