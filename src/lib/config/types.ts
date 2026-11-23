import type { Vec3 } from "@/lib/geometry/vec";

export const SCHEMA_VERSION = 1 as const;

export type EnclosureKind = "backyard" | "patio" | "balcony" | "caboodle";
export type CaboodleVariant = "micro" | "mini" | "maxi" | "super";
/** Faces of the enclosure footprint in local space. `back` is z = 0 (the house wall for attached kinds). */
export type Surface = "back" | "front" | "left" | "right";
export type FrameFinish = "galvanised" | "black" | "white" | "sandstone";
export type NetTone = "black" | "white" | "sandstone";
export type AccessKind = "zip" | "door";

export type AccessoryTypeId =
  | "enclosure-catwalk"
  | "caboodle-catwalk"
  | "steps"
  | "ramp"
  | "spiral-post"
  | "pethouse"
  | "net-guard"
  | "zip"
  | "tunnel"
  | "shade-cover";

export interface AccessoryInstance {
  /** Deterministic: `${type}-${n}`. */
  id: string;
  type: AccessoryTypeId;
  /** Semantic slot id, e.g. `run:back:high:0`. null = currently has no valid position. */
  slotId: string | null;
  /**
   * Type-specific size option (mm unless stated):
   * catwalk → length, steps → step count, ramp → length,
   * spiral-post → post height, pethouse → tier count, others → 0.
   */
  option: number;
}

export interface SiteConfig {
  /** Attached kinds: distance of the enclosure's left edge from the house wall's left end. Caboodle: centre x. */
  positionMm: number;
  /** Caboodle only: distance from house wall to footprint centre. */
  distanceMm: number;
  /** Caboodle only: rotation about the vertical axis, degrees. */
  rotationDeg: number;
}

export interface AccessConfig {
  kind: AccessKind;
  surface: Surface;
  /** Centre of the opening measured along the surface from its start. */
  positionMm: number;
  /** Cat flap through the house wall (attached kinds only). */
  catFlap: boolean;
}

export interface DesignConfig {
  v: typeof SCHEMA_VERSION;
  name: string;
  kind: EnclosureKind;
  widthMm: number;
  depthMm: number;
  /** Height at the free (outer) edge. */
  heightMm: number;
  /** Height at the house wall (the gutter line). Only independent for `backyard`. */
  wallHeightMm: number;
  variant: CaboodleVariant;
  site: SiteConfig;
  finish: { frame: FrameFinish; net: NetTone };
  access: AccessConfig;
  accessories: AccessoryInstance[];
}

export type Severity = "error" | "warning" | "info";
export interface Issue {
  code: string;
  severity: Severity;
  message: string;
  /** Optional accessory instance the issue refers to. */
  accessoryId?: string;
}

export type { Vec3 };
