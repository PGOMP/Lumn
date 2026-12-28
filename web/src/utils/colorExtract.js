const DEFAULT_PALETTE = {
  primary: '#3f5eff',
  secondary: '#7b4dff',
  tertiary: '#0ea5e9',
  glow: 'rgba(68, 92, 255, 0.72)',
};

function clamp(v, min = 0, max = 255) {
  return Math.max(min, Math.min(max, v));
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((x) => Math.round(clamp(x)).toString(16).padStart(2, '0')).join('')}`;
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h, s, l) {
  const hue = ((h % 1) + 1) % 1;
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [f(hue + 1 / 3) * 255, f(hue) * 255, f(hue - 1 / 3) * 255];
}

function normalizeAmbientTone(r, g, b, fallbackLight = 0.56) {
  const [h, s, l] = rgbToHsl(r, g, b);
  // Pure monochrome / grayscale cover: keep elegant silver-slate glow instead of forcing neon blue
  if (s < 0.09) {
    const neutralL = Math.max(0.46, Math.min(0.72, l < 0.25 ? 0.58 : l));
    return hslToRgb(h, Math.min(s, 0.1), neutralL);
  }
  // Vivid true-to-cover ambient lighting: preserve exact hue, lift deep dark colors so halos breathe warmly
  const targetS = Math.max(0.38, Math.min(0.86, s * 1.18));
  const targetL = Math.max(0.46, Math.min(0.68, l < 0.28 ? fallbackLight : l > 0.78 ? 0.64 : l * 1.05));
  return hslToRgb(h, targetS, targetL);
}

/**
 * Extracts a harmonious 3-color ambient lighting palette directly from the album cover
 * using hue-bucket histogram clustering (true to warm, crimson, gold, green, blue, and B&W covers).
 */
export async function extractAmbientPalette(imageSrc) {
  if (!imageSrc) return DEFAULT_PALETTE;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(DEFAULT_PALETTE);
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // 12 hue buckets (30° each) + average fallback for B&W / dark albums
        const buckets = Array.from({ length: 12 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
        let avgR = 0;
        let avgG = 0;
        let avgB = 0;
        let totalCount = 0;
        let chromaticWeight = 0;

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          avgR += r;
          avgG += g;
          avgB += b;
          totalCount++;

          const [h, s, l] = rgbToHsl(r, g, b);
          // Skip extreme crushed black or pure white glare when picking accents
          if (l < 0.08 || l > 0.94 || s < 0.1) continue;

          const bIdx = Math.min(11, Math.floor(h * 12));
          const weight = (0.35 + s * 1.9) * (1 - Math.abs(l - 0.48) * 0.9);
          buckets[bIdx].weight += weight;
          buckets[bIdx].r += r * weight;
          buckets[bIdx].g += g * weight;
          buckets[bIdx].b += b * weight;
          chromaticWeight += weight;
        }

        if (totalCount === 0) return resolve(DEFAULT_PALETTE);

        avgR /= totalCount;
        avgG /= totalCount;
        avgB /= totalCount;

        // Pick top distinct hue clusters
        const ranked = buckets
          .map((bk, idx) => ({
            idx,
            weight: bk.weight,
            rgb: bk.weight > 0 ? [bk.r / bk.weight, bk.g / bk.weight, bk.b / bk.weight] : [avgR, avgG, avgB],
          }))
          .filter((bk) => bk.weight > 0)
          .sort((a, b) => b.weight - a.weight);

        // If album cover is almost pure monochrome / B&W / smoky gray
        if (ranked.length === 0 || chromaticWeight < totalCount * 0.04) {
          const [nr, ng, nb] = normalizeAmbientTone(avgR, avgG, avgB, 0.56);
          const [h] = rgbToHsl(nr, ng, nb);
          const [sr, sg, sb] = hslToRgb(h, 0.08, 0.4);
          const [tr, tg, tb] = hslToRgb(h, 0.06, 0.68);
          return resolve({
            primary: rgbToHex(nr, ng, nb),
            secondary: rgbToHex(sr, sg, sb),
            tertiary: rgbToHex(tr, tg, tb),
            glow: `rgba(${Math.round(nr)}, ${Math.round(ng)}, ${Math.round(nb)}, 0.68)`,
          });
        }

        const primaryRaw = ranked[0].rgb;
        const secondaryCandidate =
          ranked.find((bk) => {
            const dist = Math.min(Math.abs(bk.idx - ranked[0].idx), 12 - Math.abs(bk.idx - ranked[0].idx));
            return dist >= 2 && bk.weight > ranked[0].weight * 0.22;
          }) || ranked[1];

        const [pr, pg, pb] = normalizeAmbientTone(primaryRaw[0], primaryRaw[1], primaryRaw[2], 0.54);
        const [ph, ps, pl] = rgbToHsl(pr, pg, pb);

        let sr, sg, sb;
        if (secondaryCandidate) {
          [sr, sg, sb] = normalizeAmbientTone(
            secondaryCandidate.rgb[0],
            secondaryCandidate.rgb[1],
            secondaryCandidate.rgb[2],
            0.46
          );
        } else {
          // Harmonious analogous hue shift when cover is strongly monochromatic-colored (e.g. all red or all blue)
          [sr, sg, sb] = hslToRgb(ph + 0.08, Math.max(0.35, ps * 0.9), Math.max(0.38, pl * 0.85));
        }

        const [tr, tg, tb] = hslToRgb(ph - 0.07, Math.max(0.28, ps * 0.78), Math.min(0.68, pl + 0.08));

        resolve({
          primary: rgbToHex(pr, pg, pb),
          secondary: rgbToHex(sr, sg, sb),
          tertiary: rgbToHex(tr, tg, tb),
          glow: `rgba(${Math.round(pr)}, ${Math.round(pg)}, ${Math.round(pb)}, 0.74)`,
        });
      } catch {
        resolve(DEFAULT_PALETTE);
      }
    };
    img.onerror = () => resolve(DEFAULT_PALETTE);
    img.src = imageSrc;
  });
}
