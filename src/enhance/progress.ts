import { motionOK, supportsScrollTimeline } from './media';

/**
 * Reading progress. motion.css drives the bar with a scroll() timeline; this
 * fallback covers engines without it and readers who prefer reduced motion
 * (the bar is an indicator, so it stays, but it is set directly, not animated).
 */
export function initProgress(): void {
  const bar = document.querySelector<HTMLElement>('.progress__bar');
  if (!bar) return;

  let frame = 0;
  const update = (): void => {
    frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const value = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    bar.style.setProperty('--progress', value.toFixed(4));
  };
  const onScroll = (): void => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const configure = (): void => {
    if (supportsScrollTimeline() && motionOK.matches) {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
    } else {
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll, { passive: true });
      update();
    }
  };

  configure();
  motionOK.addEventListener('change', configure);
}
