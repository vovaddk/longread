// Records docs/scrollytelling.gif for the README: scrolls through the pinned
// lens diagram in small steps, screenshots each frame and encodes a GIF.
// Run `npm run build` first.
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';
import { preview } from 'vite';

const { GIFEncoder, quantize, applyPalette } = gifenc;
const WIDTH = 820;
const HEIGHT = 520;
const FRAMES = 56;

const server = await preview({ preview: { port: 4794, strictPort: true }, logLevel: 'silent' });
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, reducedMotion: 'no-preference' });
await page.emulateMedia({ colorScheme: 'light' });
await page.goto('http://localhost:4794/#s-anatomy');
await page.evaluate(() => document.fonts.ready);

const [start, end] = await page.evaluate(() => {
  const first = document.querySelector('.step[data-step="1"]').getBoundingClientRect();
  const last = document.querySelector('.step[data-step="6"]').getBoundingClientRect();
  const y = window.scrollY;
  return [y + first.top - innerHeight * 0.25, y + last.top + last.height / 2 - innerHeight / 2];
});

const gif = GIFEncoder();
for (let i = 0; i < FRAMES; i++) {
  const t = i / (FRAMES - 1);
  const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), start + (end - start) * eased);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const png = PNG.sync.read(await page.screenshot());
  const palette = quantize(png.data, 96);
  gif.writeFrame(applyPalette(png.data, palette), png.width, png.height, {
    palette,
    delay: i === FRAMES - 1 ? 1500 : 80,
  });
}
gif.finish();
await writeFile('docs/scrollytelling.gif', gif.bytes());

await browser.close();
await new Promise((resolve) => server.httpServer.close(resolve));
console.log('Wrote docs/scrollytelling.gif');
