import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const AUDIO_EXTS = new Set(['.mp3', '.flac', '.wav', '.ogg', '.m4a', '.aac', '.webm']);
const LYRIC_EXTS = new Set(['.lrc']);

const MIME_MAP = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.webm': 'audio/webm',
};

function parseFilenameMeta(filename) {
  const base = path.basename(filename, path.extname(filename));
  const sepIdx = base.indexOf(' - ');
  if (sepIdx > 0) {
    return {
      artist: base.slice(0, sepIdx).trim(),
      title: base.slice(sepIdx + 3).trim(),
      fileBase: base,
    };
  }
  return { artist: '本地音乐', title: base.trim(), fileBase: base };
}

function sanitizeFilename(name) {
  return path.basename(String(name)).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
}

export class LocalLibraryService {
  constructor(rootDir) {
    this.dir = path.join(rootDir, 'assets', 'local-music');
  }

  async listTracks() {
    await fsp.mkdir(this.dir, { recursive: true });
    const entries = await fsp.readdir(this.dir, { withFileTypes: true });
    const lrcSet = new Set(
      entries
        .filter((e) => e.isFile() && LYRIC_EXTS.has(path.extname(e.name).toLowerCase()))
        .map((e) => path.basename(e.name, path.extname(e.name)).toLowerCase())
    );

    const tracks = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!AUDIO_EXTS.has(ext)) continue;
      const fullPath = path.join(this.dir, entry.name);
      const stat = await fsp.stat(fullPath);
      const meta = parseFilenameMeta(entry.name);
      tracks.push({
        id: `local:${entry.name}`,
        filename: entry.name,
        fileBase: meta.fileBase,
        title: meta.title,
        artist: meta.artist,
        size: stat.size,
        ext,
        hasLrc: lrcSet.has(meta.fileBase.toLowerCase()),
        streamUrl: `/api/local/stream/${encodeURIComponent(entry.name)}`,
      });
    }

    tracks.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
    return tracks;
  }

  async streamTrack(filename, req, res) {
    const safe = sanitizeFilename(decodeURIComponent(filename));
    const ext = path.extname(safe).toLowerCase();
    if (!AUDIO_EXTS.has(ext)) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '不支持的音频格式' }));
      return;
    }

    const fullPath = path.join(this.dir, safe);
    if (!fullPath.startsWith(this.dir)) {
      res.writeHead(403);
      res.end();
      return;
    }

    let stat;
    try {
      stat = await fsp.stat(fullPath);
    } catch {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '文件不存在' }));
      return;
    }

    const contentType = MIME_MAP[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(Number.parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
      if (start >= stat.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
      });
      fs.createReadStream(fullPath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Content-Length': stat.size,
      });
      fs.createReadStream(fullPath).pipe(res);
    }
  }

  async saveUpload(rawFilename, req) {
    const safe = sanitizeFilename(rawFilename);
    const ext = path.extname(safe).toLowerCase();
    if (!AUDIO_EXTS.has(ext) && !LYRIC_EXTS.has(ext)) {
      throw new Error('仅支持常见音频格式 (.mp3/.flac/.wav/.ogg/.m4a/.aac) 或歌词文件 (.lrc)');
    }
    await fsp.mkdir(this.dir, { recursive: true });
    const target = path.join(this.dir, safe);
    const maxBytes = 250 * 1024 * 1024;
    let total = 0;

    await new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(target);
      req.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) {
          req.destroy(new Error('文件超过 250MB 上限'));
          ws.destroy();
          return;
        }
        ws.write(chunk);
      });
      req.on('end', () => ws.end(resolve));
      req.on('error', reject);
      ws.on('error', reject);
    });

    return { saved: true, filename: safe, size: total };
  }

  async deleteTrack(filename) {
    const safe = sanitizeFilename(decodeURIComponent(filename));
    const target = path.join(this.dir, safe);
    if (!target.startsWith(this.dir)) throw new Error('非法路径');
    await fsp.unlink(target);
    return { deleted: true, filename: safe };
  }
}
