const surfaceCache = new Map();

/**
 * Generates a subtle, silky dark obsidian liquid backdrop tinted by the active
 * album palette so RippleDistortion remains visibly fluid and luminous even in
 * pure black modes (Immersive Mode / Pure background).
 */
export function getPureModeRippleSurface(primary = '#3f5eff', secondary = '#7b4dff') {
  const key = `${primary}|${secondary}`;
  if (surfaceCache.has(key)) return surfaceCache.get(key);

  const w = 960;
  const h = 540;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep obsidian base
  ctx.fillStyle = '#030308';
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal liquid silk gradients so displacement refraction reads clearly
  const g1 = ctx.createRadialGradient(w * 0.28, h * 0.36, 10, w * 0.28, h * 0.36, w * 0.56);
  g1.addColorStop(0, `${primary}4a`);
  g1.addColorStop(0.55, `${primary}14`);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.74, h * 0.62, 10, w * 0.74, h * 0.62, w * 0.58);
  g2.addColorStop(0, `${secondary}44`);
  g2.addColorStop(0.55, `${secondary}12`);
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Delicate satin bands so caustic ripples bend visible soft light waves
  for (let i = 0; i < 6; i++) {
    const y = (h / 6) * i + 30;
    const grad = ctx.createLinearGradient(0, y - 48, 0, y + 48);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, i % 2 === 0 ? `${primary}16` : 'rgba(255,255,255,0.045)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, y - 48);
    for (let x = 0; x <= w; x += 60) {
      ctx.lineTo(x, y - 48 + Math.sin(x * 0.008 + i * 1.4) * 28);
    }
    for (let x = w; x >= 0; x -= 60) {
      ctx.lineTo(x, y + 48 + Math.sin(x * 0.008 + i * 1.4) * 28);
    }
    ctx.closePath();
    ctx.fill();
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  if (surfaceCache.size > 16) surfaceCache.clear();
  surfaceCache.set(key, dataUrl);
  return dataUrl;
}
