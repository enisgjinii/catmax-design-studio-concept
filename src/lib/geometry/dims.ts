import { SITE } from "@/lib/config/constraints";
import type { DesignConfig, Surface } from "@/lib/config/types";
import { clamp } from "@/lib/units";
import { CABOODLES } from "@/lib/catalog/products";
import type { Vec3 } from "./vec";

/** Resolved dimensions used by every geometry calculation (all mm, local frame x∈[0,W], z∈[0,D]). */
export interface Dims {
  kind: DesignConfig["kind"];
  /** Extent along x. For Caboodles this is the length. */
  widthMm: number;
  /** Extent along z (house wall = 0). */
  depthMm: number;
  /** Height at the free edge / eaves. */
  heightMm: number;
  /** Height at the house wall. */
  wallHeightMm: number;
  /** Caboodle ridge rise above the eaves (0 for other kinds). */
  ridgeRiseMm: number;
}

export function resolveDims(c: DesignConfig): Dims {
  if (c.kind === "caboodle") {
    const v = CABOODLES[c.variant];
    return {
      kind: "caboodle",
      widthMm: v.lengthMm,
      depthMm: v.widthMm,
      heightMm: v.heightMm,
      wallHeightMm: v.heightMm,
      ridgeRiseMm: Math.round((v.widthMm * 0.12) / 10) * 10,
    };
  }
  return {
    kind: c.kind,
    widthMm: c.widthMm,
    depthMm: c.depthMm,
    heightMm: c.heightMm,
    wallHeightMm: c.kind === "backyard" ? Math.max(c.wallHeightMm, c.heightMm) : c.heightMm,
    ridgeRiseMm: 0,
  };
}

/** Height of the overhead structure / net roof at a given z (mm from the house wall). */
export function roofHeightAt(d: Dims, z: number): number {
  const t = clamp(z / d.depthMm, 0, 1);
  switch (d.kind) {
    case "backyard":
      return d.wallHeightMm + (d.heightMm - d.wallHeightMm) * t;
    case "caboodle":
      return d.heightMm + d.ridgeRiseMm * (1 - Math.abs(2 * t - 1));
    default:
      return d.heightMm;
  }
}

/** Lowest roof height between two z values (the limiting headroom). */
export function minRoofHeight(d: Dims, z0: number, z1: number): number {
  const pts = [z0, z1];
  return Math.min(...pts.map((z) => roofHeightAt(d, z)));
}

export interface SurfaceFrame {
  surface: Surface;
  /** Point at the bottom start of the surface. */
  origin: Vec3;
  /** Unit vector along the surface. */
  u: Vec3;
  /** Unit vector pointing INTO the enclosure. */
  n: Vec3;
  length: number;
}

export function surfaceFrames(d: Dims): Record<Surface, SurfaceFrame> {
  return {
    back: { surface: "back", origin: [0, 0, 0], u: [1, 0, 0], n: [0, 0, 1], length: d.widthMm },
    front: { surface: "front", origin: [0, 0, d.depthMm], u: [1, 0, 0], n: [0, 0, -1], length: d.widthMm },
    left: { surface: "left", origin: [0, 0, 0], u: [0, 0, 1], n: [1, 0, 0], length: d.depthMm },
    right: { surface: "right", origin: [d.widthMm, 0, 0], u: [0, 0, 1], n: [-1, 0, 0], length: d.depthMm },
  };
}

/** Roof height directly above surface position t..t2 (mm along the surface). */
export function clearAlong(d: Dims, s: Surface, t0: number, t1: number): number {
  if (s === "back") return roofHeightAt(d, 0);
  if (s === "front") return roofHeightAt(d, d.depthMm);
  return minRoofHeight(d, t0, t1);
}

export const isAttached = (k: DesignConfig["kind"]): boolean => k !== "caboodle";

export interface DoorGeometry {
  surface: Surface;
  /** Opening bounds along the surface, mm from its start. */
  u0: number;
  u1: number;
  heightMm: number;
  kind: DesignConfig["access"]["kind"];
}

export function resolveDoor(c: DesignConfig, d: Dims): DoorGeometry {
  const frames = surfaceFrames(d);
  const f = frames[c.access.surface];
  const w = SITE.doorWidthMm;
  const u0 = c.access.positionMm - w / 2;
  const u1 = c.access.positionMm + w / 2;
  const clear = clearAlong(d, f.surface, u0, u1);
  const heightMm = Math.max(0, Math.min(SITE.doorHeightMm, clear - 150));
  return { surface: f.surface, u0, u1, heightMm, kind: c.access.kind };
}
