import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function resolveFfmpegPath(rootDir) {
  try {
    const modPath = require('ffmpeg-static');
    if (modPath && fs.existsSync(modPath)) return modPath;
  } catch {
    // fallback below
  }
  const bundled = path.join(rootDir, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');
  if (fs.existsSync(bundled)) return bundled;
  return 'ffmpeg';
}

function runProcess(bin, args, { timeoutMs = 120_000 } = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, { windowsHide: true });
    let stderr = '';
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error(`处理超时 (${Math.round(timeoutMs / 1000)}s)`));
    }, timeoutMs);

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
      if (stderr.length > 24_000) stderr = stderr.slice(-24_000);
    });
    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stderr });
      else reject(new Error(`ffmpeg 退出异常 (${code}): ${stderr.slice(-500)}`));
    });
  });
}

/**
 * Pure linear loudness measurement so quiet captures gain full weight & punch
 * WITHOUT dynamic compression pumping or changing the bass-to-treble EQ curve.
 */
async function measureAudioLevels(ffmpegBin, audioPath) {
  return new Promise((resolve) => {
    const proc = spawn(
      ffmpegBin,
      ['-hide_banner', '-i', audioPath, '-vn', '-af', 'volumedetect', '-f', 'null', '-'],
      { windowsHide: true }
    );
    let stderr = '';
    proc.stderr.on('data', (c) => {
      stderr += c.toString('utf8');
    });
    proc.on('error', () => resolve(null));
    proc.on('close', () => {
      const meanMatch = stderr.match(/mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/i);
      const maxMatch = stderr.match(/max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/i);
      if (!meanMatch || !maxMatch) return resolve(null);
      resolve({
        meanDb: Number.parseFloat(meanMatch[1]),
        maxDb: Number.parseFloat(maxMatch[1]),
      });
    });
  });
}

export class ClipExportService {
  constructor(rootDir, dataDir) {
    this.rootDir = rootDir;
    this.dataDir = dataDir;
    this.exportsDir = path.join(dataDir, 'exports');
    this.tmpDir = path.join(this.exportsDir, '.tmp');
    this.wasapiScript = path.join(rootDir, 'scripts', 'wasapi-record.ps1');
    this.ffmpegBin = resolveFfmpegPath(rootDir);
    this.sessions = new Map(); // id -> { proc, wavPath, startedAt, stopped, donePromise }
  }

  hasFfmpeg() {
    if (this.ffmpegBin === 'ffmpeg') return false;
    return fs.existsSync(this.ffmpegBin);
  }

  getCapabilities() {
    return {
      ffmpeg: this.hasFfmpeg(),
      wasapiLoopback: process.platform === 'win32' && fs.existsSync(this.wasapiScript),
      formats: this.hasFfmpeg() ? ['mp4', 'mov', 'webm'] : ['webm', 'mp4'],
    };
  }

  async ensureDirs() {
    await fsp.mkdir(this.tmpDir, { recursive: true });
  }

  async startAudioCapture({ maxSeconds = 90 } = {}) {
    if (process.platform !== 'win32' || !fs.existsSync(this.wasapiScript)) {
      return { ok: false, error: '当前系统不支持 Win32 WASAPI 原声直录' };
    }
    await this.ensureDirs();
    const id = crypto.randomBytes(6).toString('hex');
    const wavPath = path.join(this.tmpDir, `wasapi-${id}.wav`);
    const safeMax = Math.max(5, Math.min(120, Math.round(Number(maxSeconds) || 90)));

    const proc = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        this.wasapiScript,
        '-OutFile',
        wavPath,
        '-MaxSeconds',
        String(safeMax),
      ],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
    );

    let readyInfo = '';
    let errBuf = '';
    let doneResolved = null;
    const donePromise = new Promise((resolve) => {
      doneResolved = resolve;
    });

    const readyPromise = new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ ok: false, error: 'WASAPI 录音启动超时' });
        }
      }, 9000);

      proc.stdout.on('data', (chunk) => {
        const text = chunk.toString('utf8');
        if (!settled && text.includes('READY')) {
          settled = true;
          clearTimeout(timer);
          readyInfo = text.trim();
          resolve({ ok: true, id, info: readyInfo });
        }
      });

      proc.stderr.on('data', (chunk) => {
        errBuf += chunk.toString('utf8');
      });

      proc.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve({ ok: false, error: err?.message || '无法启动 WASAPI 录音进程' });
        }
        doneResolved(false);
      });

      proc.on('close', (code) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve({ ok: false, error: errBuf.trim().slice(-240) || `WASAPI 退出 (${code})` });
        }
        doneResolved(code === 0 && fs.existsSync(wavPath));
      });
    });

    const result = await readyPromise;
    if (!result.ok) {
      try {
        proc.kill();
      } catch {
        // ignore
      }
      fsp.unlink(wavPath).catch(() => {});
      return result;
    }

    this.sessions.set(id, {
      proc,
      wavPath,
      startedAt: Date.now(),
      stopped: false,
      donePromise,
    });
    return result;
  }

  async stopAudioCapture(id) {
    const sess = this.sessions.get(id);
    if (!sess) return { ok: false, error: '录音会话不存在' };
    if (!sess.stopped) {
      sess.stopped = true;
      try {
        sess.proc.stdin.write('STOP\n');
        sess.proc.stdin.end();
      } catch {
        try {
          sess.proc.kill();
        } catch {
          // ignore
        }
      }
    }
    const ok = await Promise.race([
      sess.donePromise,
      new Promise((r) => setTimeout(() => r(false), 5000)),
    ]);
    const size = ok && fs.existsSync(sess.wavPath) ? (await fsp.stat(sess.wavPath)).size : 0;
    return { ok: Boolean(ok && size > 1000), id, size };
  }

  async cleanupSession(id) {
    const sess = this.sessions.get(id);
    if (!sess) return;
    this.sessions.delete(id);
    try {
      if (!sess.stopped) sess.proc.kill();
    } catch {
      // ignore
    }
    await fsp.unlink(sess.wavPath).catch(() => {});
  }

  /**
   * Build studio-grade universal output (MP4 H.264 High + AAC 320k, MOV H.264 High + PCM 24-bit, or remuxed WebM).
   */
  async transcodeClip({
    rawVideoPath,
    outputPath,
    codec = 'mp4',
    fps = 60,
    audioPath = null,
    audioStartSec = 0,
    durationSec = 0,
    includeAudio = true,
    fadeInSec = 0,
    fadeOutSec = 0,
    normalizeAudio = true,
    videoHasAudio = true,
    hasExternalAudio = false,
  }) {
    const safeFps = fps >= 50 ? 60 : 30;
    const args = ['-hide_banner', '-y', '-i', rawVideoPath];

    let audioInputIdx = -1;
    if (includeAudio && hasExternalAudio && audioPath && fs.existsSync(audioPath)) {
      if (audioStartSec > 0.01) {
        args.push('-ss', audioStartSec.toFixed(3));
      }
      if (durationSec > 0.5) {
        args.push('-t', durationSec.toFixed(3));
      }
      args.push('-i', audioPath);
      audioInputIdx = 1;
    } else if (includeAudio && videoHasAudio) {
      audioInputIdx = 0;
    }

    // Stream mapping
    args.push('-map', '0:v:0');
    if (audioInputIdx >= 0) {
      args.push('-map', `${audioInputIdx}:a:0?`);
    }

    // Video encoding (universal H.264 High Profile bt709 yuv420p for MP4/MOV; crisp VP9 for WebM)
    if (codec === 'mp4' || codec === 'mov') {
      const crf = codec === 'mov' ? '15' : '16';
      args.push(
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', crf,
        '-profile:v', 'high',
        '-level', '4.2',
        '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-fps_mode', 'cfr',
        '-r', String(safeFps),
        '-metadata:s:v:0', 'alpha_mode=0'
      );
      if (codec === 'mp4') {
        args.push('-movflags', '+faststart');
      }
    } else {
      args.push(
        '-c:v', 'copy',
        '-metadata:s:v:0', 'alpha_mode=0'
      );
    }

    // Offline studio audio chain (ZERO Chromium voice DSP, ZERO real-time GainNode underruns!)
    if (audioInputIdx >= 0) {
      const filters = ['aresample=48000:resampler=soxr:precision=20'];
      const probeTarget = audioInputIdx === 1 ? audioPath : rawVideoPath;

      if (normalizeAudio) {
        const levels = await measureAudioLevels(this.ffmpegBin, probeTarget);
        if (levels && Number.isFinite(levels.meanDb) && Number.isFinite(levels.maxDb) && levels.meanDb > -55) {
          // Bring quiet recordings up to weighty -14.5 dB mean while preserving 100% flat bass/treble curve
          const wantGainDb = -14.5 - levels.meanDb;
          const headroomDb = -1.0 - levels.maxDb;
          const safeGainDb = Math.max(-6, Math.min(18, Math.min(wantGainDb, headroomDb + 3.0)));
          if (safeGainDb > 0.8) {
            filters.push(`volume=${safeGainDb.toFixed(2)}dB`);
            // Transparent brickwall safety limiter ONLY catches brief peaks, never pumps bass!
            filters.push('alimiter=limit=0.891:attack=5:release=60:level=false');
          }
        }
      }

      if (fadeInSec > 0.05) {
        filters.push(`afade=t=in:st=0:d=${fadeInSec.toFixed(2)}:curve=qsin`);
      }
      if (fadeOutSec > 0.05 && durationSec > fadeOutSec + 0.2) {
        const outStart = Math.max(0.1, durationSec - fadeOutSec);
        filters.push(`afade=t=out:st=${outStart.toFixed(2)}:d=${fadeOutSec.toFixed(2)}:curve=qsin`);
      }

      if (filters.length > 0) {
        args.push('-af', filters.join(','));
      }

      if (codec === 'mov') {
        // Uncompressed Studio Master 24-bit 48kHz PCM (ZERO lossy audio compression!)
        args.push('-c:a', 'pcm_s24le', '-ar', '48000', '-ac', '2');
      } else if (codec === 'mp4') {
        // Universal AAC-LC 320kbps 48kHz stereo
        args.push('-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2');
      } else {
        args.push('-c:a', 'libopus', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-application', 'audio');
      }

      args.push('-shortest');
    } else {
      args.push('-an');
    }

    args.push(outputPath);

    try {
      await runProcess(this.ffmpegBin, args, { timeoutMs: 180_000 });
    } catch (err) {
      // Fallback if soxr isn't compiled in this ffmpeg binary: retry with standard aresample
      const fallbackArgs = args.map((a) =>
        a.includes('resampler=soxr') ? a.replace('aresample=48000:resampler=soxr:precision=20', 'aresample=48000') : a
      );
      if (fallbackArgs.join(' ') !== args.join(' ')) {
        await runProcess(this.ffmpegBin, fallbackArgs, { timeoutMs: 180_000 });
      } else {
        throw err;
      }
    }
  }
}
