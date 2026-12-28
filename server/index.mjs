import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SmtcService } from './services/smtcService.mjs';
import { LyricsService } from './services/lyricsService.mjs';
import { ArtworkService } from './services/artworkService.mjs';
import { LocalLibraryService } from './services/localLibraryService.mjs';
import { getPlatformsWithStatus, getPlatformById } from './services/platformRegistry.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = process.env.PG_DATA_DIR || rootDir;
const webDistDir = path.join(rootDir, 'web', 'dist');
const PORT = Number.parseInt(process.env.PORT || '3001', 10);
const GITHUB_REPO = 'PGOMP/Lumn';
const APP_VERSION = (() => {
  try {
    return String(JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')).version || '1.0.0');
  } catch {
    return '1.0.0';
  }
})();

function isNewerSemver(remote, local) {
  const p = (v) => String(v || '').trim().replace(/^v/i, '').split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  const a = p(remote);
  const b = p(local);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

function checkUpdateViaGitHub() {
  return new Promise((resolve) => {
    const req = https.get(
      {
        hostname: 'api.github.com',
        path: `/repos/${GITHUB_REPO}/releases/latest`,
        headers: { 'User-Agent': `Lumn-Web/${APP_VERSION}`, Accept: 'application/vnd.github+json' },
        timeout: 8000,
      },
      (res) => {
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => {
          const status = res.statusCode || 0;
          if (status === 404) {
            return resolve({ ok: true, hasUpdate: false, currentVersion: APP_VERSION, latestVersion: APP_VERSION, repo: GITHUB_REPO, checkedAt: Date.now(), message: '仓库暂无已发布的 Release 版本' });
          }
          if (status < 200 || status >= 300) {
            return resolve({ ok: false, hasUpdate: false, currentVersion: APP_VERSION, repo: GITHUB_REPO, checkedAt: Date.now(), error: `检查更新失败（HTTP ${status}）` });
          }
          try {
            const json = JSON.parse(body);
            const tagName = String(json.tag_name || '').trim();
            const latestVersion = tagName.replace(/^v/i, '');
            const assets = Array.isArray(json.assets) ? json.assets : [];
            const installer = assets.find((a) => /setup.*\.exe$/i.test(String(a?.name || ''))) || assets.find((a) => /\.exe$/i.test(String(a?.name || ''))) || null;
            return resolve({
              ok: true,
              hasUpdate: Boolean(latestVersion && isNewerSemver(latestVersion, APP_VERSION)),
              currentVersion: APP_VERSION,
              latestVersion: latestVersion || APP_VERSION,
              tagName,
              releaseName: String(json.name || tagName || `v${latestVersion}`),
              releaseNotes: String(json.body || '').trim(),
              publishedAt: json.published_at || '',
              releaseUrl: String(json.html_url || `https://github.com/${GITHUB_REPO}/releases`),
              downloadUrl: String(installer?.browser_download_url || json.html_url || `https://github.com/${GITHUB_REPO}/releases/latest`),
              assetName: installer?.name || '',
              assetSize: Number(installer?.size || 0),
              repo: GITHUB_REPO,
              checkedAt: Date.now(),
            });
          } catch {
            return resolve({ ok: false, hasUpdate: false, currentVersion: APP_VERSION, repo: GITHUB_REPO, checkedAt: Date.now(), error: '解析 GitHub 版本信息失败' });
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', () => resolve({ ok: false, hasUpdate: false, currentVersion: APP_VERSION, repo: GITHUB_REPO, checkedAt: Date.now(), error: '无法连接到 GitHub，请检查网络' }));
  });
}

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

async function tryServeStatic(pathname, res) {
  if (!fs.existsSync(webDistDir)) return false;
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let target = path.join(webDistDir, rel);
  if (!target.startsWith(webDistDir)) return false;
  try {
    let stat = await fsp.stat(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
      stat = await fsp.stat(target);
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': STATIC_MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    fs.createReadStream(target).pipe(res);
    return true;
  } catch {
    // SPA fallback for client routes (skip /api/*)
    if (!pathname.startsWith('/api/')) {
      const idx = path.join(webDistDir, 'index.html');
      if (fs.existsSync(idx)) {
        const stat = await fsp.stat(idx);
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': stat.size,
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(idx).pipe(res);
        return true;
      }
    }
    return false;
  }
}

const smtc = new SmtcService(rootDir);
const lyrics = new LyricsService(dataDir);
const artwork = new ArtworkService(dataDir);
const localLib = new LocalLibraryService(dataDir);

const sseClients = new Set();

function broadcastSse(eventName, payload) {
  const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(chunk);
    } catch {
      sseClients.delete(res);
    }
  }
}

smtc.on('state', (state) => {
  broadcastSse('smtc', state);
});

smtc.on('controlResult', (result) => {
  broadcastSse('controlResult', result);
});

smtc.start();

// Global backend exception shields so transient socket/API glitches never kill the server
process.on('uncaughtException', (err) => {
  const code = err?.code || '';
  if (['EPIPE', 'ECONNRESET', 'ERR_STREAM_DESTROYED', 'ERR_HTTP_HEADERS_SENT'].includes(code)) {
    return;
  }
  console.error('[PG server uncaughtException]', err?.stack || err?.message || err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[PG server unhandledRejection]', reason?.stack || reason?.message || reason);
});

function sendJson(res, status, data) {
  if (!res || res.headersSent || res.writableEnded || res.destroyed) return;
  try {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end(JSON.stringify(data));
  } catch {
    // client disconnected mid-response
  }
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  try {
    // Health check (keep service id backward compatible for launcher/watchdog)
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        service: 'pg-music-server',
        app: 'Lumn',
        version: APP_VERSION,
        platform: process.platform,
        smtcBridgeStatus: smtc.getState().bridgeStatus,
      });
    }

    // Version update check via GitHub Releases
    if (pathname === '/api/update-check' && req.method === 'GET') {
      const result = await checkUpdateViaGitHub();
      return sendJson(res, 200, result);
    }

    // SSE stream for live SMTC state (Mode B)
    if (pathname === '/api/events' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`event: smtc\ndata: ${JSON.stringify(smtc.getState())}\n\n`);
      sseClients.add(res);
      const heartbeat = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(heartbeat);
          sseClients.delete(res);
        }
      }, 15000);
      req.on('close', () => {
        clearInterval(heartbeat);
        sseClients.delete(res);
      });
      res.on('error', () => {
        clearInterval(heartbeat);
        sseClients.delete(res);
      });
      return;
    }

    // Mode B: SMTC state & control
    if (pathname === '/api/smtc/state' && req.method === 'GET') {
      return sendJson(res, 200, smtc.getState());
    }

    if (pathname === '/api/smtc/control' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = String(body.action || '').trim();
      let cmd = null;
      if (['play', 'pause', 'toggle', 'next', 'previous', 'stop', 'refresh'].includes(action)) {
        cmd = action;
      } else if (action === 'seek' && typeof body.positionMs === 'number') {
        cmd = `seek:${Math.max(0, Math.round(body.positionMs))}`;
      } else if (action === 'shuffle') {
        cmd = `shuffle:${Boolean(body.value)}`;
      } else if (action === 'repeat' && ['none', 'track', 'list'].includes(String(body.value || '').toLowerCase())) {
        cmd = `repeat:${String(body.value).toLowerCase()}`;
      } else if (action === 'select') {
        cmd = `select:${String(body.appId || '')}`;
      }
      if (!cmd) {
        return sendJson(res, 400, { ok: false, error: '无效的控制指令' });
      }
      const sent = smtc.sendCommand(cmd);
      return sendJson(res, sent ? 200 : 503, { ok: sent, command: cmd });
    }

    // One-click troubleshooting resync: restart SMTC bridge, unlock stuck session, clear current caches
    if (pathname === '/api/resync' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const title = String(body.title || '');
      const artist = String(body.artist || '');
      const album = String(body.album || '');
      const hardRestart = body.hardRestart !== false;

      lyrics.clearTrackCache(title, artist);
      artwork.clearTrackCache(title, artist, album);

      if (hardRestart) {
        smtc.restartBridge();
      } else {
        smtc.sendCommand('select:');
        smtc.sendCommand('refresh');
      }

      return sendJson(res, 200, {
        ok: true,
        restarted: hardRestart,
        clearedLock: true,
        timestamp: Date.now(),
      });
    }

    // Lyrics lookup (local .lrc -> cache -> LRCLIB)
    if (pathname === '/api/lyrics' && req.method === 'GET') {
      const title = url.searchParams.get('title') || '';
      const artist = url.searchParams.get('artist') || '';
      const album = url.searchParams.get('album') || '';
      const durationSec = Number.parseFloat(url.searchParams.get('duration') || '0') || 0;
      const fileBase = url.searchParams.get('fileBase') || '';
      const force = url.searchParams.get('force') === '1';
      const result = await lyrics.getLyrics({ title, artist, album, durationSec, fileBase, force });
      return sendJson(res, 200, result);
    }

    // High-res artwork fallback (local sidecar image -> cache -> iTunes 1200x1200 dataURL)
    if (pathname === '/api/artwork' && req.method === 'GET') {
      const title = url.searchParams.get('title') || '';
      const artist = url.searchParams.get('artist') || '';
      const album = url.searchParams.get('album') || '';
      const fileBase = url.searchParams.get('fileBase') || '';
      const force = url.searchParams.get('force') === '1';
      const result = await artwork.getArtwork({ title, artist, album, fileBase, force });
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/lyrics/custom' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.lrcContent || (!body.title && !body.fileBase)) {
        return sendJson(res, 400, { ok: false, error: '缺少歌词内容或歌曲标识' });
      }
      const result = await lyrics.saveCustomLrc({
        title: body.title || '',
        artist: body.artist || '',
        fileBase: body.fileBase || '',
        lrcContent: String(body.lrcContent),
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    // Mode C: Local library scan / stream / upload / delete
    if (pathname === '/api/local/tracks' && req.method === 'GET') {
      const tracks = await localLib.listTracks();
      return sendJson(res, 200, { tracks });
    }

    if (pathname.startsWith('/api/local/stream/') && req.method === 'GET') {
      const name = pathname.slice('/api/local/stream/'.length);
      return await localLib.streamTrack(name, req, res);
    }

    if (pathname === '/api/local/upload' && req.method === 'POST') {
      const filename = url.searchParams.get('filename') || '';
      if (!filename) return sendJson(res, 400, { ok: false, error: '缺少 filename 参数' });
      const result = await localLib.saveUpload(filename, req);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname.startsWith('/api/local/tracks/') && req.method === 'DELETE') {
      const name = pathname.slice('/api/local/tracks/'.length);
      const result = await localLib.deleteTrack(name);
      return sendJson(res, 200, { ok: true, ...result });
    }

    // Exported lyric clip videos saved strictly into exports/
    if (pathname === '/api/clips/save' && req.method === 'POST') {
      const rawName = path.basename(String(url.searchParams.get('filename') || 'pg-clip.mp4'));
      const safeExt = /\.(mp4|webm)$/i.test(rawName) ? path.extname(rawName).toLowerCase() : '.mp4';
      const base = rawName.replace(/\.(mp4|webm)$/i, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim().slice(0, 90) || 'pg-clip';
      const finalName = `${base}${safeExt}`;
      const exportsDir = path.join(dataDir, 'exports');
      await fsp.mkdir(exportsDir, { recursive: true });
      const targetPath = path.join(exportsDir, finalName);

      const MAX_BYTES = 200 * 1024 * 1024;
      let totalBytes = 0;
      const ws = fs.createWriteStream(targetPath);
      await new Promise((resolve, reject) => {
        let settled = false;
        const fail = (err) => {
          if (settled) return;
          settled = true;
          ws.destroy();
          fsp.unlink(targetPath).catch(() => {});
          reject(err);
        };
        req.on('data', (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_BYTES) {
            fail(new Error('短片文件超过 200MB 上限'));
          }
        });
        req.on('error', fail);
        ws.on('error', fail);
        ws.on('finish', () => {
          if (!settled) {
            settled = true;
            resolve();
          }
        });
        req.pipe(ws);
      });

      return sendJson(res, 200, {
        ok: true,
        filename: finalName,
        filePath: targetPath,
        size: totalBytes,
      });
    }

    // Open dedicated exports/ folder in OS file manager (highlights specific MP4 when provided)
    if (pathname === '/api/clips/open-folder' && req.method === 'POST') {
      const exportsDir = path.join(dataDir, 'exports');
      await fsp.mkdir(exportsDir, { recursive: true });
      const reqFile = path.basename(String(url.searchParams.get('filename') || ''));
      const targetFile = reqFile ? path.join(exportsDir, reqFile) : '';
      const hasFile = Boolean(targetFile && targetFile.startsWith(exportsDir) && fs.existsSync(targetFile));

      if (process.platform === 'win32') {
        const args = hasFile ? [`/select,${targetFile}`] : [exportsDir];
        const child = spawn('explorer.exe', args, { detached: true, stdio: 'ignore' });
        child.unref();
      } else if (process.platform === 'darwin') {
        const args = hasFile ? ['-R', targetFile] : [exportsDir];
        spawn('open', args, { detached: true, stdio: 'ignore' }).unref();
      } else {
        spawn('xdg-open', [exportsDir], { detached: true, stdio: 'ignore' }).unref();
      }
      return sendJson(res, 200, {
        ok: true,
        exportsDir,
        highlighted: hasFile ? targetFile : null,
      });
    }

    if (pathname === '/api/clips/list' && req.method === 'GET') {
      const exportsDir = path.join(dataDir, 'exports');
      await fsp.mkdir(exportsDir, { recursive: true });
      const files = await fsp.readdir(exportsDir);
      const items = [];
      for (const name of files) {
        if (!/\.(mp4|webm)$/i.test(name)) continue;
        const st = await fsp.stat(path.join(exportsDir, name)).catch(() => null);
        if (st && st.isFile()) {
          items.push({ filename: name, size: st.size, updatedAt: st.mtimeMs });
        }
      }
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      return sendJson(res, 200, { exportsDir, clips: items });
    }

    // Mode A: Platform connector registry & redirect interface stubs
    if (pathname === '/api/platforms' && req.method === 'GET') {
      const sessions = smtc.getState().sessions || [];
      return sendJson(res, 200, { platforms: getPlatformsWithStatus(sessions) });
    }

    const connectMatch = pathname.match(/^\/api\/platforms\/([^/]+)\/connect$/);
    if (connectMatch && req.method === 'POST') {
      const platform = getPlatformById(connectMatch[1]);
      if (!platform) return sendJson(res, 404, { ok: false, error: '未知的音乐平台' });
      return sendJson(res, 200, {
        ok: true,
        status: 'stub-ready',
        platform: platform.id,
        name: platform.name,
        launchUrl: platform.webUrl,
        desktopProtocol: platform.desktopProtocol,
        message: platform.apiNote,
        authConfig: platform.authConfig,
      });
    }

    // Static SPA serving (used by Electron desktop app & standalone preview)
    if (req.method === 'GET' && !pathname.startsWith('/api/')) {
      const served = await tryServeStatic(pathname, res);
      if (served) return;
    }

    return sendJson(res, 404, { ok: false, error: 'API 路径不存在' });
  } catch (err) {
    console.error('[server error]', err);
    return sendJson(res, 500, { ok: false, error: err?.message || '内部服务错误' });
  }
});

server.on('clientError', (_err, socket) => {
  if (socket.writable) {
    socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  }
});

server.on('error', (err) => {
  console.error('[Lumn server listen error]', err?.message || err);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Lumn] 本地服务已启动: http://127.0.0.1:${PORT} (v${APP_VERSION})`);
});

const shutdown = () => {
  smtc.stop();
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
