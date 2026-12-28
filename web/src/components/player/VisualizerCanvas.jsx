import React, { useEffect, useRef } from 'react';

/**
 * Center-out voiceprint spectrum visualizer.
 * - Uses 100% real multi-band FFT (no fake sine overlay!) when live audio loopback,
 *   Mode C local playback, or Demo synth AnalyserNode is attached.
 * - Falls back to gentle harmonic wave simulation only when no real analyser exists yet.
 */
export default function VisualizerCanvas({
  analyser = null,
  isPlaying = false,
  accentColor = '#3f5eff',
  bars = 36,
  className = '',
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let dataArray = new Uint8Array(analyser?.frequencyBinCount || 128);
    const smoothed = new Float32Array(bars);

    const draw = (now) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(120, Math.floor(rect.width * dpr));
      const targetH = Math.max(24, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let hasRealData = false;
      if (analyser && isPlaying) {
        if (dataArray.length !== analyser.frequencyBinCount) {
          dataArray = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(dataArray);
        hasRealData = true;
      }

      const gap = canvas.width * 0.012;
      const barW = (canvas.width - gap * (bars - 1)) / bars;
      const t = now / 1000;
      const binCount = dataArray.length;
      const maxUsefulBin = Math.min(binCount - 1, Math.max(32, Math.floor(binCount * 0.42)));

      for (let i = 0; i < bars; i++) {
        let target = 0.075;
        // Symmetric center-out voiceprint envelope (bass center -> vocal mids -> crisp highs)
        const distFromCenter = Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2 || 1);
        const arch = Math.pow(Math.max(0.08, Math.cos(distFromCenter * Math.PI * 0.48)), 0.85);

        if (hasRealData) {
          // Average a narrow frequency window per bar so motion is musical and jitter-free
          const startRatio = Math.pow(distFromCenter, 1.55);
          const spanBins = Math.max(1, Math.floor(maxUsefulBin / Math.max(10, bars * 0.5)));
          const binStart = Math.min(maxUsefulBin - spanBins, 1 + Math.floor(startRatio * (maxUsefulBin - 2)));
          let sum = 0;
          let count = 0;
          for (let b = binStart; b < binStart + spanBins && b < binCount; b++) {
            sum += dataArray[b];
            count++;
          }
          const avg = count > 0 ? sum / (count * 255) : 0;
          const kickPunch = (dataArray[1] + dataArray[2]) / (2 * 255);
          // Pure real audio dynamics with soft-knee gain and subtle tapered voiceprint arch
          const bandEnergy = Math.min(1, Math.pow(avg, 0.86) * 1.18);
          const centerLift = kickPunch * Math.max(0, 1 - distFromCenter * 1.25) * 0.24;
          target = Math.max(0.075, Math.min(1, (bandEnergy * 0.88 + centerLift) * (0.36 + 0.64 * arch)));
        } else if (isPlaying) {
          // Fallback simulation (only used in browser before live system audio capture is enabled)
          target =
            0.11 +
            arch *
              (0.28 +
                0.24 * Math.sin(t * 3.1 + i * 0.48) +
                0.18 * Math.cos(t * 5.2 - i * 0.31));
        }

        // Fast snappy attack when beat hits, silky smooth decay afterward
        const rate = target > smoothed[i] ? 0.52 : 0.2;
        smoothed[i] = smoothed[i] + (target - smoothed[i]) * rate;

        const h = Math.max(3 * dpr, smoothed[i] * canvas.height * 0.92);
        const x = i * (barW + gap);
        const y = (canvas.height - h) / 2;

        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, '#ffffffcc');
        grad.addColorStop(0.55, `${accentColor}dd`);
        grad.addColorStop(1, `${accentColor}44`);
        ctx.fillStyle = grad;

        ctx.beginPath();
        const r = Math.min(barW / 2, h / 2);
        ctx.roundRect(x, y, barW, h, r);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [analyser, isPlaying, accentColor, bars]);

  return <canvas ref={canvasRef} className={`h-8 w-56 ${className}`} />;
}
