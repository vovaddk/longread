// Builds nothing: run `npm run build` first. Serves dist/ with `vite preview`,
// audits it with Lighthouse in mobile and desktop modes, prints the four
// category scores and fails if any is below the threshold.
import { mkdir, writeFile } from 'node:fs/promises';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { preview } from 'vite';

const THRESHOLD = 95;
const PORT = 4792;

const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'silent' });
const url = `http://localhost:${PORT}/`;
const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });

const rows = [];
let failed = false;
try {
  for (const [mode, config] of [
    ['mobile', undefined],
    ['desktop', desktopConfig],
  ]) {
    const result = await lighthouse(url, { port: chrome.port, output: 'html', logLevel: 'error' }, config);
    if (!result) throw new Error('Lighthouse returned no result');
    const { categories, audits } = result.lhr;
    const score = (key) => Math.round((categories[key]?.score ?? 0) * 100);
    const row = {
      mode,
      performance: score('performance'),
      accessibility: score('accessibility'),
      'best-practices': score('best-practices'),
      seo: score('seo'),
      LCP: audits['largest-contentful-paint']?.displayValue,
      CLS: audits['cumulative-layout-shift']?.displayValue,
      TBT: audits['total-blocking-time']?.displayValue,
    };
    rows.push(row);
    if (['performance', 'accessibility', 'best-practices', 'seo'].some((k) => row[k] < THRESHOLD)) failed = true;
    await mkdir('lighthouse-report', { recursive: true });
    await writeFile(`lighthouse-report/${mode}.html`, result.report);
  }
} finally {
  await chrome.kill();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

console.table(rows);
if (failed) {
  console.error(`A category scored below ${THRESHOLD}. Reports: lighthouse-report/`);
  process.exit(1);
}
