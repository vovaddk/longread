/**
 * Two-state colour-scheme toggle. "System" is the default (nothing stored);
 * pressing the button flips to the opposite of what is on screen. If that
 * equals the system preference, the override is removed instead of stored,
 * so the page keeps following the OS.
 */
const KEY = 'color-scheme';
type Scheme = 'light' | 'dark';

export function initTheme(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!meta || !button) return;

  const system = matchMedia('(prefers-color-scheme: dark)');
  const systemScheme = (): Scheme => (system.matches ? 'dark' : 'light');
  const rendered = (): Scheme => (meta.content === 'light' || meta.content === 'dark' ? meta.content : systemScheme());

  const apply = (stored: string | null): void => {
    meta.content = stored === 'light' || stored === 'dark' ? stored : 'light dark';
  };

  button.addEventListener('click', () => {
    const target: Scheme = rendered() === 'dark' ? 'light' : 'dark';
    const store = target === systemScheme() ? null : target;
    const commit = (): void => {
      try {
        if (store) localStorage.setItem(KEY, store);
        else localStorage.removeItem(KEY);
      } catch {
        // Storage blocked: still switch for this page view.
      }
      apply(store);
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('startViewTransition' in document && !reduce) document.startViewTransition(commit);
    else commit();
  });

  // Another tab changed the override.
  addEventListener('storage', (event) => {
    if (event.key === KEY) apply(event.newValue);
  });
}
