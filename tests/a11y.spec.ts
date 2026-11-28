import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { VIEWPORTS } from './helpers';

const axe = (page: Page) =>
  new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']);

const summary = (violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']) =>
  violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);

for (const scheme of ['light', 'dark'] as const) {
  for (const [name, size] of Object.entries(VIEWPORTS)) {
    test(`axe: ${scheme} theme at ${name}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('./');
      // Open every data table so their contents are checked too.
      await page.locator('details.chart__data').evaluateAll((ds) => {
        for (const d of ds) (d as HTMLDetailsElement).open = true;
      });
      const { violations } = await axe(page).analyze();
      expect(summary(violations)).toEqual([]);
    });
  }
}

test('axe: open popovers on a phone', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.phone);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Contents' }).click();
  expect(summary((await axe(page).include('#toc').analyze()).violations)).toEqual([]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Note 2' }).click();
  expect(summary((await axe(page).include('#sn-2').analyze()).violations)).toEqual([]);
});

test('keyboard: skip link, notes and chart controls are reachable', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.phone);
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to the article' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#article-body')).toBeFocused();
  // The first stop inside the article is note 1; Enter opens it.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Note 1' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sn-1')).toBeVisible();
  await page.keyboard.press('Escape');
  // Radios in a chart move with the arrow keys.
  const first = page.locator('#order-o1');
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#order-o2')).toBeChecked();
  await expect(page.locator('#fig-orders .readout:visible')).toContainText('Second order');
});
