const cropCache = new Map();

/**
 * Cleans Windows Spotify SMTC thumbnails by detecting and cropping out the
 * black bottom separator bar + "Spotify" logo watermark strip (and matching
 * black left/right pillarbox margins). Returns a pure square cover dataURL.
 */
export async function cleanArtworkDataUrl(imageSrc, appId = '') {
  if (!imageSrc || typeof imageSrc !== 'string') return imageSrc;
  const isSpotify = String(appId || '').toLowerCase().includes('spotify');
  if (!isSpotify) return imageSrc;

  const cacheKey = `${imageSrc.length}:${imageSrc.slice(-32)}`;
  if (cropCache.has(cacheKey)) return cropCache.get(cacheKey);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (w < 64 || h < 64) return resolve(imageSrc);

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(imageSrc);
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        const rowBlackRatio = (y) => {
          let dark = 0;
          const step = Math.max(1, Math.floor(w / 60));
          let total = 0;
          for (let x = 0; x < w; x += step) {
            const idx = (y * w + x) * 4;
            const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
            if (lum < 7) dark++;
            total++;
          }
          return dark / Math.max(1, total);
        };

        const colBlackRatio = (x, maxY) => {
          let dark = 0;
          const step = Math.max(1, Math.floor(maxY / 60));
          let total = 0;
          for (let y = 0; y < maxY; y += step) {
            const idx = (y * w + x) * 4;
            const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
            if (lum < 7) dark++;
            total++;
          }
          return dark / Math.max(1, total);
        };

        // Scan bottom 30% upward to find the pure-black separator band above Spotify logo
        const minScanY = Math.floor(h * 0.68);
        let separatorTop = -1;
        let seenBand = false;
        for (let y = h - 1; y >= minScanY; y--) {
          const blackPct = rowBlackRatio(y);
          if (blackPct >= 0.96) {
            seenBand = true;
            separatorTop = y;
          } else if (seenBand) {
            // Reached actual album art above the black separator strip
            break;
          }
        }

        // If no clean black strip was found, check if standard Spotify 300x300 padding pattern exists
        if (separatorTop < 0 || separatorTop > h - 12) {
          cropCache.set(cacheKey, imageSrc);
          return resolve(imageSrc);
        }

        const cropH = Math.max(64, separatorTop);

        // Trim symmetric black side pillarboxes (Spotify centers 234x234 inside 300x300)
        let left = 0;
        while (left < w * 0.25 && colBlackRatio(left, cropH) >= 0.96) left++;
        let right = w - 1;
        while (right > w * 0.75 && colBlackRatio(right, cropH) >= 0.96) right--;

        const cropW = Math.max(64, right - left + 1);

        // Make output square-centered from the clean cropped region for crisp balanced framing
        const side = Math.min(cropW, cropH);
        const sx = left + Math.floor((cropW - side) / 2);
        const sy = Math.floor((cropH - side) / 2);

        const out = document.createElement('canvas');
        out.width = side;
        out.height = side;
        const octx = out.getContext('2d');
        if (!octx) return resolve(imageSrc);
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(canvas, sx, sy, side, side, 0, 0, side, side);

        const cleaned = out.toDataURL('image/png');
        if (cropCache.size > 40) cropCache.clear();
        cropCache.set(cacheKey, cleaned);
        resolve(cleaned);
      } catch {
        resolve(imageSrc);
      }
    };
    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}
