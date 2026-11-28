// Lists layout-shift entries and the nodes that moved, with fonts delayed.
// Usage: (preview running on 4791) node scripts/debug-cls.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const page = await browser.newPage({ viewport: { width, height: 800 } });
await page.route('**/*.woff2', async (route) => {
  await new Promise((r) => setTimeout(r, 1200));
  await route.continue();
});
await page.addInitScript(() => {
  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      window.__shifts.push({
        value: e.value.toFixed(4),
        t: Math.round(e.startTime),
        sources: (e.sources ?? []).map((s) => {
          const n = s.node;
          const id = n?.nodeType === 1 ? `${n.tagName.toLowerCase()}.${[...n.classList].join('.')}` : n?.nodeName;
          return `${id} ${JSON.stringify(s.previousRect.toJSON?.() ?? {})} -> ${JSON.stringify(s.currentRect.toJSON?.() ?? {})}`;
        }),
      });
    }
  }).observe({ type: 'layout-shift', buffered: true });
});
await page.goto(process.env.URL ?? 'http://localhost:4791/');
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
console.log(JSON.stringify(await page.evaluate(() => window.__shifts), null, 1));
await browser.close();
