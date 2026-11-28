import type { Page } from '@playwright/test';

export const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
} as const;

/** Scroll so the element's centre sits at the viewport's centre, then let rendering settle. */
export async function centre(page: Page, selector: string): Promise<void> {
  await page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: 'instant' });
  });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForTimeout(150);
}

/** Opacity of a scrollytelling scene. */
export const sceneOpacity = (page: Page, n: number): Promise<number> =>
  page.locator(`.scene[data-scene="${n}"]`).evaluate((el) => Number(getComputedStyle(el).opacity));

/** Words in the article proper: sections, not figures, tables or sources. */
export const articleWords = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const parts = [...document.querySelectorAll('.section:not(.sources)')].map((section) => {
      const clone = section.cloneNode(true) as HTMLElement;
      for (const n of clone.querySelectorAll('figure, .pullquote, .sidenote, .note-ref, h2')) n.remove();
      return clone.textContent;
    });
    return parts.join(' ').split(/\s+/).filter(Boolean).length;
  });
