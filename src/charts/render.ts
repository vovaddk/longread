/**
 * Build-time renderers for figures 2–4. Each returns an HTML string that the
 * Vite plugin in vite.config.ts injects into index.html, so every figure is
 * real markup that works with JavaScript disabled. Scripts only enhance it.
 */
import {
  CHARACTERS,
  DEFAULT_OBSERVER,
  LENS_ORDERS,
  OBSERVERS,
  RANGE_HEIGHTS,
  RANGE_MAX_HEIGHT,
  RHYTHM_WINDOW,
  type Character,
  expandCycle,
  fmt,
  geographicRange,
  round,
} from './data.ts';
import {
  ORDERS_GEOM,
  ORDERS_MAX_MM,
  RANGE_GEOM,
  RHYTHM_GEOM,
  VARIANTS,
  rangeX,
  rangeY,
  rhythmPxPerS,
  type Variant,
} from './geometry.ts';

const n = (v: number): string => String(round(v, 1));
const mm = (v: number): string => fmt(v, v % 1 ? 1 : 0);

/** Data table inside a native disclosure: readable without JS, and in print. */
const dataTable = (id: string, caption: string, head: string[], rows: string): string => `<details class="chart__data">
    <summary>Data table</summary>
    <div class="table-scroll" role="region" aria-labelledby="${id}-cap" tabindex="0">
      <table>
        <caption id="${id}-cap">${caption}</caption>
        <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </details>`;

const chartHead = (id: string, kicker: string, title: string, dek: string): string => `<div class="chart__head">
    <p class="chart__kicker">${kicker}</p>
    <h3 class="chart__title" id="${id}-title">${title}</h3>
    <p class="chart__dek">${dek}</p>
  </div>`;

/* ------------------------------------------------------------------ */
/* Figure 2: lens orders (horizontal bar chart)                        */
/* ------------------------------------------------------------------ */

const SHORT: Record<string, string> = {
  hyper: 'Hyper',
  meso: 'Meso',
  o1: '1st',
  o2: '2nd',
  o3: '3rd',
  o35: '3½',
  o4: '4th',
  o5: '5th',
  o6: '6th',
};

function ordersSvg(v: Variant): string {
  const g = ORDERS_GEOM[v];
  const plotH = LENS_ORDERS.length * g.rowH;
  const height = g.top + plotH + 36;
  const x = (val: number): number => g.barX + (val / ORDERS_MAX_MM) * g.barW;

  const ticks = g.ticks
    .map(
      (t) => `<g class="tick"><line x1="${n(x(t))}" x2="${n(x(t))}" y1="${g.top - 4}" y2="${g.top + plotH}" />
      <text x="${n(x(t))}" y="${g.top + plotH + 18}" text-anchor="middle">${t.toLocaleString('en-GB')}</text></g>`,
    )
    .join('');

  const bars = LENS_ORDERS.map((o, i) => {
    const y = g.top + i * g.rowH;
    const label = v === 'wide' ? o.label : (SHORT[o.id] ?? o.label);
    return `<g class="bar" data-order="${o.id}">
      <text class="bar__label" x="${g.labelW}" y="${y + g.rowH / 2 + 4}" text-anchor="end">${label}</text>
      <rect class="bar__rect" x="${g.barX}" y="${y + 6}" width="${n(x(o.focal) - g.barX)}" height="${g.rowH - 12}" rx="2" />
      <text class="bar__value" x="${n(x(o.focal) + 6)}" y="${y + g.rowH / 2 + 4}">${mm(o.focal)}</text>
    </g>`;
  }).join('');

  return `<svg class="plot plot--${v}" viewBox="0 0 ${g.width} ${height}" role="img" aria-labelledby="orders-${v}-title orders-desc" focusable="false">
      <title id="orders-${v}-title">Bar chart of Fresnel lens focal lengths</title>
      <g class="ticks" aria-hidden="true">${ticks}</g>
      <g class="bars" aria-hidden="true">${bars}</g>
      <text class="axis-label" x="${g.barX + g.barW}" y="${height - 2}" text-anchor="end" aria-hidden="true">focal length, mm</text>
    </svg>`;
}

export function renderOrders(): string {
  const chips = LENS_ORDERS.map(
    (o) => `<label class="chip">
      <input type="radio" name="lens-order" value="${o.id}" id="order-${o.id}"${o.id === 'o1' ? ' checked' : ''} />
      <span>${SHORT[o.id] ?? o.label}</span>
    </label>`,
  ).join('');

  const readouts = LENS_ORDERS.map(
    (o) => `<p class="readout" data-order="${o.id}">
      <strong>${o.label}.</strong> Focal length <span class="num">${mm(o.focal)} mm</span>,
      so the glass rings sit on a circle about <span class="num">${fmt((o.focal * 2) / 1000, 2)} m</span> across.
      Typical post: ${o.use.toLowerCase()}.
    </p>`,
  ).join('');

  const rows = LENS_ORDERS.map(
    (o) =>
      `<tr><th scope="row">${o.label}</th><td>${fmt(o.focal, 1)}</td><td>${fmt((o.focal * 2) / 1000, 2)}</td><td>${o.use}</td></tr>`,
  ).join('');

  return `<figure class="chart chart--orders" id="fig-orders" aria-labelledby="fig-orders-title">
  ${chartHead('fig-orders', 'Figure 2', 'The orders of light', 'Focal length of each standard Fresnel lens class, in millimetres.')}
  <fieldset class="chips">
    <legend>Lens order</legend>
    ${chips}
  </fieldset>
  <div class="chart__plot">
    <p class="visually-hidden" id="orders-desc">Hyperradiant 1,330 mm, mesoradial 1,125, first order 920, second 700, third 500, third-and-a-half 375, fourth 250, fifth 182.5 and sixth order 150 millimetres. The full values are in the data table that follows.</p>
    ${VARIANTS.map(ordersSvg).join('')}
  </div>
  <div class="readouts" aria-live="polite">${readouts}</div>
  ${dataTable('orders-table', 'Fresnel lens orders', ['Order', 'Focal length (mm)', 'Ring diameter (m)', 'Typical post'], rows)}
  <figcaption>Ring diameter is twice the focal length: the lamp sits at the centre of the glass. Typical posts are generalisations; practice varied by country and era.</figcaption>
</figure>`;
}

/* ------------------------------------------------------------------ */
/* Figure 4: geographic range (line chart + slider)                    */
/* ------------------------------------------------------------------ */

const NOMINAL = 18;
const H0 = 40;
const DEFAULT_EYE = OBSERVERS.find((o) => o.id === DEFAULT_OBSERVER)?.eye ?? 5;

function rangeSvg(v: Variant): string {
  const g = RANGE_GEOM[v];
  const X = (h: number): number => rangeX(h, v);
  const Y = (nm: number): number => rangeY(nm, v);
  const wide = v === 'wide';

  const xTicks = [0, 20, 40, 60, 80, 100]
    .map(
      (h) => `<g class="tick"><line x1="${n(X(h))}" x2="${n(X(h))}" y1="${g.top}" y2="${g.height - g.bottom}" />
      <text x="${n(X(h))}" y="${g.height - g.bottom + 18}" text-anchor="middle">${h}</text></g>`,
    )
    .join('');
  const yTicks = (wide ? [0, 5, 10, 15, 20, 25, 30] : [0, 10, 20, 30])
    .map(
      (val) => `<g class="tick"><line x1="${g.left}" x2="${g.width - g.right}" y1="${n(Y(val))}" y2="${n(Y(val))}" />
      <text x="${g.left - 8}" y="${n(Y(val) + 4)}" text-anchor="end">${val}</text></g>`,
    )
    .join('');

  const curves = OBSERVERS.map((o) => {
    const pts: string[] = [];
    for (let h = 0; h <= RANGE_MAX_HEIGHT; h += 1) pts.push(`${n(X(h))},${n(Y(geographicRange(h, o.eye)))}`);
    const end = geographicRange(RANGE_MAX_HEIGHT, o.eye);
    const label = wide
      ? `<text x="${n(X(RANGE_MAX_HEIGHT) + 8)}" y="${n(Y(end) + 4)}">${o.label} · ${o.eye} m</text>`
      : '';
    return `<g class="curve" data-observer="${o.id}"><polyline points="${pts.join(' ')}" pathLength="1" />${label}</g>`;
  }).join('');

  const r0 = geographicRange(H0, DEFAULT_EYE);

  return `<svg class="plot plot--${v}" viewBox="0 0 ${g.width} ${g.height}" role="img" aria-labelledby="range-${v}-title range-desc" focusable="false">
      <title id="range-${v}-title">Line chart of geographic range against light height</title>
      <g class="ticks" aria-hidden="true">${xTicks}${yTicks}</g>
      <g class="nominal" aria-hidden="true">
        <line x1="${g.left}" x2="${g.width - g.right}" y1="${n(Y(NOMINAL))}" y2="${n(Y(NOMINAL))}" />
        <text x="${g.left + 6}" y="${n(Y(NOMINAL) - 7)}">${wide ? 'nominal range of an 18M light' : '18M nominal range'}</text>
      </g>
      <g class="curves" aria-hidden="true">${curves}</g>
      <g class="marker js-only" data-variant="${v}" aria-hidden="true" style="--mx:${n(X(H0))}px;--my:${n(Y(r0))}px">
        <line class="marker__v" x1="0" x2="0" y1="${g.top}" y2="${n(g.height - g.bottom)}" />
        <circle r="${wide ? 6 : 5}" />
      </g>
      <text class="axis-label" x="${g.width - g.right}" y="${g.height - 4}" text-anchor="end" aria-hidden="true">${wide ? 'height of the light, m' : 'light height, m'}</text>
      <text class="axis-label" x="${g.left - 8}" y="${g.top - 14}" text-anchor="end" aria-hidden="true">NM</text>
    </svg>`;
}

export function renderRange(): string {
  const radios = OBSERVERS.map(
    (o) => `<label class="chip">
      <input type="radio" name="observer" value="${o.id}" data-eye="${o.eye}" id="observer-${o.id}"${o.id === DEFAULT_OBSERVER ? ' checked' : ''} />
      <span>${o.label} <small>${o.eye} m</small></span>
    </label>`,
  ).join('');

  const rows = RANGE_HEIGHTS.map(
    (h) =>
      `<tr><th scope="row">${h}</th>${OBSERVERS.map((o) => `<td>${fmt(geographicRange(h, o.eye))}</td>`).join('')}</tr>`,
  ).join('');

  return `<figure class="chart chart--range" id="fig-range" aria-labelledby="fig-range-title">
  ${chartHead(
    'fig-range',
    'Figure 4',
    'How far the curve of the Earth lets a light reach',
    'Geographic range in nautical miles, by the light’s height above the sea and the height of the watcher’s eye.',
  )}
  <fieldset class="chips">
    <legend>Watcher</legend>
    ${radios}
  </fieldset>
  <div class="range-control js-only">
    <label for="range-height">Height of the light</label>
    <input type="range" id="range-height" min="0" max="${RANGE_MAX_HEIGHT}" step="1" value="${H0}" aria-describedby="range-output" />
    <output id="range-output" for="range-height" aria-live="polite">A light at <span class="num">${H0} m</span> clears the horizon up to <span class="num">${fmt(geographicRange(H0, DEFAULT_EYE))} NM</span> away.</output>
  </div>
  <div class="chart__plot">
    <p class="visually-hidden" id="range-desc">Three rising, flattening curves, one per watcher. For a watcher with the eye 5 metres up, a light at 10 metres reaches 11.2 nautical miles, at 50 metres 19.4, and at 100 metres 25.5. A dashed line marks an 18-mile nominal range. The full values are in the data table that follows.</p>
    ${VARIANTS.map(rangeSvg).join('')}
  </div>
  ${dataTable(
    'range-table',
    'Geographic range in nautical miles',
    ['Light height (m)', ...OBSERVERS.map((o) => `${o.label} (${o.eye} m)`)],
    rows,
  )}
  <figcaption>Range = 2.08 × (√ light height + √ eye height), heights in metres. Above the dashed line the Earth is no longer the limit for that light: its brightness is.</figcaption>
</figure>`;
}

/* ------------------------------------------------------------------ */
/* Figure 3: light characters (rhythm timeline)                        */
/* ------------------------------------------------------------------ */

const describeCycle = (c: Character): string =>
  c.cycle.map((s) => `${fmt(s.s, s.s % 1 ? 1 : 0)} s ${s.on ? 'light' : 'dark'}`).join(', ');

function rhythmSvg(v: Variant): string {
  const g = RHYTHM_GEOM[v];
  const pxPerS = rhythmPxPerS(v);
  const wide = v === 'wide';

  const ticks = Array.from({ length: RHYTHM_WINDOW + 1 }, (_, s) => {
    const x = g.left + s * pxPerS;
    const major = s % 5 === 0;
    const anchor = wide ? 'middle' : s === 0 ? 'start' : s === RHYTHM_WINDOW ? 'end' : 'middle';
    const tick = `<line class="${major ? 'major' : ''}" x1="${n(x)}" x2="${n(x)}" y1="${g.barY + g.barH + 4}" y2="${g.barY + g.barH + (major ? 12 : 8)}" />`;
    return major ? `${tick}<text x="${n(x)}" y="${g.barY + g.barH + 28}" text-anchor="${anchor}">${s} s</text>` : tick;
  }).join('');

  const tracks = CHARACTERS.map((c) => {
    let t = 0;
    const rects = expandCycle(c)
      .map((seg) => {
        const r = seg.on
          ? `<rect x="${n(g.left + t * pxPerS)}" y="${g.barY}" width="${n(Math.max(seg.s * pxPerS, 1.5))}" height="${g.barH}" />`
          : '';
        t += seg.s;
        return r;
      })
      .join('');
    const code = wide ? `<text class="track__code" x="0" y="${g.barY + g.barH / 2 + 5}">${c.code}</text>` : '';
    return `<g class="track" data-char="${c.id}">${code}${rects}</g>`;
  }).join('');

  return `<svg class="plot plot--${v}" viewBox="0 0 ${g.width} ${g.height}" role="img" aria-labelledby="rhythm-${v}-title rhythm-desc" focusable="false" style="--playhead-distance: ${n(RHYTHM_WINDOW * pxPerS)}px">
      <title id="rhythm-${v}-title">Timeline of light and dark periods</title>
      <g class="tracks" aria-hidden="true">${tracks}</g>
      <g class="axis" aria-hidden="true">${ticks}</g>
      <line class="playhead" aria-hidden="true" x1="${g.left}" x2="${g.left}" y1="${g.barY - 6}" y2="${g.barY + g.barH + 6}" />
    </svg>`;
}

export function renderRhythm(): string {
  const radios = CHARACTERS.map(
    (c, i) => `<label class="chip chip--code">
      <input type="radio" name="character" value="${c.id}" id="char-${c.id}"${i === 1 ? ' checked' : ''} />
      <span>${c.code.replace(/ W.*$/, '')}</span>
    </label>`,
  ).join('');

  const rules = CHARACTERS.map(
    (c) =>
      `<p class="readout" data-char="${c.id}"><strong>${c.name}, <span class="code">${c.code}</span>.</strong> ${c.rule}</p>`,
  ).join('');

  const rows = CHARACTERS.map(
    (c) =>
      `<tr><th scope="row">${c.name}</th><td><span class="code">${c.code}</span></td><td>${fmt(c.period, 0)} s</td><td>${describeCycle(c)}</td></tr>`,
  ).join('');

  return `<figure class="chart chart--rhythm" id="fig-rhythm" aria-labelledby="fig-rhythm-title">
  ${chartHead('fig-rhythm', 'Figure 3', 'Reading a light’s rhythm', 'Twenty seconds of six common characters. Bars are light; gaps are darkness.')}
  <fieldset class="chips">
    <legend>Character</legend>
    ${radios}
  </fieldset>
  <div class="rhythm-stage">
    <div class="lamp" aria-hidden="true"><span class="lamp__glow"></span><span class="lamp__core"></span></div>
    <label class="switch">
      <input type="checkbox" id="rhythm-play" switch />
      <span>Run the lamp</span>
    </label>
  </div>
  <div class="chart__plot">
    <p class="visually-hidden" id="rhythm-desc">The selected character drawn over twenty seconds. The data table that follows lists the cycle of every character.</p>
    ${VARIANTS.map(rhythmSvg).join('')}
  </div>
  <div class="readouts" aria-live="polite">${rules}</div>
  ${dataTable('rhythm-table', 'Light characters and their cycles', ['Character', 'Chart notation', 'Period', 'One cycle'], rows)}
  <figcaption>Definitions follow IALA Recommendation R0110. Flash lengths are typical examples, not the timings of a particular lighthouse. The lamp runs only when you switch it on, and never with reduced motion.</figcaption>
</figure>`;
}

/* ------------------------------------------------------------------ */
/* Data-dependent CSS: :has() selection rules and the lamp keyframes   */
/* ------------------------------------------------------------------ */

export function renderChartCss(): string {
  const parts: string[] = ['@layer charts {'];

  const ordersSel = LENS_ORDERS.map((o) => `.chart--orders:has(#order-${o.id}:checked) [data-order="${o.id}"]`).join(
    ', ',
  );
  parts.push(`:is(${ordersSel}) .bar__rect { fill: var(--accent); }`);
  parts.push(`:is(${ordersSel}) :is(.bar__label, .bar__value) { fill: var(--ink); font-weight: 700; }`);
  parts.push(`.readout:is(${ordersSel}) { display: block; }`);

  const observerSel = OBSERVERS.map(
    (o) => `.chart--range:has(#observer-${o.id}:checked) .curve[data-observer="${o.id}"]`,
  ).join(', ');
  parts.push(`:is(${observerSel}) polyline { stroke: var(--accent); stroke-width: 3; }`);
  parts.push(`:is(${observerSel}) text { fill: var(--ink); font-weight: 700; opacity: 1; }`);

  const charSel = CHARACTERS.map((c) => `.chart--rhythm:has(#char-${c.id}:checked) [data-char="${c.id}"]`).join(', ');
  parts.push(`.track:is(${charSel}) { display: inline; }`);
  parts.push(`.readout:is(${charSel}) { display: block; }`);

  for (const c of CHARACTERS) {
    // Lamp keyframes: each state holds until the next boundary (step-end).
    const segments = expandCycle(c);
    let t = 0;
    const frames = segments.map((seg) => {
      const at = round((t / RHYTHM_WINDOW) * 100, 3);
      t += seg.s;
      return `${at}% { opacity: ${seg.on ? 1 : 0.06}; animation-timing-function: step-end; }`;
    });
    frames.push(`100% { opacity: ${segments[0]?.on ? 1 : 0.06}; }`);
    parts.push(`@keyframes lamp-${c.id} { ${frames.join(' ')} }`);
    // One playhead keyframes copy per character, so lamp and playhead restart together on change.
    parts.push(
      `@keyframes playhead-${c.id} { from { translate: 0 0; } to { translate: var(--playhead-distance) 0; } }`,
    );
    parts.push(
      `.chart--rhythm:has(#char-${c.id}:checked) { --lamp-keyframes: lamp-${c.id}; --playhead-keyframes: playhead-${c.id}; }`,
    );
  }
  parts.push(`.chart--rhythm { --rhythm-window: ${RHYTHM_WINDOW}s; }`);
  parts.push('}');
  return parts.join('\n');
}
