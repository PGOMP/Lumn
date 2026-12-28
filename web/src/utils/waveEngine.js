/**
 * Single shared requestAnimationFrame direct-DOM travelling ocean-wave engine.
 *
 * Why this replaces CSS @keyframes + @property:
 * 1. Continuous phase integration (phi += omega * dt): changing speed or chorus
 *    intensity dynamically NEVER resets phase or causes jumps/twitching.
 * 2. True C∞ infinitely smooth dual-harmonic swell + derivative-coupled tilt
 *    (characters lean naturally into the wave slope, level at crest).
 * 3. Writes transform directly onto GPU-promoted spans with ZERO React re-renders
 *    and ZERO main-thread CSS @property recalculation.
 * 4. Emoji glyphs receive translate3d(0, y, 0) ONLY to avoid Windows bitmap jitter.
 */

const state = {
  nodes: new Map(), // Element -> { idx, targetEmp, curEmp, isEmoji }
  rafId: 0,
  lastTs: 0,
  phi: 0,
  curAmp: 0,
  curRot: 0,
  curSpeed: 1.0,
  config: {
    enabled: false,
    intensity: 0.65,
    speed: 1.0,
    audioEnergy: 0,
  },
};

function tick(ts) {
  state.rafId = 0;
  if (state.nodes.size === 0 || !state.config.enabled) {
    state.lastTs = 0;
    return;
  }

  const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 1 / 60;
  state.lastTs = ts;

  const cfg = state.config;
  const safeSpeed = Math.max(0.25, Math.min(3.0, cfg.speed || 1.0));
  const safeInt = Math.max(0, Math.min(2.0, cfg.intensity ?? 0.65));
  const energy = Math.max(0, Math.min(1, cfg.audioEnergy || 0));

  // Smooth musical low-pass filtering inside the rAF loop itself
  const targetAmp = safeInt <= 0.005 ? 0 : Math.min(10.0, safeInt * 4.2 + energy * 0.9 * safeInt);
  const targetRot = safeInt <= 0.005 ? 0 : Math.min(3.8, safeInt * 1.55 + energy * 0.25 * safeInt);
  const aSmooth = 1 - Math.exp(-dt / 0.42);
  const sSmooth = 1 - Math.exp(-dt / 0.55);

  state.curAmp += (targetAmp - state.curAmp) * aSmooth;
  state.curRot += (targetRot - state.curRot) * aSmooth;
  state.curSpeed += (safeSpeed - state.curSpeed) * sSmooth;

  // Continuous phase accumulator: mathematically impossible to jump or snap!
  const omega = state.curSpeed * 2.55; // rad/s (~2.46s natural ocean period at 1.0x)
  state.phi = (state.phi + omega * dt) % (Math.PI * 2000);

  const empSmooth = 1 - Math.exp(-dt / 0.34);
  const k = 0.46; // phase delay per character (~13.6 chars per full ocean wavelength)

  for (const [el, meta] of state.nodes) {
    if (!el.isConnected) {
      state.nodes.delete(el);
      continue;
    }
    meta.curEmp += (meta.targetEmp - meta.curEmp) * empSmooth;
    const amp = state.curAmp * meta.curEmp;
    if (amp < 0.04) {
      el.style.transform = 'translate3d(0,0,0)';
      continue;
    }

    const phase = state.phi - meta.idx * k;
    const primary = Math.sin(phase);
    const swell = Math.sin(phase * 0.52 - 0.7) * 0.28;
    const y = (primary + swell) * amp;

    if (meta.isEmoji) {
      // Translate-only keeps Windows Segoe UI bitmap emojis razor sharp
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    } else {
      // Physical slope tilt: proportional to first derivative d(wave)/d(phase)
      const slope = Math.cos(phase) + Math.cos(phase * 0.52 - 0.7) * 0.145;
      const rot = slope * state.curRot * meta.curEmp;
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    }
  }

  state.rafId = requestAnimationFrame(tick);
}

function ensureLoop() {
  if (!state.rafId && state.nodes.size > 0 && state.config.enabled) {
    state.lastTs = 0;
    state.rafId = requestAnimationFrame(tick);
  }
}

export function setWaveEngineConfig({ enabled, intensity, speed, audioEnergy }) {
  state.config.enabled = Boolean(enabled);
  if (typeof intensity === 'number') state.config.intensity = intensity;
  if (typeof speed === 'number') state.config.speed = speed;
  if (typeof audioEnergy === 'number') state.config.audioEnergy = audioEnergy;

  if (!state.config.enabled) {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    state.lastTs = 0;
    for (const el of state.nodes.keys()) {
      el.style.transform = '';
    }
  } else {
    ensureLoop();
  }
}

export function registerWaveNode(el, idx, targetEmp = 1.0, isEmoji = false) {
  if (!el) return;
  const existing = state.nodes.get(el);
  if (existing) {
    existing.idx = idx;
    existing.targetEmp = targetEmp;
    existing.isEmoji = isEmoji;
  } else {
    state.nodes.set(el, { idx, targetEmp, curEmp: targetEmp, isEmoji });
  }
  ensureLoop();
}

export function unregisterWaveNode(el) {
  if (!el) return;
  state.nodes.delete(el);
  el.style.transform = '';
}
