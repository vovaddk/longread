/**
 * Figure 1, the scrollytelling diagram: six scenes of one lens panel, drawn
 * at build time. Geometry is schematic, not to scale.
 */
import { round } from './data.ts';

const n = (v: number): string => String(round(v, 1));

const L = { x: 210, y: 260 }; // the flame
const BEAM_END = 632;

const ray = (pts: [number, number][], cls = 'ray'): string =>
  `<polyline class="${cls}" points="${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" />`;

/** Outer surface x of the solid plano-convex lens at height y. */
const lensX = (y: number): number => {
  const t = (y - 110) / 300;
  return 340 + 360 * t * (1 - t);
};

/** The same lens collapsed into rings: each band keeps its slice of the curve. */
function fresnelPath(y0 = 110, y1 = 410, band = 30): string {
  const pts: string[] = [`M340 ${y0}`];
  for (let a = y0; a < y1; a += band) {
    const b = Math.min(a + band, y1);
    const shift = Math.min(lensX(a), lensX(b)) - 352;
    pts.push(`L${n(lensX(a) - shift)} ${a}`);
    for (let y = a + 5; y <= b; y += 5) pts.push(`L${n(lensX(y) - shift)} ${y}`);
    pts.push(`L352 ${b}`);
  }
  pts.push(`L340 ${y1} Z`);
  return pts.join(' ');
}

const fresnelExit = (y: number, band = 30): number => {
  const a = 110 + Math.floor((y - 110) / band) * band;
  const b = Math.min(a + band, 410);
  return lensX(y) - (Math.min(lensX(a), lensX(b)) - 352);
};

const flame = `<g class="flame"><circle class="flame__halo" cx="${L.x}" cy="${L.y}" r="26" /><circle class="flame__core" cx="${L.x}" cy="${L.y}" r="8" /></g>`;

export function renderScrollyFigure(): string {
  // Scene 1: bare flame.
  const s1 = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const useful = Math.abs(Math.sin(a)) < 0.14 && Math.cos(a) > 0;
    const len = useful ? BEAM_END - L.x : 190;
    return ray(
      [
        [L.x, L.y],
        [L.x + Math.cos(a) * len, L.y + Math.sin(a) * len],
      ],
      useful ? 'ray ray--useful' : 'ray ray--waste',
    );
  }).join('');

  // Scene 2: parabolic reflector, focus at the flame.
  const f = 70;
  const vx = L.x - f;
  const parab = (d: number): number => vx + (d * d) / (4 * f);
  const s2mirror = `<path class="mirror" d="M${n(parab(-150))} 110 Q ${n(vx - (150 * 150) / (4 * f))} 260 ${n(parab(150))} 410" />`;
  const s2rays = [-140, -105, -70, -35, 35, 70, 105, 140]
    .map((d) =>
      ray(
        [
          [L.x, L.y],
          [parab(d), L.y + d],
          [BEAM_END, L.y + d],
        ],
        'ray ray--useful',
      ),
    )
    .join('');
  const s2leak = [-60, -35, -12, 12, 35, 60]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      return ray(
        [
          [L.x, L.y],
          [L.x + Math.cos(a) * 200, L.y + Math.sin(a) * 200],
        ],
        'ray ray--waste',
      );
    })
    .join('');

  // Scene 3: a single thick lens.
  const solid = `<path class="glass" d="M340 110 Q 520 260 340 410 Z" />`;
  const lensRays = [-140, -105, -70, -35, 0, 35, 70, 105, 140].map((d) => L.y + d);
  const s3rays = lensRays
    .map((y) =>
      ray(
        [
          [L.x, L.y],
          [340, y],
          [lensX(y), y],
          [BEAM_END, y],
        ],
        'ray ray--useful',
      ),
    )
    .join('');

  // Scene 4: Fresnel rings.
  const fres = `<path class="glass" d="${fresnelPath()}" />`;
  const ghost = `<path class="ghost" d="M340 110 Q 520 260 340 410" />`;
  const s4rays = lensRays
    .map((y) =>
      ray(
        [
          [L.x, L.y],
          [340, y],
          [fresnelExit(y), y],
          [BEAM_END, y],
        ],
        'ray ray--useful',
      ),
    )
    .join('');

  // Scene 5: add catadioptric prisms above and below.
  const prismYs = [90, 58, 26];
  const prisms = prismYs
    .flatMap((py) => {
      const my = 2 * L.y - py;
      return [
        `<path class="glass prism" d="M338 ${py + 12} L392 ${py - 14} L372 ${py + 18} Z" />`,
        `<path class="glass prism" d="M338 ${my - 12} L392 ${my + 14} L372 ${my - 18} Z" />`,
      ];
    })
    .join('');
  const s5steep = prismYs
    .flatMap((py) => {
      const my = 2 * L.y - py;
      return [
        ray(
          [
            [L.x, L.y],
            [344, py + 8],
            [376, py + 2],
            [BEAM_END, py + 2],
          ],
          'ray ray--caught',
        ),
        ray(
          [
            [L.x, L.y],
            [344, my - 8],
            [376, my - 2],
            [BEAM_END, my - 2],
          ],
          'ray ray--caught',
        ),
      ];
    })
    .join('');

  // Scene 6: top view, four bull's-eye panels turning.
  const C = { x: 300, y: 260 };
  const panels = [0, 90, 180, 270]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      const px = n(C.x + Math.cos(a) * 92);
      const py = n(C.y + Math.sin(a) * 92);
      return `<g class="panel"><circle cx="${px}" cy="${py}" r="26" /><circle cx="${px}" cy="${py}" r="16" /><circle cx="${px}" cy="${py}" r="6" /></g>`;
    })
    .join('');
  const beams = [0, 90, 180, 270]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      const p = (rr: number, s: number): string => `${n(C.x + Math.cos(a + s) * rr)},${n(C.y + Math.sin(a + s) * rr)}`;
      return `<polygon class="beam" points="${p(118, -0.2)} ${p(460, -0.07)} ${p(460, 0.07)} ${p(118, 0.2)}" />`;
    })
    .join('');

  const label = (x: number, y: number, text: string, anchor = 'start'): string =>
    `<text class="lbl" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;

  const side = `<line class="horizon" x1="0" x2="640" y1="${L.y}" y2="${L.y}" />${label(632, L.y - 10, 'to the horizon →', 'end')}${flame}`;

  return `<svg class="lens-svg" viewBox="0 0 640 520" role="img" aria-labelledby="lens-svg-title" focusable="false" preserveAspectRatio="xMidYMid meet">
  <title id="lens-svg-title">Diagrams of a lamp with no optic, a mirror, a solid lens, a Fresnel lens, reflecting prisms and a rotating lens, matching the six steps of the text</title>
  <g aria-hidden="true">
    <g class="scene" data-scene="1">${side}${s1}${label(L.x, 470, 'a bare flame: light in every direction', 'middle')}</g>
    <g class="scene" data-scene="2">${side}${s2leak}${s2rays}${s2mirror}${label(vx - 10, 440, 'parabolic mirror', 'start')}</g>
    <g class="scene" data-scene="3">${side}${s3rays}${solid}${label(430, 440, 'solid lens: thick and heavy', 'middle')}</g>
    <g class="scene" data-scene="4">${side}${ghost}${s4rays}${fres}${label(410, 440, 'rings keep only the curve', 'middle')}</g>
    <g class="scene" data-scene="5">${side}${s4rays}${s5steep}${fres}${prisms}${label(470, 506, 'prisms catch the steep rays', 'middle')}</g>
    <g class="scene scene--top" data-scene="6">
      <g class="spinner">${beams}</g>
      <circle class="lens-ring" cx="${C.x}" cy="${C.y}" r="92" />
      <g class="spinner">${panels}</g>
      <circle class="flame__core" cx="${C.x}" cy="${C.y}" r="9" />
      ${label(C.x, 506, 'seen from above: each panel throws a beam', 'middle')}
    </g>
  </g>
</svg>`;
}
