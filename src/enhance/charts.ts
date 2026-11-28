import { DEFAULT_OBSERVER, OBSERVERS, fmt, geographicRange } from '../charts/data.ts';
import { rangeX, rangeY, type Variant } from '../charts/geometry.ts';

/**
 * The figures are complete without this file: radios and :has() handle the
 * selection, and every chart has a data table. This adds the height slider
 * for figure 4, lets pointer users click a bar in figure 2, and opens the data
 * tables for printing.
 */
export function initCharts(): void {
  initRange();
  initOrders();
  initPrint();
}

function initRange(): void {
  const figure = document.querySelector<HTMLElement>('#fig-range');
  const slider = figure?.querySelector<HTMLInputElement>('#range-height');
  const output = figure?.querySelector<HTMLOutputElement>('#range-output');
  // One marker per drawing (wide and narrow), each in its own coordinates.
  const markers = [...(figure?.querySelectorAll<SVGGElement>('.marker') ?? [])];
  if (!figure || !slider || !output) return;

  const fallbackEye = OBSERVERS.find((o) => o.id === DEFAULT_OBSERVER)?.eye ?? 5;
  const eye = (): number => {
    const checked = figure.querySelector<HTMLInputElement>('input[name="observer"]:checked');
    return Number(checked?.dataset.eye ?? fallbackEye);
  };

  const update = (): void => {
    const height = Number(slider.value);
    const range = geographicRange(height, eye());
    slider.setAttribute('aria-valuetext', `${height} metres`);
    const num = (text: string): HTMLSpanElement =>
      Object.assign(document.createElement('span'), { className: 'num', textContent: text });
    output.replaceChildren(
      'A light at ',
      num(`${height} m`),
      ' clears the horizon up to ',
      num(`${fmt(range)} NM`),
      ' away.',
    );
    for (const marker of markers) {
      const variant: Variant = marker.dataset.variant === 'narrow' ? 'narrow' : 'wide';
      marker.style.setProperty('--mx', `${rangeX(height, variant).toFixed(1)}px`);
      marker.style.setProperty('--my', `${rangeY(range, variant).toFixed(1)}px`);
    }
  };

  slider.addEventListener('input', update);
  figure.addEventListener('change', update);
  update();
}

function initOrders(): void {
  const figure = document.querySelector<HTMLElement>('#fig-orders');
  figure?.querySelector('svg')?.addEventListener('click', (event) => {
    const bar = (event.target as Element).closest<SVGGElement>('.bar');
    const radio = bar ? figure.querySelector<HTMLInputElement>(`#order-${bar.dataset.order ?? ''}`) : null;
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}

function initPrint(): void {
  let opened: HTMLDetailsElement[] = [];
  addEventListener('beforeprint', () => {
    opened = [...document.querySelectorAll<HTMLDetailsElement>('details:not([open])')];
    for (const d of opened) d.open = true;
  });
  addEventListener('afterprint', () => {
    for (const d of opened) d.open = false;
    opened = [];
  });
}
