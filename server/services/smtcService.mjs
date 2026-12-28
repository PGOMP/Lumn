import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import path from 'node:path';
import readline from 'node:readline';

export class SmtcService extends EventEmitter {
  constructor(rootDir) {
    super();
    this.scriptPath = path.join(rootDir, 'scripts', 'smtc-bridge.ps1');
    this.proc = null;
    this.restartTimer = null;
    this.stopped = false;
    this.state = {
      type: 'state',
      available: process.platform === 'win32',
      hasSession: false,
      preferredAppId: '',
      sessions: [],
      track: null,
      playback: null,
      timeline: null,
      updatedAt: Date.now(),
      bridgeStatus: process.platform === 'win32' ? 'starting' : 'unsupported',
    };
  }

  start() {
    if (process.platform !== 'win32') {
      this.emit('state', this.state);
      return;
    }
    this.stopped = false;
    this.spawnBridge();
  }

  spawnBridge() {
    if (this.stopped) return;
    if (this.proc) return;

    const proc = spawn(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', this.scriptPath, '-PollMs', '400'],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );

    this.proc = proc;
    const rl = readline.createInterface({ input: proc.stdout });

    rl.on('line', (raw) => {
      const line = raw.trim();
      if (!line.startsWith('{')) return;
      try {
        const msg = JSON.parse(line);
        if (msg.type === 'ready') {
          this.state = { ...this.state, available: true, bridgeStatus: 'ready' };
          this.emit('state', this.state);
        } else if (msg.type === 'state') {
          // Preserve artwork if omitted in lightweight follow-up (currently always included on change)
          this.state = { ...msg, bridgeStatus: 'ready' };
          this.emit('state', this.state);
        } else if (msg.type === 'error') {
          this.state = {
            ...this.state,
            available: false,
            bridgeStatus: 'error',
            error: msg.message || 'SMTC error',
          };
          this.emit('state', this.state);
        } else if (msg.type === 'controlResult') {
          this.emit('controlResult', msg);
        }
      } catch {
        // Ignore non-JSON noise
      }
    });

    proc.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf8').trim();
      if (text) {
        console.warn('[SMTC stderr]', text);
      }
    });

    proc.on('exit', () => {
      this.proc = null;
      if (!this.stopped) {
        this.state = { ...this.state, bridgeStatus: 'reconnecting' };
        this.emit('state', this.state);
        clearTimeout(this.restartTimer);
        this.restartTimer = setTimeout(() => this.spawnBridge(), 2000);
      }
    });
  }

  sendCommand(cmd) {
    if (!this.proc || !this.proc.stdin.writable) {
      return false;
    }
    try {
      this.proc.stdin.write(`${cmd}\n`);
      return true;
    } catch {
      return false;
    }
  }

  restartBridge() {
    clearTimeout(this.restartTimer);
    if (this.proc) {
      const old = this.proc;
      this.proc = null;
      try {
        old.stdin.write('exit\n');
      } catch {
        // ignore
      }
      try {
        old.kill();
      } catch {
        // ignore
      }
    }
    this.state = {
      ...this.state,
      preferredAppId: '',
      bridgeStatus: 'starting',
    };
    this.emit('state', this.state);
    if (!this.stopped && process.platform === 'win32') {
      setTimeout(() => this.spawnBridge(), 200);
    }
  }

  getState() {
    return this.state;
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.restartTimer);
    if (this.proc) {
      try {
        this.proc.stdin.write('exit\n');
      } catch {
        // ignore
      }
      this.proc.kill();
      this.proc = null;
    }
  }
}
