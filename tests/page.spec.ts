import { expect, test } from '@playwright/test';
import { VIEWPORTS, articleWords, centre, sceneOpacity } from './helpers';

test.describe('article', () => {
  test('has the full story, its sources and the demo notice', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Light That Learned to Bend');
    expect(await articleWords(page)).toBeGreaterThanOrEqual(2400);
    await expect(page.locator('#s-sources li')).toHaveCount(11);
    await expect(page.getByText('Portfolio demo.', { exact: false }).first()).toBeVisible();
    // Headings in order: one h1, h2 per section, h3 per chart.
    const levels = await page.locator('h1, h2, h3').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
    levels.slice(1).forEach((level, i) => {
      expect(level - (levels[i] ?? 0)).toBeLessThanOrEqual(1);
    });
  });

  for (const [name, size] of Object.entries(VIEWPORTS)) {
    test(`no horizontal overflow at ${name} (${size.width}px)`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('./');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('no layout shift when the web fonts arrive late', async ({ page }) => {
    // Hold the fonts back so the fallback faces paint first and the swap is measured.
    await page.route('**/*.woff2', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(cls).toBeLessThan(0.02);
  });
});

test.describe('table of contents', () => {
  test('is a popover on phones and closes after a link is chosen', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    await page.goto('./');
    const toc = page.locator('#toc');
    await expect(toc).toBeHidden();
    await page.getByRole('button', { name: 'Contents' }).click();
    await expect(toc).toBeVisible();
    await toc.getByRole('link', { name: /orders of light/ }).click();
    await expect(toc).toBeHidden();
    await expect(page).toHaveURL(/#s-orders$/);
  });

  test('is a sticky rail on wide screens and marks the current section', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Contents' })).toBeHidden();
    const toc = page.locator('#toc');
    await centre(page, '#s-character h2');
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(400);
    await expect(toc).toBeVisible();
    const box = await toc.boundingBox();
    expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
    await expect(toc.locator('a[aria-current="true"]')).toHaveText(/Signatures in the dark/);
    await expect(page.locator('[data-current-section]')).toHaveText(/Signatures in the dark/);
  });
});

test.describe('sidenotes', () => {
  test('open as popovers on phones', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    await page.goto('./');
    const note = page.locator('#sn-3');
    await expect(note).toBeHidden();
    const ref = page.getByRole('button', { name: 'Note 3' });
    await ref.click();
    await expect(note).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(note).toBeHidden();
  });

  test('sit in the margin beside their paragraph on wide screens', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.goto('./');
    for (const id of ['sn-1', 'sn-2', 'sn-3', 'sn-4', 'sn-5', 'sn-6', 'sn-7']) {
      const note = page.locator(`#${id}`);
      await expect(note).toBeVisible();
      const noteBox = await note.boundingBox();
      const textBox = await note.locator('xpath=ancestor::p[1]').boundingBox();
      if (!noteBox || !textBox) throw new Error(`${id} has no box`);
      // Entirely to the right of the text column and starting within its paragraph.
      expect(noteBox.x).toBeGreaterThanOrEqual(textBox.x + textBox.width);
      expect(noteBox.y).toBeGreaterThanOrEqual(textBox.y - 1);
      expect(noteBox.y).toBeLessThanOrEqual(textBox.y + textBox.height);
    }
    // Margin notes must not overlap each other.
    const boxes = await page.locator('.sidenote').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom };
      }),
    );
    for (let i = 1; i < boxes.length; i++) {
      const a = boxes[i - 1];
      const b = boxes[i];
      if (!a || !b) continue;
      expect(a.bottom <= b.top || b.bottom <= a.top).toBe(true);
    }
  });
});

test.describe('theme', () => {
  test('toggle overrides the system scheme and persists', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('./');
    const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    expect(await scheme()).toBe('light dark');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect.poll(scheme).toBe('dark');
    await page.reload();
    expect(await scheme()).toBe('dark');
    // Back to the system preference: the override is removed, not stored as "light".
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect.poll(scheme).toBe('light dark');
    expect(await page.evaluate(() => localStorage.getItem('color-scheme'))).toBeNull();
  });
});

test.describe('figures', () => {
  test('lens orders: choosing an order updates the readout', async ({ page }) => {
    await page.goto('./');
    const fig = page.locator('#fig-orders');
    await expect(fig.locator('.readout:visible')).toContainText('First order');
    await fig.getByRole('radio', { name: '4th' }).check({ force: true });
    await expect(fig.locator('.readout:visible')).toContainText('Fourth order');
    await expect(fig.locator('.readout:visible')).toContainText('250 mm');
    await fig.locator('.plot--wide .bar[data-order="hyper"] rect').click();
    await expect(fig.getByRole('radio', { name: 'Hyper' })).toBeChecked();
  });

  test('range: slider and watcher update the readout from the formula', async ({ page }) => {
    await page.goto('./');
    const fig = page.locator('#fig-range');
    const slider = fig.getByRole('slider', { name: 'Height of the light' });
    await slider.fill('100');
    await expect(fig.locator('output')).toHaveText(/100 m.*25\.5 NM/);
    await fig.locator('label', { hasText: 'Ship’s bridge' }).click();
    await expect(fig.locator('output')).toHaveText(/100 m.*28\.9 NM/);
    await expect(slider).toHaveAttribute('aria-valuetext', '100 metres');
  });

  test('rhythm: characters switch and the data table lists all six', async ({ page }) => {
    await page.goto('./');
    const fig = page.locator('#fig-rhythm');
    await fig.getByRole('radio', { name: 'Oc' }).check({ force: true });
    await expect(fig.locator('.readout:visible')).toContainText('Occulting');
    await expect(fig.locator('.track:visible')).toHaveCount(1);
    await expect(fig.locator('tbody tr')).toHaveCount(6);
  });

  test('every chart has a data table', async ({ page }) => {
    await page.goto('./');
    for (const id of ['#fig-orders', '#fig-range', '#fig-rhythm']) {
      await expect(page.locator(`${id} table caption`)).toHaveCount(1);
      expect(await page.locator(`${id} tbody tr`).count()).toBeGreaterThan(5);
    }
  });
});

test.describe('scrollytelling', () => {
  test('pins the figure and changes scene with each step', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.goto('./');
    await expect(page.locator('#s-anatomy')).toHaveClass(/is-pinned/);
    for (const step of [1, 3, 6]) {
      await centre(page, `.step[data-step="${step}"]`);
      await expect.poll(() => sceneOpacity(page, step)).toBeGreaterThan(0.9);
      const figureTop = await page.locator('.scrolly__sticky').evaluate((el) => el.getBoundingClientRect().top);
      if (step > 1) expect(Math.abs(figureTop - 52)).toBeLessThan(2); // pinned under the masthead
    }
    expect(await sceneOpacity(page, 2)).toBeLessThan(0.1);
  });
});
