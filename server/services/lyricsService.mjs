import fs from 'node:fs/promises';
import path from 'node:path';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days for hits
const MISS_TTL_MS = 1000 * 60 * 2; // 2 min for misses (never lock out retries!)
const CACHE_VERSION = 2;
const CJK_RE = /[\u2e80-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
const VARIANT_NOISE_RE = /(dj|remix|cover|karaoke|伴奏|纯音乐|純音樂|翻唱|live|现场|現場|concert|instrumental|sped\s*up|slowed|专属|專屬|剪辑|剪輯|mashup)/i;
const REQ_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
};

function cleanText(raw = '') {
  return String(raw)
    .replace(
      /\s*\((?:official\s*(?:music\s*)?video|official\s*audio|lyric\s*video|lyrics?|visualizer|hd|4k|audio|mv|explicit|clean)\)\s*/gi,
      ' '
    )
    .replace(
      /\s*\[(?:official\s*(?:music\s*)?video|official\s*audio|lyric\s*video|lyrics?|visualizer|mv|explicit|clean)\]\s*/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function stripFeat(raw = '') {
  return cleanText(raw)
    .replace(/\s*\((?:feat\.?|ft\.?|featuring)\s+[^)]*\)\s*/gi, ' ')
    .replace(/\s*\[(?:feat\.?|ft\.?|featuring)\s+[^\]]*\]\s*/gi, ' ')
    .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i, '')
    .replace(/\s+-\s+(?:remaster(?:ed)?|radio\s*edit|single\s*version|album\s*version|deluxe).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(title, artist) {
  return `v${CACHE_VERSION}::${cleanText(artist).toLowerCase()}::${cleanText(title).toLowerCase()}`;
}

function countTimestampLines(lrc = '') {
  if (!lrc) return 0;
  const matches = String(lrc).match(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g);
  return matches ? matches.length : 0;
}

function normalizeLrcText(raw = '') {
  return String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

function scoreCandidate({ candTitle = '', candArtist = '', candDurationSec = 0, targetTitle = '', targetArtist = '', targetDurationSec = 0 }) {
  let score = 0;
  const ct = candTitle.toLowerCase();
  const ca = candArtist.toLowerCase();
  const tt = stripFeat(targetTitle).toLowerCase();
  const ta = stripFeat(targetArtist).toLowerCase();

  // Duration closeness is super reliable across Simplified/Traditional Chinese!
  if (targetDurationSec > 0 && candDurationSec > 0) {
    const diff = Math.abs(candDurationSec - targetDurationSec);
    if (diff <= 2) score += 45;
    else if (diff <= 5) score += 32;
    else if (diff <= 12) score += 16;
    else if (diff <= 25) score -= 5;
    else score -= 35;
  }

  // Exact or substring match for title/artist (ASCII/exact CJK boost)
  if (tt && ct) {
    if (ct === tt || ct.replace(/\s+/g, '') === tt.replace(/\s+/g, '')) score += 35;
    else if (ct.includes(tt) || tt.includes(ct)) score += 20;
    else {
      // Check ASCII word overlap for mixed names like "Yamy郭穎"
      const latinTokens = tt.match(/[a-z0-9]{2,}/g) || [];
      if (latinTokens.length > 0 && latinTokens.some((tok) => ct.includes(tok))) score += 12;
    }
  }
  if (ta && ca) {
    if (ca === ta || ca.includes(ta) || ta.includes(ca)) score += 25;
    else {
      const latinTokens = ta.match(/[a-z0-9]{2,}/g) || [];
      if (latinTokens.length > 0 && latinTokens.some((tok) => ca.includes(tok))) score += 14;
    }
  }

  // Penalize covers/DJ/remix/karaoke/live/fan-edit versions unless requested in target title
  const wantVariant = VARIANT_NOISE_RE.test(targetTitle);
  if (!wantVariant && VARIANT_NOISE_RE.test(candTitle)) {
    score -= 36;
  }
  if (!/[\(\（]/.test(targetTitle) && /[\(\（]/.test(candTitle)) {
    score -= 10;
  }

  return score;
}

async function fetchJsonWithTimeout(url, headers = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { headers: { ...REQ_HEADERS, ...headers }, signal: controller.signal });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export class LyricsService {
  constructor(rootDir) {
    this.cacheFile = path.join(rootDir, 'server', 'cache', 'lyrics-cache.json');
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
      // No cache yet
    }
  }

  async persistCache() {
    try {
      await fs.mkdir(path.dirname(this.cacheFile), { recursive: true });
      const obj = Object.fromEntries(this.cache.entries());
      await fs.writeFile(this.cacheFile, JSON.stringify(obj, null, 2), 'utf8');
    } catch {
      // Non-fatal
    }
  }

  async tryLocalLrc(title, artist, fileBase = '') {
    try {
      const files = await fs.readdir(this.localMusicDir);
      const lrcFiles = files.filter((f) => f.toLowerCase().endsWith('.lrc'));
      const candidates = [];
      if (fileBase) candidates.push(`${fileBase}.lrc`.toLowerCase());
      if (title) candidates.push(`${title}.lrc`.toLowerCase());
      if (artist && title) candidates.push(`${artist} - ${title}.lrc`.toLowerCase());

      for (const c of candidates) {
        const match = lrcFiles.find((f) => f.toLowerCase() === c);
        if (match) {
          const content = normalizeLrcText(await fs.readFile(path.join(this.localMusicDir, match), 'utf8'));
          if (content) {
            return {
              found: true,
              source: 'local-lrc',
              trackName: title || path.basename(match, path.extname(match)),
              artistName: artist || '',
              syncedLyrics: /\[\d{1,2}:\d{2}/.test(content) ? content : null,
              plainLyrics: content,
              instrumental: false,
            };
          }
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  async tryLrclib(title, artist, album, durationSec) {
    const simpleTitle = stripFeat(title);
    const params = new URLSearchParams();
    params.set('track_name', title);
    if (artist) params.set('artist_name', artist);
    if (album) params.set('album_name', album);
    if (durationSec > 0) params.set('duration', String(Math.round(durationSec)));

    let data = await fetchJsonWithTimeout(
      `https://lrclib.net/api/get?${params.toString()}`,
      { 'User-Agent': 'PGMusic/0.1 (local desktop preview)' },
      5500
    );

    if (!data || (!data.syncedLyrics && !data.plainLyrics && !data.instrumental)) {
      const queries = [];
      if (artist) queries.push(`${artist} ${title}`);
      if (artist && simpleTitle && simpleTitle !== title) queries.push(`${artist} ${simpleTitle}`);
      queries.push(simpleTitle || title);

      for (const q of queries) {
        const list = await fetchJsonWithTimeout(
          `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`,
          { 'User-Agent': 'PGMusic/0.1 (local desktop preview)' },
          5500
        );
        if (!Array.isArray(list) || list.length === 0) continue;

        const scored = list
          .map((item) => {
            let s = scoreCandidate({
              candTitle: item.trackName || '',
              candArtist: item.artistName || '',
              candDurationSec: item.duration || 0,
              targetTitle: title,
              targetArtist: artist,
              targetDurationSec: durationSec,
            });
            if (item.syncedLyrics && countTimestampLines(item.syncedLyrics) >= 3) s += 38;
            else if (item.plainLyrics) s += 8;
            else s -= 20;
            return { item, score: s };
          })
          .sort((a, b) => b.score - a.score);

        if (scored[0] && scored[0].score >= 22) {
          data = scored[0].item;
          break;
        }
      }
    }

    if (!data) return null;
    const synced = normalizeLrcText(data.syncedLyrics || '');
    const plain = normalizeLrcText(data.plainLyrics || '');
    if (!synced && !plain && !data.instrumental) return null;
    if (synced && countTimestampLines(synced) < 3 && !plain && !data.instrumental) return null;

    return {
      found: true,
      source: 'lrclib',
      trackName: data.trackName || title,
      artistName: data.artistName || artist,
      albumName: data.albumName || album,
      duration: data.duration || durationSec,
      syncedLyrics: countTimestampLines(synced) >= 3 ? synced : null,
      plainLyrics: plain || null,
      instrumental: Boolean(data.instrumental),
      cachedAt: Date.now(),
    };
  }

  async tryKugou(title, artist, durationSec) {
    const simpleTitle = stripFeat(title);
    const simpleArtist = stripFeat(artist).split(/[,/&、]/)[0].trim();
    const keyword = simpleArtist ? `${simpleArtist} ${simpleTitle}` : simpleTitle;
    const searchUrl = `https://mobileservice.kugou.com/api/v3/search/song?format=json&keyword=${encodeURIComponent(
      keyword
    )}&page=1&pagesize=8`;
    const search = await fetchJsonWithTimeout(searchUrl, {}, 5500);
    const info = search?.data?.info;
    if (!Array.isArray(info) || info.length === 0) return null;

    const ranked = info
      .map((item) => ({
        item,
        score: scoreCandidate({
          candTitle: item.songname || '',
          candArtist: item.singername || '',
          candDurationSec: item.duration || 0,
          targetTitle: title,
          targetArtist: artist,
          targetDurationSec: durationSec,
        }),
      }))
      .sort((a, b) => b.score - a.score);

    const minScore = durationSec > 0 ? 12 : 0;
    // Check top 3 matching songs for an actual synced LRC candidate
    for (const { item, score } of ranked.slice(0, 3)) {
      if (score < minScore || !item.hash) continue;
      const kw = `${item.singername || simpleArtist}-${item.songname || simpleTitle}`;
      const durMs = Math.round((item.duration || durationSec || 0) * 1000);
      const lrcSearchUrl = `https://krcs.kugou.com/search?ver=1&man=yes&client=mobi&keyword=${encodeURIComponent(
        kw
      )}&duration=${durMs}&hash=${encodeURIComponent(item.hash)}`;
      const lrcSearch = await fetchJsonWithTimeout(lrcSearchUrl, {}, 5000);
      const cand = lrcSearch?.candidates?.[0];
      if (!cand?.id || !cand?.accesskey) continue;

      const dlUrl = `https://krcs.kugou.com/download?ver=1&client=pc&id=${encodeURIComponent(
        cand.id
      )}&accesskey=${encodeURIComponent(cand.accesskey)}&fmt=lrc&charset=utf8`;
      const dl = await fetchJsonWithTimeout(dlUrl, {}, 5000);
      if (!dl?.content) continue;
      const decoded = normalizeLrcText(Buffer.from(dl.content, 'base64').toString('utf8'));
      if (countTimestampLines(decoded) >= 3) {
        return {
          found: true,
          source: 'kugou',
          trackName: item.songname || title,
          artistName: item.singername || artist,
          albumName: item.album_name || '',
          duration: item.duration || durationSec,
          syncedLyrics: decoded,
          plainLyrics: decoded,
          instrumental: false,
          cachedAt: Date.now(),
        };
      }
    }
    return null;
  }

  async tryNetEase(title, artist, durationSec) {
    const simpleTitle = stripFeat(title);
    const simpleArtist = stripFeat(artist).split(/[,/&、]/)[0].trim();
    const keyword = simpleArtist ? `${simpleArtist} ${simpleTitle}` : simpleTitle;
    const searchUrl = `https://music.163.com/api/search/get?s=${encodeURIComponent(keyword)}&type=1&limit=8`;
    const search = await fetchJsonWithTimeout(
      searchUrl,
      { Referer: 'https://music.163.com/' },
      5500
    );
    const songs = search?.result?.songs;
    if (!Array.isArray(songs) || songs.length === 0) return null;

    const ranked = songs
      .map((song) => {
        const artistNames = Array.isArray(song.artists) ? song.artists.map((a) => a.name).join(' ') : '';
        return {
          song,
          artistNames,
          durSec: Math.round((song.duration || 0) / 1000),
          score: scoreCandidate({
            candTitle: song.name || '',
            candArtist: artistNames,
            candDurationSec: Math.round((song.duration || 0) / 1000),
            targetTitle: title,
            targetArtist: artist,
            targetDurationSec: durationSec,
          }),
        };
      })
      .sort((a, b) => b.score - a.score);

    const minScore = durationSec > 0 ? 12 : 0;
    for (const { song, artistNames, durSec, score } of ranked.slice(0, 3)) {
      if (score < minScore || !song.id) continue;
      const lrcUrl = `https://music.163.com/api/song/lyric?id=${encodeURIComponent(song.id)}&lv=1&tv=-1`;
      const lrcJson = await fetchJsonWithTimeout(lrcUrl, { Referer: 'https://music.163.com/' }, 5000);
      const rawLrc = normalizeLrcText(lrcJson?.lrc?.lyric || '');
      if (countTimestampLines(rawLrc) >= 3) {
        return {
          found: true,
          source: 'netease',
          trackName: song.name || title,
          artistName: artistNames || artist,
          albumName: song.album?.name || '',
          duration: durSec || durationSec,
          syncedLyrics: rawLrc,
          plainLyrics: rawLrc,
          instrumental: false,
          cachedAt: Date.now(),
        };
      }
    }
    return null;
  }

  clearTrackCache(title = '', artist = '') {
    if (!title) {
      this.cache.clear();
    } else {
      this.cache.delete(normalizeKey(title, artist));
      // Also wipe any legacy v1 cache key
      this.cache.delete(`${cleanText(artist).toLowerCase()}::${cleanText(title).toLowerCase()}`);
    }
    this.persistCache();
  }

  async getLyrics({ title, artist = '', album = '', durationSec = 0, fileBase = '', force = false }) {
    await this.ensureLoaded();
    const cleanTitle = cleanText(title);
    const cleanArtist = cleanText(artist);
    const cleanAlbum = cleanText(album);
    if (!cleanTitle) {
      return { found: false, source: 'none', syncedLyrics: null, plainLyrics: null, instrumental: false };
    }

    // 1. Always prefer matching local .lrc file first
    const localHit = await this.tryLocalLrc(cleanTitle, cleanArtist, fileBase);
    if (localHit) return localHit;

    // 2. Check v2 cache (ignores old v1 misses!)
    const key = normalizeKey(cleanTitle, cleanArtist);
    if (!force && this.cache.has(key)) {
      const entry = this.cache.get(key);
      const ttl = entry.found ? CACHE_TTL_MS : MISS_TTL_MS;
      if (Date.now() - entry.cachedAt < ttl) {
        return { ...entry, cached: true };
      }
    }

    // 3. Smart language-aware multi-source cascade:
    //    - CJK / Cantonese / J-Pop / K-Pop: Kugou -> NetEase -> LRCLIB (fast & high coverage)
    //    - Western / Global: LRCLIB -> Kugou -> NetEase
    const hasCjk = CJK_RE.test(cleanTitle) || CJK_RE.test(cleanArtist);
    const providers = hasCjk
      ? [
          () => this.tryKugou(cleanTitle, cleanArtist, durationSec),
          () => this.tryNetEase(cleanTitle, cleanArtist, durationSec),
          () => this.tryLrclib(cleanTitle, cleanArtist, cleanAlbum, durationSec),
        ]
      : [
          () => this.tryLrclib(cleanTitle, cleanArtist, cleanAlbum, durationSec),
          () => this.tryKugou(cleanTitle, cleanArtist, durationSec),
          () => this.tryNetEase(cleanTitle, cleanArtist, durationSec),
        ];

    let bestPlain = null;
    let bestSynced = null;
    for (const runProvider of providers) {
      const hit = await runProvider();
      if (!hit) continue;
      if (hit.syncedLyrics || hit.instrumental) {
        bestSynced = hit;
        break;
      }
      if (hit.plainLyrics && !bestPlain) {
        bestPlain = hit;
      }
    }

    const result = bestSynced ||
      bestPlain || {
        found: false,
        source: 'multi-none',
        trackName: cleanTitle,
        artistName: cleanArtist,
        syncedLyrics: null,
        plainLyrics: null,
        instrumental: false,
        cachedAt: Date.now(),
      };

    this.cache.set(key, result);
    this.persistCache();
    return result;
  }

  async saveCustomLrc({ title, artist = '', lrcContent, fileBase = '' }) {
    await this.ensureLoaded();
    const safeName = (fileBase || (artist ? `${artist} - ${title}` : title))
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .trim();
    if (!safeName) throw new Error('无效的歌词文件名');
    await fs.mkdir(this.localMusicDir, { recursive: true });
    const target = path.join(this.localMusicDir, `${safeName}.lrc`);
    await fs.writeFile(target, lrcContent, 'utf8');
    this.clearTrackCache(title, artist);
    return { saved: true, filename: `${safeName}.lrc` };
  }
}
