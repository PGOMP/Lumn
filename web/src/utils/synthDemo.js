/**
 * Original procedural ocean-horizon artwork + WebAudio ambient pad demo track
 * so users can preview all 3 visual modes, real FFT visualizer, and kinetic lyrics
 * immediately even before playing Spotify or adding local MP3 files.
 */
let cachedArtworkUrl = null;

export function getDemoArtworkDataUrl() {
  if (cachedArtworkUrl) return cachedArtworkUrl;
  const size = 640;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep ocean gradient base
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#09152b');
  grad.addColorStop(0.28, '#17325c');
  grad.addColorStop(0.55, '#102446');
  grad.addColorStop(1, '#040a16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle moonlight glare on the water
  const glow = ctx.createRadialGradient(size * 0.5, size * 0.14, 10, size * 0.5, size * 0.25, size * 0.65);
  glow.addColorStop(0, 'rgba(186, 215, 255, 0.36)');
  glow.addColorStop(0.45, 'rgba(82, 130, 210, 0.16)');
  glow.addColorStop(1, 'rgba(4, 10, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Layered ocean ripples (procedural deterministic sine waves)
  for (let y = 0; y < size; y += 4) {
    const t = y / size;
    const waveCount = 3;
    for (let w = 0; w < waveCount; w++) {
      ctx.beginPath();
      const alpha = (0.04 + 0.11 * (1 - Math.abs(t - 0.35))) * (w === 0 ? 1 : 0.55);
      ctx.strokeStyle = `rgba(${160 + w * 25}, ${196 + w * 18}, 240, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2 + t * 2.4;
      for (let x = 0; x <= size; x += 12) {
        const amp = 1.5 + t * 5.2;
        const freq = 0.016 + (w * 0.008) + (1 - t) * 0.025;
        const phase = y * 0.31 + w * 2.1;
        const py = y + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.5 - phase * 0.7) * (amp * 0.5);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }

  // Minimal architectural white pier reaching from right toward center
  const pierY = size * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(222, 232, 248, 0.85)';
  ctx.shadowColor = 'rgba(130, 175, 255, 0.35)';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(size * 0.44, pierY - 3);
  ctx.lineTo(size, pierY - 11);
  ctx.lineTo(size, pierY + 11);
  ctx.lineTo(size * 0.44, pierY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle reflection beneath pier
  const refl = ctx.createLinearGradient(0, pierY + 6, 0, pierY + 56);
  refl.addColorStop(0, 'rgba(160, 195, 245, 0.24)');
  refl.addColorStop(1, 'rgba(10, 20, 40, 0)');
  ctx.fillStyle = refl;
  ctx.fillRect(size * 0.45, pierY + 6, size * 0.55, 50);

  // Soft edge vignette
  const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,4,12,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  cachedArtworkUrl = canvas.toDataURL('image/png');
  return cachedArtworkUrl;
}

export const DEMO_TRACK = {
  id: 'demo:nocturne-drift',
  title: 'Midnight Tide (示例音轨)',
  artist: 'Lumn Ambient Engine',
  album: 'Preview Sessions',
  durationMs: 96000,
  lrc: `[00:00.00]City lights fade into cobalt blue
[00:05.50]Every ripple holds a quiet sound
[00:11.00]Breathe in the silence after midnight
[00:16.50]No rush, just drifting through the glow
[00:22.00]I hear the horizon calling slow
[00:27.50]Blue edges humming in the dark
[00:33.00]Let the room dissolve into the song
[00:38.50]Soft waves mirror every silver note
[00:44.00]Stay right here inside the rhythm
[00:49.50]Time turns gentle on the glass
[00:55.00]Stars keep tracing round the screen
[01:00.50]Just close your eyes and let it flow
[01:06.00]This is your quiet corner of the night
[01:12.00]Wait for the chord to lift again
[01:18.50]Drop your own songs anytime in Mode C
[01:25.00]Or press play on Spotify for Mode B
[01:31.00]Midnight tide keeps glowing on`,
};

/**
 * Lightweight WebAudio ambient synth loop driving real analyser frequencies.
 */
export class AmbientDemoSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.oscNodes = [];
    this.chordTimer = null;
    this.playing = false;
    this.chordIndex = 0;
    this.chords = [
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [110.0, 130.81, 164.81, 196.0], // Am7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [123.47, 146.83, 196.0, 246.94], // G6/B
    ];
  }

  ensureGraph() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 680;
    filter.Q.value = 1.4;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.84;

    filter.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.filter = filter;
  }

  startChordLoop() {
    this.stopOscs();
    const playChord = () => {
      if (!this.ctx || !this.playing) return;
      const now = this.ctx.currentTime;
      const chord = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex++;

      const nextOscs = [];
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq * (idx === 0 ? 0.5 : 1), now);
        osc.detune.setValueAtTime((idx - 1.5) * 6, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.16 : 0.075, now + 1.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.8);

        osc.connect(gain);
        gain.connect(this.filter);
        osc.start(now);
        osc.stop(now + 6.0);
        nextOscs.push(osc);
      });
      this.oscNodes = nextOscs;
    };

    playChord();
    this.chordTimer = setInterval(playChord, 5400);
  }

  stopOscs() {
    clearInterval(this.chordTimer);
    this.chordTimer = null;
    for (const o of this.oscNodes) {
      try {
        o.stop();
      } catch {
        // ignore
      }
    }
    this.oscNodes = [];
  }

  async play(volume = 0.45) {
    this.ensureGraph();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.playing = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.45), now + 0.6);
    this.startChordLoop();
  }

  pause() {
    this.playing = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
    setTimeout(() => {
      if (!this.playing) this.stopOscs();
    }, 420);
  }

  setVolume(volume = 0.45) {
    if (this.ctx && this.masterGain && this.playing) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, volume * 0.45), this.ctx.currentTime, 0.08);
    }
  }

  getAnalyser() {
    return this.analyser;
  }
}
