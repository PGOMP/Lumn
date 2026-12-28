import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Maximize2, Minimize2, RefreshCw, Settings2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useSettings } from './hooks/useSettings.js';
import { usePlaybackEngine } from './hooks/usePlaybackEngine.js';
import { useLyricsSync } from './hooks/useLyricsSync.js';
import { useAmbientColor } from './hooks/useAmbientColor.js';
import { useClipExporter } from './hooks/useClipExporter.js';
import Aurora from './components/reactbits/Aurora.jsx';
import Silk from './components/reactbits/Silk.jsx';
import RippleDistortion from './components/reactbits/RippleDistortion.jsx';
import MusicLightFlash from './components/reactbits/MusicLightFlash.jsx';
import { getPureModeRippleSurface } from './utils/rippleSurface.js';
import AmbientEdgeGlow from './components/reactbits/AmbientEdgeGlow.jsx';
import MinimalPlayerView from './components/views/MinimalPlayerView.jsx';
import MirroredAmbientView from './components/views/MirroredAmbientView.jsx';
import ImmersiveModeView from './components/views/ImmersiveModeView.jsx';
import MiniPlayerView from './components/views/MiniPlayerView.jsx';
import BottomDock from './components/player/BottomDock.jsx';
import WindowChrome from './components/player/WindowChrome.jsx';
import LyricsDrawer from './components/overlays/LyricsDrawer.jsx';
import QueueDrawer from './components/overlays/QueueDrawer.jsx';
import SettingsDrawer from './components/overlays/SettingsDrawer.jsx';
import QuickAppearancePanel from './components/overlays/QuickAppearancePanel.jsx';
import PlatformHubModal from './components/overlays/PlatformHubModal.jsx';
import LocalLibraryDrawer from './components/overlays/LocalLibraryDrawer.jsx';
import UpdateModal from './components/overlays/UpdateModal.jsx';
import { useAppUpdater } from './hooks/useAppUpdater.js';
import { I18nProvider, normalizeLang, pickLang } from './i18n/I18nContext.jsx';

const DEFAULT_CUSTOM_QUEUE = [
  { id: 'q-biking', title: 'Biking', artist: 'Frank Ocean, JAY-Z, Tyler, The Creator', artwork: null },
  { id: 'q-symphony', title: 'Bitter Sweet Symphony - Remastered', artist: 'The Verve', artwork: null },
  { id: 'q-beach', title: '沙灘', artist: '陶喆', artwork: null },
  { id: 'q-storm', title: 'After The Storm', artist: 'Kali Uchis, Tyler, The Creator', artwork: null },
  { id: 'q-gloria', title: 'gloria (with sza)', artist: 'Kendrick Lamar, SZA', artwork: null },
  { id: 'q-smokin', title: 'Smokin Out The Window', artist: 'Bruno Mars, Anderson .Paak, Silk Sonic', artwork: null },
];

export default function App() {
  const { settings, updateSetting, resetSettings } = useSettings();
  const engine = usePlaybackEngine({ settings, updateSetting });
  const lyrics = useLyricsSync({
    track: engine.track,
    positionMs: engine.positionMs,
    offsetMs: settings.lyricOffsetMs,
  });
  const palette = useAmbientColor(
    engine.track.artwork,
    settings.edgeColorMode,
    settings.customAccent,
    settings.customSecondary
  );

  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickPanelOpen, setQuickPanelOpen] = useState(false);
  const [platformsOpen, setPlatformsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [miniPreviewMode, setMiniPreviewMode] = useState(false);
  const [desktopLyricsOpen, setDesktopLyricsOpen] = useState(false);
  const [desktopLyricsLocked, setDesktopLyricsLocked] = useState(false);
  const [desktopWindowMode, setDesktopWindowMode] = useState('frameless');
  const [recentHistory, setRecentHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('pg-recent-history-v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [customQueue, setCustomQueue] = useState(() => {
    try {
      const saved = localStorage.getItem('pg-custom-queue-v1');
      return saved ? JSON.parse(saved) : DEFAULT_CUSTOM_QUEUE;
    } catch {
      return DEFAULT_CUSTOM_QUEUE;
    }
  });
  const desktopApi = typeof window !== 'undefined' ? window.pgDesktop : null;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [immersiveLocked, setImmersiveLocked] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastAction, setToastAction] = useState(null);
  const lastEscAtRef = useRef(0);
  const toastTimerRef = useRef(null);

  const showToast = (msg, durationMs = 2200, action = null) => {
    clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    setToastAction(action);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
      setToastAction(null);
    }, durationMs);
  };

  const lang = normalizeLang(settings.language);
  const tr = (tw, cn, en) => pickLang(lang, tw, cn, en);
  const setLang = (nextLang) => updateSetting('language', normalizeLang(nextLang));

  // Sync language to <html lang>, <title>, Electron tray & desktop lyrics window
  useEffect(() => {
    document.documentElement.lang = lang === 'zh-TW' ? 'zh-Hant' : lang === 'zh-CN' ? 'zh-Hans' : 'en';
    document.title = pickLang(
      lang,
      'Lumn · 桌面音樂播放器',
      'Lumn · 桌面音乐播放器',
      'Lumn · Desktop Music Player'
    );
    desktopApi?.setLanguage?.(lang);
  }, [lang, desktopApi]);

  const updater = useAppUpdater({
    lang,
    onNotify: (msg, durationMs) => showToast(msg, durationMs),
  });

  const clipExporter = useClipExporter({
    engine,
    settings,
    updateSetting,
    onBeforeRecord: () => {
      setQuickPanelOpen(false);
      setSettingsOpen(false);
      setLyricsOpen(false);
      setPlatformsOpen(false);
      setLibraryOpen(false);
      setToastMsg(null);
      setToastAction(null);
    },
    onNotify: ({ msg, duration = 2800, actionLabel, onAction }) => {
      showToast(msg, duration, actionLabel && onAction ? { label: actionLabel, onClick: onAction } : null);
    },
  });

  useEffect(() => {
    if (settings.viewMode !== 'immersive' && immersiveLocked) {
      setImmersiveLocked(false);
    }
  }, [settings.viewMode, immersiveLocked]);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const lastRecordedTrackRef = useRef('');

  // Auto-record real Recently Played history (Spotify / local / demo)
  useEffect(() => {
    const key = engine.track?.key;
    if (!key || !engine.track?.title || key === lastRecordedTrackRef.current) return;
    lastRecordedTrackRef.current = key;
    setRecentHistory((prev) => {
      const entry = {
        key,
        title: engine.track.title,
        artist: engine.track.artist,
        artwork: engine.track.artwork || null,
        playedAt: Date.now(),
      };
      const next = [entry, ...prev.filter((p) => p.key !== key)].slice(0, 50);
      try {
        localStorage.setItem('pg-recent-history-v1', JSON.stringify(next));
      } catch {
        // ignore quota errors for big base64 covers
      }
      return next;
    });
  }, [engine.track?.key, engine.track?.title, engine.track?.artist, engine.track?.artwork]);

  useEffect(() => {
    try {
      localStorage.setItem('pg-custom-queue-v1', JSON.stringify(customQueue));
    } catch {
      // ignore
    }
  }, [customQueue]);

  // Listen to Electron window mode & desktop lyrics state
  useEffect(() => {
    if (!desktopApi) return;
    desktopApi.getWindowState().then((s) => {
      if (!s) return;
      setDesktopWindowMode(s.windowMode);
      setDesktopLyricsOpen(Boolean(s.desktopLyricsOpen));
      setDesktopLyricsLocked(Boolean(s.desktopLyricsLocked));
    });
    const unsub = desktopApi.onWindowState((s) => {
      if (!s) return;
      setDesktopWindowMode(s.windowMode);
      if (typeof s.desktopLyricsOpen === 'boolean') setDesktopLyricsOpen(s.desktopLyricsOpen);
      if (typeof s.desktopLyricsLocked === 'boolean') setDesktopLyricsLocked(s.desktopLyricsLocked);
    });
    return () => unsub && unsub();
  }, [desktopApi]);

  // Global resolved lyric font color (syncs across main views, immersive stage, mini & desktop overlay)
  const resolvedLyricColor = (() => {
    const mode = settings.lyricColorMode || 'classic';
    if (mode === 'custom') return settings.lyricCustomColor || '#f5f8ff';
    if (mode === 'adaptive') {
      const clean = String(palette.primary || '#6f8eff').replace('#', '');
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
      const n = parseInt(full, 16);
      if (Number.isNaN(n)) return '#eef3fc';
      const r = Math.round(((n >> 16) & 255) * 0.42 + 255 * 0.58);
      const g = Math.round(((n >> 8) & 255) * 0.42 + 255 * 0.58);
      const b = Math.round((n & 255) * 0.42 + 255 * 0.58);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    return '#eef3fc';
  })();

  // Push live lyrics & global styling to the transparent floating Desktop Lyrics overlay window
  useEffect(() => {
    if (!desktopApi?.syncDesktopLyrics || !desktopLyricsOpen) return;
    desktopApi.syncDesktopLyrics({
      text: lyrics.currentLine?.text || engine.track.title || 'Lumn',
      nextText: lyrics.nextLine?.text || '',
      language: lang,
      accentColor: palette.primary || '#6f8eff',
      secondaryColor: palette.secondary || '#8b5cf6',
      fontColor: resolvedLyricColor,
      fontScale: settings.desktopLyricsFontScale ?? 1.0,
      opacity: settings.desktopLyricsOpacity ?? 0.98,
      showNext: settings.desktopLyricsShowNext !== false,
      shadowStyle: settings.desktopLyricsShadow || 'crisp',
      effectMode: settings.desktopLyricsEffect || 'both',
      effectIntensity: settings.desktopLyricsEffectIntensity ?? 0.85,
      lyricStyle: settings.immersiveLyricStyle || 'emoji',
      emojiVariant: settings.lyricEmojiVariant || 'icon',
      emojiMax: settings.lyricEmojiMax ?? 2,
      breakMode: settings.lyricBreakMode || 'smart',
    });
  }, [
    desktopApi,
    desktopLyricsOpen,
    lang,
    lyrics.currentLine?.text,
    lyrics.nextLine?.text,
    engine.track.title,
    palette.primary,
    palette.secondary,
    resolvedLyricColor,
    settings.desktopLyricsFontScale,
    settings.desktopLyricsOpacity,
    settings.desktopLyricsShowNext,
    settings.desktopLyricsShadow,
    settings.desktopLyricsEffect,
    settings.desktopLyricsEffectIntensity,
    settings.immersiveLyricStyle,
    settings.lyricEmojiVariant,
    settings.lyricEmojiMax,
    settings.lyricBreakMode,
  ]);

  // Keep latest telemetry in a ref so the 20fps desktop-lyrics audio streamer never tears down/restarts
  const audioTelemetryRef = useRef({ analyser: null, isPlaying: false, energy: 0, beatPulse: 0 });
  audioTelemetryRef.current = {
    analyser: engine.activeAnalyser,
    isPlaying: Boolean(engine.isPlaying),
    energy: engine.audioEnergy || 0,
    beatPulse: engine.beatPulse || 0,
  };

  // Stream compact ~20fps real audio spectrum bars to Desktop Lyrics overlay ONLY while open & effect active
  useEffect(() => {
    if (!desktopApi?.syncDesktopLyricsAudio || !desktopLyricsOpen) return;
    if ((settings.desktopLyricsEffect || 'both') === 'none') return;
    const binsBuf = new Uint8Array(256);
    const id = setInterval(() => {
      const { analyser, isPlaying, energy, beatPulse } = audioTelemetryRef.current;
      let bins = null;
      if (analyser && isPlaying) {
        const len = Math.min(binsBuf.length, analyser.frequencyBinCount);
        const view = binsBuf.subarray(0, len);
        analyser.getByteFrequencyData(view);
        bins = [];
        for (let i = 0; i < 24; i++) {
          const idx = Math.min(len - 1, Math.floor((i / 24) * len * 0.65));
          bins.push(Number((view[idx] / 255).toFixed(3)));
        }
      }
      desktopApi.syncDesktopLyricsAudio({
        bins,
        energy: Number(energy.toFixed(3)),
        beatPulse: Number(beatPulse.toFixed(3)),
        isPlaying,
      });
    }, 50);
    return () => clearInterval(id);
  }, [desktopApi, desktopLyricsOpen, settings.desktopLyricsEffect]);

  const handleToggleDesktopLyrics = async () => {
    if (desktopApi?.toggleDesktopLyrics) {
      const res = await desktopApi.toggleDesktopLyrics();
      setDesktopLyricsOpen(Boolean(res?.open));
      setDesktopLyricsLocked(Boolean(res?.locked));
      showToast(
        res?.open
          ? tr(
              '已開啟桌面懸浮歌詞 · 按 Ctrl+Shift+L 或點鎖頭隨時解鎖/鎖定',
              '已开启桌面悬浮纯歌词 · 按 Ctrl+Shift+L 或点锁头随时解锁/锁定穿透',
              'Desktop lyrics enabled · Press Ctrl+Shift+L to lock/unlock'
            )
          : tr('已關閉桌面懸浮歌詞', '已关闭桌面悬浮歌词', 'Desktop lyrics closed'),
        2800
      );
    } else {
      showToast(
        tr('桌面懸浮歌詞僅支援 Lumn 桌面端', '桌面悬浮纯歌词仅在 Lumn 桌面端支持', 'Desktop lyrics are available in Lumn desktop app'),
        2400
      );
    }
  };

  const handleToggleDesktopLyricsLock = async () => {
    if (!desktopApi?.setDesktopLyricsLocked) return;
    const res = await desktopApi.setDesktopLyricsLocked(!desktopLyricsLocked);
    setDesktopLyricsLocked(Boolean(res?.locked));
    showToast(
      res?.locked
        ? tr('桌面歌詞已鎖定穿透 · 按 Ctrl+Shift+L 解鎖', '桌面歌词已锁定穿透 · 按 Ctrl+Shift+L 或点此处锁头解锁', 'Desktop lyrics locked · Ctrl+Shift+L to unlock')
        : tr('桌面歌詞已解鎖 · 可拖動調整位置', '桌面歌词已解锁 · 可拖动调整位置', 'Desktop lyrics unlocked · Drag to move'),
      2400
    );
  };

  const handleEnterMini = () => {
    if (desktopApi?.setWindowMode) {
      desktopApi.setWindowMode('mini');
    } else {
      setMiniPreviewMode(true);
    }
  };

  const handleRestoreFromMini = () => {
    if (desktopApi?.setWindowMode) {
      desktopApi.setWindowMode('frameless');
    } else {
      setMiniPreviewMode(false);
    }
  };

  const handleResync = async () => {
    if (engine.isResyncing) return;
    setToastMsg(tr('正在重新啟動偵測並同步…', '正在重启探测并重新同步…', 'Resyncing track & artwork…'));
    await engine.forceResync(engine.track);
    lyrics.refreshLyrics();
    setToastMsg(tr('已重新同步歌曲、封面與歌詞', '已重新同步歌曲、封面与歌词', 'Resynced track, artwork & lyrics'));
    setTimeout(() => setToastMsg(null), 2400);
  };

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  // Global keyboard shortcuts (locked Immersive Mode responds ONLY to double-Esc unlock)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (clipExporter.isRecording) {
        if (e.key === 'Escape') {
          e.preventDefault();
          clipExporter.stopRecording();
        }
        return;
      }
      if (settings.viewMode === 'immersive' && immersiveLocked) {
        if (e.key === 'Escape') {
          e.preventDefault();
          const now = Date.now();
          if (now - lastEscAtRef.current < 650) {
            lastEscAtRef.current = 0;
            setImmersiveLocked(false);
            showToast(tr('已解鎖沉浸控制列', '已解锁沉浸控制栏', 'Controls unlocked'), 1800);
          } else {
            lastEscAtRef.current = now;
            showToast(tr('再按一次 Esc 解鎖畫面', '再按一次 Esc 解锁纯净画面', 'Press Esc again to unlock'), 1200);
          }
        }
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        engine.togglePlay();
      } else if (e.key === 'Escape') {
        if (quickPanelOpen) setQuickPanelOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (queueOpen) setQueueOpen(false);
        else if (lyricsOpen) setLyricsOpen(false);
        else if (platformsOpen) setPlatformsOpen(false);
        else if (libraryOpen) setLibraryOpen(false);
        else if (settings.viewMode === 'immersive') updateSetting('viewMode', 'minimal');
      } else if (e.key.toLowerCase() === 'i') {
        updateSetting('viewMode', settings.viewMode === 'immersive' ? 'minimal' : 'immersive');
      } else if (e.key.toLowerCase() === 'l') {
        setLyricsOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        handleResync();
      } else if (e.key === 'ArrowRight') {
        engine.nextTrack();
      } else if (e.key === 'ArrowLeft') {
        engine.prevTrack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, settings.viewMode, immersiveLocked, clipExporter, quickPanelOpen, settingsOpen, lyricsOpen, queueOpen, platformsOpen, libraryOpen, updateSetting]);

  // Idle timer for automatic entry into 沉浸式音乐模式 (virtual screensaver)
  useEffect(() => {
    const seconds = settings.autoImmersiveSeconds || 0;
    if (seconds <= 0 || settings.viewMode === 'immersive') return;

    let timerId = null;
    const resetTimer = () => {
      clearTimeout(timerId);
      timerId = setTimeout(() => {
        if (!settingsOpen && !platformsOpen && !libraryOpen) {
          updateSetting('viewMode', 'immersive');
        }
      }, seconds * 1000);
    };

    resetTimer();
    const events = ['pointermove', 'keydown', 'click', 'wheel'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [settings.autoImmersiveSeconds, settings.viewMode, settingsOpen, platformsOpen, libraryOpen, updateSetting]);

  const cycleEffect = () => {
    const order = ['aurora', 'silk', 'obsidian', 'none'];
    const idx = order.indexOf(settings.backgroundEffect);
    updateSetting('backgroundEffect', order[(idx + 1) % order.length]);
  };

  // Unified Smart Dynamic Mode: high-contrast verse-to-chorus scaling
  // WITHOUT modifying the user's saved slider values.
  const smartOn = Boolean(settings.smartDynamicEnabled);
  const dyn = Math.max(0, Math.min(1, engine.dynamicLevel ?? 0.24));
  const dynSens = Math.max(0.5, Math.min(1.8, settings.smartDynamicSensitivity ?? 1.0));
  // Smooth dramatic contrast curve: quiet verses genuinely whisper (0.12-0.25x), choruses erupt (1.5-2.0x)!
  const dynCurve = Math.pow(dyn, 1.35);
  const isObsidian = settings.backgroundEffect === 'obsidian';
  const smartFxMul = smartOn
    ? Math.max(0.18, 0.22 + dynCurve * (1.1 + 0.68 * dynSens))
    : 1;
  const smartFlashMul = smartOn
    ? Math.max(0.24, 0.28 + Math.pow(dyn, 1.38) * (1.15 + 0.72 * dynSens))
    : 1;
  // Decoupled Wave Lyrics: gentle graceful breathing (0.72x verse <-> 1.22x chorus), never erratic whiplash!
  const smartShakeMul = smartOn
    ? Math.max(0.68, 0.72 + Math.pow(dyn, 1.2) * (0.34 + 0.16 * dynSens))
    : 1;
  const effectiveSettings = smartOn
    ? {
        ...settings,
        darknessLevel: Math.max(
          0,
          Math.min(0.95, (settings.darknessLevel ?? 0.58) + (0.46 - dyn) * 0.36 * dynSens)
        ),
        effectIntensity: Math.min(0.98, settings.effectIntensity * smartFxMul),
        lightFlashIntensity: Math.min(2.0, (settings.lightFlashIntensity ?? 0.85) * smartFlashMul),
        edgeGlowIntensity: Math.min(1.5, settings.edgeGlowIntensity * Math.max(0.26, smartFxMul * 0.92)),
        edgeFlashIntensity: Math.min(1.6, (settings.edgeFlashIntensity ?? 0.62) * smartFlashMul),
        rippleStrength: Math.min(0.45, (settings.rippleStrength ?? 0.16) * (0.45 + dynCurve * 0.95)),
        rippleGlint: Math.min(1.0, (settings.rippleGlint ?? 0.35) * smartFxMul),
        lyricShakeIntensity: Math.min(1.25, (settings.lyricShakeIntensity ?? 0.65) * smartShakeMul),
        lyricShakeSpeed: settings.lyricShakeSpeed ?? 1.0,
      }
    : settings;

  const isMiniActive = desktopWindowMode === 'mini' || miniPreviewMode;

  // Ensure true transparent rounded corners in Mini Player mode (eliminates black square corners!)
  useEffect(() => {
    const rootEl = document.getElementById('root');
    if (isMiniActive) {
      document.documentElement.setAttribute('data-transparent', 'true');
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
      document.body.classList.remove('bg-[#020205]');
      if (rootEl) rootEl.style.background = 'transparent';
    } else {
      document.documentElement.removeAttribute('data-transparent');
      document.documentElement.style.background = '#020205';
      document.body.style.background = '#020205';
      document.body.classList.add('bg-[#020205]');
      if (rootEl) rootEl.style.background = '#020205';
    }
  }, [isMiniActive]);

  if (isMiniActive) {
    return (
      <I18nProvider lang={lang} setLang={setLang}>
        <div className="flex h-screen w-screen items-center justify-center bg-transparent p-0">
          <audio {...engine.audioElementProps} crossOrigin="anonymous" />
          <div
            className={
              desktopWindowMode === 'mini'
                ? 'h-full w-full'
                : 'h-[184px] w-[444px] max-w-[96vw]'
            }
          >
            <MiniPlayerView
              track={engine.track}
              isPlaying={engine.isPlaying}
              positionMs={engine.positionMs}
              durationMs={engine.durationMs}
              lyrics={lyrics}
              palette={palette}
              lyricColor={resolvedLyricColor}
              shadowStyle={settings.miniShadowStyle || 'none'}
              opacity={settings.miniOpacity ?? 0.92}
              volume={settings.volume}
              desktopLyricsOpen={desktopLyricsOpen}
              desktopLyricsLocked={desktopLyricsLocked}
              onChangeVolume={(v) => updateSetting('volume', v)}
              onTogglePlay={engine.togglePlay}
              onPrev={engine.prevTrack}
              onNext={engine.nextTrack}
              onToggleDesktopLyrics={handleToggleDesktopLyrics}
              onToggleDesktopLyricsLock={handleToggleDesktopLyricsLock}
              onRestore={handleRestoreFromMini}
            />
          </div>
        </div>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider lang={lang} setLang={setLang}>
      <div
        className={`relative h-screen w-screen overflow-hidden text-white transition-colors duration-500 ${
          isObsidian ? 'bg-black' : 'bg-[#020205]'
        }`}
      >
      {/* Hidden audio element powering Mode C local playback */}
      <audio {...engine.audioElementProps} crossOrigin="anonymous" />

      {/* Whisper-minimal desktop window chrome (active inside PG Electron App only) */}
      <WindowChrome
        viewMode={settings.viewMode}
        locked={(settings.viewMode === 'immersive' && immersiveLocked) || clipExporter.isRecording}
      />

      {/* React Bits dynamic background layers (now cleanly visible in BOTH Minimal AND Immersive modes!) */}
      {settings.viewMode !== 'mirrored' && settings.backgroundEffect === 'aurora' && (
        <Aurora
          colorStops={[palette.primary, palette.secondary, palette.tertiary || palette.primary]}
          opacity={settings.viewMode === 'immersive' ? Math.max(0.22, effectiveSettings.effectIntensity * 1.15) : effectiveSettings.effectIntensity}
          energy={engine.audioEnergy}
          className="z-[1]"
        />
      )}
      {settings.viewMode !== 'mirrored' && settings.backgroundEffect === 'silk' && (
        <Silk
          color={palette.primary}
          opacity={settings.viewMode === 'immersive' ? Math.max(0.26, effectiveSettings.effectIntensity * 1.2) : effectiveSettings.effectIntensity}
          energy={engine.audioEnergy}
          className="z-[1]"
        />
      )}
      {!isObsidian &&
        ((settings.viewMode === 'immersive') ||
          (settings.viewMode === 'minimal' && settings.backgroundEffect === 'none')) &&
        settings.rippleEnabled !== false &&
        (settings.rippleScope === 'all' || settings.rippleScope === 'pure' || !settings.rippleScope) && (
          <div
            className="pointer-events-none fixed inset-0 z-[2] transition-opacity duration-500"
            style={{
              opacity:
                settings.viewMode === 'immersive' && settings.backgroundEffect !== 'none'
                  ? Math.max(0.22, 0.56 * (1 - (effectiveSettings.darknessLevel ?? 0.58) * 0.35))
                  : Math.max(0.26, 0.88 * (1 - (effectiveSettings.darknessLevel ?? 0.58) * 0.55)),
              mixBlendMode: settings.backgroundEffect !== 'none' ? 'screen' : 'normal',
            }}
          >
            <RippleDistortion
              src={getPureModeRippleSurface(palette.primary, palette.secondary)}
              brushSize={settings.rippleBrushSize ?? 150}
              strength={Math.max(0.1, effectiveSettings.rippleStrength ?? 0.16)}
              swirl={settings.rippleSwirl ?? 0.85}
              rings={settings.rippleRings ?? 4}
              dispersion={Math.max(0.15, settings.rippleDispersion ?? 0.25)}
              glint={Math.max(0.2, effectiveSettings.rippleGlint ?? 0.35)}
              tint={palette.primary}
              tintAmount={0.22}
              grayscale={Boolean(settings.rippleGrayscale)}
              trigger={settings.rippleTrigger || 'both'}
              quality={settings.rippleQuality || 'medium'}
              enabled
              className="h-full w-full"
            />
          </div>
        )}

      {/* Independent global OLED shadow deepening veil (never hides glowing edges or lyrics) */}
      {settings.viewMode !== 'immersive' && (effectiveSettings.darknessLevel ?? 0.55) > 0.02 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[5] transition-opacity duration-500"
          style={{
            background: '#000003',
            opacity: Math.min(0.72, (effectiveSettings.darknessLevel ?? 0.55) * 0.55),
          }}
        />
      )}

      {/* Cinematic volumetric music-reactive light flashes (3 distinct modes, sits at z-[38]) */}
      <MusicLightFlash
        enabled={settings.lightFlashEnabled !== false}
        primaryColor={palette.primary}
        secondaryColor={palette.secondary}
        style={settings.lightFlashStyle || 'edges'}
        intensity={effectiveSettings.lightFlashIntensity ?? 0.85}
        beatPulse={engine.beatPulse}
        audioEnergy={engine.audioEnergy}
        isPlaying={engine.isPlaying}
        className="z-[38]"
      />

      {/* Active Visual Scene (3 Reference Image Modes) */}
      <AnimatePresence mode="wait">
        {settings.viewMode === 'minimal' && (
          <motion.main
            key="minimal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 h-full w-full"
          >
            <MinimalPlayerView
              track={engine.track}
              isPlaying={engine.isPlaying}
              positionMs={engine.positionMs}
              durationMs={engine.durationMs}
              shuffle={engine.shuffle}
              repeat={engine.repeat}
              palette={palette}
              lyricColor={resolvedLyricColor}
              settings={settings}
              audioEnergy={engine.audioEnergy}
              activeAnalyser={engine.activeAnalyser}
              liveAudioActive={engine.liveAudioActive}
              onToggleLiveAudio={async () => {
                const res = await engine.toggleLiveAudioCapture();
                if (res?.error) {
                  setToastMsg(res.error);
                  setTimeout(() => setToastMsg(null), 2600);
                } else if (res?.active) {
                  setToastMsg(tr('已開啟系統音訊捕捉 · 頻譜與閃光即時跟隨歌曲', '已开启系统音频捕捉 · 声纹与闪光正实时跟随歌曲', 'System audio capture active'));
                  setTimeout(() => setToastMsg(null), 2600);
                } else if (res?.active === false) {
                  setToastMsg(tr('已關閉系統音訊捕捉', '已关闭系统音频捕捉 · 点击声纹可随时重新开启', 'System audio capture stopped'));
                  setTimeout(() => setToastMsg(null), 2400);
                }
              }}
              lyrics={lyrics}
              lyricsOpen={lyricsOpen}
              effectiveSource={engine.effectiveSource}
              onTogglePlay={engine.togglePlay}
              onPrev={engine.prevTrack}
              onNext={engine.nextTrack}
              onSeek={engine.seekTo}
              onToggleShuffle={engine.toggleShuffle}
              onCycleRepeat={engine.cycleRepeat}
              onToggleLyrics={() => setLyricsOpen((v) => !v)}
              onExpandArtwork={() => updateSetting('viewMode', 'mirrored')}
              onResync={handleResync}
              isResyncing={engine.isResyncing}
            />
          </motion.main>
        )}

        {settings.viewMode === 'mirrored' && (
          <motion.main
            key="mirrored"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="relative z-10 h-full w-full"
          >
            <MirroredAmbientView
              track={engine.track}
              isPlaying={engine.isPlaying}
              positionMs={engine.positionMs}
              durationMs={engine.durationMs}
              shuffle={engine.shuffle}
              repeat={engine.repeat}
              palette={palette}
              lyricColor={resolvedLyricColor}
              settings={settings}
              audioEnergy={engine.audioEnergy}
              activeAnalyser={engine.activeAnalyser}
              liveAudioActive={engine.liveAudioActive}
              onToggleLiveAudio={async () => {
                const res = await engine.toggleLiveAudioCapture();
                if (res?.error) {
                  setToastMsg(res.error);
                  setTimeout(() => setToastMsg(null), 2600);
                } else if (res?.active) {
                  setToastMsg(tr('已開啟系統音訊捕捉 · 頻譜與閃光即時跟隨歌曲', '已开启系统音频捕捉 · 声纹与闪光正实时跟随歌曲', 'System audio capture active'));
                  setTimeout(() => setToastMsg(null), 2600);
                } else if (res?.active === false) {
                  setToastMsg(tr('已關閉系統音訊捕捉', '已关闭系统音频捕捉 · 点击声纹可随时重新开启', 'System audio capture stopped'));
                  setTimeout(() => setToastMsg(null), 2400);
                }
              }}
              lyrics={lyrics}
              lyricsOpen={lyricsOpen}
              onTogglePlay={engine.togglePlay}
              onPrev={engine.prevTrack}
              onNext={engine.nextTrack}
              onSeek={engine.seekTo}
              onToggleShuffle={engine.toggleShuffle}
              onCycleRepeat={engine.cycleRepeat}
              onToggleLyrics={() => setLyricsOpen((v) => !v)}
              onToggleVisualizer={() => updateSetting('visualizerEnabled', !settings.visualizerEnabled)}
              onToggleBgStyle={() =>
                updateSetting('expandedBgStyle', (settings.expandedBgStyle || 'ambient') === 'ambient' ? 'mirrored' : 'ambient')
              }
              onOpenQuickPanel={() => setQuickPanelOpen((v) => !v)}
              onChangeView={(mode) => updateSetting('viewMode', mode)}
            />
          </motion.main>
        )}

        {settings.viewMode === 'immersive' && (
          <motion.main
            key="immersive"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 h-full w-full"
          >
            <ImmersiveModeView
              track={engine.track}
              isPlaying={engine.isPlaying}
              positionMs={engine.positionMs}
              lyrics={lyrics}
              palette={palette}
              lyricColor={resolvedLyricColor}
              settings={effectiveSettings}
              audioEnergy={engine.audioEnergy}
              activeAnalyser={engine.activeAnalyser}
              onTogglePlay={engine.togglePlay}
              onPrev={engine.prevTrack}
              onNext={engine.nextTrack}
              onExit={() => updateSetting('viewMode', 'minimal')}
              onResync={handleResync}
              onOpenQuickPanel={() => setQuickPanelOpen((v) => !v)}
              isResyncing={engine.isResyncing}
              onToggleFullscreen={toggleFullscreen}
              isFullscreen={isFullscreen}
              isLocked={immersiveLocked || clipExporter.isRecording}
              onLock={() => {
                setQuickPanelOpen(false);
                setSettingsOpen(false);
                setLyricsOpen(false);
                setPlatformsOpen(false);
                setLibraryOpen(false);
                setImmersiveLocked(true);
                showToast(tr('已鎖定純淨畫面 · 連按兩下 Esc 解鎖', '已锁定纯净画面 · 连按两下 Esc 解锁', 'Screen locked · Press Esc twice to unlock'), 1800);
              }}
              onSkipLockTipChange={(val) => updateSetting('skipImmersiveLockTip', val)}
            />
          </motion.main>
        )}
      </AnimatePresence>

      {/* Slimmed Bottom Floating Dock (core daily playback & view switches ONLY) */}
      {settings.viewMode !== 'immersive' && !clipExporter.isRecording && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
          <BottomDock
            viewMode={settings.viewMode}
            onChangeView={(mode) => updateSetting('viewMode', mode)}
            onOpenLibrary={() => setLibraryOpen(true)}
            onToggleQueue={() => {
              setLyricsOpen(false);
              setQueueOpen((v) => !v);
            }}
            onToggleLyrics={() => {
              setQueueOpen(false);
              setLyricsOpen((v) => !v);
            }}
            onToggleDesktopLyrics={handleToggleDesktopLyrics}
            onToggleDesktopLyricsLock={handleToggleDesktopLyricsLock}
            onEnterMini={handleEnterMini}
            queueOpen={queueOpen}
            desktopLyricsOpen={desktopLyricsOpen}
            desktopLyricsLocked={desktopLyricsLocked}
            lyricsOpen={lyricsOpen}
          />
        </div>
      )}

      {/* Top-right unified Settings / Sources / Visual / Troubleshoot capsule */}
      {settings.viewMode !== 'immersive' && !quickPanelOpen && !clipExporter.isRecording && (
        <div
          style={{ WebkitAppRegion: 'no-drag' }}
          className="glass-pill fixed right-4 top-4 z-30 flex h-9 items-center gap-1 rounded-full px-1.5 text-[11px] font-medium text-white/75"
        >
          {settings.viewMode === 'mirrored' && (
            <button
              type="button"
              onClick={handleResync}
              disabled={engine.isResyncing}
              title={tr('重新同步歌曲 / 封面與歌詞 (R)', '重新同步歌曲 / 解锁卡歌 / 刷新封面与歌词 (R)', 'Resync track, artwork & lyrics (R)')}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${engine.isResyncing ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlatformsOpen(true)}
            title={tr('主流音樂平台中心（模式 A）', '主流音乐平台中心（模式 A 接口预留）', 'Music Platforms (Mode A)')}
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <Globe className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={cycleEffect}
            title={tr('切換背景特效 (極光 / 絲綢 / 純黑 / 純淨)', '切换背景特效 (极光 / 丝绸 / 纯黑 / 纯净)', 'Cycle background effect')}
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title={tr('開啟完整設定 (Settings)', '打开完整设置中心 (Settings)', 'Open Settings')}
            className="flex h-7 items-center gap-1.5 rounded-full px-2 text-white/85 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{tr('設定', '设置', 'Settings')}</span>
            <span className="rounded bg-white/15 px-1 py-0.5 text-[9px] font-bold tracking-wider text-white/90">
              {engine.effectiveSource === 'smtc' ? 'B' : engine.effectiveSource === 'local' ? 'C' : 'DEMO'}
            </span>
          </button>
          <div className="mx-0.5 h-3.5 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => setQuickPanelOpen(true)}
            title={tr('開啟外觀速調面板', '打开 Lumn 外观速调面板', 'Quick Appearance')}
            className="flex h-7 items-center gap-1 rounded-full px-2 text-white/80 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{tr('外觀', '外观', 'Look')}</span>
          </button>
          {!desktopApi && (
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? tr('退出全螢幕', '退出全屏', 'Exit Fullscreen') : tr('進入全螢幕', '进入全屏', 'Enter Fullscreen')}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      )}

      {/* Signature Perimeter Ambient Edge Glow with flowing 4-side beams */}
      <AmbientEdgeGlow
        enabled={settings.edgeGlowEnabled}
        primaryColor={palette.primary}
        secondaryColor={palette.secondary}
        tertiaryColor={palette.tertiary}
        intensity={effectiveSettings.edgeGlowIntensity}
        thickness={settings.edgeGlowThickness ?? 2}
        blur={settings.edgeGlowBlur ?? 24}
        style={settings.edgeGlowStyle || 'flow'}
        speed={settings.edgeGlowSpeed ?? 1.0}
        flashEnabled={settings.edgeFlashEnabled !== false}
        flashIntensity={effectiveSettings.edgeFlashIntensity ?? 0.62}
        energy={engine.beatPulse * 0.65 + engine.audioEnergy * 0.55}
        isPlaying={engine.isPlaying}
        obsidianMode={isObsidian}
      />

      {/* Cinema fade-in / fade-out curtain burned directly into exported clip MP4/WebM */}
      {clipExporter.isRecording && clipExporter.fadeOverlayOpacity > 0.002 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[90] bg-black"
          style={{ opacity: clipExporter.fadeOverlayOpacity }}
        />
      )}

      {/* Subtle non-blocking toast (hidden during clip recording so exports stay spotless) */}
      <AnimatePresence>
        {toastMsg && !clipExporter.isRecording && (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="glass-pill pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-medium text-white/92"
            >
              <span>{toastMsg}</span>
              {toastAction && (
                <button
                  type="button"
                  onClick={() => {
                    toastAction.onClick();
                    setToastMsg(null);
                    setToastAction(null);
                  }}
                  className="rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/40"
                >
                  {toastAction.label}
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Overlays */}
      <QuickAppearancePanel
        open={quickPanelOpen}
        settings={settings}
        palette={palette}
        dynamicLevel={engine.dynamicLevel}
        songSection={engine.songSection}
        smartFxMul={smartFxMul}
        smartShakeMul={smartShakeMul}
        updateSetting={updateSetting}
        liveAudioActive={engine.liveAudioActive}
        onToggleLiveAudio={async () => {
          const res = await engine.toggleLiveAudioCapture();
          if (res?.error) {
            setToastMsg(res.error);
            setTimeout(() => setToastMsg(null), 2600);
          } else if (res?.active) {
            setToastMsg(tr('已開啟系統音訊捕捉 · 頻譜與閃光即時跟隨歌曲', '已开启系统音频捕捉 · 光效正实时跟鼓点闪动', 'System audio capture active'));
            setTimeout(() => setToastMsg(null), 2600);
          }
        }}
        onOpenFullSettings={() => setSettingsOpen(true)}
        onEnterImmersive={() => updateSetting('viewMode', 'immersive')}
        onClose={() => setQuickPanelOpen(false)}
      />
      <QueueDrawer
        open={queueOpen}
        track={engine.track}
        effectiveSource={engine.effectiveSource}
        localTracks={engine.localTracks}
        localIndex={engine.localIndex}
        recentHistory={recentHistory}
        customQueue={customQueue}
        palette={palette}
        onPlayLocalIndex={engine.playLocalIndex}
        onReorderLocal={engine.reorderLocalTracks}
        onRemoveCustomItem={(id) => setCustomQueue((prev) => prev.filter((item) => item.id !== id))}
        onReorderCustom={(next) => setCustomQueue(next)}
        onResetCustomQueue={() => setCustomQueue(DEFAULT_CUSTOM_QUEUE)}
        onClearHistory={() => {
          setRecentHistory([]);
          try {
            localStorage.removeItem('pg-recent-history-v1');
          } catch {
            // ignore
          }
        }}
        onLoadLocalIntoQueue={() => {
          if (engine.localTracks.length > 0) {
            updateSetting('sourceMode', 'local');
          }
        }}
        onClose={() => setQueueOpen(false)}
      />

      <LyricsDrawer
        open={lyricsOpen}
        lyrics={lyrics}
        track={engine.track}
        settings={settings}
        updateSetting={updateSetting}
        offsetMs={settings.lyricOffsetMs}
        onChangeOffset={(val) => updateSetting('lyricOffsetMs', val)}
        onSeek={engine.seekTo}
        isPlaying={engine.isPlaying}
        onTogglePlay={engine.togglePlay}
        clipFormatLabel={clipExporter.formatLabel}
        isExporting={clipExporter.isRecording || clipExporter.isSaving}
        onStartClipExport={clipExporter.startClipExport}
        onOpenExportsFolder={() => clipExporter.openExportsFolder()}
        onClose={() => setLyricsOpen(false)}
      />

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        dynamicLevel={engine.dynamicLevel}
        songSection={engine.songSection}
        smartFxMul={smartFxMul}
        smartShakeMul={smartShakeMul}
        updateSetting={updateSetting}
        resetSettings={resetSettings}
        smtcState={engine.smtcState}
        serverOnline={engine.serverOnline}
        liveAudioActive={engine.liveAudioActive}
        onToggleLiveAudio={async () => {
          const res = await engine.toggleLiveAudioCapture();
          if (res?.error) {
            setToastMsg(res.error);
            setTimeout(() => setToastMsg(null), 2600);
          } else if (res?.active) {
            setToastMsg(tr('已開啟系統音訊捕捉 · 頻譜與閃光即時跟隨歌曲', '已开启系统音频捕捉 · 光效正实时跟鼓点闪动', 'System audio capture active'));
            setTimeout(() => setToastMsg(null), 2600);
          }
        }}
        onSelectSession={engine.selectSmtcSession}
        onOpenPlatforms={() => setPlatformsOpen(true)}
        updater={updater}
        onClose={() => setSettingsOpen(false)}
      />

      <UpdateModal
        open={updater.modalOpen}
        updateInfo={updater.updateInfo}
        onDownload={(url) => updater.openExternal(url)}
        onOpenReleasePage={(url) => updater.openExternal(url)}
        onLater={updater.dismissModal}
        onIgnore={updater.ignoreCurrentUpdate}
      />

      <PlatformHubModal
        open={platformsOpen}
        onClose={() => setPlatformsOpen(false)}
        onUseSmtcSession={engine.selectSmtcSession}
      />

      <LocalLibraryDrawer
        open={libraryOpen}
        tracks={engine.localTracks}
        activeIndex={engine.localIndex}
        effectiveSource={engine.effectiveSource}
        serverOnline={engine.serverOnline}
        onPlayIndex={engine.playLocalIndex}
        onImportFiles={engine.importLocalFiles}
        onDeleteTrack={engine.deleteServerTrack}
        onClose={() => setLibraryOpen(false)}
      />
      </div>
    </I18nProvider>
  );
}
