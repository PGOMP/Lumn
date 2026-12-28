import React, { useEffect, useRef } from 'react';

/**
 * React Bits style Aurora ambient background rendered smoothly on Canvas2D.
 * Reacts subtly to pointer drift and live audio energy.
 */
export default function Aurora({
  colorStops = ['#2f54eb', '#6d28d9', '#0ea5e9'],
  opacity = 0.38,
  speed = 1,
  energy = 0,
  className = '',
}) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.4 });
  const energyRef = useRef(0);

  useEffect(() => {
    energyRef.current = energy;
  }, [energy]);

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current.x = e.clientX / Math.max(1, window.innerWidth);
      pointerRef.current.y = e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let start = performance.now();

    const resize = () => {
      const scale = 0.35; // low-res upscale produces silky natural blur
      canvas.width = Math.max(240, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(160, Math.floor(window.innerHeight * scale));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now) => {
      const t = ((now - start) / 1000) * speed * 0.35;
      const w = canvas.width;
      const h = canvas.height;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const e = Math.min(1, energyRef.current);

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'screen';

      const blobs = [
        {
          cx: w * (0.28 + Math.sin(t * 0.9) * 0.16 + (px - 0.5) * 0.12),
          cy: h * (0.24 + Math.cos(t * 0.7) * 0.14 + (py - 0.5) * 0.08),
          r: Math.max(w, h) * (0.42 + e * 0.12),
          color: colorStops[0] || '#2f54eb',
        },
        {
          cx: w * (0.72 + Math.cos(t * 0.8 + 1.4) * 0.18 - (px - 0.5) * 0.1),
          cy: h * (0.38 + Math.sin(t * 1.1) * 0.18 + (py - 0.5) * 0.1),
          r: Math.max(w, h) * (0.44 + e * 0.15),
          color: colorStops[1] || '#6d28d9',
        },
        {
          cx: w * (0.5 + Math.sin(t * 0.6 + 2.8) * 0.24),
          cy: h * (0.8 + Math.cos(t * 0.9 + 0.7) * 0.12),
          r: Math.max(w, h) * (0.4 + e * 0.14),
          color: colorStops[2] || '#0ea5e9',
        },
      ];

      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, b.r);
        g.addColorStop(0, `${b.color}cc`);
        g.addColorStop(0.5, `${b.color}44`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [colorStops.join('|'), speed]);

  return (
    <canvas
      ref={canvasRef}
      style={{ opacity, filter: 'blur(44px)' }}
      className={`pointer-events-none fixed inset-0 h-full w-full transition-opacity duration-700 ${className}`}
    />
  );
}
