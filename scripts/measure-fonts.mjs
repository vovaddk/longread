// Compares each web font with its metric-adjusted fallback face, in place, on
// the text above the fold. A ratio of 1.000 means the swap moves nothing; to
// correct a fallback, multiply its size-adjust in src/styles/tokens.css by the ratio.
// Usage: npm run build && npm run preview  (then, in another shell)  node scripts/measure-fonts.mjs
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(process.env.URL ?? 'http://localhost:4791/');
await page.evaluate(() => document.fonts.ready);

const ratios = await page.evaluate(() => {
  const width = (selector, text, family, italic = false) => {
    const probe = document.createElement('span');
    probe.textContent = text;
    probe.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden';
    probe.style.fontFamily = family;
    if (italic) probe.style.fontStyle = 'italic';
    document.querySelector(selector).append(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  const ratio = (selector, text, web, fallback, italic) =>
    (width(selector, text, web, italic) / width(selector, text, fallback, italic)).toFixed(3);
  return {
    'Bodoni (hero title)': ratio('.hero__title', 'The Light That Learned to', "'Bodoni Moda'", "'Bodoni fallback'"),
    'Bodoni italic (hero title)': ratio('.hero__title', 'Bend Bend Bend', "'Bodoni Moda'", "'Bodoni fallback'", true),
    'Newsreader (hero dek)': ratio(
      '.hero__dek',
      'For two thousand years a lighthouse was a fire',
      "'Newsreader'",
      "'Newsreader fallback'",
    ),
    'Martian Mono (kicker)': ratio('.hero__kicker', 'OPTICS MARITIME HISTORY', "'Martian Mono'", "'Martian fallback'"),
  };
});

console.table(ratios);
await browser.close();
