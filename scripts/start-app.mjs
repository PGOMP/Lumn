import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const webDistIndex = path.join(rootDir, 'web', 'dist', 'index.html');
const isWin = process.platform === 'win32';

function runStep(cmd) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, { cwd: rootDir, stdio: 'inherit', shell: true });
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`退出代码: ${code}`))));
  });
}

async function main() {
  if (!fs.existsSync(webDistIndex) || process.argv.includes('--build')) {
    console.log('[Lumn] 正在构建前端资源...');
    await runStep('npm --prefix web run build');
  }

  console.log('[Lumn] 正在启动桌面应用（无缝窗口化 / 窗口化 / 全屏化）...');
  const electronBin = path.join(
    rootDir,
    'node_modules',
    'electron',
    'dist',
    isWin ? 'electron.exe' : 'electron'
  );
  if (!fs.existsSync(electronBin)) {
    console.log('[Lumn] 首次运行，正在补下载 Electron 运行时...');
    await runStep('node node_modules/electron/install.js');
  }

  const child = spawn(electronBin, [path.join(rootDir, 'desktop', 'main.cjs')], {
    cwd: rootDir,
    stdio: 'inherit',
    windowsHide: false,
  });

  child.on('exit', (code) => process.exit(code || 0));
}

main().catch((err) => {
  console.error('[Lumn app error]', err);
  process.exit(1);
});
