import { motionOK, supportsViewTimeline } from './media';

/**
 * Turns the static "figure + steps" section into a pinned scrollytelling
 * stage. When view timelines are available (and motion is welcome) CSS does
 * the scene changes; otherwise an IntersectionObserver switches data-scene,
 * which shows one scene at a time with no animation under reduced motion.
 */
export function initScrolly(): void {
  for (const section of document.querySelectorAll<HTMLElement>('.scrolly')) {
    const stage = section.querySelector<HTMLElement>('.scrolly__stage');
    const steps = [...section.querySelectorAll<HTMLElement>('.step')];
    if (!stage || !steps.length) continue;

    section.classList.add('is-pinned');
    let observer: IntersectionObserver | null = null;

    const configure = (): void => {
      observer?.disconnect();
      observer = null;
      if (supportsViewTimeline() && motionOK.matches) {
        stage.removeAttribute('data-scene');
        return;
      }
      stage.dataset.scene = '1';
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const step = (entry.target as HTMLElement).dataset.step;
            if (entry.isIntersecting && step) stage.dataset.scene = step;
          }
        },
        { rootMargin: '-50% 0px -50% 0px' },
      );
      for (const step of steps) observer.observe(step);
    };

    configure();
    motionOK.addEventListener('change', configure);
  }
}
