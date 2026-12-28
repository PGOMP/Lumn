const { app, BrowserWindow, Menu, Tray, desktopCapturer, dialog, globalShortcut, ipcMain, nativeImage, screen, session, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const GITHUB_REPO = 'PGOMP/Lumn';
const APP_NAME = 'Lumn';
const APP_VERSION = (() => {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
    return String(pkg.version || '1.0.0');
  } catch {
    return '1.0.0';
  }
})();
const DATA_DIR = process.env.PORTABLE_EXECUTABLE_DIR || (app.isPackaged ? path.join(app.getPath('userData'), 'lumn-data') : ROOT_DIR);
const STATE_DIR = process.env.PORTABLE_EXECUTABLE_DIR ? path.join(DATA_DIR, 'desktop') : app.isPackaged ? DATA_DIR : __dirname;
const STATE_FILE = path.join(STATE_DIR, 'window-state.json');
const LOG_DIR = path.join(DATA_DIR, 'logs');
const EXPORTS_DIR = path.join(DATA_DIR, 'exports');
const LOG_FILE = path.join(LOG_DIR, 'lumn-app.log');
const MAX_LOG_BYTES = 512 * 1024;
const ICON_ICO = path.join(ROOT_DIR, 'assets', 'branding', 'lumn-icon.ico');
const ICON_PNG = path.join(ROOT_DIR, 'assets', 'branding', 'lumn-icon.png');
const SERVER_ENTRY = path.join(ROOT_DIR, 'server', 'index.mjs');
const DEFAULT_PORT = Number.parseInt(process.env.PORT || '3001', 10);

let activePort = DEFAULT_PORT;
let appUrl = process.env.PG_DEV_URL || `http://127.0.0.1:${activePort}/`;
let mainWindow = null;
let desktopLyricsWin = null;
let desktopLyricsOpen = false;
let desktopLyricsLocked = false;
let desktopLyricsPayload = {
  text: 'Lumn · 桌面懸浮歌詞已就緒',
  nextText: '',
  language: 'zh-TW',
  accentColor: '#6f8eff',
  secondaryColor: '#8b5cf6',
  fontColor: '#eef3fc',
  fontScale: 1.0,
  opacity: 0.98,
  showNext: true,
  shadowStyle: 'crisp',
  effectMode: 'both',
  effectIntensity: 0.85,
  lyricStyle: 'emoji',
  emojiVariant: 'icon',
  emojiMax: 2,
  breakMode: 'smart',
  locked: false,
};
let tray = null;
let serverProc = null;
let ownsServer = false;
let isQuitting = false;
let watchdogTimer = null;
let serverRestartTimestamps = [];
let renderCrashTimestamps = [];
let serverRecovering = false;
let pageLoadedFailed = false;

// --- Rolling file logger (logs/pg-app.log) ---
function writeLog(level, message, extra = '') {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    if (fs.existsSync(LOG_FILE)) {
      const stat = fs.statSync(LOG_FILE);
      if (stat.size > MAX_LOG_BYTES) {
        const content = fs.readFileSync(LOG_FILE, 'utf8');
        fs.writeFileSync(LOG_FILE, content.slice(-Math.floor(MAX_LOG_BYTES / 2)), 'utf8');
      }
    }
    const line = `[${new Date().toISOString()}] [${level}] ${message}${extra ? ` | ${extra}` : ''}\n`;
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  } catch {
    // never throw from logger
  }
}

// --- Main process crash shields ---
process.on('uncaughtException', (err) => {
  writeLog('FATAL-GUARD', 'main uncaughtException', err?.stack || err?.message || String(err));
});

process.on('unhandledRejection', (reason) => {
  writeLog('WARN', 'main unhandledRejection', reason?.stack || reason?.message || String(reason));
});

// --- Window state persistence with corruption & off-screen recovery ---
const DEFAULT_STATE = {
  windowMode: 'frameless', // 'frameless' | 'windowed' | 'fullscreen'
  lastNonFullMode: 'frameless',
  alwaysOnTop: false,
  language: 'zh-TW', // 'zh-TW' | 'zh-CN' | 'en'
  bounds: { width: 1220, height: 800 },
};

function normalizeLang(lang) {
  return lang === 'zh-CN' || lang === 'en' || lang === 'zh-TW' ? lang : 'zh-TW';
}

function trMain(tw, cn, en) {
  const l = normalizeLang(appState?.language);
  if (l === 'zh-CN') return cn;
  if (l === 'en') return en;
  return tw;
}

function loadState() {
  try {
    if (!fs.existsSync(STATE_FILE)) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    const safeMode = ['frameless', 'windowed', 'fullscreen', 'mini'].includes(parsed?.windowMode)
      ? parsed.windowMode
      : DEFAULT_STATE.windowMode;
    const safeLast = ['frameless', 'windowed'].includes(parsed?.lastNonFullMode)
      ? parsed.lastNonFullMode
      : 'frameless';
    return {
      ...DEFAULT_STATE,
      windowMode: safeMode,
      lastNonFullMode: safeLast,
      alwaysOnTop: Boolean(parsed?.alwaysOnTop),
      language: normalizeLang(parsed?.language),
      bounds: { ...DEFAULT_STATE.bounds, ...(parsed?.bounds || {}) },
    };
  } catch (err) {
    writeLog('WARN', 'window-state.json corrupted, resetting to defaults', err?.message || '');
    return { ...DEFAULT_STATE };
  }
}

let appState = loadState();

function saveState() {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(appState, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function clampBoundsToDisplays(bounds) {
  const safeW = Math.max(720, Math.min(3840, Number(bounds?.width) || 1220));
  const safeH = Math.max(500, Math.min(2160, Number(bounds?.height) || 800));
  try {
    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay().workArea;
    const w = Math.min(safeW, primary.width);
    const h = Math.min(safeH, primary.height);

    if (typeof bounds?.x !== 'number' || typeof bounds?.y !== 'number') {
      return {
        width: w,
        height: h,
        x: Math.round(primary.x + (primary.width - w) / 2),
        y: Math.round(primary.y + (primary.height - h) / 2),
      };
    }

    const visible = displays.some(({ workArea: wa }) => {
      const overlapX = Math.max(0, Math.min(bounds.x + safeW, wa.x + wa.width) - Math.max(bounds.x, wa.x));
      const overlapY = Math.max(0, Math.min(bounds.y + safeH, wa.y + wa.height) - Math.max(bounds.y, wa.y));
      return overlapX >= 160 && overlapY >= 120;
    });

    if (!visible) {
      writeLog('INFO', 'saved window bounds were off-screen, centering on primary display');
      return {
        width: w,
        height: h,
        x: Math.round(primary.x + (primary.width - w) / 2),
        y: Math.round(primary.y + (primary.height - h) / 2),
      };
    }

    // Also pull slight right/bottom edge overshoot back cleanly inside nearest display
    return {
      width: Math.min(safeW, primary.width),
      height: Math.min(safeH, primary.height),
      x: bounds.x,
      y: Math.max(primary.y, bounds.y),
    };
  } catch {
    return { width: safeW, height: safeH };
  }
}

function getAppIconPath() {
  if (process.platform === 'win32' && fs.existsSync(ICON_ICO)) return ICON_ICO;
  return ICON_PNG;
}

function checkPgHealth(port = activePort) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/health`, { timeout: 1000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        if (res.statusCode !== 200) return resolve('other');
        try {
          const json = JSON.parse(body);
          return resolve(json?.service === 'pg-music-server' ? 'pg' : 'other');
        } catch {
          return resolve('other');
        }
      });
    });
    req.on('error', () => resolve('down'));
    req.on('timeout', () => {
      req.destroy();
      resolve('down');
    });
  });
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : DEFAULT_PORT;
      srv.close(() => resolve(port));
    });
  });
}

function stopOwnedServer() {
  if (ownsServer && serverProc && !serverProc.killed) {
    try {
      serverProc.removeAllListeners('exit');
      serverProc.kill();
    } catch {
      // ignore
    }
    serverProc = null;
  }
}

async function ensureBackendServer(forceRestart = false) {
  if (serverRecovering) {
    await new Promise((r) => setTimeout(r, 400));
    return (await checkPgHealth(activePort)) === 'pg';
  }
  serverRecovering = true;
  try {
    if (forceRestart) {
      writeLog('INFO', 'force restarting backend server');
      stopOwnedServer();
      await new Promise((r) => setTimeout(r, 300));
    }

    const status = await checkPgHealth(activePort);
    if (status === 'pg' && !forceRestart) {
      writeLog('INFO', `reusing running pg-music-server on port ${activePort}`);
      return true;
    }

    // Avoid colliding with unrelated app on port 3001
    if (status === 'other') {
      const fallback = await findFreePort();
      writeLog('WARN', `port ${activePort} occupied by another app, switching to free port ${fallback}`);
      activePort = fallback;
      if (!process.env.PG_DEV_URL) {
        appUrl = `http://127.0.0.1:${activePort}/`;
      }
    }

    const proc = spawn(process.execPath, [SERVER_ENTRY], {
      cwd: ROOT_DIR,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', PORT: String(activePort), PG_DATA_DIR: DATA_DIR },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    serverProc = proc;
    ownsServer = true;

    proc.stderr.on('data', (buf) => {
      const text = buf.toString('utf8').trim();
      if (text) writeLog('SERVER-ERR', text.slice(0, 600));
    });
    proc.stdout.on('data', (buf) => {
      const text = buf.toString('utf8').trim();
      if (text) writeLog('SERVER', text.slice(0, 400));
    });
    proc.on('error', (err) => {
      writeLog('ERROR', 'serverProc spawn error', err?.message || String(err));
    });
    proc.on('exit', (code, signal) => {
      writeLog('WARN', `serverProc exited`, `code=${code} signal=${signal} isQuitting=${isQuitting}`);
      if (serverProc === proc) {
        serverProc = null;
      }
      if (!isQuitting) {
        scheduleServerRestart('exit');
      }
    });

    for (let i = 0; i < 45; i++) {
      if ((await checkPgHealth(activePort)) === 'pg') {
        writeLog('INFO', `backend healthy on port ${activePort} after ${(i + 1) * 150}ms`);
        return true;
      }
      await new Promise((r) => setTimeout(r, 150));
    }

    writeLog('ERROR', `backend failed to answer /api/health on port ${activePort}`);
    return false;
  } finally {
    serverRecovering = false;
  }
}

function scheduleServerRestart(reason) {
  const now = Date.now();
  serverRestartTimestamps = serverRestartTimestamps.filter((t) => now - t < 60_000);
  if (serverRestartTimestamps.length >= 5) {
    writeLog('ERROR', `backend restart throttled (5 attempts in 60s), reason=${reason}`);
    return;
  }
  serverRestartTimestamps.push(now);
  const delayMs = Math.min(3500, 700 * serverRestartTimestamps.length);
  writeLog('INFO', `scheduling backend auto-restart in ${delayMs}ms (reason=${reason})`);
  setTimeout(async () => {
    if (isQuitting) return;
    const ok = await ensureBackendServer(false);
    if (ok && mainWindow && !mainWindow.isDestroyed() && pageLoadedFailed) {
      pageLoadedFailed = false;
      mainWindow.loadURL(appUrl);
    }
  }, delayMs);
}

function startHealthWatchdog() {
  if (watchdogTimer) clearInterval(watchdogTimer);
  watchdogTimer = setInterval(async () => {
    if (isQuitting || !ownsServer || serverRecovering) return;
    const status = await checkPgHealth(activePort);
    if (status !== 'pg') {
      writeLog('WARN', `watchdog detected unhealthy backend (status=${status}), recovering`);
      scheduleServerRestart('watchdog');
    }
  }, 8000);
}

function buildRecoveryHtml(title, detail) {
  return `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>PG · 自动恢复</title>
<style>
  html,body{margin:0;height:100%;background:#04040a;color:#eef2ff;font-family:"Microsoft YaHei UI",system-ui,sans-serif;display:flex;align-items:center;justify-content:center;user-select:none}
  .card{max-width:420px;padding:28px 32px;border-radius:20px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);text-align:center;box-shadow:0 24px 64px rgba(0,0,0,0.65)}
  h1{font-size:18px;margin:0 0 10px;font-weight:700}
  p{font-size:13px;line-height:1.6;color:rgba(255,255,255,0.7);margin:0 0 18px}
  button{background:#4f6bff;color:#fff;border:0;border-radius:999px;padding:9px 22px;font-size:13px;font-weight:600;cursor:pointer}
  button:hover{background:#637dff}
</style></head><body><div class="card"><h1>${title}</h1><p>${detail}</p><button onclick="location.reload()">立即重试</button></div></body></html>`)}`;
}

function createDesktopLyricsWindow() {
  if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
    desktopLyricsWin.show();
    return desktopLyricsWin;
  }
  const primary = screen.getPrimaryDisplay().workArea;
  const w = Math.min(960, Math.round(primary.width * 0.74));
  const h = 196;
  const x = Math.round(primary.x + (primary.width - w) / 2);
  const y = Math.round(primary.y + primary.height - h - 22);

  const win = new BrowserWindow({
    width: w,
    height: h,
    x,
    y,
    minWidth: 400,
    minHeight: 120,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    focusable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(desktopLyricsLocked, { forward: true });
  win.once('ready-to-show', () => {
    win.showInactive();
    win.webContents.send('pg:desktop-lyrics-update', {
      ...desktopLyricsPayload,
      locked: desktopLyricsLocked,
    });
  });
  win.on('closed', () => {
    desktopLyricsWin = null;
    desktopLyricsOpen = false;
    broadcastWindowState();
  });
  win.loadURL(`${appUrl}#desktop-lyrics`);
  desktopLyricsWin = win;
  desktopLyricsOpen = true;
  rebuildTrayMenu();
  return win;
}

function setDesktopLyricsOpen(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !desktopLyricsOpen;
  if (next) {
    createDesktopLyricsWindow();
  } else if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
    desktopLyricsWin.close();
    desktopLyricsWin = null;
    desktopLyricsOpen = false;
  } else {
    desktopLyricsOpen = false;
  }
  rebuildTrayMenu();
  broadcastWindowState();
  return { open: desktopLyricsOpen, locked: desktopLyricsLocked };
}

function setDesktopLyricsLocked(locked) {
  desktopLyricsLocked = Boolean(locked);
  if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
    desktopLyricsWin.setIgnoreMouseEvents(desktopLyricsLocked, { forward: true });
    desktopLyricsWin.webContents.send('pg:desktop-lyrics-update', {
      ...desktopLyricsPayload,
      locked: desktopLyricsLocked,
    });
  }
  broadcastWindowState();
  return { open: desktopLyricsOpen, locked: desktopLyricsLocked };
}

function currentWindowSnapshot(win = mainWindow) {
  const isFull = win && !win.isDestroyed() ? win.isFullScreen() : appState.windowMode === 'fullscreen';
  const mode = isFull
    ? 'fullscreen'
    : appState.windowMode === 'mini'
      ? 'mini'
      : appState.windowMode === 'windowed'
        ? 'windowed'
        : 'frameless';
  return {
    windowMode: mode,
    lastNonFullMode: appState.lastNonFullMode,
    isMaximized: Boolean(win && !win.isDestroyed() && win.isMaximized()),
    isFullScreen: isFull,
    alwaysOnTop: Boolean(appState.alwaysOnTop),
    desktopLyricsOpen,
    desktopLyricsLocked,
  };
}

function broadcastWindowState() {
  const snap = currentWindowSnapshot();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('pg:window-state', snap);
  }
  rebuildTrayMenu();
}

function createWindow(modeOverride) {
  const targetMode = modeOverride || appState.windowMode || 'frameless';
  const isFull = targetMode === 'fullscreen';
  const isMini = targetMode === 'mini';
  const baseFrameMode = isFull || isMini ? appState.lastNonFullMode || 'frameless' : targetMode;
  const isFrameless = isMini || baseFrameMode === 'frameless';

  const rawBounds =
    mainWindow && !mainWindow.isDestroyed() && !mainWindow.isFullScreen() && !mainWindow.isMaximized()
      ? mainWindow.getBounds()
      : appState.bounds;
  let safeBounds = clampBoundsToDisplays(rawBounds);
  if (isMini) {
    const primary = screen.getPrimaryDisplay().workArea;
    safeBounds = {
      width: 444,
      height: 184,
      x: Math.round(primary.x + primary.width - 460),
      y: Math.round(primary.y + primary.height - 200),
    };
  }

  const win = new BrowserWindow({
    width: safeBounds.width,
    height: safeBounds.height,
    x: safeBounds.x,
    y: safeBounds.y,
    minWidth: isMini ? 380 : 720,
    minHeight: isMini ? 156 : 500,
    resizable: !isMini,
    title: 'Lumn',
    icon: getAppIconPath(),
    frame: !isFrameless,
    transparent: isMini,
    backgroundColor: isMini ? '#00000000' : '#020205',
    hasShadow: !isMini,
    roundedCorners: !isMini,
    autoHideMenuBar: true,
    alwaysOnTop: isMini ? true : Boolean(appState.alwaysOnTop),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  win.setMenuBarVisibility(false);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // Self-healing page load failure recovery
  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || isQuitting) return;
    if (errorCode === -3) return; // ERR_ABORTED (normal navigation cancel)
    pageLoadedFailed = true;
    writeLog('WARN', 'did-fail-load', `code=${errorCode} desc=${errorDescription} url=${validatedURL}`);
    win.loadURL(buildRecoveryHtml('正在自动恢复 Lumn 服务…', '本地服务刚才断开或尚未就绪，程序正在后台自动重启并重连。'));
    ensureBackendServer(true).then((ok) => {
      if (ok && !win.isDestroyed()) {
        pageLoadedFailed = false;
        win.loadURL(isMini ? `${appUrl}#mini` : appUrl);
      }
    });
  });

  win.webContents.on('did-finish-load', () => {
    const loadedUrl = win.webContents.getURL();
    if (loadedUrl.startsWith('http://127.0.0.1:') || loadedUrl.startsWith('http://localhost:')) {
      pageLoadedFailed = false;
    }
  });

  // Renderer crash recovery (e.g. WebGL OOM or driver hiccup)
  win.webContents.on('render-process-gone', (_event, details) => {
    writeLog('ERROR', 'render-process-gone', JSON.stringify(details));
    if (isQuitting || win.isDestroyed()) return;
    const now = Date.now();
    renderCrashTimestamps = renderCrashTimestamps.filter((t) => now - t < 45_000);
    renderCrashTimestamps.push(now);
    if (renderCrashTimestamps.length <= 3) {
      setTimeout(async () => {
        if (isQuitting || win.isDestroyed()) return;
        await ensureBackendServer(false);
        win.loadURL(isMini ? `${appUrl}#mini` : appUrl);
      }, 600);
    } else {
      win.loadURL(buildRecoveryHtml('界面渲染发生异常', '已拦截连续崩溃保护。可点击「立即重试」，或从托盘图标选择「重置窗口位置 / 查看运行日志」。'));
    }
  });

  win.webContents.on('unresponsive', () => {
    writeLog('WARN', 'window became unresponsive');
  });

  const oldWin = mainWindow;
  mainWindow = win;
  let shown = false;

  const showSafely = () => {
    if (shown || win.isDestroyed()) return;
    shown = true;
    if (isFull) {
      win.setFullScreen(true);
    }
    win.show();
    win.focus();
    broadcastWindowState();
    if (oldWin && !oldWin.isDestroyed()) {
      oldWin.destroy();
    }
  };

  win.once('ready-to-show', showSafely);
  // Safety net so window can NEVER stay invisibly stuck if rendering stalls before ready-to-show
  setTimeout(showSafely, 3800);

  win.on('maximize', broadcastWindowState);
  win.on('unmaximize', broadcastWindowState);
  win.on('enter-full-screen', () => {
    appState.windowMode = 'fullscreen';
    saveState();
    broadcastWindowState();
  });
  win.on('leave-full-screen', () => {
    appState.windowMode = appState.lastNonFullMode || 'frameless';
    saveState();
    broadcastWindowState();
  });

  const persistBounds = () => {
    if (!win.isDestroyed() && !win.isFullScreen() && !win.isMaximized() && appState.windowMode !== 'mini') {
      appState.bounds = win.getBounds();
      saveState();
    }
  };
  win.on('resized', persistBounds);
  win.on('moved', persistBounds);
  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  win.loadURL(isMini ? `${appUrl}#mini` : appUrl);
}

function resetWindowToCenter() {
  const primary = screen.getPrimaryDisplay().workArea;
  const w = Math.min(1220, primary.width);
  const h = Math.min(800, primary.height);
  appState.windowMode = 'frameless';
  appState.lastNonFullMode = 'frameless';
  appState.bounds = {
    width: w,
    height: h,
    x: Math.round(primary.x + (primary.width - w) / 2),
    y: Math.round(primary.y + (primary.height - h) / 2),
  };
  saveState();
  createWindow('frameless');
}

function applyWindowMode(nextMode) {
  if (!['frameless', 'windowed', 'fullscreen', 'mini'].includes(nextMode)) return currentWindowSnapshot();

  if (nextMode === 'mini') {
    if (appState.windowMode !== 'fullscreen' && appState.windowMode !== 'mini') {
      appState.lastNonFullMode = appState.windowMode === 'windowed' ? 'windowed' : 'frameless';
    }
    appState.windowMode = 'mini';
    saveState();
    createWindow('mini');
    broadcastWindowState();
    return currentWindowSnapshot();
  }

  if (nextMode === 'fullscreen') {
    if (appState.windowMode !== 'fullscreen' && appState.windowMode !== 'mini') {
      appState.lastNonFullMode = appState.windowMode === 'windowed' ? 'windowed' : 'frameless';
    }
    appState.windowMode = 'fullscreen';
    saveState();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setFullScreen(true);
    } else {
      createWindow('fullscreen');
    }
    broadcastWindowState();
    return currentWindowSnapshot();
  }

  const prevNonFull = appState.lastNonFullMode || 'frameless';
  appState.lastNonFullMode = nextMode;
  appState.windowMode = nextMode;
  saveState();

  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow(nextMode);
    return currentWindowSnapshot();
  }

  if (mainWindow.isFullScreen() && prevNonFull === nextMode) {
    mainWindow.setFullScreen(false);
    broadcastWindowState();
    return currentWindowSnapshot();
  }

  createWindow(nextMode);
  return currentWindowSnapshot();
}

function rebuildTrayMenu() {
  if (!tray) return;
  const snap = currentWindowSnapshot();
  tray.setToolTip(`Lumn v${APP_VERSION} · ${trMain('桌面音樂播放器', '桌面音乐播放器', 'Desktop Music Player')}`);
  const menu = Menu.buildFromTemplate([
    { label: `Lumn v${APP_VERSION} · ${trMain('桌面音樂播放器', '桌面音乐播放器', 'Desktop Music Player')}`, enabled: false },
    { type: 'separator' },
    {
      label: trMain('顯示 / 置前視窗', '显示 / 置前窗口', 'Show / Focus Window'),
      click: async () => {
        await ensureBackendServer(false);
        if (!mainWindow || mainWindow.isDestroyed()) createWindow();
        else {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: trMain('重新啟動並修復服務', '重启并修复服务', 'Restart Local Service'),
      click: async () => {
        const ok = await ensureBackendServer(true);
        if (ok && mainWindow && !mainWindow.isDestroyed()) {
          pageLoadedFailed = false;
          mainWindow.loadURL(appUrl);
        }
      },
    },
    {
      label: trMain('重設視窗位置到中央', '重置窗口位置到中央', 'Center Window'),
      click: () => resetWindowToCenter(),
    },
    {
      label: trMain('開啟匯出短片目錄', '打开导出短片目录', 'Open Exports Folder'),
      click: () => {
        fs.mkdirSync(EXPORTS_DIR, { recursive: true });
        shell.openPath(EXPORTS_DIR);
      },
    },
    {
      label: trMain('開啟執行日誌目錄', '打开运行日志目录', 'Open Logs Folder'),
      click: () => {
        fs.mkdirSync(LOG_DIR, { recursive: true });
        shell.openPath(LOG_DIR);
      },
    },
    { type: 'separator' },
    {
      label: trMain('無邊框視窗', '无缝窗口化', 'Frameless Window'),
      type: 'radio',
      checked: snap.windowMode === 'frameless',
      click: () => applyWindowMode('frameless'),
    },
    {
      label: trMain('標準視窗（系統邊框）', '窗口化（系统边框）', 'Standard Window'),
      type: 'radio',
      checked: snap.windowMode === 'windowed',
      click: () => applyWindowMode('windowed'),
    },
    {
      label: trMain('全螢幕 (F11)', '全屏化 (F11)', 'Fullscreen (F11)'),
      type: 'radio',
      checked: snap.windowMode === 'fullscreen',
      click: () => applyWindowMode('fullscreen'),
    },
    {
      label: trMain('桌面迷你懸浮條', '桌面迷你悬浮条', 'Mini Player'),
      type: 'radio',
      checked: snap.windowMode === 'mini',
      click: () => applyWindowMode('mini'),
    },
    { type: 'separator' },
    {
      label: trMain('顯示桌面懸浮歌詞', '显示桌面悬浮纯歌词', 'Desktop Floating Lyrics'),
      type: 'checkbox',
      checked: desktopLyricsOpen,
      click: () => setDesktopLyricsOpen(),
    },
    {
      label: trMain('鎖定桌面歌詞滑鼠穿透 (Ctrl+Shift+L)', '锁定桌面歌词鼠标穿透 (Ctrl+Shift+L)', 'Lock Lyrics Click-Through (Ctrl+Shift+L)'),
      type: 'checkbox',
      checked: desktopLyricsLocked,
      click: () => setDesktopLyricsLocked(!desktopLyricsLocked),
    },
    { type: 'separator' },
    {
      label: trMain('視窗置頂', '始终置顶', 'Always on Top'),
      type: 'checkbox',
      checked: snap.alwaysOnTop,
      click: () => {
        appState.alwaysOnTop = !appState.alwaysOnTop;
        saveState();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setAlwaysOnTop(appState.alwaysOnTop);
        }
        broadcastWindowState();
      },
    },
    { type: 'separator' },
    {
      label: trMain('離開 Lumn', '退出 Lumn', 'Quit Lumn'),
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function setupTray() {
  try {
    const iconPath = getAppIconPath();
    if (!fs.existsSync(iconPath)) return;
    const image = nativeImage.createFromPath(iconPath);
    tray = new Tray(image);
    tray.setToolTip(`Lumn v${APP_VERSION} · ${trMain('桌面音樂播放器', '桌面音乐播放器', 'Desktop Music Player')}`);
    tray.on('click', async () => {
      await ensureBackendServer(false);
      if (!mainWindow || mainWindow.isDestroyed()) createWindow();
      else {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
    rebuildTrayMenu();
  } catch (err) {
    writeLog('WARN', 'setupTray failed', err?.message || '');
  }
}

function parseSemver(ver) {
  const clean = String(ver || '').trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(remote, local) {
  const a = parseSemver(remote);
  const b = parseSemver(local);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

function fetchLatestReleaseFromGitHub() {
  return new Promise((resolve) => {
    const req = https.get(
      {
        hostname: 'api.github.com',
        path: `/repos/${GITHUB_REPO}/releases/latest`,
        headers: {
          'User-Agent': `Lumn-Desktop/${APP_VERSION}`,
          Accept: 'application/vnd.github+json',
        },
        timeout: 8000,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          const status = res.statusCode || 0;
          if (status === 404) {
            return resolve({
              ok: true,
              hasUpdate: false,
              currentVersion: APP_VERSION,
              latestVersion: APP_VERSION,
              repo: GITHUB_REPO,
              checkedAt: Date.now(),
              message: '仓库暂无已发布的 Release 版本',
            });
          }
          if (status === 403 || status === 429) {
            return resolve({
              ok: false,
              hasUpdate: false,
              currentVersion: APP_VERSION,
              repo: GITHUB_REPO,
              checkedAt: Date.now(),
              error: 'GitHub 接口请求频率受限，请稍后再试',
            });
          }
          if (status < 200 || status >= 300) {
            return resolve({
              ok: false,
              hasUpdate: false,
              currentVersion: APP_VERSION,
              repo: GITHUB_REPO,
              checkedAt: Date.now(),
              error: `检查更新失败（HTTP ${status}）`,
            });
          }
          try {
            const json = JSON.parse(body);
            const tagName = String(json.tag_name || '').trim();
            const latestVersion = tagName.replace(/^v/i, '');
            const assets = Array.isArray(json.assets) ? json.assets : [];
            const installer =
              assets.find((a) => /setup.*\.exe$/i.test(String(a?.name || ''))) ||
              assets.find((a) => /\.exe$/i.test(String(a?.name || ''))) ||
              null;
            return resolve({
              ok: true,
              hasUpdate: Boolean(latestVersion && isNewerVersion(latestVersion, APP_VERSION)),
              currentVersion: APP_VERSION,
              latestVersion: latestVersion || APP_VERSION,
              tagName,
              releaseName: String(json.name || tagName || `v${latestVersion}`),
              releaseNotes: String(json.body || '').trim(),
              publishedAt: json.published_at || '',
              releaseUrl: String(json.html_url || `https://github.com/${GITHUB_REPO}/releases`),
              downloadUrl: String(
                installer?.browser_download_url ||
                  json.html_url ||
                  `https://github.com/${GITHUB_REPO}/releases/latest`
              ),
              assetName: installer?.name || '',
              assetSize: Number(installer?.size || 0),
              repo: GITHUB_REPO,
              checkedAt: Date.now(),
            });
          } catch (err) {
            return resolve({
              ok: false,
              hasUpdate: false,
              currentVersion: APP_VERSION,
              repo: GITHUB_REPO,
              checkedAt: Date.now(),
              error: '解析 GitHub 版本信息失败',
            });
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('timeout'));
    });
    req.on('error', (err) => {
      resolve({
        ok: false,
        hasUpdate: false,
        currentVersion: APP_VERSION,
        repo: GITHUB_REPO,
        checkedAt: Date.now(),
        error: err?.message === 'timeout' ? '连接 GitHub 超时，请检查网络' : '无法连接到 GitHub，请检查网络',
      });
    });
  });
}

// IPC handlers
ipcMain.handle('pg:get-app-info', () => ({
  name: APP_NAME,
  version: APP_VERSION,
  repo: GITHUB_REPO,
  releasesUrl: `https://github.com/${GITHUB_REPO}/releases`,
  isPackaged: app.isPackaged,
}));
ipcMain.handle('pg:check-update', () => fetchLatestReleaseFromGitHub());
ipcMain.handle('pg:open-external', (_event, targetUrl) => {
  const safe = String(targetUrl || '').trim();
  if (!safe.startsWith('https://')) return false;
  return shell.openExternal(safe).then(() => true).catch(() => false);
});
ipcMain.on('pg:set-language', (_event, nextLang) => {
  const safe = normalizeLang(nextLang);
  appState.language = safe;
  desktopLyricsPayload.language = safe;
  saveState();
  rebuildTrayMenu();
  if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
    desktopLyricsWin.webContents.send('pg:desktop-lyrics-update', {
      ...desktopLyricsPayload,
      locked: desktopLyricsLocked,
    });
  }
});
ipcMain.handle('pg:get-window-state', () => currentWindowSnapshot());
ipcMain.handle('pg:set-window-mode', (_event, mode) => applyWindowMode(mode));
ipcMain.handle('pg:minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
});
ipcMain.handle('pg:toggle-maximize', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return currentWindowSnapshot();
  if (mainWindow.isFullScreen()) {
    applyWindowMode(appState.lastNonFullMode || 'frameless');
  } else if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
  return currentWindowSnapshot();
});
ipcMain.handle('pg:toggle-always-on-top', () => {
  appState.alwaysOnTop = !appState.alwaysOnTop;
  saveState();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(appState.alwaysOnTop);
  }
  broadcastWindowState();
  return currentWindowSnapshot();
});
ipcMain.handle('pg:get-self-capture-id', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return null;
  try {
    return mainWindow.getMediaSourceId();
  } catch (err) {
    writeLog('WARN', 'getMediaSourceId failed', err?.message || '');
    return null;
  }
});
ipcMain.handle('pg:open-exports', (_event, filename) => {
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  if (filename && typeof filename === 'string') {
    const safeName = path.basename(filename);
    const full = path.join(EXPORTS_DIR, safeName);
    if (full.startsWith(EXPORTS_DIR) && fs.existsSync(full)) {
      shell.showItemInFolder(full);
      return full;
    }
  }
  return shell.openPath(EXPORTS_DIR);
});
ipcMain.handle('pg:get-desktop-lyrics-state', () => ({
  ...desktopLyricsPayload,
  open: desktopLyricsOpen,
  locked: desktopLyricsLocked,
}));
ipcMain.handle('pg:toggle-desktop-lyrics', (_event, forceState) => setDesktopLyricsOpen(forceState));
ipcMain.handle('pg:set-desktop-lyrics-locked', (_event, locked) => setDesktopLyricsLocked(locked));
ipcMain.on('pg:desktop-lyrics-sync', (_event, payload) => {
  if (!payload || typeof payload !== 'object') return;
  desktopLyricsPayload = { ...desktopLyricsPayload, ...payload };
  if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
    desktopLyricsWin.webContents.send('pg:desktop-lyrics-update', {
      ...desktopLyricsPayload,
      locked: desktopLyricsLocked,
    });
  }
});
ipcMain.on('pg:desktop-lyrics-audio', (_event, frame) => {
  if (!frame || typeof frame !== 'object') return;
  if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
    desktopLyricsWin.webContents.send('pg:desktop-lyrics-audio', frame);
  }
});
ipcMain.handle('pg:close', () => {
  isQuitting = true;
  if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) desktopLyricsWin.close();
  app.quit();
});

app.on('child-process-gone', (_event, details) => {
  writeLog('WARN', 'child-process-gone', JSON.stringify(details));
});

// Single instance guard (self-heals backend & recreates window if zombie instance detected!)
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', async () => {
    writeLog('INFO', 'second-instance triggered -> reviving window & checking backend');
    const ok = await ensureBackendServer(false);
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow(appState.windowMode);
    } else {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      if (ok && pageLoadedFailed) {
        pageLoadedFailed = false;
        mainWindow.loadURL(appUrl);
      }
    }
  });

  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

  app.whenReady().then(async () => {
    writeLog('INFO', `Lumn v${APP_VERSION} desktop starting`, `packaged=${app.isPackaged} dataDir=${DATA_DIR}`);
    app.setAppUserModelId('com.pgomp.lumn');
    try {
      session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
        try {
          const sources = await desktopCapturer.getSources({ types: ['screen'] });
          if (sources.length > 0) {
            callback({ video: sources[0], audio: 'loopback' });
          } else {
            callback({});
          }
        } catch (err) {
          writeLog('WARN', 'displayMedia handler failed', err?.message || '');
          callback({});
        }
      });
    } catch (err) {
      writeLog('WARN', 'setDisplayMediaRequestHandler unavailable', err?.message || '');
    }

    const ok = await ensureBackendServer(false);
    if (!ok) {
      writeLog('ERROR', 'initial backend boot failed — window will open with auto-recovery screen');
    }
    createWindow(appState.windowMode);
    setupTray();
    startHealthWatchdog();

    globalShortcut.register('F11', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isFullScreen()) {
        applyWindowMode(appState.lastNonFullMode || 'frameless');
      } else {
        applyWindowMode('fullscreen');
      }
    });

    // Global hotkey to unlock/lock transparent desktop lyrics even while working/gaming in other apps
    const lyricsHotkeyOk = globalShortcut.register('CommandOrControl+Shift+L', () => {
      if (!desktopLyricsOpen) return;
      setDesktopLyricsLocked(!desktopLyricsLocked);
    });
    writeLog('INFO', `globalShortcut Ctrl+Shift+L registered=${lyricsHotkeyOk}`);
  });

  app.on('will-quit', () => {
    isQuitting = true;
    if (watchdogTimer) clearInterval(watchdogTimer);
    if (desktopLyricsWin && !desktopLyricsWin.isDestroyed()) {
      desktopLyricsWin.destroy();
      desktopLyricsWin = null;
    }
    globalShortcut.unregisterAll();
    stopOwnedServer();
    writeLog('INFO', 'Lumn desktop exited cleanly');
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
