import React, { useEffect, useRef } from 'react';

/**
 * Completely redesigned Music-Reactive Light Flash Engine (z-[38], sitting cleanly above
 * dark scenes and clearly visible even during moderate audio & browser demo playback).
 *
 * 3 UNMISTAKABLY DISTINCT VISUAL ARCHITECTURES:
 *  - 'edges' (四边光瀑): Sharp perimeter rim spotlights slamming inward from all 4 bezels on every beat (center stays calm & pure).
 *  - 'pulse' (氛围光场): Deep cinema-grade dual-color radial shockwave expanding outward from behind the centerpiece lyric/cover (no harsh rim strobe).
 *  - 'club'  (电音频闪): Alternating diagonal concert beams (TL+BR <-> TR+BL per beat!) + momentary crisp ice-white exposure kiss on heavy drops.
 */
export default function MusicLightFlash({
  enabled = true,
  primaryColor = '#3f5eff',
  secondaryColor = '#7b4dff',
  style = 'edges',
  intensity = 0.85,
  beatPulse = 0,
  audioEnergy = 0,
  isPlaying = false,
  className = '',
}) {
  const beatCountRef = useRef(0);
  const prevBeatHighRef = useRef(false);

  // Increment parity cleanly on each new kick drum transient so 'club' beams alternate sides!
  useEffect(() => {
    const high = beatPulse > 0.42;
    if (high && !prevBeatHighRef.current) {
      beatCountRef.current += 1;
    }
    prevBeatHighRef.current = high;
  }, [beatPulse]);

  if (!enabled || intensity <= 0.02) return null;

  const isOdd = beatCountRef.current % 2 === 1;
  // Vivid, unmistakable response curve (guarantees visible pulse even around 0.35-0.65 beats!)
  const liveDrive = isPlaying ? Math.max(0.08, Math.min(1, Math.pow(beatPulse, 0.78) * 1.15 + audioEnergy * 0.32)) : 0;
  const hit = Math.min(1.25, liveDrive * intensity);
  const crisp = Math.min(1, Math.max(0, beatPulse * intensity * 1.25));
  const fastAtk = beatPulse > 0.32 ? 'opacity 55ms ease-out, transform 65ms ease-out' : 'opacity 300ms ease-out, transform 340ms ease-out';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden ${className}`}
      style={{ mixBlendMode: 'screen' }}
    >
      {/* ═══ MODE 1: 四边光瀑 (Perimeter Impact Spotlights plunging inward — center stays dark) ═══ */}
      {style === 'edges' && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[34vh]"
            style={{
              background: `linear-gradient(180deg, rgba(255,255,255,${Math.min(0.68, crisp * 0.56).toFixed(3)}) 0%, ${primaryColor}${Math.round(Math.min(255, hit * 0.62 * 255)).toString(16).padStart(2, '0')} 22%, transparent 90%)`,
              opacity: isPlaying ? Math.min(1, hit * 0.92) : 0,
              transform: `scaleY(${(0.55 + crisp * 0.68).toFixed(3)})`,
              transformOrigin: 'top center',
              filter: `blur(${Math.round(14 + crisp * 18)}px)`,
              transition: fastAtk,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[32vh]"
            style={{
              background: `linear-gradient(0deg, rgba(255,255,255,${Math.min(0.55, crisp * 0.45).toFixed(3)}) 0%, ${secondaryColor}${Math.round(Math.min(255, hit * 0.58 * 255)).toString(16).padStart(2, '0')} 24%, transparent 90%)`,
              opacity: isPlaying ? Math.min(1, hit * 0.88) : 0,
              transform: `scaleY(${(0.55 + crisp * 0.62).toFixed(3)})`,
              transformOrigin: 'bottom center',
              filter: `blur(${Math.round(14 + crisp * 18)}px)`,
              transition: fastAtk,
            }}
          />
          <div
            className="absolute inset-y-0 left-0 w-[20vw]"
            style={{
              background: `linear-gradient(90deg, ${primaryColor}${Math.round(Math.min(255, hit * 0.52 * 255)).toString(16).padStart(2, '0')} 0%, transparent 100%)`,
              opacity: isPlaying ? Math.min(1, hit * 0.78) : 0,
              transform: `scaleX(${(0.45 + crisp * 0.85).toFixed(3)})`,
              transformOrigin: 'left center',
              filter: 'blur(18px)',
              transition: fastAtk,
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[20vw]"
            style={{
              background: `linear-gradient(270deg, ${secondaryColor}${Math.round(Math.min(255, hit * 0.52 * 255)).toString(16).padStart(2, '0')} 0%, transparent 100%)`,
              opacity: isPlaying ? Math.min(1, hit * 0.78) : 0,
              transform: `scaleX(${(0.45 + crisp * 0.85).toFixed(3)})`,
              transformOrigin: 'right center',
              filter: 'blur(18px)',
              transition: fastAtk,
            }}
          />
        </>
      )}

      {/* ═══ MODE 2: 氛围光场 (Center Radial Cinema Halo expanding smoothly on beats) ═══ */}
      {style === 'pulse' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 68% 60% at 50% 50%, rgba(255,255,255,${Math.min(0.28, crisp * 0.24).toFixed(3)}) 0%, ${primaryColor}${Math.round(Math.min(255, Math.min(0.85, hit * 0.68) * 255)).toString(16).padStart(2, '0')} 28%, ${secondaryColor}${Math.round(Math.min(255, Math.min(0.55, hit * 0.36) * 255)).toString(16).padStart(2, '0')} 56%, transparent 82%)`,
              opacity: isPlaying ? Math.min(1, hit * 0.96) : 0,
              transform: `scale(${(0.72 + crisp * 0.56).toFixed(3)})`,
              transition: fastAtk,
            }}
          />
          {/* Expanding shockwave ring */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{
              width: '54vmin',
              height: '54vmin',
              borderColor: `${primaryColor}`,
              boxShadow: `0 0 42px ${primaryColor}, inset 0 0 28px ${secondaryColor}`,
              opacity: isPlaying ? Math.min(0.65, crisp * 0.6) : 0,
              transform: `translate(-50%, -50%) scale(${(0.62 + crisp * 1.15).toFixed(3)})`,
              filter: 'blur(6px)',
              transition: beatPulse > 0.35 ? 'transform 80ms ease-out, opacity 60ms ease-out' : 'transform 420ms ease-out, opacity 380ms ease-out',
            }}
          />
        </>
      )}

      {/* ═══ MODE 3: 电音频闪 (Alternating Diagonal Corner Concert Beams + White Drop Kiss) ═══ */}
      {style === 'club' && (
        <>
          {/* Diagonal Pair A: Top-Left + Bottom-Right */}
          <div
            className="absolute left-[-10%] top-[-15%] h-[68vh] w-[58vw] rounded-full"
            style={{
              background: `radial-gradient(ellipse at center, rgba(255,255,255,${Math.min(0.65, crisp * 0.58).toFixed(3)}) 0%, ${primaryColor}${Math.round(Math.min(255, Math.min(0.92, hit * 0.85) * 255)).toString(16).padStart(2, '0')} 28%, transparent 72%)`,
              filter: 'blur(42px)',
              opacity: isPlaying ? (isOdd ? Math.min(1, hit * 1.05) : Math.min(0.22, hit * 0.2)) : 0,
              transform: `scale(${isOdd ? (0.95 + crisp * 0.35).toFixed(3) : '0.8'})`,
              transition: 'opacity 60ms ease-out, transform 80ms ease-out',
            }}
          />
          <div
            className="absolute bottom-[-15%] right-[-10%] h-[68vh] w-[58vw] rounded-full"
            style={{
              background: `radial-gradient(ellipse at center, rgba(255,255,255,${Math.min(0.65, crisp * 0.58).toFixed(3)}) 0%, ${secondaryColor}${Math.round(Math.min(255, Math.min(0.92, hit * 0.85) * 255)).toString(16).padStart(2, '0')} 28%, transparent 72%)`,
              filter: 'blur(42px)',
              opacity: isPlaying ? (isOdd ? Math.min(1, hit * 1.05) : Math.min(0.22, hit * 0.2)) : 0,
              transform: `scale(${isOdd ? (0.95 + crisp * 0.35).toFixed(3) : '0.8'})`,
              transition: 'opacity 60ms ease-out, transform 80ms ease-out',
            }}
          />

          {/* Diagonal Pair B: Top-Right + Bottom-Left */}
          <div
            className="absolute right-[-10%] top-[-15%] h-[68vh] w-[58vw] rounded-full"
            style={{
              background: `radial-gradient(ellipse at center, rgba(255,255,255,${Math.min(0.65, crisp * 0.58).toFixed(3)}) 0%, ${secondaryColor}${Math.round(Math.min(255, Math.min(0.92, hit * 0.85) * 255)).toString(16).padStart(2, '0')} 28%, transparent 72%)`,
              filter: 'blur(42px)',
              opacity: isPlaying ? (!isOdd ? Math.min(1, hit * 1.05) : Math.min(0.22, hit * 0.2)) : 0,
              transform: `scale(${!isOdd ? (0.95 + crisp * 0.35).toFixed(3) : '0.8'})`,
              transition: 'opacity 60ms ease-out, transform 80ms ease-out',
            }}
          />
          <div
            className="absolute bottom-[-15%] left-[-10%] h-[68vh] w-[58vw] rounded-full"
            style={{
              background: `radial-gradient(ellipse at center, rgba(255,255,255,${Math.min(0.65, crisp * 0.58).toFixed(3)}) 0%, ${primaryColor}${Math.round(Math.min(255, Math.min(0.92, hit * 0.85) * 255)).toString(16).padStart(2, '0')} 28%, transparent 72%)`,
              filter: 'blur(42px)',
              opacity: isPlaying ? (!isOdd ? Math.min(1, hit * 1.05) : Math.min(0.22, hit * 0.2)) : 0,
              transform: `scale(${!isOdd ? (0.95 + crisp * 0.35).toFixed(3) : '0.8'})`,
              transition: 'opacity 60ms ease-out, transform 80ms ease-out',
            }}
          />

          {/* Momentary ice-white concert exposure kiss on strong bass drops */}
          <div
            className="absolute inset-0 bg-white"
            style={{
              opacity: isPlaying && beatPulse > 0.56 ? Math.min(0.18, (beatPulse - 0.5) * 0.34 * intensity) : 0,
              transition: beatPulse > 0.56 ? 'opacity 35ms ease-out' : 'opacity 180ms ease-out',
            }}
          />
        </>
      )}
    </div>
  );
}
