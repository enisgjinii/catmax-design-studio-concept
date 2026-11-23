/**
 * Units: every dimension in the domain model is an integer number of MILLIMETRES.
 * Conversion to metres happens only at the rendering boundary (SCENE_SCALE) and in
 * display helpers below, so there is exactly one place where units change.
 */
export const MM_PER_M = 1000;
/** Three.js scene units are metres. */
export const SCENE_SCALE = 1 / MM_PER_M;

export const mmToM = (mm: number): number => mm / MM_PER_M;
export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));
export const roundTo = (v: number, step: number): number => Math.round(v / step) * step;

/** "4.20 m" – the one consistent display format for lengths. */
export function formatMm(mm: number): string {
  return `${(mm / MM_PER_M).toFixed(2)} m`;
}

/** "4,200 mm" – used where precision matters (tables, PDF). */
export function formatMmExact(mm: number): string {
  return `${Math.round(mm).toLocaleString("en-AU")} mm`;
}

export function formatAud(amount: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export const degToRad = (d: number): number => (d * Math.PI) / 180;
