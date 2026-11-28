import { test } from '@playwright/test';
import { VIEWPORTS, centre } from './helpers';

/**
 * Not assertions: this project writes the README images to docs/.
 * Run with `npm run screenshots`.
 */
const OUT = 'docs/screenshots';

for (const [name, size] of Object.entries(VIEWPORTS)) {
  test(`capture ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}/${size.width}-hero.png` });

    await centre(page, '#s-fire h2');
    await page.mouse.wheel(0, 1);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${size.width}-text.png` });

    await centre(page, '.step[data-step="4"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${size.width}-scrolly.png` });

    await centre(page, '#fig-range .chart__plot');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${size.width}-chart.png` });
  });
}

test('capture dark theme and open popovers', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  await centre(page, '#fig-rhythm');
  await page.locator('#char-fl3').check({ force: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/1440-dark-rhythm.png` });

  await centre(page, '#fig-orders .chart__plot');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/1440-dark-orders.png` });

  await page.setViewportSize(VIEWPORTS.phone);
  await page.emulateMedia({ colorScheme: 'dark' });
  await centre(page, '#s-fresnel p:nth-of-type(2)');
  await page.getByRole('button', { name: 'Note 3' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/375-dark-note.png` });
});

test('capture Open Graph image', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'public/og.png' });
});
