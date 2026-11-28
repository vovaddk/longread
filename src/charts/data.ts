/**
 * Data behind the three figures. Kept free of DOM code so the same module is
 * used at build time (to render static SVG into index.html) and in the browser.
 */

export interface LensOrder {
  id: string;
  label: string;
  /** Focal length in millimetres: the distance from the flame to the lens. */
  focal: number;
  use: string;
}

/** Standard Fresnel lens classes by focal length (see sources: Fresnel lens tables). */
export const LENS_ORDERS: readonly LensOrder[] = [
  { id: 'hyper', label: 'Hyperradiant', focal: 1330, use: 'A handful of major landfall lights' },
  { id: 'meso', label: 'Mesoradial', focal: 1125, use: 'Major landfall lights' },
  { id: 'o1', label: 'First order', focal: 920, use: 'Major coastal and landfall lights' },
  { id: 'o2', label: 'Second order', focal: 700, use: 'Coastal lights' },
  { id: 'o3', label: 'Third order', focal: 500, use: 'Coastal lights and large harbours' },
  { id: 'o35', label: 'Third-and-a-half', focal: 375, use: 'Harbours and sounds' },
  { id: 'o4', label: 'Fourth order', focal: 250, use: 'Harbours, rivers, bays' },
  { id: 'o5', label: 'Fifth order', focal: 182.5, use: 'Harbours and breakwaters' },
  { id: 'o6', label: 'Sixth order', focal: 150, use: 'Piers, rivers, breakwaters' },
];

/** Nautical-table coefficient for the distance to the horizon: D (NM) ≈ k·√h (m), refraction included. */
export const HORIZON_K = 2.08;

/** Distance to the horizon in nautical miles for a height in metres. */
export const horizon = (metres: number): number => HORIZON_K * Math.sqrt(Math.max(0, metres));

/** Geographic range: the light's horizon plus the observer's. */
export const geographicRange = (lightHeight: number, eyeHeight: number): number =>
  horizon(lightHeight) + horizon(eyeHeight);

export interface Observer {
  id: string;
  label: string;
  eye: number;
}

export const OBSERVERS: readonly Observer[] = [
  { id: 'dinghy', label: 'Small boat', eye: 2 },
  { id: 'deck', label: 'Fishing deck', eye: 5 },
  { id: 'bridge', label: 'Ship’s bridge', eye: 15 },
];

export const DEFAULT_OBSERVER = 'deck';
export const RANGE_HEIGHTS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
export const RANGE_MAX_HEIGHT = 100;
export const RANGE_MAX_NM = 30;

/** One cycle segment: `on` true for light, false for darkness; duration in seconds. */
export interface Segment {
  on: boolean;
  s: number;
}

export interface Character {
  id: string;
  /** Chart abbreviation as printed on charts and in light lists. */
  code: string;
  name: string;
  rule: string;
  period: number;
  cycle: Segment[];
}

const on = (s: number): Segment => ({ on: true, s });
const off = (s: number): Segment => ({ on: false, s });

/**
 * Illustrative characters. The rules follow IALA R0110 definitions; the exact
 * flash lengths are typical examples, not those of a particular lighthouse.
 */
export const CHARACTERS: readonly Character[] = [
  {
    id: 'fl',
    code: 'Fl W 5s',
    name: 'Flashing',
    rule: 'Total light is clearly shorter than total darkness; flashes repeat no faster than about 30 a minute.',
    period: 5,
    cycle: [on(0.5), off(4.5)],
  },
  {
    id: 'fl3',
    code: 'Fl(3) W 15s',
    name: 'Group flashing',
    rule: 'Groups of flashes, here three, with a longer eclipse between groups.',
    period: 15,
    cycle: [on(0.5), off(1.5), on(0.5), off(1.5), on(0.5), off(10.5)],
  },
  {
    id: 'oc',
    code: 'Oc W 6s',
    name: 'Occulting',
    rule: 'The reverse of flashing: the light is on longer than it is off, broken by short eclipses.',
    period: 6,
    cycle: [on(4.5), off(1.5)],
  },
  {
    id: 'iso',
    code: 'Iso W 4s',
    name: 'Isophase',
    rule: 'Light and darkness of exactly equal length.',
    period: 4,
    cycle: [on(2), off(2)],
  },
  {
    id: 'q',
    code: 'Q W',
    name: 'Quick',
    rule: 'Rapid flashes, usually 50 or 60 a minute: here one every second.',
    period: 1,
    cycle: [on(0.3), off(0.7)],
  },
  {
    id: 'lfl',
    code: 'LFl W 10s',
    name: 'Long flash',
    rule: 'A single flash lasting at least two seconds.',
    period: 10,
    cycle: [on(2), off(8)],
  },
];

export const RHYTHM_WINDOW = 20;

/** Repeat a character's cycle across the window, merging touching segments of the same state. */
export function expandCycle(character: Character, window = RHYTHM_WINDOW): Segment[] {
  const out: Segment[] = [];
  let t = 0;
  while (t < window - 1e-9) {
    for (const seg of character.cycle) {
      if (t >= window - 1e-9) break;
      const s = Math.min(seg.s, window - t);
      const last = out.at(-1);
      if (last && last.on === seg.on) last.s += s;
      else out.push({ on: seg.on, s });
      t += s;
    }
  }
  return out.map((seg) => ({ on: seg.on, s: round(seg.s) }));
}

export const round = (n: number, digits = 2): number => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

export const fmt = (n: number, digits = 1): string =>
  n.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
