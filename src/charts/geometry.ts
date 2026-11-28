import { RANGE_MAX_HEIGHT, RANGE_MAX_NM, RHYTHM_WINDOW } from './data.ts';

/**
 * Plot geometry, shared by the build-time renderer and the runtime scripts.
 * Every chart is drawn twice, wide and narrow: SVG text scales with the
 * viewBox, so one drawing cannot keep labels legible from 320px to 1440px.
 * CSS container queries show the variant that fits.
 */
export type Variant = 'wide' | 'narrow';
export const VARIANTS: readonly Variant[] = ['wide', 'narrow'];

export interface RangeGeom {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const RANGE_GEOM: Record<Variant, RangeGeom> = {
  wide: { width: 640, height: 392, left: 52, right: 128, top: 28, bottom: 48 },
  narrow: { width: 360, height: 312, left: 36, right: 14, top: 26, bottom: 40 },
};

export const rangeX = (h: number, v: Variant = 'wide'): number => {
  const g = RANGE_GEOM[v];
  return g.left + (h / RANGE_MAX_HEIGHT) * (g.width - g.left - g.right);
};

export const rangeY = (nm: number, v: Variant = 'wide'): number => {
  const g = RANGE_GEOM[v];
  return g.top + (1 - nm / RANGE_MAX_NM) * (g.height - g.top - g.bottom);
};

export const ORDERS_GEOM: Record<
  Variant,
  { width: number; rowH: number; top: number; labelW: number; barX: number; barW: number; ticks: number[] }
> = {
  wide: { width: 640, rowH: 34, top: 12, labelW: 132, barX: 140, barW: 400, ticks: [0, 250, 500, 750, 1000, 1250] },
  narrow: { width: 360, rowH: 30, top: 10, labelW: 50, barX: 58, barW: 230, ticks: [0, 500, 1000] },
};
export const ORDERS_MAX_MM = 1400;

export const RHYTHM_GEOM: Record<
  Variant,
  { width: number; height: number; left: number; right: number; barY: number; barH: number }
> = {
  wide: { width: 640, height: 120, left: 112, right: 16, barY: 34, barH: 40 },
  narrow: { width: 360, height: 84, left: 10, right: 14, barY: 8, barH: 36 },
};

export const rhythmPxPerS = (v: Variant): number => {
  const g = RHYTHM_GEOM[v];
  return (g.width - g.left - g.right) / RHYTHM_WINDOW;
};
