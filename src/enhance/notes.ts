import { wide } from './media';

/**
 * Sidenotes are popovers on narrow screens and margin notes on wide ones.
 * On wide screens the note is already visible beside the text, so the
 * reference stops being a popover trigger: activating it highlights the
 * note instead. Without JS the CSS alone still shows the margin notes.
 */
export function initNotes(): void {
  const refs = [...document.querySelectorAll<HTMLButtonElement>('.note-ref')];
  if (!refs.length) return;

  const flash = (note: HTMLElement): void => {
    note.classList.add('is-flashed');
    setTimeout(() => {
      note.classList.remove('is-flashed');
    }, 1600);
  };

  const configure = (): void => {
    for (const ref of refs) {
      const id = ref.getAttribute('popovertarget') ?? ref.dataset.note;
      if (!id) continue;
      ref.dataset.note = id;
      const note = document.getElementById(id);
      if (wide.matches) {
        if (note?.matches(':popover-open')) note.hidePopover();
        ref.removeAttribute('popovertarget');
        ref.setAttribute('aria-describedby', id);
      } else {
        ref.setAttribute('popovertarget', id);
        ref.removeAttribute('aria-describedby');
      }
    }
  };

  for (const ref of refs) {
    ref.addEventListener('click', () => {
      const note = ref.dataset.note ? document.getElementById(ref.dataset.note) : null;
      if (note && wide.matches) flash(note);
    });
  }

  configure();
  wide.addEventListener('change', configure);
}
