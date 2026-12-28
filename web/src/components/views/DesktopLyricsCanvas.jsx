import React, { useEffect, useRef } from 'react';

function hexToRgb(hex = '#6f8eff') {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [111, 142, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Hardware-accelerated photorealistic Desktop Lyrics backdrop effects:
 *  - 'ocean': Layered translucent moonlit-silk wave ribbons with razor-thin Fresnel
 *    pearl crest highlights & beat-reactive caustic glints (zero cartoon blobs!).
 *  - 'visualizer': Symmetrical studio Hi-Res hairline mirror equalizer with Gaussian
 *    edge taper & delicate downward reflection.
 *  - 'both': Combines ocean horizon depth underneath the floating hairline spectrum.
 */
export default function DesktopLyricsCanvas({
  mode = 'both', // 'none' | 'visualizer' | 'ocean' | 'both'
  intensity = 0.85,
  accentColor = '#6f8eff',
  secondaryColor = '#8b5cf6',
  fontColor = '#eef3fc',
  audioRef,
}) {
  const canvasRef = useRef(null);
  const barsRef = useRef(new Float32Array(44));
  const peaksRef = useRef(new Float32Array(44));

  useEffect(() => {
    if (mode === 'none') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let w = 800;
    let h = 196;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(100, Math.round(rect.width || 800));
      h = Math.max(60, Math.round(rect.height || 196));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const safeIntensity = Math.max(0.15, Math.min(1.6, intensity ?? 0.85));
    const showOcean = mode === 'ocean' || mode === 'both';
    const showViz = mode === 'visualizer' || mode === 'both';

    const draw = (nowMs) => {
      rafId = requestAnimationFrame(draw);
      const t = nowMs / 1000;
      const frame = audioRef?.current || { bins: null, energy: 0, beatPulse: 0, isPlaying: false };
      const energy = Math.max(0, Math.min(1, frame.energy || 0));
      const beat = Math.max(0, Math.min(1, frame.beatPulse || 0));
      const active = Boolean(frame.isPlaying);
      const [r1, g1, b1] = hexToRgb(accentColor);
      const [r2, g2, b2] = hexToRgb(secondaryColor);
      const [rf, gf, bf] = hexToRgb(fontColor);

      ctx.clearRect(0, 0, w, h);

      // --- Layer 1: Photorealistic Silk-Water Ocean Horizon Waves ---
      if (showOcean) {
        const layers = 6;
        const baseHorizon = h * 0.81;
        const ampScale = (active ? 1 + energy * 1.15 + beat * 0.65 : 0.42) * safeIntensity;

        for (let l = 0; l < layers; l++) {
          const depth = l / (layers - 1); // 0 = distant back crest, 1 = nearest foreground ripple
          const speed = (0.38 + depth * 0.48) * (active ? 1 + energy * 0.3 : 0.6);
          const phase = t * speed + l * 1.37;
          const yBase = baseHorizon - (1 - depth) * (h * 0.16) + depth * (h * 0.08);
          const freq1 = (0.0042 + depth * 0.0036);
          const freq2 = freq1 * 2.13;
          const freq3 = freq1 * 0.58;
          const amp = (4.5 + depth * 8.2) * ampScale * 0.62;
          const mix = depth;
          const rr = Math.round(r1 * (1 - mix) + r2 * mix);
          const gg = Math.round(g1 * (1 - mix) + g2 * mix);
          const bb = Math.round(b1 * (1 - mix) + b2 * mix);

          ctx.beginPath();
          const step = Math.max(4, Math.floor(w / 140));
          const points = [];
          for (let x = 0; x <= w; x += step) {
            const nx = x / w;
            // Smooth Gaussian center emphasis so waves rise softly around the lyric stage
            const env = Math.pow(Math.sin(nx * Math.PI), 0.72);
            const swell =
              Math.sin(x * freq1 + phase) * 0.58 +
              Math.sin(x * freq2 - phase * 0.74 + l * 0.9) * 0.27 +
              Math.cos(x * freq3 + phase * 0.46) * 0.22;
            const py = yBase - swell * amp * env;
            points.push([x, py]);
            if (x === 0) ctx.moveTo(x, py);
            else ctx.lineTo(x, py);
          }

          // Translucent liquid ribbon body fading softly down into clear desktop
          ctx.lineTo(w, h);
          ctx.lineTo(0, h);
          ctx.closePath();
          const fillAlpha = Math.min(0.28, (0.045 + depth * 0.075 + beat * 0.04) * safeIntensity);
          const bodyGrad = ctx.createLinearGradient(0, yBase - amp * 1.4, 0, h);
          bodyGrad.addColorStop(0, `rgba(${rr}, ${gg}, ${bb}, ${fillAlpha.toFixed(3)})`);
          bodyGrad.addColorStop(0.55, `rgba(${rr}, ${gg}, ${bb}, ${(fillAlpha * 0.34).toFixed(3)})`);
          bodyGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bodyGrad;
          ctx.fill();

          // Razor-thin Fresnel specular crest sheen along top edge of each wave
          ctx.beginPath();
          for (let i = 0; i < points.length; i++) {
            if (i === 0) ctx.moveTo(points[i][0], points[i][1]);
            else ctx.lineTo(points[i][0], points[i][1]);
          }
          const crestGrad = ctx.createLinearGradient(0, 0, w, 0);
          const crestAlpha = Math.min(
            0.85,
            (0.14 + depth * 0.26 + beat * 0.22 + energy * 0.14) * safeIntensity
          );
          crestGrad.addColorStop(0, `rgba(${rf},${gf},${bf},0)`);
          crestGrad.addColorStop(0.18, `rgba(${rr},${gg},${bb},${(crestAlpha * 0.65).toFixed(3)})`);
          crestGrad.addColorStop(0.5, `rgba(${Math.min(255, rf + 12)},${Math.min(255, gf + 12)},${Math.min(255, bf + 12)},${crestAlpha.toFixed(3)})`);
          crestGrad.addColorStop(0.82, `rgba(${rr},${gg},${bb},${(crestAlpha * 0.65).toFixed(3)})`);
          crestGrad.addColorStop(1, `rgba(${rf},${gf},${bf},0)`);
          ctx.strokeStyle = crestGrad;
          ctx.lineWidth = 0.75 + depth * 0.85;
          ctx.stroke();

          // Subtle caustic sunlight glint near the highest peaks on the foreground layer
          if (l >= 4 && active && (beat > 0.18 || energy > 0.25)) {
            for (let i = 6; i < points.length - 6; i += 7) {
              const pPrev = points[i - 1][1];
              const pCur = points[i][1];
              const pNext = points[i + 1][1];
              if (pCur < pPrev && pCur < pNext) {
                const glintA = Math.min(0.6, (0.14 + beat * 0.42) * safeIntensity);
                const g = ctx.createRadialGradient(points[i][0], pCur, 0.5, points[i][0], pCur, 18);
                g.addColorStop(0, `rgba(255,255,255,${glintA.toFixed(3)})`);
                g.addColorStop(0.35, `rgba(${rf},${gf},${bf},${(glintA * 0.4).toFixed(3)})`);
                g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.ellipse(points[i][0], pCur, 18, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      }

      // --- Layer 2: Luxury Studio Mirror Spectrum ---
      if (showViz) {
        const count = barsRef.current.length; // 44 symmetrical bars
        const half = count / 2;
        const barW = 2;
        const gap = Math.max(4, Math.min(7, w / 118));
        const totalW = count * barW + (count - 1) * gap;
        const startX = (w - totalW) / 2;
        const baselineY = showOcean ? h * 0.82 : h * 0.84;
        const maxBarH = Math.min(showOcean ? 26 : 30, h * 0.18) * Math.min(1.35, safeIntensity);
        const liveBins = Array.isArray(frame.bins) && frame.bins.length > 0 ? frame.bins : null;

        for (let i = 0; i < count; i++) {
          const distFromCenter = Math.abs(i + 0.5 - half) / half; // 0..1
          const gauss = Math.exp(-distFromCenter * distFromCenter * 2.75);
          let target = 0.04;
          if (liveBins) {
            const binIdx = Math.min(liveBins.length - 1, Math.floor(distFromCenter * (liveBins.length - 1) * 0.85));
            const raw = Math.max(0, Math.min(1, liveBins[binIdx] || 0));
            target = (0.04 + Math.pow(raw, 1.15) * 0.96) * gauss;
          } else if (active) {
            const wave =
              0.5 +
              0.5 * Math.sin(t * 3.1 + distFromCenter * 5.2) * 0.65 +
              0.25 * Math.cos(t * 5.4 - i * 0.42);
            target = Math.max(0.05, wave * (0.28 + energy * 0.55 + beat * 0.3)) * gauss;
          } else {
            const idle = 0.12 + 0.06 * Math.sin(t * 1.4 + i * 0.32);
            target = idle * gauss;
          }

          const cur = barsRef.current[i];
          const atk = target > cur ? 0.42 : 0.16;
          const nextVal = cur + (target - cur) * atk;
          barsRef.current[i] = nextVal;

          if (nextVal > peaksRef.current[i]) peaksRef.current[i] = nextVal;
          else peaksRef.current[i] = Math.max(nextVal, peaksRef.current[i] - 0.012);

          const x = startX + i * (barW + gap);
          const barH = Math.max(1.5, nextVal * maxBarH);
          const alpha = Math.min(0.95, (0.26 + nextVal * 0.68) * safeIntensity);

          // Upward luminous filament bar
          const grad = ctx.createLinearGradient(0, baselineY - barH, 0, baselineY);
          grad.addColorStop(0, `rgba(${rf},${gf},${bf},${alpha.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${r1},${g1},${b1},${(alpha * 0.86).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${r2},${g2},${b2},${(alpha * 0.45).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, baselineY - barH, barW, barH, 1);
          ctx.fill();

          // Delicate floating peak dot on taller active bars
          if (peaksRef.current[i] > 0.22 && active) {
            const py = baselineY - peaksRef.current[i] * maxBarH - 3.5;
            ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, alpha * 0.72).toFixed(3)})`;
            ctx.fillRect(x, py, barW, 1.5);
          }

          // Subtle mirrored reflection fading down gracefully
          const refH = barH * 0.45;
          const rGrad = ctx.createLinearGradient(0, baselineY + 1, 0, baselineY + 1 + refH);
          rGrad.addColorStop(0, `rgba(${r1},${g1},${b1},${(alpha * 0.34).toFixed(3)})`);
          rGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rGrad;
          ctx.fillRect(x, baselineY + 1.5, barW, refH);
        }

        // Whisper-thin hairline baseline fading smoothly left & right
        const lineGrad = ctx.createLinearGradient(startX, 0, startX + totalW, 0);
        lineGrad.addColorStop(0, 'rgba(255,255,255,0)');
        lineGrad.addColorStop(0.5, `rgba(${rf},${gf},${bf},${(0.24 * safeIntensity).toFixed(3)})`);
        lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lineGrad;
        ctx.fillRect(startX, baselineY, totalW, 0.8);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [mode, intensity, accentColor, secondaryColor, fontColor, audioRef]);

  if (mode === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{
        WebkitMaskImage:
          'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 12%, rgba(0,0,0,1) 88%, rgba(0,0,0,0) 100%)',
        maskImage:
          'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 12%, rgba(0,0,0,1) 88%, rgba(0,0,0,0) 100%)',
      }}
    />
  );
}
