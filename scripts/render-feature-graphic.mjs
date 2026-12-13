// Renders store/feature-graphic.html to store/feature-graphic.png (1024 × 500) for Google Play.
// Needs a Chrome or Chromium binary: set CHROME to its path, or it uses Google Chrome on macOS.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const html = pathToFileURL(join(root, 'store', 'feature-graphic.html')).href;
const png = join(root, 'store', 'feature-graphic.png');

execFileSync(chrome, [
  '--headless',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1024,500',
  `--screenshot=${png}`,
  html,
]);
console.log(`Wrote ${png}`);
