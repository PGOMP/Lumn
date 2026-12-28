import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const webDir = path.join(rootDir, 'web');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

console.log('[Lumn] 正在启动本地后端服务 (3001) 和前端预览 (5173)...');

const serverProc = spawn(process.execPath, [path.join(rootDir, 'server', 'index.mjs')], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env },
});

const webProc = isWin
  ? spawn('npm.cmd run dev', {
      cwd: webDir,
      stdio: 'inherit',
      shell: true,
      env: { ...process.env },
    })
  : spawn('npm', ['run', 'dev'], {
      cwd: webDir,
      stdio: 'inherit',
      env: { ...process.env },
    });

const cleanup = () => {
  if (!serverProc.killed) serverProc.kill();
  if (!webProc.killed) webProc.kill();
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

serverProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[server] 进程退出，代码: ${code}`);
  }
});

webProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[web] 进程退出，代码: ${code}`);
  }
  cleanup();
});
