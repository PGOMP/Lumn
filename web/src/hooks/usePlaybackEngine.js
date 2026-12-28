import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientDemoSynth, DEMO_TRACK, getDemoArtworkDataUrl } from '../utils/synthDemo.js';
import { cleanArtworkDataUrl } from '../utils/artworkClean.js';

/**
 * Unified playback engine bridging:
 * - Mode B: Windows SMTC live session over SSE (/api/events)
 * - Mode C: Local audio file player (server assets/local-music + drag-and-drop browser files) with real WebAudio FFT
 * - Demo Preview: Built-in WebAudio ocean ambient synth so all visuals work immediately on first visit
 */
export function usePlaybackEngine({ settings, updateSetting }) {
  const [smtcState, setSmtcState] = useState({
    available: false,
    hasSession: false,
    bridgeStatus: 'connecting',
    sessions: [],
    preferredAppId: '',
    track: null,
    playback: null,
    timeline: null,
  });
  const [serverOnline, setServerOnline] = useState(false);

  // Mode C local library
  const [localTracks, setLocalTracks] = useState([]);
  const [browserLocalTracks, setBrowserLocalTracks] = useState([]);
  const [localIndex, setLocalIndex] = useState(0);
  const [localPlaying, setLocalPlaying] = useState(false);
  const [localPosMs, setLocalPosMs] = useState(0);
  const [localDurMs, setLocalDurMs] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('list'); // 'none' | 'list' | 'track'

  // Built-in Demo preview
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoPosMs, setDemoPosMs] = useState(0);
  const demoSynthRef = useRef(null);
  const demoLastTickRef = useRef(Date.now());

  // Local HTMLAudio + WebAudio analyser
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioAnalyserRef = useRef(null);
  const sourceNodeRef = useRef(null);

  // Smooth interpolated SMTC position
  const [smtcPosMs, setSmtcPosMs] = useState(0);

  // Fallback high-res artwork lookup (iTunes 600x600 / local sidecar image) when SMTC thumbnail is absent
  const [fallbackArtwork, setFallbackArtwork] = useState({ key: '', url: null });
  // Cleaned watermark-free SMTC artwork (crops Spotify's black bottom logo strip automatically)
  const [cleanedSmtcArt, setCleanedSmtcArt] = useState({ rawKey: '', url: null });
  const [sseNonce, setSseNonce] = useState(0);
  const [artForceNonce, setArtForceNonce] = useState(0);
  const [isResyncing, setIsResyncing] = useState(false);

  // Audio energy (0..1) + transient beatPulse (0..1) + concert-director section dynamicLevel (0..1)
  const [audioEnergy, setAudioEnergy] = useState(0);
  const [beatPulse, setBeatPulse] = useState(0);
  const [dynamicLevel, setDynamicLevel] = useState(0.28);
  const [songSection, setSongSection] = useState('verse'); // 'verse' | 'build' | 'chorus'
  const [liveAudioActive, setLiveAudioActive] = useState(false);
  const freqBufferRef = useRef(new Uint8Array(64));
  const bassAvgRef = useRef(0.12);
  const beatPulseRef = useRef(0);
  const shortTermERef = useRef(0);
  const shortFullnessRef = useRef(0);
  const songFloorEmaRef = useRef(null);
  const songCeilEmaRef = useRef(null);
  const fullFloorEmaRef = useRef(null);
  const fullCeilEmaRef = useRef(null);
  const songStartAtRef = useRef(0);
  const sectionRef = useRef('verse');
  const sectionCandRef = useRef('verse');
  const sectionCandSinceRef = useRef(0);
  const trackDynKeyRef = useRef('');
  const dynamicLevelRef = useRef(0.28);
  const lastBeatAtRef = useRef(0);
  const engineLoopRef = useRef({});
  const lastUiDynEmitRef = useRef(0);
  const lastEmittedDynRef = useRef(0.28);
  const lastEmittedEnergyRef = useRef(0);
  const lastEmittedBeatRef = useRef(0);
  const liveStreamRef = useRef(null);
  const liveCtxRef = useRef(null);
  const liveAnalyserRef = useRef(null);
  const autoAudioTriedRef = useRef(false);

  // Combined local playlist
  const allLocalTracks = [...localTracks, ...browserLocalTracks];

  // Fetch local library tracks from backend
  const refreshLocalTracks = useCallback(async () => {
    try {
      const resp = await fetch('/api/local/tracks');
      if (!resp.ok) return;
      const data = await resp.json();
      setLocalTracks(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      // Backend offline
    }
  }, []);

  // Subscribe to backend SSE for Mode B (SMTC)
  useEffect(() => {
    refreshLocalTracks();
    const es = new EventSource('/api/events');

    es.onopen = () => {
      setServerOnline(true);
    };

    es.addEventListener('smtc', (ev) => {
      setServerOnline(true);
      try {
        const payload = JSON.parse(ev.data);
        setSmtcState(payload);
        if (payload.timeline) {
          setSmtcPosMs(payload.timeline.positionMs || 0);
        }
      } catch {
        // ignore parse error
      }
    });

    es.onerror = () => {
      setServerOnline(false);
    };

    return () => {
      es.close();
    };
  }, [refreshLocalTracks, sseNonce]);

  // Decide active effective source: 'smtc' | 'local' | 'demo'
  const effectiveSource = (() => {
    if (settings.sourceMode === 'smtc') return 'smtc';
    if (settings.sourceMode === 'local') return allLocalTracks.length > 0 ? 'local' : 'demo';
    if (settings.sourceMode === 'demo') return 'demo';
    // 'auto' mode: prefer live SMTC session if available and has title, else local if playing, else demo
    if (localPlaying && allLocalTracks.length > 0) return 'local';
    if (demoPlaying) return 'demo';
    if (smtcState.hasSession && smtcState.track?.title) return 'smtc';
    if (allLocalTracks.length > 0) return 'local';
    return 'demo';
  })();

  // Auto-switch away from demo/local pause when user starts playing Spotify/YT Music?
  useEffect(() => {
    if (
      settings.sourceMode === 'auto' &&
      settings.autoSwitchToSmtcOnPlay &&
      smtcState.playback?.isPlaying &&
      !localPlaying &&
      demoPlaying
    ) {
      demoSynthRef.current?.pause();
      setDemoPlaying(false);
    }
  }, [smtcState.playback?.isPlaying, settings.sourceMode, settings.autoSwitchToSmtcOnPlay, localPlaying, demoPlaying]);

  // Sync HTMLAudio element volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = settings.volume;
    }
    demoSynthRef.current?.setVolume(settings.volume);
  }, [settings.volume]);

  // Attach WebAudio analyser to <audio> element once on user gesture
  const ensureAudioAnalyser = useCallback(() => {
    if (!audioRef.current || audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;
      const source = ctx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      audioAnalyserRef.current = analyser;
      sourceNodeRef.current = source;
    } catch {
      // Fallback gracefully if CORS or context unavailable
    }
  }, []);

  // Load selected local track into <audio>
  const currentLocalTrack = allLocalTracks[localIndex] || null;
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentLocalTrack) return;
    const targetSrc = currentLocalTrack.streamUrl;
    if (audio.dataset.trackId !== currentLocalTrack.id) {
      audio.src = targetSrc;
      audio.dataset.trackId = currentLocalTrack.id;
      setLocalPosMs(0);
      setLocalDurMs(0);
    }
  }, [currentLocalTrack]);

  // Keep latest engine state in a ref so the animation loop starts ONCE and NEVER tears down on SMTC updates
  engineLoopRef.current = {
    smtcState,
    demoPlaying,
    localPlaying,
    effectiveSource,
    localIndex,
    allLocalTracks,
    lightFlashSensitivity: settings.lightFlashSensitivity ?? 1.0,
  };

  // Single persistent rAF loop (zero teardown churn!) for progress interpolation, beats & section mood
  useEffect(() => {
    let rafId = 0;
    let lastEnergyEmit = 0;

    const tick = (now) => {
      const {
        smtcState: curSmtc,
        demoPlaying: curDemo,
        localPlaying: curLocal,
        effectiveSource: curSource,
        localIndex: curLocalIdx,
        allLocalTracks: curLocalTracks,
        lightFlashSensitivity,
      } = engineLoopRef.current;

      // Smooth SMTC progress extrapolation
      if (curSmtc.hasSession && curSmtc.timeline) {
        if (curSmtc.playback?.isPlaying) {
          const elapsed = Math.max(0, Date.now() - (curSmtc.timeline.lastUpdatedAt || curSmtc.updatedAt || Date.now()));
          const raw = (curSmtc.timeline.positionMs || 0) + elapsed;
          const dur = curSmtc.timeline.durationMs || 0;
          setSmtcPosMs(dur > 0 ? Math.min(dur, raw) : raw);
        } else {
          setSmtcPosMs(curSmtc.timeline.positionMs || 0);
        }
      }

      // Demo track timer
      if (curDemo) {
        const dt = Date.now() - demoLastTickRef.current;
        demoLastTickRef.current = Date.now();
        setDemoPosMs((prev) => {
          const next = prev + dt;
          return next >= DEMO_TRACK.durationMs ? 0 : next;
        });
      }

      // Audio energy & concert-director section tracker (~20fps telemetry, ~4Hz dynamic UI state)
      if (now - lastEnergyEmit > 50) {
        const dtSec = Math.max(0.01, Math.min(0.25, (now - lastEnergyEmit) / 1000));
        lastEnergyEmit = now;
        let nextEnergy = 0;
        const analyser =
          curSource === 'local'
            ? audioAnalyserRef.current || liveAnalyserRef.current
            : curSource === 'demo'
              ? demoSynthRef.current?.getAnalyser() || liveAnalyserRef.current
              : liveAnalyserRef.current;
        const isActive =
          curSource === 'local'
            ? curLocal
            : curSource === 'demo'
              ? curDemo
              : Boolean(curSmtc.playback?.isPlaying);

        const sens = Math.max(0.4, Math.min(2.0, lightFlashSensitivity));
        const activeTrackKey =
          curSource === 'smtc'
            ? curSmtc.track?.key || curSmtc.track?.title || ''
            : curSource === 'local'
              ? curLocalTracks[curLocalIdx]?.id || ''
              : DEMO_TRACK.id;

        if (activeTrackKey && activeTrackKey !== trackDynKeyRef.current) {
          trackDynKeyRef.current = activeTrackKey;
          songFloorEmaRef.current = null;
          songCeilEmaRef.current = null;
          fullFloorEmaRef.current = null;
          fullCeilEmaRef.current = null;
          songStartAtRef.current = now;
          shortTermERef.current = 0;
          shortFullnessRef.current = 0;
          bassAvgRef.current = 0.12;
          dynamicLevelRef.current = 0.28;
          sectionRef.current = 'verse';
          sectionCandRef.current = 'verse';
          sectionCandSinceRef.current = now;
          setSongSection('verse');
        }

        if (analyser && isActive) {
          const buf = freqBufferRef.current;
          if (buf.length !== analyser.frequencyBinCount) {
            freqBufferRef.current = new Uint8Array(analyser.frequencyBinCount);
          }
          analyser.getByteFrequencyData(freqBufferRef.current);
          const len = freqBufferRef.current.length;
          const sampleRate = analyser.context?.sampleRate || 48000;
          const binHz = sampleRate / (len * 2);
          const hzToBin = (hz) => Math.max(1, Math.min(len - 1, Math.round(hz / binHz)));

          const subStart = hzToBin(32);
          const subEnd = Math.max(subStart + 1, hzToBin(200));
          const midStart = subEnd;
          const midEnd = Math.max(midStart + 1, hzToBin(2400));
          const airStart = midEnd;
          const airEnd = Math.max(airStart + 1, hzToBin(9200));

          let subSum = 0;
          for (let i = subStart; i < subEnd; i++) subSum += freqBufferRef.current[i];
          const bass = subSum / (Math.max(1, subEnd - subStart) * 255);

          let midSum = 0;
          for (let i = midStart; i < midEnd; i++) midSum += freqBufferRef.current[i];
          const mid = midSum / (Math.max(1, midEnd - midStart) * 255);

          let airSum = 0;
          for (let i = airStart; i < airEnd; i++) airSum += freqBufferRef.current[i];
          const high = airSum / (Math.max(1, airEnd - airStart) * 255);

          let allSum = 0;
          const allEnd = Math.min(hzToBin(4500), len);
          for (let i = 1; i < allEnd; i++) allSum += freqBufferRef.current[i];
          nextEnergy = Math.min(1, allSum / (Math.max(1, allEnd - 1) * 195));

          // Snappy kick/sub transient detector strictly for LIGHTS & VISUALIZER (never pollutes section mood!)
          bassAvgRef.current = bassAvgRef.current * 0.9 + bass * 0.1;
          const threshold = Math.max(0.13, bassAvgRef.current * (1.14 / Math.sqrt(sens)));
          const softLift = Math.max(0, Math.min(0.62, (bass - bassAvgRef.current * 1.04) * 3.8 * sens));
          if (bass > threshold && now - lastBeatAtRef.current > 190) {
            const strength = Math.min(1, ((bass - threshold) / 0.2) * 0.7 + 0.62);
            beatPulseRef.current = Math.max(beatPulseRef.current, strength);
            lastBeatAtRef.current = now;
          } else {
            beatPulseRef.current = Math.max(softLift, beatPulseRef.current * Math.exp(-dtSec * 6.0));
          }

          // Slow 1.5s musical phrasing loudness & spectral fullness (ignores single snare hits!)
          const rawEnergy = Math.min(1, bass * 0.36 + mid * 0.36 + high * 0.28);
          const rawFullness = Math.pow(
            Math.max(0.0001, (bass + 0.01) * (mid + 0.01) * (high + 0.01)),
            1 / 3
          );

          let targetDyn = 0.08;
          if (songFloorEmaRef.current === null) {
            if (rawEnergy >= 0.045) {
              // Seed directly from the first real audio frame (zero bogus 0.20 startup anchor!)
              shortTermERef.current = rawEnergy;
              shortFullnessRef.current = rawFullness;
              songFloorEmaRef.current = rawEnergy;
              songCeilEmaRef.current = rawEnergy;
              fullFloorEmaRef.current = rawFullness;
              fullCeilEmaRef.current = rawFullness;
              targetDyn = 0.36;
            }
          } else {
            const phraseAlpha = 1 - Math.exp(-dtSec / 1.5);
            shortTermERef.current += (rawEnergy - shortTermERef.current) * phraseAlpha;
            shortFullnessRef.current += (rawFullness - shortFullnessRef.current) * phraseAlpha;

            if (shortTermERef.current >= 0.045) {
              // Persistent whole-song floor/ceiling (3-minute memory so a 60s chorus stays recognized as CHORUS!)
              const fTau = shortTermERef.current < songFloorEmaRef.current ? 4.0 : 180.0;
              const cTau = shortTermERef.current > songCeilEmaRef.current ? 2.2 : 180.0;
              songFloorEmaRef.current += (shortTermERef.current - songFloorEmaRef.current) * (1 - Math.exp(-dtSec / fTau));
              songCeilEmaRef.current += (shortTermERef.current - songCeilEmaRef.current) * (1 - Math.exp(-dtSec / cTau));

              const ffTau = shortFullnessRef.current < fullFloorEmaRef.current ? 4.0 : 180.0;
              const fcTau = shortFullnessRef.current > fullCeilEmaRef.current ? 2.2 : 180.0;
              fullFloorEmaRef.current += (shortFullnessRef.current - fullFloorEmaRef.current) * (1 - Math.exp(-dtSec / ffTau));
              fullCeilEmaRef.current += (shortFullnessRef.current - fullCeilEmaRef.current) * (1 - Math.exp(-dtSec / fcTau));

              // Smoothly blend flat-dynamics center (0.42) with full song-range normalization (no abrupt cliff!)
              const rawSpread = songCeilEmaRef.current - songFloorEmaRef.current;
              const energyMid = (songCeilEmaRef.current + songFloorEmaRef.current) * 0.5;
              const energyConf = Math.max(0, Math.min(1, (rawSpread - 0.05) / 0.14));
              const energyNorm = (shortTermERef.current - songFloorEmaRef.current) / Math.max(0.20, rawSpread);
              const energyFlat = 0.42 + (shortTermERef.current - energyMid) / 0.24;
              const energyPos = Math.max(0, Math.min(1, energyFlat * (1 - energyConf) + energyNorm * energyConf));

              const rawFSpread = fullCeilEmaRef.current - fullFloorEmaRef.current;
              const fullMid = (fullCeilEmaRef.current + fullFloorEmaRef.current) * 0.5;
              const fullConf = Math.max(0, Math.min(1, (rawFSpread - 0.04) / 0.12));
              const fullNorm = (shortFullnessRef.current - fullFloorEmaRef.current) / Math.max(0.16, rawFSpread);
              const fullFlat = 0.42 + (shortFullnessRef.current - fullMid) / 0.20;
              const fullPos = Math.max(0, Math.min(1, fullFlat * (1 - fullConf) + fullNorm * fullConf));

              // Gentle 6-second warm-up so song intros never immediately scream "CHORUS!"
              const songAgeSec = Math.max(0, (now - songStartAtRef.current) / 1000);
              const warmup = Math.min(1, songAgeSec / 6.0);
              const rawDyn = Math.max(0, Math.min(1, energyPos * 0.72 + fullPos * 0.28));
              targetDyn = rawDyn * warmup + 0.36 * (1 - warmup);
            }
          }

          // Smooth concert-director mood transitions (attack 1.35s, release 2.6s)
          const tau = targetDyn > dynamicLevelRef.current ? 1.35 : 2.6;
          dynamicLevelRef.current += (targetDyn - dynamicLevelRef.current) * (1 - Math.exp(-dtSec / tau));
        } else if (isActive) {
          // Graceful, slow preview wave (~28s musical cycle) when system audio isn't attached
          const s = now / 1000;
          const beatPhase = (s * 1.96) % 1;
          const kickEnv = Math.exp(-beatPhase * 5.8);
          const offBar = 0.2 + 0.12 * Math.sin(s * 0.8);
          const accent = Math.floor(s * 1.96) % 4 === 0 ? 1.0 : 0.74;
          beatPulseRef.current = Math.min(1, kickEnv * accent * sens * 0.88);
          nextEnergy = Math.min(1, offBar + kickEnv * 0.32);

          const phraseWave = 0.5 + 0.5 * Math.sin((s / 28) * Math.PI * 2);
          const targetDyn = 0.16 + phraseWave * 0.72;
          dynamicLevelRef.current += (targetDyn - dynamicLevelRef.current) * 0.06;
        } else {
          beatPulseRef.current = Math.max(0, beatPulseRef.current * Math.exp(-dtSec * 5.0));
          dynamicLevelRef.current += (0.14 - dynamicLevelRef.current) * 0.06;
        }

        // Hysteresis + 1.6s dwell-time section classifier (ZERO flickering labels!)
        const dVal = dynamicLevelRef.current;
        const curSec = sectionRef.current;
        let nextCand = 'build';
        if (curSec === 'chorus') {
          nextCand = dVal < 0.56 ? (dVal <= 0.34 ? 'verse' : 'build') : 'chorus';
        } else if (curSec === 'verse') {
          nextCand = dVal > 0.44 ? (dVal >= 0.68 ? 'chorus' : 'build') : 'verse';
        } else {
          nextCand = dVal >= 0.68 ? 'chorus' : dVal <= 0.34 ? 'verse' : 'build';
        }
        if (nextCand !== sectionCandRef.current) {
          sectionCandRef.current = nextCand;
          sectionCandSinceRef.current = now;
        } else if (nextCand !== curSec && now - sectionCandSinceRef.current >= 1600) {
          sectionRef.current = nextCand;
          setSongSection(nextCand);
        }

        // Emit fast audio energy/beat only when noticeably changed (reduces React churn!)
        if (Math.abs(nextEnergy - lastEmittedEnergyRef.current) >= 0.015 || (nextEnergy === 0 && lastEmittedEnergyRef.current !== 0)) {
          lastEmittedEnergyRef.current = nextEnergy;
          setAudioEnergy(nextEnergy);
        }
        if (Math.abs(beatPulseRef.current - lastEmittedBeatRef.current) >= 0.02 || (beatPulseRef.current < 0.01 && lastEmittedBeatRef.current !== 0)) {
          lastEmittedBeatRef.current = beatPulseRef.current;
          setBeatPulse(beatPulseRef.current);
        }
        // Throttle UI dynamicLevel meter to ~4Hz (250ms) so lyrics/UI stay silky!
        if (now - lastUiDynEmitRef.current >= 250 && Math.abs(dVal - lastEmittedDynRef.current) >= 0.008) {
          lastUiDynEmitRef.current = now;
          lastEmittedDynRef.current = dVal;
          setDynamicLevel(dVal);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const sendSmtc = useCallback(async (payload) => {
    try {
      const resp = await fetch('/api/smtc/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return resp.ok;
    } catch {
      return false;
    }
  }, []);

  const playLocalIndex = useCallback(
    async (idx) => {
      if (allLocalTracks.length === 0) return;
      const wrapped = ((idx % allLocalTracks.length) + allLocalTracks.length) % allLocalTracks.length;
      demoSynthRef.current?.pause();
      setDemoPlaying(false);
      updateSetting('sourceMode', 'local');
      setLocalIndex(wrapped);
      const audio = audioRef.current;
      if (!audio) return;
      ensureAudioAnalyser();
      if (audioCtxRef.current?.state === 'suspended') {
        await audioCtxRef.current.resume().catch(() => {});
      }
      const track = allLocalTracks[wrapped];
      audio.src = track.streamUrl;
      audio.dataset.trackId = track.id;
      try {
        await audio.play();
        setLocalPlaying(true);
      } catch {
        setLocalPlaying(false);
      }
    },
    [allLocalTracks, ensureAudioAnalyser, updateSetting]
  );

  // Unified controls
  const togglePlay = useCallback(async () => {
    if (effectiveSource === 'smtc') {
      await sendSmtc({ action: 'toggle' });
      return;
    }
    if (effectiveSource === 'local' && currentLocalTrack) {
      const audio = audioRef.current;
      if (!audio) return;
      ensureAudioAnalyser();
      if (audioCtxRef.current?.state === 'suspended') {
        await audioCtxRef.current.resume().catch(() => {});
      }
      if (audio.paused) {
        demoSynthRef.current?.pause();
        setDemoPlaying(false);
        await audio.play().catch(() => {});
        setLocalPlaying(true);
      } else {
        audio.pause();
        setLocalPlaying(false);
      }
      return;
    }
    // Demo mode
    if (!demoSynthRef.current) demoSynthRef.current = new AmbientDemoSynth();
    if (demoPlaying) {
      demoSynthRef.current.pause();
      setDemoPlaying(false);
    } else {
      audioRef.current?.pause();
      setLocalPlaying(false);
      demoLastTickRef.current = Date.now();
      await demoSynthRef.current.play(settings.volume);
      setDemoPlaying(true);
    }
  }, [effectiveSource, sendSmtc, currentLocalTrack, ensureAudioAnalyser, demoPlaying, settings.volume]);

  const nextTrack = useCallback(async () => {
    if (effectiveSource === 'smtc') {
      await sendSmtc({ action: 'next' });
      return;
    }
    if (effectiveSource === 'local' && allLocalTracks.length > 0) {
      const nextIdx = shuffle
        ? Math.floor(Math.random() * allLocalTracks.length)
        : (localIndex + 1) % allLocalTracks.length;
      await playLocalIndex(nextIdx);
      return;
    }
    setDemoPosMs((p) => (p + 12000) % DEMO_TRACK.durationMs);
  }, [effectiveSource, sendSmtc, allLocalTracks.length, shuffle, localIndex, playLocalIndex]);

  const prevTrack = useCallback(async () => {
    if (effectiveSource === 'smtc') {
      await sendSmtc({ action: 'previous' });
      return;
    }
    if (effectiveSource === 'local' && allLocalTracks.length > 0) {
      if (localPosMs > 3000 && audioRef.current) {
        audioRef.current.currentTime = 0;
        setLocalPosMs(0);
        return;
      }
      const prevIdx = (localIndex - 1 + allLocalTracks.length) % allLocalTracks.length;
      await playLocalIndex(prevIdx);
      return;
    }
    setDemoPosMs((p) => Math.max(0, p - 12000));
  }, [effectiveSource, sendSmtc, allLocalTracks.length, localPosMs, localIndex, playLocalIndex]);

  const seekTo = useCallback(
    async (ms) => {
      const clamped = Math.max(0, ms);
      if (effectiveSource === 'smtc') {
        setSmtcPosMs(clamped);
        await sendSmtc({ action: 'seek', positionMs: clamped });
        return;
      }
      if (effectiveSource === 'local' && audioRef.current) {
        audioRef.current.currentTime = clamped / 1000;
        setLocalPosMs(clamped);
        return;
      }
      setDemoPosMs(clamped % DEMO_TRACK.durationMs);
    },
    [effectiveSource, sendSmtc]
  );

  const toggleShuffle = useCallback(async () => {
    if (effectiveSource === 'smtc') {
      await sendSmtc({ action: 'shuffle', value: !smtcState.playback?.shuffle });
      return;
    }
    setShuffle((s) => !s);
  }, [effectiveSource, sendSmtc, smtcState.playback?.shuffle]);

  const cycleRepeat = useCallback(async () => {
    if (effectiveSource === 'smtc') {
      const cur = (smtcState.playback?.repeat || 'None').toLowerCase();
      const next = cur === 'none' ? 'list' : cur === 'list' ? 'track' : 'none';
      await sendSmtc({ action: 'repeat', value: next });
      return;
    }
    setRepeat((r) => (r === 'none' ? 'list' : r === 'list' ? 'track' : 'none'));
  }, [effectiveSource, sendSmtc, smtcState.playback?.repeat]);

  // Add local files via browser FileList (plays immediately; optionally persists to backend folder)
  const importLocalFiles = useCallback(
    async (fileList, persistToServer = true) => {
      const files = Array.from(fileList || []);
      if (files.length === 0) return;

      const audioFiles = files.filter((f) => /\.(mp3|flac|wav|ogg|m4a|aac|webm)$/i.test(f.name));
      const lrcFiles = files.filter((f) => /\.lrc$/i.test(f.name));

      const lrcTextMap = new Map();
      for (const lrc of lrcFiles) {
        const text = await lrc.text();
        const base = lrc.name.replace(/\.lrc$/i, '').toLowerCase();
        lrcTextMap.set(base, text);
      }

      if (persistToServer && serverOnline) {
        for (const f of files) {
          await fetch(`/api/local/upload?filename=${encodeURIComponent(f.name)}`, {
            method: 'POST',
            body: f,
          }).catch(() => {});
        }
        await refreshLocalTracks();
        updateSetting('sourceMode', 'local');
      } else {
        const added = audioFiles.map((f) => {
          const base = f.name.replace(/\.[^.]+$/, '');
          const sep = base.indexOf(' - ');
          return {
            id: `browser:${f.name}:${f.size}`,
            filename: f.name,
            fileBase: base,
            title: sep > 0 ? base.slice(sep + 3).trim() : base,
            artist: sep > 0 ? base.slice(0, sep).trim() : '本地文件',
            size: f.size,
            hasLrc: lrcTextMap.has(base.toLowerCase()),
            embeddedLrc: lrcTextMap.get(base.toLowerCase()) || null,
            streamUrl: URL.createObjectURL(f),
            temporary: true,
          };
        });
        if (added.length > 0) {
          setBrowserLocalTracks((prev) => [...prev, ...added]);
          updateSetting('sourceMode', 'local');
        }
      }
    },
    [serverOnline, refreshLocalTracks, updateSetting]
  );

  const deleteServerTrack = useCallback(
    async (filename) => {
      await fetch(`/api/local/tracks/${encodeURIComponent(filename)}`, { method: 'DELETE' });
      await refreshLocalTracks();
    },
    [refreshLocalTracks]
  );

  const selectSmtcSession = useCallback(
    async (appId) => {
      await sendSmtc({ action: 'select', appId });
      updateSetting('sourceMode', 'smtc');
    },
    [sendSmtc, updateSetting]
  );

  // One-click troubleshooting resync: restarts SMTC bridge, unlocks stuck session, reconnects SSE, refreshes art & local list
  const forceResync = useCallback(
    async (trackSnapshot = null) => {
      setIsResyncing(true);
      try {
        setFallbackArtwork({ key: '', url: null });
        setCleanedSmtcArt({ rawKey: '', url: null });
        updateSetting('sourceMode', 'auto');
        await fetch('/api/resync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: trackSnapshot?.title || smtcState.track?.title || '',
            artist: trackSnapshot?.artist || smtcState.track?.artist || '',
            album: trackSnapshot?.album || smtcState.track?.album || '',
            hardRestart: true,
          }),
        }).catch(() => {});
        await refreshLocalTracks();
        setSseNonce((n) => n + 1);
        setArtForceNonce((n) => n + 1);
        // Wait briefly for the restarted SMTC bridge to emit fresh state
        await new Promise((r) => setTimeout(r, 1200));
        return true;
      } finally {
        setIsResyncing(false);
      }
    },
    [refreshLocalTracks, smtcState.track, updateSetting]
  );

  // Stop demo cleanly when switching away
  useEffect(() => {
    if (effectiveSource !== 'demo' && demoPlaying) {
      demoSynthRef.current?.pause();
      setDemoPlaying(false);
    }
    if (effectiveSource !== 'local' && localPlaying) {
      audioRef.current?.pause();
      setLocalPlaying(false);
    }
  }, [effectiveSource]);

  // Always try upgrading to studio-grade 1200x1200 HD official cover in background
  // (keeps cropped SMTC thumbnail visible instantly at 0ms, skips Spotify ads).
  const rawTrackMeta =
    effectiveSource === 'smtc' && smtcState.track
      ? {
          key: smtcState.track.key || `${smtcState.track.title}|${smtcState.track.artist}`,
          title: smtcState.track.title || '',
          artist: smtcState.track.artist || '',
          album: smtcState.track.album || '',
          fileBase: '',
          isAd:
            String(smtcState.track.artist || '').trim().toLowerCase() === 'spotify' &&
            !String(smtcState.track.album || '').trim(),
        }
      : effectiveSource === 'local' && currentLocalTrack
        ? {
            key: currentLocalTrack.id,
            title: currentLocalTrack.title || '',
            artist: currentLocalTrack.artist || '',
            album: '',
            fileBase: currentLocalTrack.fileBase || '',
            isAd: false,
          }
        : null;

  useEffect(() => {
    let cancelled = false;
    if (!rawTrackMeta || !rawTrackMeta.title || rawTrackMeta.isAd) {
      return;
    }
    const params = new URLSearchParams({
      title: rawTrackMeta.title,
      artist: rawTrackMeta.artist,
      album: rawTrackMeta.album,
      fileBase: rawTrackMeta.fileBase,
      ...(artForceNonce > 0 ? { force: '1' } : {}),
    });
    fetch(`/api/artwork?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.found) return;
        const url = data.dataUrl || data.imageUrl || null;
        if (url) {
          setFallbackArtwork({ key: rawTrackMeta.key, url });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [rawTrackMeta?.key, rawTrackMeta?.title, rawTrackMeta?.artist, rawTrackMeta?.album, rawTrackMeta?.fileBase, rawTrackMeta?.isAd, artForceNonce]);

  // Auto-clean Spotify SMTC thumbnails to strip bottom black logo watermark bar
  const smtcRawArt = smtcState.track?.artwork || null;
  const smtcAppId = smtcState.track?.appId || '';
  useEffect(() => {
    let cancelled = false;
    if (!smtcRawArt) {
      return;
    }
    const rawKey = `${smtcAppId}:${smtcRawArt.length}:${smtcRawArt.slice(-24)}`;
    cleanArtworkDataUrl(smtcRawArt, smtcAppId).then((url) => {
      if (!cancelled) {
        setCleanedSmtcArt({ rawKey, url });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [smtcRawArt, smtcAppId]);

  // Unified snapshot for views
  const demoArtwork = getDemoArtworkDataUrl();
  const track = (() => {
    if (effectiveSource === 'smtc' && smtcState.track) {
      const tKey = smtcState.track.key || `${smtcState.track.title}|${smtcState.track.artist}`;
      const rawKey = smtcRawArt ? `${smtcAppId}:${smtcRawArt.length}:${smtcRawArt.slice(-24)}` : '';
      const cleanDirect = rawKey && cleanedSmtcArt.rawKey === rawKey ? cleanedSmtcArt.url : smtcRawArt;
      const hdUpgrade = fallbackArtwork.key === tKey ? fallbackArtwork.url : null;
      const resolvedArt = hdUpgrade || cleanDirect || demoArtwork;
      return {
        key: tKey,
        title: smtcState.track.title || '未知曲目',
        artist: smtcState.track.artist || '未知歌手',
        album: smtcState.track.album || '',
        appId: smtcState.track.appId || '',
        artwork: resolvedArt,
        hasRealArtwork: resolvedArt !== demoArtwork,
        durationMs: smtcState.timeline?.durationMs || 0,
        source: 'smtc',
      };
    }
    if (effectiveSource === 'local' && currentLocalTrack) {
      const resolvedArt =
        (fallbackArtwork.key === currentLocalTrack.id ? fallbackArtwork.url : null) || demoArtwork;
      return {
        key: currentLocalTrack.id,
        title: currentLocalTrack.title,
        artist: currentLocalTrack.artist,
        album: '本地曲库',
        fileBase: currentLocalTrack.fileBase,
        fileName:
          currentLocalTrack.filename ||
          currentLocalTrack.name ||
          (currentLocalTrack.streamUrl
            ? decodeURIComponent(currentLocalTrack.streamUrl.split('/').pop() || '')
            : ''),
        artwork: resolvedArt,
        hasRealArtwork: resolvedArt !== demoArtwork,
        durationMs: localDurMs,
        embeddedLrc: currentLocalTrack.embeddedLrc || null,
        source: 'local',
      };
    }
    return {
      key: DEMO_TRACK.id,
      title: DEMO_TRACK.title,
      artist: DEMO_TRACK.artist,
      album: DEMO_TRACK.album,
      artwork: demoArtwork,
      hasRealArtwork: false,
      durationMs: DEMO_TRACK.durationMs,
      embeddedLrc: DEMO_TRACK.lrc,
      source: 'demo',
    };
  })();

  const isPlaying =
    effectiveSource === 'smtc'
      ? Boolean(smtcState.playback?.isPlaying)
      : effectiveSource === 'local'
        ? localPlaying
        : demoPlaying;

  const positionMs =
    effectiveSource === 'smtc' ? smtcPosMs : effectiveSource === 'local' ? localPosMs : demoPosMs;

  const activeShuffle = effectiveSource === 'smtc' ? Boolean(smtcState.playback?.shuffle) : shuffle;
  const activeRepeat =
    effectiveSource === 'smtc' ? (smtcState.playback?.repeat || 'None').toLowerCase() : repeat;

  // Optional real system-audio capture so Spotify/YouTube Music in Mode B drives TRUE beat-reactive flashes
  const stopLiveAudioCapture = useCallback(() => {
    if (liveStreamRef.current) {
      liveStreamRef.current.getTracks().forEach((t) => t.stop());
      liveStreamRef.current = null;
    }
    if (liveCtxRef.current) {
      liveCtxRef.current.close().catch(() => {});
      liveCtxRef.current = null;
    }
    liveAnalyserRef.current = null;
    setLiveAudioActive(false);
  }, []);

  const startLiveAudioCapture = useCallback(async () => {
    if (liveAnalyserRef.current) return { ok: true, active: true };
    try {
      // Request RAW 48kHz stereo music stream (disables Chromium voice-call DSP that muffles music!)
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          googEchoCancellation: false,
          googAutoGainControl: false,
          googNoiseSuppression: false,
          googHighpassFilter: false,
          voiceIsolation: false,
          channelCount: 2,
          sampleRate: 48000,
        },
      });
      // Disable unnecessary video frames (we only need real system audio for waveform & beat FFT)
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach((t) => t.stop());
        return { ok: false, error: '未勾选「共享系统音频」，请重试并勾选音频' };
      }
      // Re-enforce raw constraints in case the platform ignored initial hints
      try {
        await audioTracks[0].applyConstraints({
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 2,
          sampleRate: 48000,
        });
      } catch {
        // non-fatal
      }
      stream.getVideoTracks().forEach((t) => (t.enabled = false));
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx({ sampleRate: 48000 });
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      const src = ctx.createMediaStreamSource(new MediaStream(audioTracks));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.62;
      src.connect(analyser);

      audioTracks[0].addEventListener('ended', stopLiveAudioCapture);
      liveStreamRef.current = stream;
      liveCtxRef.current = ctx;
      liveAnalyserRef.current = analyser;
      setLiveAudioActive(true);
      return { ok: true, active: true };
    } catch {
      return { ok: false, error: '已取消或浏览器拒绝了音频捕捉' };
    }
  }, [stopLiveAudioCapture]);

  const toggleLiveAudioCapture = useCallback(async () => {
    if (liveAudioActive) {
      stopLiveAudioCapture();
      return { ok: true, active: false };
    }
    return startLiveAudioCapture();
  }, [liveAudioActive, stopLiveAudioCapture, startLiveAudioCapture]);

  // Inside PG Desktop (Electron), automatically attach silent Windows WASAPI loopback audio
  // so waveform voiceprints & beat flashes follow real Spotify/YouTube Music with zero clicks!
  useEffect(() => {
    const isDesktop = typeof window !== 'undefined' && Boolean(window.pgDesktop?.isDesktop);
    if (!isDesktop) return;
    if (settings.autoSystemAudioSync === false) {
      autoAudioTriedRef.current = false;
      return;
    }
    if (liveAudioActive || autoAudioTriedRef.current) return;
    autoAudioTriedRef.current = true;
    startLiveAudioCapture();
  }, [settings.autoSystemAudioSync, liveAudioActive, startLiveAudioCapture]);

  useEffect(() => () => stopLiveAudioCapture(), [stopLiveAudioCapture]);

  const activeAnalyser =
    effectiveSource === 'local'
      ? audioAnalyserRef.current || liveAnalyserRef.current
      : effectiveSource === 'demo'
        ? demoSynthRef.current?.getAnalyser() || liveAnalyserRef.current
        : liveAnalyserRef.current;

  // Hidden <audio> element binding props
  const audioElementProps = {
    ref: audioRef,
    onTimeUpdate: (e) => setLocalPosMs(e.currentTarget.currentTime * 1000),
    onLoadedMetadata: (e) => setLocalDurMs((e.currentTarget.duration || 0) * 1000),
    onPlay: () => setLocalPlaying(true),
    onPause: () => setLocalPlaying(false),
    onEnded: () => {
      if (repeat === 'track' && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      } else if (repeat === 'list' || localIndex + 1 < allLocalTracks.length) {
        nextTrack();
      } else {
        setLocalPlaying(false);
      }
    },
  };

  // Returns a CLONED audio track for lyric clip recording so stopping MediaRecorder
  // NEVER disrupts the live visualizer's WASAPI loopback stream.
  const getClipAudioTrack = useCallback(async () => {
    try {
      if (effectiveSource === 'local' && audioRef.current?.captureStream) {
        const tracks = audioRef.current.captureStream().getAudioTracks();
        if (tracks.length > 0) return { track: tracks[0].clone(), owned: true };
      }
      if (liveStreamRef.current) {
        const tracks = liveStreamRef.current.getAudioTracks();
        if (tracks.length > 0 && tracks[0].readyState === 'live') {
          return { track: tracks[0].clone(), owned: true };
        }
      }
      // On desktop PG.exe, try starting silent WASAPI loopback on demand if not already running
      if (typeof window !== 'undefined' && window.pgDesktop?.isDesktop) {
        const res = await startLiveAudioCapture();
        if (res?.ok && liveStreamRef.current) {
          const tracks = liveStreamRef.current.getAudioTracks();
          if (tracks.length > 0 && tracks[0].readyState === 'live') {
            return { track: tracks[0].clone(), owned: true };
          }
        }
      }
    } catch {
      // fallback silently to video-only if audio unavailable
    }
    return { track: null, owned: false };
  }, [effectiveSource, startLiveAudioCapture]);

  const reorderLocalTracks = useCallback(
    ({ orderedIds = null, removeId = null }) => {
      const reorderList = (list) => {
        if (removeId) return list.filter((t) => t.id !== removeId);
        if (!Array.isArray(orderedIds) || orderedIds.length === 0) return list;
        const map = new Map(list.map((t) => [t.id, t]));
        const head = list[localIndex] ? [list[localIndex]] : [];
        const tail = orderedIds.map((id) => map.get(id)).filter((t) => t && t.id !== head[0]?.id);
        const tailSet = new Set(tail.map((t) => t.id));
        const untouched = list.filter((t) => t.id !== head[0]?.id && !tailSet.has(t.id));
        return [...head, ...tail, ...untouched];
      };
      setLocalTracks((prev) => reorderList(prev));
      setBrowserLocalTracks((prev) => {
        if (removeId) return prev.filter((t) => t.id !== removeId);
        return prev;
      });
      if (orderedIds) setLocalIndex(0);
    },
    [localIndex]
  );

  return {
    effectiveSource,
    serverOnline,
    smtcState,
    track,
    isPlaying,
    positionMs,
    durationMs: track.durationMs || 0,
    shuffle: activeShuffle,
    repeat: activeRepeat,
    audioEnergy,
    beatPulse,
    dynamicLevel,
    songSection,
    liveAudioActive,
    toggleLiveAudioCapture,
    getClipAudioTrack,
    activeAnalyser,
    localTracks: allLocalTracks,
    localIndex,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    playLocalIndex,
    reorderLocalTracks,
    importLocalFiles,
    deleteServerTrack,
    refreshLocalTracks,
    selectSmtcSession,
    forceResync,
    isResyncing,
    audioElementProps,
  };
}
