import React, { useEffect, useRef } from 'react';

function hexToRgb(hex = '#3f5eff') {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [63, 94, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Maps a normalized perimeter arc distance s in [0, totalPerim) to (x, y)
 * around a rounded rectangle (so luminous plasma orbs glide around corners seamlessly
 * with ZERO conic-gradient sticker seams!).
 */
function sampleRoundedRect(s, w, h, r) {
  const cr = Math.max(0, Math.min(r, w / 2, h / 2));
  const topLen = Math.max(0, w - 2 * cr);
  const sideLen = Math.max(0, h - 2 * cr);
  const arcLen = (Math.PI / 2) * cr;
  const total = 2 * topLen + 2 * sideLen + 4 * arcLen;
  let d = ((s % total) + total) % total;

  // Top edge (left -> right)
  if (d < topLen) return { x: cr + d, y: 0, nx: 0, ny: 1 };
  d -= topLen;
  // Top-right corner
  if (d < arcLen) {
    const a = -Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
    return { x: w - cr + Math.cos(a) * cr, y: cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) };
  }
  d -= arcLen;
  // Right edge (top -> bottom)
  if (d < sideLen) return { x: w, y: cr + d, nx: -1, ny: 0 };
  d -= sideLen;
  // Bottom-right corner
  if (d < arcLen) {
    const a = (d / arcLen) * (Math.PI / 2);
    return { x: w - cr + Math.cos(a) * cr, y: h - cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) };
  }
  d -= arcLen;
  // Bottom edge (right -> left)
  if (d < topLen) return { x: w - cr - d, y: h, nx: 0, ny: -1 };
  d -= topLen;
  // Bottom-left corner
  if (d < arcLen) {
    const a = Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
    return { x: cr + Math.cos(a) * cr, y: h - cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) };
  }
  d -= arcLen;
  // Left edge (bottom -> top)
  if (d < sideLen) return { x: 0, y: h - cr - d, nx: 1, ny: 0 };
  d -= sideLen;
  // Top-left corner
  const a = Math.PI + (d / Math.max(0.001, arcLen)) * (Math.PI / 2);
  return { x: cr + Math.cos(a) * cr, y: cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) };
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const cr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.lineTo(x + w - cr, y);
  ctx.arcTo(x + w, y, x + w, y + cr, cr);
  ctx.lineTo(x + w, y + h - cr);
  ctx.arcTo(x + w, y + h, x + w - cr, y + h, cr);
  ctx.lineTo(x + cr, y + h);
  ctx.arcTo(x, y + h, x, y + h - cr, cr);
  ctx.lineTo(x, y + cr);
  ctx.arcTo(x, y, x + cr, y, cr);
  ctx.closePath();
}

/**
 * Lumn-inspired OLED Perimeter Halo & Travelling Plasma Orbs (rendered via high-DPI <canvas>).
 * Replaces the old conic-gradient sticker border with real feathered rounded-rect light strips,
 * 3 organic travelling luminous orbs casting inward volumetric glow onto pure dark glass,
 * and zero hard seams around corners.
 */
export default function AmbientEdgeGlow({
  enabled = true,
  primaryColor = '#3f5eff',
  secondaryColor = '#7b4dff',
  tertiaryColor = '#0ea5e9',
  intensity = 0.85,
  thickness = 2,
  blur = 24,
  style = 'flow', // 'flow' (光团环游) | 'wave' (四边涌动) | 'breathe' (静谧呼吸)
  speed = 1.0,
  flashEnabled = true,
  flashIntensity = 0.65,
  energy = 0,
  isPlaying = false,
  obsidianMode = false,
}) {
  const canvasRef = useRef(null);
  const liveRef = useRef({ energy: 0, isPlaying: false, intensity: 0.85, flashIntensity: 0.65 });
  liveRef.current = { energy, isPlaying, intensity, flashIntensity };

  useEffect(() => {
    if (!enabled || intensity <= 0) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = Math.max(200, window.innerWidth);
      h = Math.max(150, window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const [r1, g1, b1] = hexToRgb(primaryColor);
    const [r2, g2, b2] = hexToRgb(secondaryColor);
    const [r3, g3, b3] = hexToRgb(tertiaryColor || secondaryColor);
    const safeSpeed = Math.max(0.2, Math.min(3, speed || 1));
    const coreW = Math.max(1.2, Math.min(6, Number(thickness) || 2));
    const bleedR = Math.max(38, Math.min(180, (Number(blur) || 24) * 3.1));
    const cornerR = 14;

    // 3 independent organic luminous plasma comets travelling along the perimeter
    const orbs = [
      { offset: 0.02, vel: 0.088, dir: 1, rgb: [r1, g1, b1], tailCount: 44, tailStep: 0.0024, bleedMul: 1.08, hotWhite: 0.92 },
      { offset: 0.37, vel: 0.064, dir: -1, rgb: [r2, g2, b2], tailCount: 38, tailStep: 0.0023, bleedMul: 0.92, hotWhite: 0.72 },
      { offset: 0.71, vel: 0.049, dir: 1, rgb: [r3, g3, b3], tailCount: 34, tailStep: 0.0022, bleedMul: 0.8, hotWhite: 0.58 },
    ];

    const startTime = performance.now();

    const draw = (now) => {
      rafId = requestAnimationFrame(draw);
      const t = (now - startTime) / 1000;
      const lv = liveRef.current;
      const e = Math.max(0, Math.min(1, lv.energy || 0));
      const inten = Math.max(0, Math.min(1.5, lv.intensity ?? 0.85));
      const gate = Math.min(1, inten);
      const playBoost = lv.isPlaying ? 0.85 + e * 0.6 : 0.62;
      const obsidianBoost = obsidianMode ? 1.25 : 1.0;

      const cr = cornerR;
      const totalPerim = 2 * (w - 2 * cr) + 2 * (h - 2 * cr) + 2 * Math.PI * cr;

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';

      // 1) Base delicate continuous OLED ambient tube hugging the bezel (never looks like a thick flat stripe)
      const baseBreath = style === 'breathe' ? 0.65 + 0.35 * Math.sin(t * 1.45 * safeSpeed) : 0.82 + e * 0.25;
      const baseAlpha = Math.min(0.62, 0.26 * gate * baseBreath * obsidianBoost);
      ctx.save();
      traceRoundedRect(ctx, 1, 1, w - 2, h - 2, cr);
      ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${(baseAlpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = coreW + 14;
      ctx.filter = `blur(${Math.max(10, Math.round(blur * 0.5))}px)`;
      ctx.stroke();

      ctx.filter = `blur(${Math.max(2, Math.round(blur * 0.14))}px)`;
      ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${(baseAlpha * 0.92).toFixed(3)})`;
      ctx.lineWidth = coreW + 1.5;
      ctx.stroke();

      // Subtle razor-clean glass edge filament (deep royal indigo/primary, never harsh neon sticker)
      ctx.filter = 'none';
      ctx.strokeStyle = `rgba(${Math.min(255, r1 + 35)}, ${Math.min(255, g1 + 35)}, ${Math.min(255, b1 + 45)}, ${(Math.min(0.88, 0.42 * gate * baseBreath * obsidianBoost)).toFixed(3)})`;
      ctx.lineWidth = coreW * 0.72;
      ctx.stroke();
      ctx.restore();

      // 2) Additive volumetric light layer
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      if (style === 'flow') {
        // Real travelling Lumn plasma orbs with inward volumetric room bleed + hot white-ice core!
        for (const orb of orbs) {
          const headFrac = orb.offset + t * orb.vel * safeSpeed * orb.dir;
          const headPt = sampleRoundedRect(headFrac * totalPerim, w, h, cr);
          const [or, og, ob] = orb.rgb;

          // Wide feathered inward LED bleed illuminating the pitch-black glass
          const localBleed = bleedR * orb.bleedMul * (0.9 + e * 0.35);
          const bleedGrad = ctx.createRadialGradient(
            headPt.x + headPt.nx * 8,
            headPt.y + headPt.ny * 8,
            2,
            headPt.x + headPt.nx * 26,
            headPt.y + headPt.ny * 26,
            localBleed
          );
          const bAlpha = Math.min(0.75, 0.34 * inten * playBoost * obsidianBoost);
          bleedGrad.addColorStop(0, `rgba(${Math.min(255, or + 50)}, ${Math.min(255, og + 50)}, ${Math.min(255, ob + 60)}, ${bAlpha.toFixed(3)})`);
          bleedGrad.addColorStop(0.32, `rgba(${or}, ${og}, ${ob}, ${(bAlpha * 0.44).toFixed(3)})`);
          bleedGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bleedGrad;
          ctx.fillRect(headPt.x - localBleed - 30, headPt.y - localBleed - 30, (localBleed + 30) * 2, (localBleed + 30) * 2);

          // Tapered silk light trail hugging exact rounded-rectangle edges (even around corners!)
          for (let i = orb.tailCount; i >= 0; i--) {
            const frac = headFrac - i * orb.tailStep * orb.dir;
            const prevFrac = headFrac - (i + 1) * orb.tailStep * orb.dir;
            const pA = sampleRoundedRect(prevFrac * totalPerim, w, h, cr);
            const pB = sampleRoundedRect(frac * totalPerim, w, h, cr);
            // Guard wrap jump across corner seam
            if (Math.abs(pA.x - pB.x) > 120 || Math.abs(pA.y - pB.y) > 120) continue;
            const falloff = Math.pow(1 - i / (orb.tailCount + 1), 1.85);
            const wMix = falloff * orb.hotWhite;
            const crR = Math.round(or + (255 - or) * wMix);
            const crG = Math.round(og + (255 - og) * wMix);
            const crB = Math.round(ob + (255 - ob) * wMix);
            const sAlpha = Math.min(1, falloff * 0.92 * gate * playBoost);

            // Outer soft ribbon halo (butt cap + dense sampling eliminates dot beads!)
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.strokeStyle = `rgba(${or}, ${og}, ${ob}, ${(sAlpha * 0.28).toFixed(3)})`;
            ctx.lineWidth = coreW * 2.8 + falloff * 5.2;
            ctx.lineCap = 'butt';
            ctx.stroke();

            // Crisp glowing filament core
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.strokeStyle = `rgba(${crR}, ${crG}, ${crB}, ${sAlpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, coreW * (0.45 + falloff * 1.15));
            ctx.lineCap = 'butt';
            ctx.stroke();
          }

          // White-hot jewel glint riding the orb's nose
          const coreG = ctx.createRadialGradient(headPt.x, headPt.y, 0.5, headPt.x, headPt.y, 16);
          coreG.addColorStop(0, `rgba(255,255,255,${Math.min(0.95, 0.62 * gate * playBoost).toFixed(3)})`);
          coreG.addColorStop(0.35, `rgba(${or},${og},${ob},${Math.min(0.8, 0.48 * gate * playBoost).toFixed(3)})`);
          coreG.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = coreG;
          ctx.beginPath();
          ctx.arc(headPt.x, headPt.y, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (style === 'wave') {
        // Organic dual opposing harmonic swells along top/bottom & left/right
        const sX1 = w * (0.5 + 0.36 * Math.sin(t * 0.9 * safeSpeed));
        const sX2 = w * (0.5 - 0.36 * Math.sin(t * 0.72 * safeSpeed + 1.1));
        const sY1 = h * (0.5 + 0.34 * Math.cos(t * 0.8 * safeSpeed));
        const sY2 = h * (0.5 - 0.34 * Math.cos(t * 0.68 * safeSpeed + 0.9));
        const spots = [
          { x: sX1, y: 0, rgb: [r1, g1, b1], r: bleedR * 1.45 },
          { x: sX2, y: h, rgb: [r2, g2, b2], r: bleedR * 1.4 },
          { x: 0, y: sY1, rgb: [r3, g3, b3], r: bleedR * 1.2 },
          { x: w, y: sY2, rgb: [r2, g2, b2], r: bleedR * 1.2 },
        ];
        for (const sp of spots) {
          const gr = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, sp.r);
          const a = Math.min(0.72, 0.38 * inten * playBoost * obsidianBoost);
          gr.addColorStop(0, `rgba(255,255,255,${(a * 0.72).toFixed(3)})`);
          gr.addColorStop(0.22, `rgba(${sp.rgb[0]},${sp.rgb[1]},${sp.rgb[2]},${a.toFixed(3)})`);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gr;
          ctx.fillRect(sp.x - sp.r, sp.y - sp.r, sp.r * 2, sp.r * 2);
        }
      }

      // 3) Subtle periodic top & bottom white-ice crest kiss (only when flashEnabled)
      if (flashEnabled && (lv.flashIntensity ?? 0.65) > 0.02) {
        const fi = Math.min(1.5, lv.flashIntensity ?? 0.65);
        const topWave = 0.5 + 0.5 * Math.sin(t * 1.85 * safeSpeed);
        const topA = Math.min(0.55, Math.pow(topWave, 3.2) * (0.28 + e * 0.42) * fi);
        if (topA > 0.015) {
          const topX = w * (0.5 + 0.24 * Math.sin(t * 0.65 * safeSpeed));
          const tg = ctx.createRadialGradient(topX, 0, 2, topX, 0, bleedR * 1.2);
          tg.addColorStop(0, `rgba(255,255,255,${topA.toFixed(3)})`);
          tg.addColorStop(0.28, `rgba(${r1},${g1},${b1},${(topA * 0.55).toFixed(3)})`);
          tg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = tg;
          ctx.fillRect(topX - bleedR * 1.2, 0, bleedR * 2.4, bleedR * 1.2);
        }
      }

      // 4) Extra subtle bottom horizon spill in pure-black Obsidian mode (seamless elliptical falloff, zero cutoff line!)
      if (obsidianMode) {
        const spillR = w * 0.46;
        const sa = Math.min(0.28, (0.12 + e * 0.16) * gate);
        ctx.save();
        ctx.translate(w / 2, h);
        ctx.scale(1, 0.28);
        const sg = ctx.createRadialGradient(0, 0, 8, 0, 0, spillR);
        sg.addColorStop(0, `rgba(${r1},${g1},${b1},${sa.toFixed(3)})`);
        sg.addColorStop(0.42, `rgba(${r2},${g2},${b2},${(sa * 0.36).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, spillR, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, primaryColor, secondaryColor, tertiaryColor, intensity, thickness, blur, style, speed, flashEnabled, obsidianMode]);

  if (!enabled || intensity <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
