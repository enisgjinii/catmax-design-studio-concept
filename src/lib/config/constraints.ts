import type { CaboodleVariant, EnclosureKind } from "./types";

/**
 * DEMO CONSTRAINTS — indicative ranges used only to keep the demonstration sensible.
 * They are NOT CATMAX engineering limits. Replace this file's values with confirmed
 * limits once CATMAX supplies them; nothing else in the codebase hard-codes a range.
 */
export interface Range {
  min: number;
  max: number;
  step: number;
}

export interface KindConstraints {
  width: Range;
  depth: Range;
  /** Height at the free edge (or underside of overhead structure). */
  height: Range;
  /** Gutter / wall attachment height — independent only where `independentWallHeight`. */
  wallHeight: Range;
  independentWallHeight: boolean;
}

export const DEMO_CONSTRAINTS: Record<Exclude<EnclosureKind, "caboodle">, KindConstraints> = {
  backyard: {
    width: { min: 2000, max: 10000, step: 100 },
    depth: { min: 1500, max: 6000, step: 100 },
    height: { min: 1800, max: 3200, step: 100 },
    wallHeight: { min: 2400, max: 4000, step: 100 },
    independentWallHeight: true,
  },
  patio: {
    width: { min: 2000, max: 9000, step: 100 },
    depth: { min: 1500, max: 5000, step: 100 },
    height: { min: 2200, max: 3200, step: 100 },
    wallHeight: { min: 2200, max: 3200, step: 100 },
    independentWallHeight: false,
  },
  balcony: {
    width: { min: 1200, max: 6000, step: 100 },
    depth: { min: 1000, max: 3500, step: 100 },
    height: { min: 2000, max: 3000, step: 100 },
    wallHeight: { min: 2000, max: 3000, step: 100 },
    independentWallHeight: false,
  },
};

/** Caboodle footprints are fixed per variant, as published on catmax.com.au (see catalog/products.ts). */
export const CABOODLE_VARIANT_ORDER: CaboodleVariant[] = ["micro", "mini", "maxi", "super"];

/** Site (demo environment) assumptions. Illustrative, not survey data. */
export const SITE = {
  /** Length of the house facade in the demo environment. */
  houseWidthMm: 14000,
  /** Distance from the house wall to the rear boundary fence. */
  yardDepthMm: 9000,
  /** Keep-clear margin between an enclosure and the boundary fence. */
  fenceMarginMm: 300,
  /** Maximum backyard roof slope (rise ÷ run) before it is flagged. */
  maxRoofSlope: 1.0,
  /** Maximum free span between posts before an intermediate post is added. */
  maxPostSpacingMm: 2400,
  /** Max tunnel length between Caboodle and house — illustrative demo limit. */
  maxTunnelMm: 6000,
  /** Standard CATMAX zip length is 3.0 m (catmax.com.au/product/catmax-zips). */
  standardZipMm: 3000,
  doorWidthMm: 1000,
  doorHeightMm: 2000,
  /** Balcony balustrade height (illustrative). */
  balustradeMm: 1000,
  /** Stretched mesh size used for the net shader (illustrative, not a CLEARNET spec). */
  netMeshMm: 50,
} as const;
