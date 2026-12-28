import React, { useEffect, useRef } from 'react';
import { registerWaveNode, setWaveEngineConfig, unregisterWaveNode } from '../../utils/waveEngine.js';

function WaveGlyph({ ch, absIdx, emphasis, isEmoji = false }) {
  const ref = useRef(null);
  const metaRef = useRef({ absIdx, emphasis, isEmoji });
  metaRef.current = { absIdx, emphasis, isEmoji };

  // Register on mount and unregister ONLY on unmount so emphasis changes glide seamlessly
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const { absIdx: idx, emphasis: emp, isEmoji: emo } = metaRef.current;
    registerWaveNode(el, idx, emp, emo);
    return () => unregisterWaveNode(el);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    registerWaveNode(el, absIdx, emphasis, isEmoji);
  }, [absIdx, emphasis, isEmoji]);

  return (
    <span
      ref={ref}
      className="inline-block will-change-transform"
      style={{ transformOrigin: '50% 65%' }}
    >
      {ch}
    </span>
  );
}

/**
 * Silky 60/120fps direct-DOM travelling ocean-wave renderer powered by waveEngine.js.
 * Keeps English words strictly inside parent `whitespace-nowrap` wrappers, eliminates
 * CSS @property/@keyframes jitter, and smoothly glides emphasis between focus words.
 */
export default function WaveChars({
  text = '',
  startIndex = 0,
  enabled = false,
  intensity = 0.65,
  emphasis = 1.0,
  speed = 1.0,
  audioEnergy = 0,
}) {
  // Keep global engine telemetry updated cleanly (zero phase jumps!)
  useEffect(() => {
    if (enabled) {
      setWaveEngineConfig({ enabled: true, intensity, speed, audioEnergy });
    }
  }, [enabled, intensity, speed, audioEnergy]);

  if (!enabled || intensity <= 0.005 || !text) {
    return text;
  }

  const chars = Array.from(text);
  const safeEmp = Math.max(0.2, Math.min(1.45, emphasis ?? 1.0));

  return chars.map((ch, idx) => {
    const absIdx = startIndex + idx;
    if (ch === ' ') {
      return <React.Fragment key={`sp-${absIdx}`}>{' '}</React.Fragment>;
    }
    return <WaveGlyph key={`wg-${absIdx}`} ch={ch} absIdx={absIdx} emphasis={safeEmp} />;
  });
}

/**
 * Companion wrapper so inline icons & emojis ride the exact same smooth wave slope
 * (emojis translate vertically only to prevent Windows bitmap shimmer!).
 */
export function WaveIcon({ charIndex = 0, enabled = false, emphasis = 1.0, isEmoji = false, children }) {
  const ref = useRef(null);
  const safeEmp = Math.max(0.2, Math.min(1.4, emphasis ?? 1.0));
  const metaRef = useRef({ charIndex, safeEmp, isEmoji });
  metaRef.current = { charIndex, safeEmp, isEmoji };

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;
    const { charIndex: idx, safeEmp: emp, isEmoji: emo } = metaRef.current;
    registerWaveNode(el, idx, emp, emo);
    return () => unregisterWaveNode(el);
  }, [enabled]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    registerWaveNode(el, charIndex, safeEmp, isEmoji);
  }, [enabled, charIndex, safeEmp, isEmoji]);

  return (
    <span ref={ref} className="inline-block will-change-transform" style={{ transformOrigin: '50% 65%' }}>
      {children}
    </span>
  );
}

// Keep stub export for backward compatibility if any file imports it
export function getWaveIconStyle() {
  return undefined;
}
