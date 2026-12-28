import { useCallback, useRef, useState } from 'react';
import { pickLang } from '../i18n/I18nContext.jsx';

const CAPTURE_VIDEO_MIMES = [
  { mime: 'video/webm;codecs=vp9', ext: 'webm' },
  { mime: 'video/webm;codecs=vp8', ext: 'webm' },
  { mime: 'video/mp4;codecs=avc1.64002A', ext: 'mp4' },
  { mime: 'video/webm', ext: 'webm' },
];

const CAPTURE_AV_MIMES = [
  { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
  { mime: 'video/mp4;codecs=avc1.64002A,mp4a.40.2', ext: 'mp4' },
  { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
  { mime: 'video/webm', ext: 'webm' },
];

export function resolveClipFormat(preferred = 'mp4', lang = 'zh-TW') {
  if (preferred === 'mov') return { ext: 'mov', codec: 'mov', label: pickLang(lang, 'MOV 無損', 'MOV 母带', 'MOV PCM') };
  if (preferred === 'webm') return { ext: 'webm', codec: 'webm', label: 'WebM VP9' };
  return { ext: 'mp4', codec: 'mp4', label: pickLang(lang, 'MP4 通用', 'MP4 通用', 'MP4') };
}

function pickCaptureMime(videoOnly = true) {
  if (typeof MediaRecorder === 'undefined') return { mime: '', ext: 'webm' };
  const list = videoOnly ? CAPTURE_VIDEO_MIMES : CAPTURE_AV_MIMES;
  for (const item of list) {
    try {
      if (MediaRecorder.isTypeSupported(item.mime)) return item;
    } catch {
      // continue
    }
  }
  return { mime: '', ext: 'webm' };
}

function formatTag(ms = 0) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}${s}`;
}

/**
 * Studio-grade clip exporter:
 *  - Mode C (local file): slices the ORIGINAL audio file on disk directly via ffmpeg (0% capture loss).
 *  - Mode B (Spotify/YouTube) & Demo on Windows: captures raw 32-bit float 48kHz stereo PCM
 *    straight from Windows WASAPI loopback (bypasses Chromium voice-call DSP, high-pass filter, and Opus!).
 *  - Backend ffmpeg transcodes/muxes into universal H.264 High Level 4.2 bt709 +faststart:
 *      MP4 (AAC-LC 320kbps 48kHz stereo) | MOV (uncompressed PCM 24-bit 48kHz) | WebM VP9 (Opus 256k)
 *    with offline click-free qsin fade-in/fade-out and bass-preserving linear loudness boost.
 */
export function useClipExporter({
  engine,
  settings,
  updateSetting,
  onBeforeRecord,
  onNotify,
}) {
  const tr = useCallback((tw, cn, en) => pickLang(settings?.language || 'zh-TW', tw, cn, en), [settings?.language]);
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fadeOverlayOpacity, setFadeOverlayOpacity] = useState(0);
  const recorderRef = useRef(null);
  const stopTimerRef = useRef(null);
  const fadeRafRef = useRef(0);
  const prevViewRef = useRef('minimal');
  const startedAtRef = useRef(0);
  const videoStreamRef = useRef(null);
  const rawClonedAudioRef = useRef(null);
  const extraBrowserStreamRef = useRef(null);
  const wasapiSessionRef = useRef('');

  const cleanupStreams = () => {
    cancelAnimationFrame(fadeRafRef.current);
    setFadeOverlayOpacity(0);
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
    }
    if (rawClonedAudioRef.current) {
      try {
        rawClonedAudioRef.current.stop();
      } catch {
        // ignore
      }
      rawClonedAudioRef.current = null;
    }
    if (extraBrowserStreamRef.current) {
      extraBrowserStreamRef.current.getTracks().forEach((t) => t.stop());
      extraBrowserStreamRef.current = null;
    }
  };

  const stopRecording = useCallback(() => {
    clearTimeout(stopTimerRef.current);
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        cleanupStreams();
        setIsRecording(false);
      }
    }
  }, []);

  const startClipExport = useCallback(
    async ({
      startMs,
      endMs,
      viewMode = 'immersive',
      includeAudio = true,
      trackTitle = 'Lumn',
      codec = settings.clipCodec || 'mp4',
      fps = settings.clipFps || 60,
      bitrateMbps = settings.clipBitrateMbps || 24,
      fadeInSec = settings.clipFadeInSec ?? 0.8,
      fadeOutSec = settings.clipFadeOutSec ?? 1.2,
      padStartSec = settings.clipPadStartSec ?? 0.4,
      padEndSec = settings.clipPadEndSec ?? 0.8,
      normalizeAudio = settings.clipNormalizeAudio !== false,
    }) => {
      if (isRecording || isSaving) return { ok: false, error: tr('正在錄製或儲存上一段短片', '正在录制或保存上一条短片', 'Export already in progress') };
      if (typeof MediaRecorder === 'undefined') {
        return { ok: false, error: tr('目前環境不支援視訊錄製', '当前环境不支持视频录制', 'Video recording unavailable') };
      }

      const format = resolveClipFormat(codec, settings?.language);
      const safeFps = fps >= 50 ? 60 : 30;
      const safeCaptureBitrate = Math.max(16, Math.min(36, Number(bitrateMbps) || 24)) * 1_000_000;
      const leadStartMs = Math.max(0, Math.round(startMs - Math.max(0, padStartSec) * 1000));
      const clipDurationMs = Math.max(
        2000,
        Math.min(68000, Math.round(endMs - leadStartMs + Math.max(0, padEndSec) * 1000))
      );
      const fadeInMs = Math.min(clipDurationMs * 0.45, Math.max(0, fadeInSec * 1000));
      const fadeOutMs = Math.min(clipDurationMs * 0.45, Math.max(0, fadeOutSec * 1000));

      const desktopApi =
        typeof window !== 'undefined' ? window.lumnDesktop || window.pgDesktop || null : null;

      // Probe backend capabilities (ffmpeg + native Win32 WASAPI 32-bit float loopback)
      let caps = { ffmpeg: false, wasapiLoopback: false };
      if (engine.serverOnline) {
        try {
          const capResp = await fetch('/api/clips/capabilities');
          if (capResp.ok) caps = await capResp.json();
        } catch {
          // fallback silently
        }
      }

      // Check whether Mode C local file exists directly on disk (0% capture loss!)
      const localFileName =
        includeAudio && engine.effectiveSource === 'local' && engine.track?.fileName
          ? engine.track.fileName
          : '';
      const useLocalOriginalAudio = Boolean(includeAudio && caps.ffmpeg && localFileName);
      const tryWasapiAudio = Boolean(
        includeAudio && caps.ffmpeg && caps.wasapiLoopback && !useLocalOriginalAudio
      );

      let combinedStream = null;
      let fallbackBrowserAudioTrack = null;
      wasapiSessionRef.current = '';

      try {
        if (desktopApi?.isDesktop && desktopApi.getSelfCaptureId) {
          const selfId = await desktopApi.getSelfCaptureId();
          if (!selfId) throw new Error('未能获取 Lumn 窗口录制句柄');

          const vStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              mandatory: {
                chromeMediaSource: 'desktop',
                chromeMediaSourceId: selfId,
                maxFrameRate: safeFps,
                minFrameRate: Math.min(30, safeFps),
              },
            },
          });
          videoStreamRef.current = vStream;
          combinedStream = new MediaStream(vStream.getVideoTracks());

          if (includeAudio && !useLocalOriginalAudio && !tryWasapiAudio) {
            const audioRes = await engine.getClipAudioTrack();
            if (audioRes?.track) {
              fallbackBrowserAudioTrack = audioRes.track;
              rawClonedAudioRef.current = fallbackBrowserAudioTrack;
            }
          }
        } else {
          // Browser mode: capture video cleanly (skip display audio if WASAPI/local-original handles lossless audio!)
          const needBrowserAudio = includeAudio && !useLocalOriginalAudio && !tryWasapiAudio;
          const disp = await navigator.mediaDevices.getDisplayMedia({
            video: { frameRate: { ideal: safeFps, max: safeFps } },
            audio: needBrowserAudio
              ? {
                  echoCancellation: false,
                  noiseSuppression: false,
                  autoGainControl: false,
                  channelCount: 2,
                  sampleRate: 48000,
                }
              : false,
          });
          extraBrowserStreamRef.current = disp;
          fallbackBrowserAudioTrack = needBrowserAudio ? disp.getAudioTracks()[0] || null : null;
          combinedStream = new MediaStream(disp.getVideoTracks());
        }
      } catch (err) {
        cleanupStreams();
        const msg = err?.name === 'NotAllowedError' ? '已取消屏幕录制授权' : err?.message || '无法启动录制';
        onNotify?.({ msg, duration: 2800 });
        return { ok: false, error: msg };
      }

      // Close drawers, enter clean stage, prepare fade curtain
      prevViewRef.current = settings.viewMode;
      onBeforeRecord?.();
      updateSetting('viewMode', viewMode);
      setFadeOverlayOpacity(fadeInMs > 0 ? 1 : 0);
      setIsRecording(true);

      await engine.seekTo(leadStartMs);
      if (!engine.isPlaying) {
        await engine.togglePlay();
      }
      await new Promise((r) => setTimeout(r, 420));

      // Start lossless native Win32 WASAPI 32-bit float loopback BEFORE MediaRecorder starts
      let usingWasapi = false;
      if (tryWasapiAudio) {
        try {
          const capStart = await fetch('/api/clips/audio-start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ maxSeconds: Math.ceil(clipDurationMs / 1000) + 12 }),
          });
          if (capStart.ok) {
            const started = await capStart.json();
            if (started?.ok && started.id) {
              wasapiSessionRef.current = started.id;
              usingWasapi = true;
            }
          }
        } catch {
          usingWasapi = false;
        }
      }

      // Only attach browser audio track if neither local-original nor native WASAPI is active
      if (!useLocalOriginalAudio && !usingWasapi && fallbackBrowserAudioTrack) {
        combinedStream.addTrack(fallbackBrowserAudioTrack);
      } else if (!useLocalOriginalAudio && !usingWasapi && includeAudio) {
        const audioRes = await engine.getClipAudioTrack().catch(() => null);
        if (audioRes?.track) {
          rawClonedAudioRef.current = audioRes.track;
          combinedStream.addTrack(audioRes.track);
        }
      }

      const videoOnly = combinedStream.getAudioTracks().length === 0;
      const capMime = pickCaptureMime(videoOnly);
      const chunks = [];
      let recorder;
      try {
        recorder = capMime.mime
          ? new MediaRecorder(combinedStream, {
              mimeType: capMime.mime,
              videoBitsPerSecond: safeCaptureBitrate,
              ...(videoOnly ? {} : { audioBitsPerSecond: 510_000 }),
            })
          : new MediaRecorder(combinedStream, {
              videoBitsPerSecond: safeCaptureBitrate,
              ...(videoOnly ? {} : { audioBitsPerSecond: 510_000 }),
            });
      } catch {
        recorder = new MediaRecorder(combinedStream);
      }

      const captureStartPosSec = Math.max(0, (engine.positionMs || leadStartMs) / 1000);
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onerror = () => {
        clearTimeout(stopTimerRef.current);
        cleanupStreams();
        if (wasapiSessionRef.current) {
          fetch('/api/clips/audio-stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: wasapiSessionRef.current }),
          }).catch(() => {});
          wasapiSessionRef.current = '';
        }
        setIsRecording(false);
        setIsSaving(false);
        updateSetting('viewMode', prevViewRef.current);
        onNotify?.({ msg: '录制过程中发生异常，已安全退出', duration: 2800 });
      };

      recorder.onstop = async () => {
        clearTimeout(stopTimerRef.current);
        const sessionId = wasapiSessionRef.current;
        wasapiSessionRef.current = '';

        // Stop native WASAPI recorder immediately so audio tail matches video end tightly
        if (sessionId) {
          await fetch('/api/clips/audio-stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: sessionId }),
          }).catch(() => {});
        }

        cleanupStreams();
        const elapsedMs = Date.now() - startedAtRef.current;
        setIsRecording(false);
        recorderRef.current = null;
        updateSetting('viewMode', prevViewRef.current);

        if (chunks.length === 0 || elapsedMs < 900) {
          onNotify?.({ msg: '已取消短片录制', duration: 2000 });
          return;
        }

        setIsSaving(true);
        if (caps.ffmpeg) {
          onNotify?.({
            msg: tr(
              `正在封裝 ${format.label}（H.264 High + 高音質音軌）…`,
              `正在母带封装 ${format.label}（H.264 High + 高保真音轨）…`,
              `Encoding ${format.label} (H.264 High)…`
            ),
            duration: 6000,
          });
        }
        try {
          const blob = new Blob(chunks, { type: capMime.mime || 'video/webm' });
          const safeTitle = String(trackTitle || 'Lumn')
            .replace(/[<>:"/\\|?*\x00-\x1f\s]+/g, '_')
            .slice(0, 32);
          const rawUploadName = `Lumn_${safeTitle}_${formatTag(startMs)}-${formatTag(endMs)}.${capMime.ext}`;

          if (engine.serverOnline) {
            const params = new URLSearchParams({
              filename: rawUploadName,
              codec: format.codec,
              fps: String(safeFps),
              includeAudio: includeAudio ? '1' : '0',
              normalize: normalizeAudio ? '1' : '0',
              fadeInSec: (fadeInMs / 1000).toFixed(2),
              fadeOutSec: (fadeOutMs / 1000).toFixed(2),
              durationSec: (elapsedMs / 1000).toFixed(2),
            });
            if (sessionId) params.set('audioSessionId', sessionId);
            if (useLocalOriginalAudio) {
              params.set('localFile', localFileName);
              params.set('localStartSec', captureStartPosSec.toFixed(3));
            }

            const resp = await fetch(`/api/clips/save?${params.toString()}`, {
              method: 'POST',
              body: blob,
            });
            if (resp.ok) {
              const saved = await resp.json();
              const audioBadge =
                saved.audioSource === 'local-original'
                  ? tr('本機無損原檔', '本地无损原文件', 'Original file')
                  : saved.audioSource === 'wasapi-32f'
                    ? tr('WASAPI 32-bit 原聲', 'WASAPI 32-bit 原声', 'WASAPI 32-bit')
                    : tr('瀏覽器音軌', '浏览器音轨', 'Browser audio');
              onNotify?.({
                msg: tr(
                  `已匯出 exports/${saved.filename}（${(saved.codec || format.codec).toUpperCase()} · ${audioBadge}）`,
                  `已导出 exports/${saved.filename}（${(saved.codec || format.codec).toUpperCase()} · ${audioBadge}）`,
                  `Exported exports/${saved.filename} (${(saved.codec || format.codec).toUpperCase()} · ${audioBadge})`
                ),
                duration: 8000,
                actionLabel: tr('開啟並定位檔案', '打开并定位文件', 'Show in Folder'),
                onAction: () => {
                  if (desktopApi?.openExports) {
                    desktopApi.openExports(saved.filename);
                  } else {
                    fetch(`/api/clips/open-folder?filename=${encodeURIComponent(saved.filename)}`, {
                      method: 'POST',
                    }).catch(() => {});
                  }
                },
              });
              return saved;
            }
          }

          // Fallback browser download only if backend server is offline
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = rawUploadName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          onNotify?.({ msg: `后端离线，已保存原始流：${rawUploadName}`, duration: 4500 });
        } catch (err) {
          onNotify?.({ msg: `保存短片失败：${err?.message || '未知错误'}`, duration: 3500 });
        } finally {
          setIsSaving(false);
        }
      };

      const primaryTrack = combinedStream.getVideoTracks()[0];
      if (primaryTrack) {
        primaryTrack.addEventListener('ended', stopRecording, { once: true });
      }

      // Smooth visual black fade-in / fade-out curtain synced with ffmpeg offline qsin audio fade
      const startWall = performance.now();
      const tickFade = (now) => {
        const elapsed = now - startWall;
        let op = 0;
        if (fadeInMs > 0 && elapsed < fadeInMs) {
          op = Math.pow(1 - elapsed / fadeInMs, 2.2);
        } else if (fadeOutMs > 0 && elapsed > clipDurationMs - fadeOutMs) {
          op = Math.pow(Math.min(1, (elapsed - (clipDurationMs - fadeOutMs)) / fadeOutMs), 1.85);
        }
        setFadeOverlayOpacity(op);
        if (elapsed < clipDurationMs && recorderRef.current?.state === 'recording') {
          fadeRafRef.current = requestAnimationFrame(tickFade);
        }
      };

      recorder.start(250);
      if (fadeInMs > 0 || fadeOutMs > 0) {
        fadeRafRef.current = requestAnimationFrame(tickFade);
      }
      stopTimerRef.current = setTimeout(stopRecording, clipDurationMs);
      return { ok: true, format: format.label, durationSec: clipDurationMs / 1000 };
    },
    [engine, isRecording, isSaving, onBeforeRecord, onNotify, settings, stopRecording, updateSetting]
  );

  const openExportsFolder = useCallback(
    async (filename = '') => {
      const desktopApi =
        typeof window !== 'undefined' ? window.lumnDesktop || window.pgDesktop || null : null;
      if (desktopApi?.openExports) {
        await desktopApi.openExports(filename);
        return { ok: true };
      }
      try {
        const q = filename ? `?filename=${encodeURIComponent(filename)}` : '';
        const resp = await fetch(`/api/clips/open-folder${q}`, { method: 'POST' });
        if (resp.ok) return { ok: true };
      } catch {
        // ignore
      }
      onNotify?.({ msg: '请启动 Lumn 桌面端或后端服务以打开 exports 文件夹', duration: 2800 });
      return { ok: false };
    },
    [onNotify]
  );

  return {
    isRecording,
    isSaving,
    fadeOverlayOpacity,
    formatLabel: resolveClipFormat(settings.clipCodec || 'mp4', settings.language).label,
    startClipExport,
    stopRecording,
    openExportsFolder,
  };
}
