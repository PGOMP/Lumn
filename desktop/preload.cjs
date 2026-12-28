const { contextBridge, ipcRenderer } = require('electron');

const desktopApi = {
  isDesktop: true,
  platform: process.platform,
  getAppInfo: () => ipcRenderer.invoke('pg:get-app-info'),
  checkForUpdates: () => ipcRenderer.invoke('pg:check-update'),
  openExternal: (url) => ipcRenderer.invoke('pg:open-external', url),
  setLanguage: (lang) => ipcRenderer.send('pg:set-language', lang),
  getWindowState: () => ipcRenderer.invoke('pg:get-window-state'),
  setWindowMode: (mode) => ipcRenderer.invoke('pg:set-window-mode', mode),
  minimize: () => ipcRenderer.invoke('pg:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('pg:toggle-maximize'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('pg:toggle-always-on-top'),
  getSelfCaptureId: () => ipcRenderer.invoke('pg:get-self-capture-id'),
  openExports: (filename) => ipcRenderer.invoke('pg:open-exports', filename),
  getDesktopLyricsState: () => ipcRenderer.invoke('pg:get-desktop-lyrics-state'),
  toggleDesktopLyrics: (forceState) => ipcRenderer.invoke('pg:toggle-desktop-lyrics', forceState),
  setDesktopLyricsLocked: (locked) => ipcRenderer.invoke('pg:set-desktop-lyrics-locked', locked),
  syncDesktopLyrics: (payload) => ipcRenderer.send('pg:desktop-lyrics-sync', payload),
  syncDesktopLyricsAudio: (frame) => ipcRenderer.send('pg:desktop-lyrics-audio', frame),
  onDesktopLyricsUpdate: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on('pg:desktop-lyrics-update', handler);
    return () => ipcRenderer.removeListener('pg:desktop-lyrics-update', handler);
  },
  onDesktopLyricsAudio: (cb) => {
    const handler = (_event, frame) => cb(frame);
    ipcRenderer.on('pg:desktop-lyrics-audio', handler);
    return () => ipcRenderer.removeListener('pg:desktop-lyrics-audio', handler);
  },
  close: () => ipcRenderer.invoke('pg:close'),
  onWindowState: (cb) => {
    const handler = (_event, state) => cb(state);
    ipcRenderer.on('pg:window-state', handler);
    return () => ipcRenderer.removeListener('pg:window-state', handler);
  },
};

contextBridge.exposeInMainWorld('lumnDesktop', desktopApi);
// Backward-compatible alias so legacy hooks/modules continue working seamlessly
contextBridge.exposeInMainWorld('pgDesktop', desktopApi);
