import fs from 'node:fs/promises';
import path from 'node:path';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const MISS_TTL_MS = 1000 * 60 * 30; // 30 min
const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

function cleanText(raw = '') {
  return String(raw)
    .replace(/\s*\((?:official\s*(?:music\s*)?video|official\s*audio|lyric\s*video|lyrics?|visualizer|hd|4k|audio|mv|explicit)\)\s*/gi, ' ')
    .replace(/\s*\[(?:official\s*(?:music\s*)?video|official\s*audio|lyric\s*video|lyrics?|visualizer|mv|explicit)\]\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(title, artist, album) {
  return `${cleanText(artist).toLowerCase()}::${cleanText(title).toLowerCase()}::${cleanText(album).toLowerCase()}`;
}

export class ArtworkService {
  constructor(rootDir) {
    this.cacheFile = path.join(rootDir, 'server', 'cache', 'artwork-cache.json');
    this.localMusicDir = path.join(rootDir, 'assets', 'local-music');
    this.cache = new Map();
    this.loaded = false;
  }

  async ensureLoaded() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = await fs.readFile(this.cacheFile, 'utf8');
      const obj = JSON.parse(raw);
      for (const [k, v] of Object.entries(obj)) {
        this.cache.set(k, v);
      }
    } catch {
      // no cache yet
    }
  }

  async persistCache() {
    try {
      await fs.mkdir(path.dirname(this.cacheFile), { recursive: true });
      await fs.writeFile(this.cacheFile, JSON.stringify(Object.fromEntries(this.cache.entries()), null, 2), 'utf8');
    } catch {
      // non-fatal
    }
  }

  async tryLocalSidecarImage(fileBase) {
    if (!fileBase) return null;
    try {
      const files = await fs.readdir(this.localMusicDir);
      const lowerBase = fileBase.toLowerCase();
      for (const ext of IMAGE_EXTS) {
        const hit = files.find((f) => f.toLowerCase() === `${lowerBase}${ext}`);
        if (hit) {
          const buf = await fs.readFile(path.join(this.localMusicDir, hit));
          const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          return {
            found: true,
            source: 'local-sidecar',
            dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
          };
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  async fetchItunesCoverDataUrl(query, targetTitle, targetArtist, country = '') {
    const params = new URLSearchParams({
      term: query,
      entity: 'song',
      limit: '6',
    });
    if (country) params.set('country', country);
    const url = `https://itunes.apple.com/search?${params.toString()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const resp = await fetch(url, { signal: controller.signal });
      if (!resp.ok) return null;
      const data = await resp.json();
      const results = Array.isArray(data.results) ? data.results : [];
      if (results.length === 0) return null;

      const tLow = targetTitle.toLowerCase();
      const aLow = targetArtist.toLowerCase();
      const alLow = '';
      const scored = results
        .filter((r) => Boolean(r.artworkUrl100))
        .map((r) => {
          let score = 0;
          const rTitle = String(r.trackName || '').toLowerCase();
          const rArtist = String(r.artistName || '').toLowerCase();
          const rExactTitle = rTitle === tLow;
          const rLooseTitle = tLow && (rTitle.includes(tLow) || tLow.includes(rTitle));
          const rExactArtist = aLow && rArtist === aLow;
          const rLooseArtist = aLow && (rArtist.includes(aLow) || aLow.includes(rArtist));

          if (rExactTitle) score += 50;
          else if (rLooseTitle && Math.min(rTitle.length, tLow.length) >= 4) score += 25;
          else score -= 40; // strongly penalize mismatched song titles (e.g. Off The Grid for BURN)

          if (rExactArtist) score += 45;
          else if (rLooseArtist) score += 25;
          else if (aLow) score -= 25;

          return { item: r, score, alLow };
        })
        .sort((a, b) => b.score - a.score);

      const best = scored[0];
      // Strict confidence gate so unrelated covers never replace the real album cover
      if (!best || best.score < 65 || !best.item?.artworkUrl100) return null;

      // Request studio-grade 1200x1200 official cover art (fallback to 600x600 if unavailable)
      const hiResUrl = best.item.artworkUrl100.replace(/\/\d+x\d+bb\./i, '/1200x1200bb.');
      let imgResp = await fetch(hiResUrl, { signal: controller.signal });
      let usedUrl = hiResUrl;
      if (!imgResp.ok) {
        usedUrl = best.item.artworkUrl100.replace(/\/\d+x\d+bb\./i, '/600x600bb.');
        imgResp = await fetch(usedUrl, { signal: controller.signal });
      }
      if (!imgResp.ok) return { found: true, source: 'itunes', imageUrl: usedUrl, dataUrl: null };
      const mime = imgResp.headers.get('content-type') || 'image/jpeg';
      const arrBuf = await imgResp.arrayBuffer();
      const dataUrl = `data:${mime};base64,${Buffer.from(arrBuf).toString('base64')}`;
      return {
        found: true,
        source: 'itunes-hd',
        imageUrl: usedUrl,
        matchedTrack: best.item.trackName,
        matchedArtist: best.item.artistName,
        dataUrl,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  clearTrackCache(title = '', artist = '', album = '') {
    if (!title) {
      this.cache.clear();
    } else {
      this.cache.delete(normalizeKey(title, artist, album));
      this.cache.delete(normalizeKey(title, artist, ''));
    }
    this.persistCache();
  }

  async getArtwork({ title, artist = '', album = '', fileBase = '', force = false }) {
    await this.ensureLoaded();
    const localHit = await this.tryLocalSidecarImage(fileBase);
    if (localHit) return localHit;

    const cTitle = cleanText(title);
    const cArtist = cleanText(artist);
    const cAlbum = cleanText(album);
    if (!cTitle) return { found: false, source: 'none', dataUrl: null };

    const key = normalizeKey(cTitle, cArtist, cAlbum);
    if (!force && this.cache.has(key)) {
      const entry = this.cache.get(key);
      const ttl = entry.found ? CACHE_TTL_MS : MISS_TTL_MS;
      if (Date.now() - entry.cachedAt < ttl) {
        return { ...entry, cached: true };
      }
    }

    const hasCjk = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(`${cTitle} ${cArtist} ${cAlbum}`);
    const countries = hasCjk ? ['TW', 'HK', 'US'] : ['US', 'TW'];
    const q = [cArtist, cTitle, cAlbum].filter(Boolean).join(' ');

    let hit = null;
    for (const cc of countries) {
      hit = await this.fetchItunesCoverDataUrl(q, cTitle, cArtist, cc);
      if (hit) break;
      if (cArtist) {
        hit = await this.fetchItunesCoverDataUrl(`${cArtist} ${cTitle}`, cTitle, cArtist, cc);
        if (hit) break;
      }
    }
    if (!hit) {
      hit = await this.fetchItunesCoverDataUrl(cTitle, cTitle, cArtist, countries[0]);
    }

    const result = hit
      ? { ...hit, cachedAt: Date.now() }
      : { found: false, source: 'itunes', dataUrl: null, imageUrl: null, cachedAt: Date.now() };

    this.cache.set(key, result);
    this.persistCache();
    return result;
  }
}
