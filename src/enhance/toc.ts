/**
 * Table of contents: scroll-spy and the popover's housekeeping.
 */
export function initToc(): void {
  const toc = document.querySelector<HTMLElement>('#toc');
  if (!toc) return;
  const links = [...toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const label = document.querySelector<HTMLElement>('[data-current-section]');

  // Where the browser supports scroll-target-group it paints the current link
  // itself (:target-current); the class is only the fallback's styling hook.
  const native = CSS.supports('scroll-target-group: auto');

  const setCurrent = (current: HTMLAnchorElement | null): void => {
    for (const link of links) {
      const on = link === current;
      if (!native) link.classList.toggle('is-current', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (label) label.textContent = current ? current.textContent.replace(/\s+/g, ' ').trim() : '';
  };

  // aria-current and the masthead label follow the section crossing the
  // middle of the viewport. An observer catches every scroll, including
  // programmatic and keyboard ones that do not always fire scrollend.
  const byId = new Map(links.map((link) => [link.hash.slice(1), link]));
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(byId.get(entry.target.id) ?? null);
      }
    },
    { rootMargin: '-45% 0px -54% 0px' },
  );
  for (const id of byId.keys()) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }

  // In its popover form, close the list once a link has been chosen.
  toc.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (link && toc.matches(':popover-open')) toc.hidePopover();
  });
}
