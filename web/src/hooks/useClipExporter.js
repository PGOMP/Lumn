import { useCallback, useRef, useState } from 'react';

const MP4_HIGH_MIMES = [
  { mime: 'video/mp4;codecs=avc1.64002A,mp4a.40.2', ext: 'mp4', label: 'MP4 High' },
  { mime: 'video/mp4;codecs=avc1.640028,mp4a.40.2', ext: 'mp4', label: 'MP4 High' },
  { mime: 'video/mp4;codecs=avc1.4D002A,mp4a.40.2', ext: 'mp4', label: 'MP4 Main' },
  { mime: 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', ext: 'mp4', label: 'MP4 Main' },
  { mime: 'video/mp4;codecs=avc1,opus', ext: 'mp4', label: 'MP4' },
  { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
];

const WEBM_VP9_MIMES = [
  { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM VP9' },
  { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM VP8' },
  { mime: 'video/webm', ext: 'webm', label: 'WebM' },
];

export function resolveClipFormat(preferred = 'mp4') {
  const ordered = preferred === 'webm' ? [...WEBM_VP9_MIMES, ...MP4_HIGH_MIMES] : [...MP4_HIGH_MIMES, ...WEBM_VP9_MIMES];
  if (typeof MediaRecorder === 'undefined') {
    return { mime: '', ext: 'webm', label: 'WebM' };
  }
  for (const item of ordered) {
    try {
      if (MediaRecorder.isTypeSupported(item.mime)) return item;
    } catch {
      // continue
    }
  }
  return { mime: '', ext: 'webm', label: 'WebM' };
}

function formatTag(ms = 0) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}${s}`;
}

/**
 * Studio-grade live stage recorder:
 *  - Uses H.264 High Profile Level 4.2 (1080p60) or VP9 (clean dark gradients, zero Baseline L3.0 macroblocking)
 *  - Raw 48kHz stereo music capture with ALL Chromium voice-call DSP disabled
 *  - Synchronized visual + audio GainNode fade-in / fade-out burned cleanly into the exported clip
 *  - Never disrupts the user's speakers or visualizer loopback stream
 */
export function useClipExporter({
  engine,
  settings,
  updateSetting,
  onBeforeRecord,
  onNotify,
}) {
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
  const fadeAudioCtxRef = useRef(null);
  const extraBrowserStreamRef = useRef(null);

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
    if (fadeAudioCtxRef.current) {
      fadeAudioCtxRef.current.close().catch(() => {});
      fadeAudioCtxRef.current = null;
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
      bitrateMbps = settings.clipBitrateMbps || 16,
      fadeInSec = settings.clipFadeInSec ?? 0.8,
      fadeOutSec = settings.clipFadeOutSec ?? 1.2,
      padStartSec = settings.clipPadStartSec ?? 0.4,
      padEndSec = settings.clipPadEndSec ?? 0.8,
    }) => {
      if (isRecording || isSaving) return { ok: false, error: '正在录制或保存上一条短片' };
      if (typeof MediaRecorder === 'undefined') {
        return { ok: false, error: '当前环境不支持视频录制' };
      }

      const format = resolveClipFormat(codec);
      const safeFps = fps >= 50 ? 60 : 30;
      const safeBitrate = Math.max(8, Math.min(32, Number(bitrateMbps) || 16)) * 1_000_000;
      const leadStartMs = Math.max(0, Math.round(startMs - Math.max(0, padStartSec) * 1000));
      const clipDurationMs = Math.max(
        2000,
        Math.min(68000, Math.round(endMs - leadStartMs + Math.max(0, padEndSec) * 1000))
      );
      const fadeInMs = Math.min(clipDurationMs * 0.45, Math.max(0, fadeInSec * 1000));
      const fadeOutMs = Math.min(clipDurationMs * 0.45, Math.max(0, fadeOutSec * 1000));

      const desktopApi = typeof window !== 'undefined' ? window.pgDesktop : null;

      let combinedStream = null;
      let rawAudioTrack = null;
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

          if (includeAudio) {
            const audioRes = await engine.getClipAudioTrack();
            if (audioRes?.track) {
              rawAudioTrack = audioRes.track;
              rawClonedAudioRef.current = rawAudioTrack;
            }
          }

          combinedStream = new MediaStream(vStream.getVideoTracks());
        } else {
          // Browser preview fallback: explicitly disable voice DSP for crisp music audio
          const disp = await navigator.mediaDevices.getDisplayMedia({
            video: { frameRate: { ideal: safeFps, max: safeFps } },
            audio: includeAudio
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
          rawAudioTrack = includeAudio ? disp.getAudioTracks()[0] || null : null;
          combinedStream = new MediaStream(disp.getVideoTracks());
        }
      } catch (err) {
        cleanupStreams();
        const msg = err?.name === 'NotAllowedError' ? '已取消屏幕录制授权' : err?.message || '无法启动录制';
        onNotify?.({ msg, duration: 2800 });
        return { ok: false, error: msg };
      }

      // Close drawers, switch to pure stage, prime initial black fade overlay if fadeIn > 0
      prevViewRef.current = settings.viewMode;
      onBeforeRecord?.();
      updateSetting('viewMode', viewMode);
      setFadeOverlayOpacity(fadeInMs > 0 ? 1 : 0);
      setIsRecording(true);

      await engine.seekTo(leadStartMs);
      if (!engine.isPlaying) {
        await engine.togglePlay();
      }
      // Wait for seek buffer & stage transition before starting frame capture
      await new Promise((r) => setTimeout(r, 420));

      // Attach stereo raw audio (optionally routed through a dedicated GainNode for click-free fade-in/fade-out!)
      if (rawAudioTrack && includeAudio) {
        if (fadeInMs > 0 || fadeOutMs > 0) {
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const aCtx = new AudioCtx({ sampleRate: 48000, latencyHint: 'interactive' });
            if (aCtx.state === 'suspended') await aCtx.resume().catch(() => {});
            const src = aCtx.createMediaStreamSource(new MediaStream([rawAudioTrack]));
            const gain = aCtx.createGain();
            const dest = aCtx.createMediaStreamDestination();
            src.connect(gain);
            gain.connect(dest);

            const t0 = aCtx.currentTime;
            const totalS = clipDurationMs / 1000;
            const inS = fadeInMs / 1000;
            const outS = fadeOutMs / 1000;
            if (inS > 0.02) {
              gain.gain.setValueAtTime(0.0001, t0);
              gain.gain.linearRampToValueAtTime(1.0, t0 + inS);
            } else {
              gain.gain.setValueAtTime(1.0, t0);
            }
            if (outS > 0.02) {
              const outStart = Math.max(t0 + inS + 0.05, t0 + totalS - outS);
              gain.gain.setValueAtTime(1.0, outStart);
              gain.gain.linearRampToValueAtTime(0.0001, t0 + totalS);
            }
            fadeAudioCtxRef.current = aCtx;
            dest.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
          } catch {
            combinedStream.addTrack(rawAudioTrack);
          }
        } else {
          combinedStream.addTrack(rawAudioTrack);
        }
      }

      const chunks = [];
      let recorder;
      try {
        recorder = format.mime
          ? new MediaRecorder(combinedStream, {
              mimeType: format.mime,
              videoBitsPerSecond: safeBitrate,
              audioBitsPerSecond: 320_000,
            })
          : new MediaRecorder(combinedStream, {
              videoBitsPerSecond: safeBitrate,
              audioBitsPerSecond: 320_000,
            });
      } catch {
        recorder = new MediaRecorder(combinedStream);
      }
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onerror = () => {
        clearTimeout(stopTimerRef.current);
        cleanupStreams();
        setIsRecording(false);
        setIsSaving(false);
        updateSetting('viewMode', prevViewRef.current);
        onNotify?.({ msg: '录制过程中发生异常，已安全退出', duration: 2800 });
      };

      recorder.onstop = async () => {
        clearTimeout(stopTimerRef.current);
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
        try {
          const blob = new Blob(chunks, { type: format.mime || 'video/webm' });
          const safeTitle = String(trackTitle || 'Lumn')
            .replace(/[<>:"/\\|?*\x00-\x1f\s]+/g, '_')
            .slice(0, 32);
          const filename = `Lumn_${safeTitle}_${formatTag(startMs)}-${formatTag(endMs)}.${format.ext}`;

          if (engine.serverOnline) {
            const resp = await fetch(`/api/clips/save?filename=${encodeURIComponent(filename)}`, {
              method: 'POST',
              body: blob,
            });
            if (resp.ok) {
              const saved = await resp.json();
              onNotify?.({
                msg: `短片已导出：exports/${saved.filename}`,
                duration: 7500,
                actionLabel: '打开并定位文件',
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

          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          onNotify?.({ msg: `短片已下载：${filename}`, duration: 4000 });
        } catch (err) {
          onNotify?.({ msg: `保存短片失败：${err?.message || '未知错误'}`, duration: 3200 });
        } finally {
          setIsSaving(false);
        }
      };

      const primaryTrack = combinedStream.getVideoTracks()[0];
      if (primaryTrack) {
        primaryTrack.addEventListener('ended', stopRecording, { once: true });
      }

      // Smooth visual black fade-in / fade-out envelope synced with audio fade
      const startWall = performance.now();
      const tickFade = (now) => {
        const elapsed = now - startWall;
        let op = 0;
        if (fadeInMs > 0 && elapsed < fadeInMs) {
          const p = elapsed / fadeInMs;
          op = Math.pow(1 - p, 2.2); // smooth ease-out from black
        } else if (fadeOutMs > 0 && elapsed > clipDurationMs - fadeOutMs) {
          const p = Math.min(1, (elapsed - (clipDurationMs - fadeOutMs)) / fadeOutMs);
          op = Math.pow(p, 1.85); // smooth ease-in to black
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
      const desktopApi = typeof window !== 'undefined' ? window.pgDesktop : null;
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
    formatLabel: resolveClipFormat(settings.clipCodec || 'mp4').label,
    startClipExport,
    stopRecording,
    openExportsFolder,
  };
}
