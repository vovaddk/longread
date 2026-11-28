import { expect, test } from '@playwright/test';
import { VIEWPORTS, articleWords, centre, sceneOpacity } from './helpers';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole article reads, and figures still work with CSS alone', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    await page.goto('./');
    expect(await page.evaluate(() => document.documentElement.className)).toBe('no-js');
    expect(await articleWords(page)).toBeGreaterThanOrEqual(2400);
    await expect(page.locator('.section h2').first()).toBeVisible();

    // Scrollytelling falls back to a static diagram (scene 5) plus readable steps.
    await expect(page.locator('#s-anatomy')).not.toHaveClass(/is-pinned/);
    expect(await sceneOpacity(page, 5)).toBe(1);
    expect(await sceneOpacity(page, 1)).toBe(0);
    for (const step of await page.locator('.step__card').all()) await expect(step).toBeVisible();

    // :has() drives chart selection without any script.
    const fig = page.locator('#fig-rhythm');
    await fig.getByRole('radio', { name: 'Iso' }).check({ force: true });
    await expect(fig.locator('.readout:visible')).toContainText('Isophase');

    // Script-only controls are hidden; the data tables are there instead.
    await expect(page.locator('#range-height')).toBeHidden();
    await expect(page.locator('[data-theme-toggle]')).toBeHidden();
    await page.locator('#fig-range summary').click();
    await expect(page.locator('#fig-range table')).toBeVisible();

    // Native popovers need no script either.
    await page.getByRole('button', { name: 'Note 4' }).click();
    await expect(page.locator('#sn-4')).toBeVisible();
  });

  test('margin notes still show on wide screens', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.goto('./');
    await expect(page.locator('#sn-1')).toBeVisible();
    await expect(page.locator('#toc')).toBeVisible();
  });
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing animates, and the scrollytelling switches scenes without motion', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.goto('./');
    const running = () =>
      page.evaluate(
        () => document.getAnimations().filter((a) => a.playState === 'running' || a.playState === 'paused').length,
      );

    for (const step of [2, 4, 6]) {
      await centre(page, `.step[data-step="${step}"] .step__card`);
      await expect(page.locator('.scrolly__stage')).toHaveAttribute('data-scene', String(step));
      expect(await sceneOpacity(page, step)).toBe(1);
    }
    await centre(page, '#fig-orders');
    await centre(page, '#fig-range');
    expect(await running()).toBe(0);

    // The lamp's switch is hidden: it would have nothing to do.
    await expect(page.locator('#rhythm-play')).toBeHidden();
    // The reading-progress bar still reports position, set directly by script.
    const progress = await page.locator('.progress__bar').evaluate((el) => getComputedStyle(el).transform);
    expect(progress).not.toBe('none');
  });
});

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('scroll-driven animations are used where supported', async ({ page }) => {
    await page.goto('./');
    const supported = await page.evaluate(() =>
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)'),
    );
    test.skip(!supported, 'This browser has no scroll-driven animations');
    const timelines = await page.evaluate(
      () => document.getAnimations().filter((a) => a.timeline && !(a.timeline instanceof DocumentTimeline)).length,
    );
    expect(timelines).toBeGreaterThan(10);
    // The CSS path owns the scenes, so the script left data-scene unset.
    await expect(page.locator('.scrolly__stage')).not.toHaveAttribute('data-scene', /.*/);
  });
});
