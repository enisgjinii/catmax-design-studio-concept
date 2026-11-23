import { SITE } from "@/lib/config/constraints";
import type { DesignConfig, Surface } from "@/lib/config/types";
import { degToRad } from "@/lib/units";
import {
  type Dims,
  type DoorGeometry,
  type SurfaceFrame,
  clearAlong,
  isAttached,
  resolveDims,
  resolveDoor,
  roofHeightAt,
  surfaceFrames,
} from "./dims";
import { type SlotDef, buildSlots } from "./slots";
import { type Vec2, type Vec3, add, scale } from "./vec";

export type MemberRole = "post" | "rail" | "rafter" | "cable" | "foot" | "door" | "zip" | "bracket" | "env";
export interface Member {
  id: string;
  shape: "round" | "square";
  a: Vec3;
  b: Vec3;
  /** Diameter (round) or side length (square), mm. */
  size: number;
  role: MemberRole;
}

export interface Hole {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface NetPanel {
  id: string;
  /** Four corners; a triangle repeats its last corner. */
  corners: [Vec3, Vec3, Vec3, Vec3];
  /** In-plane millimetre coordinates for each corner, so mesh size is physically constant. */
  uvMm: [Vec2, Vec2, Vec2, Vec2];
  holes: Hole[];
  role: "wall" | "roof" | "gable";
  surface?: Surface;
}

export interface DimensionLine {
  id: string;
  label: string;
  a: Vec3;
  b: Vec3;
  /** Offset applied to the label / line so it sits clear of the structure. */
  offset: Vec3;
}

export interface NetGuardSegment {
  surface: Surface;
  u0: number;
  u1: number;
}

export interface WorldTransform {
  /** World position (mm) of the local origin AFTER rotation about the pivot. */
  centre: [number, number];
  /** Radians about +Y. */
  rotationY: number;
  /** Local point that sits at `centre` (the pivot). */
  pivotLocal: [number, number];
}

export interface TunnelInfo {
  surface: Surface;
  /** Local anchor on the Caboodle face. */
  anchor: Vec3;
  /** World-space target on the house wall. */
  targetWorld: Vec3;
  /** World-space anchor. */
  anchorWorld: Vec3;
  lengthMm: number;
}

export interface EnclosureModel {
  dims: Dims;
  frames: Record<Surface, SurfaceFrame>;
  members: Member[];
  nets: NetPanel[];
  door: DoorGeometry;
  slots: SlotDef[];
  dimensionLines: DimensionLine[];
  netGuard: NetGuardSegment[];
  world: WorldTransform;
  tunnel: TunnelInfo | null;
  /** Number of posts on the front line (for tests/summary). */
  postCount: number;
  catFlap: Vec3 | null;
  /** Local-space bounds. */
  bounds: { min: Vec3; max: Vec3 };
}

const TUBE = 48;
const RAIL = 40;
const RAFTER = 32;
const CABLE = 10;

const mem = (
  id: string,
  role: MemberRole,
  a: Vec3,
  b: Vec3,
  size: number,
  shape: Member["shape"] = "round",
): Member => ({ id, role, a, b, size, shape });

/** Evenly split `length` into segments no longer than `maxSpacing`; returns n+1 positions. */
export function evenPositions(length: number, maxSpacing: number): number[] {
  const n = Math.max(1, Math.ceil(length / maxSpacing));
  return Array.from({ length: n + 1 }, (_, i) => Math.round((length * i) / n));
}

export function worldTransform(c: DesignConfig, d: Dims): WorldTransform {
  if (c.kind === "caboodle") {
    return {
      centre: [c.site.positionMm - SITE.houseWidthMm / 2, c.site.distanceMm],
      rotationY: degToRad(c.site.rotationDeg),
      pivotLocal: [d.widthMm / 2, d.depthMm / 2],
    };
  }
  return {
    centre: [c.site.positionMm - SITE.houseWidthMm / 2, 0],
    rotationY: 0,
    pivotLocal: [0, 0],
  };
}

/** Local → world (mm). Rotation is about +Y with Three.js handedness. */
export function localToWorld(w: WorldTransform, p: Vec3): Vec3 {
  const lx = p[0] - w.pivotLocal[0];
  const lz = p[2] - w.pivotLocal[1];
  const cos = Math.cos(w.rotationY);
  const sin = Math.sin(w.rotationY);
  return [w.centre[0] + lx * cos + lz * sin, p[1], w.centre[1] - lx * sin + lz * cos];
}

export function buildModel(c: DesignConfig): EnclosureModel {
  const d = resolveDims(c);
  const frames = surfaceFrames(d);
  const door = resolveDoor(c, d);
  const world = worldTransform(c, d);
  const W = d.widthMm;
  const D = d.depthMm;
  const H = d.heightMm;
  const Hw = d.wallHeightMm;
  const members: Member[] = [];
  const nets: NetPanel[] = [];

  const hv = (h: number) => Math.max(0, h);
  const topAtZ = (z: number) => roofHeightAt(d, z);

  /* ---------- structural members ---------- */
  const xs = evenPositions(W, caboodleOrAttachedSpacing(d));
  const zs = evenPositions(D, SITE.maxPostSpacingMm);
  const attached = isAttached(c.kind);

  const addPost = (id: string, x: number, z: number) => {
    members.push(mem(id, "post", [x, 0, z], [x, hv(topAtZ(z)), z], TUBE));
    members.push(mem(`${id}-foot`, "foot", [x, 0, z], [x, 14, z], 130, "square"));
  };

  // Front posts (z = D). Always present.
  xs.forEach((x, i) => addPost(`post-front-${i}`, x, D));

  if (attached) {
    // Side posts incl. wall-end posts at z = 0 .. D-1 (D already placed as front corners).
    zs.forEach((z, j) => {
      if (z === D) return;
      addPost(`post-left-${j}`, 0, z);
      addPost(`post-right-${j}`, W, z);
    });
    // Wall plate along the house wall at the gutter / overhead line.
    members.push(mem("rail-wall", "rail", [0, Hw, 0], [W, Hw, 0], RAIL, "square"));
    xs.forEach((x, i) => members.push(mem(`bracket-wall-${i}`, "bracket", [x, Hw - 60, 0], [x, Hw + 60, 0], 90, "square")));
    // Perimeter top rails.
    members.push(mem("rail-front-top", "rail", [0, H, D], [W, H, D], RAIL));
    members.push(mem("rail-left-top", "rail", [0, Hw, 0], [0, H, D], RAIL));
    members.push(mem("rail-right-top", "rail", [W, Hw, 0], [W, H, D], RAIL));
    // Roof rafters for the netted backyard roof.
    if (c.kind === "backyard") {
      const rafterXs = evenPositions(W, 1400);
      rafterXs.slice(1, -1).forEach((x, i) =>
        members.push(mem(`rafter-${i}`, "rafter", [x, Hw, 0], [x, H, D], RAFTER, "square")),
      );
    }
    // Mid-height tension line (schematic).
    const mid = Math.round((H * 0.45) / 10) * 10;
    members.push(mem("cable-front-mid", "cable", [0, mid, D], [W, mid, D], CABLE));
    members.push(mem("cable-left-mid", "cable", [0, mid, 0], [0, mid, D], CABLE));
    members.push(mem("cable-right-mid", "cable", [W, mid, 0], [W, mid, D], CABLE));
  } else {
    // Freestanding frame: corner + intermediate posts on all four faces.
    xs.forEach((x, i) => addPost(`post-back-${i}`, x, 0));
    zs.slice(1, -1).forEach((z, j) => {
      addPost(`post-left-${j}`, 0, z);
      addPost(`post-right-${j}`, W, z);
    });
    // Eave rails, ridge, base stabilisers, gable trusses.
    members.push(mem("rail-eave-back", "rail", [0, H, 0], [W, H, 0], RAIL));
    members.push(mem("rail-eave-front", "rail", [0, H, D], [W, H, D], RAIL));
    members.push(mem("rail-end-left", "rail", [0, H, 0], [0, H, D], RAIL));
    members.push(mem("rail-end-right", "rail", [W, H, 0], [W, H, D], RAIL));
    const ridgeY = H + d.ridgeRiseMm;
    members.push(mem("rail-ridge", "rail", [0, ridgeY, D / 2], [W, ridgeY, D / 2], RAIL));
    xs.forEach((x, i) => {
      members.push(mem(`truss-a-${i}`, "rafter", [x, H, 0], [x, ridgeY, D / 2], RAFTER, "square"));
      members.push(mem(`truss-b-${i}`, "rafter", [x, ridgeY, D / 2], [x, H, D], RAFTER, "square"));
    });
    const base = 90;
    members.push(mem("base-back", "rail", [0, base, 0], [W, base, 0], RAIL, "square"));
    members.push(mem("base-front", "rail", [0, base, D], [W, base, D], RAIL, "square"));
    members.push(mem("base-left", "rail", [0, base, 0], [0, base, D], RAIL, "square"));
    members.push(mem("base-right", "rail", [W, base, 0], [W, base, D], RAIL, "square"));
    const mid = Math.round((H * 0.5) / 10) * 10;
    members.push(mem("cable-back-mid", "cable", [0, mid, 0], [W, mid, 0], CABLE));
    members.push(mem("cable-front-mid", "cable", [0, mid, D], [W, mid, D], CABLE));
    members.push(mem("cable-left-mid", "cable", [0, mid, 0], [0, mid, D], CABLE));
    members.push(mem("cable-right-mid", "cable", [W, mid, 0], [W, mid, D], CABLE));
  }

  /* ---------- host structure (not CATMAX product): veranda beams / balcony balustrade ---------- */
  if (c.kind === "patio") {
    const beamXs = evenPositions(W, 1200);
    const eaveY = H + 360;
    beamXs.forEach((x, i) => members.push(mem(`veranda-beam-${i}`, "env", [x, eaveY, 0], [x, H + 20, D + 450], 90, "square")));
    members.push(mem("veranda-fascia", "env", [-300, H + 20, D + 450], [W + 300, H + 20, D + 450], 120, "square"));
  }
  if (c.kind === "balcony") {
    const bal = SITE.balustradeMm;
    const inset = 90;
    const run = (id: string, a: Vec3, b: Vec3) => {
      members.push(mem(`${id}-top`, "env", [a[0], bal, a[2]], [b[0], bal, b[2]], 50, "square"));
      members.push(mem(`${id}-bottom`, "env", [a[0], 120, a[2]], [b[0], 120, b[2]], 40, "square"));
    };
    run("balustrade-front", [inset, 0, D - inset], [W - inset, 0, D - inset]);
    run("balustrade-left", [inset, 0, 0], [inset, 0, D - inset]);
    run("balustrade-right", [W - inset, 0, 0], [W - inset, 0, D - inset]);
  }

  /* ---------- net panels ---------- */
  const wallHole = (s: Surface): Hole[] =>
    door.surface === s && door.heightMm > 0
      ? [{ u0: door.u0, v0: 0, u1: door.u1, v1: door.heightMm }]
      : [];

  const quad = (
    id: string,
    surface: Surface,
    corners: [Vec3, Vec3, Vec3, Vec3],
    uAxis: 0 | 2,
  ): NetPanel => {
    // u runs along the surface, v up the Y axis. Everything is measured from corner 0.
    const o = corners[0];
    const uvMm = corners.map((p) => [Math.abs(p[uAxis] - o[uAxis]), p[1] - o[1]]) as unknown as NetPanel["uvMm"];
    return { id, corners, uvMm, holes: wallHole(surface), role: "wall", surface };
  };

  nets.push(
    quad("net-front", "front", [[0, 0, D], [W, 0, D], [W, H, D], [0, H, D]], 0),
    quad("net-left", "left", [[0, 0, 0], [0, 0, D], [0, H, D], [0, Hw, 0]], 2),
    quad("net-right", "right", [[W, 0, 0], [W, 0, D], [W, H, D], [W, Hw, 0]], 2),
  );

  if (c.kind === "backyard") {
    nets.push({
      id: "net-roof",
      role: "roof",
      corners: [[0, Hw, 0], [W, Hw, 0], [W, H, D], [0, H, D]],
      uvMm: [[0, 0], [W, 0], [W, Math.hypot(D, Hw - H)], [0, Math.hypot(D, Hw - H)]],
      holes: [],
    });
  }

  if (c.kind === "caboodle") {
    const ridgeY = H + d.ridgeRiseMm;
    nets.push(quad("net-back", "back", [[0, 0, 0], [W, 0, 0], [W, H, 0], [0, H, 0]], 0));
    const slope = Math.hypot(D / 2, d.ridgeRiseMm);
    nets.push(
      {
        id: "net-roof-a",
        role: "roof",
        corners: [[0, H, 0], [W, H, 0], [W, ridgeY, D / 2], [0, ridgeY, D / 2]],
        uvMm: [[0, 0], [W, 0], [W, slope], [0, slope]],
        holes: [],
      },
      {
        id: "net-roof-b",
        role: "roof",
        corners: [[0, H, D], [W, H, D], [W, ridgeY, D / 2], [0, ridgeY, D / 2]],
        uvMm: [[0, 0], [W, 0], [W, slope], [0, slope]],
        holes: [],
      },
      {
        id: "net-gable-left",
        role: "gable",
        corners: [[0, H, 0], [0, H, D], [0, ridgeY, D / 2], [0, ridgeY, D / 2]],
        uvMm: [[0, 0], [D, 0], [D / 2, d.ridgeRiseMm], [D / 2, d.ridgeRiseMm]],
        holes: [],
      },
      {
        id: "net-gable-right",
        role: "gable",
        corners: [[W, H, 0], [W, H, D], [W, ridgeY, D / 2], [W, ridgeY, D / 2]],
        uvMm: [[0, 0], [D, 0], [D / 2, d.ridgeRiseMm], [D / 2, d.ridgeRiseMm]],
        holes: [],
      },
    );
  }

  /* ---------- door / zip detail ---------- */
  if (door.heightMm > 0) {
    const f = frames[door.surface];
    const at = (u: number, y: number): Vec3 => add(add(f.origin, scale(f.u, u)), [0, y, 0]);
    // Offset detail a hair toward the exterior to avoid coplanar fighting.
    const out = scale(f.n, -14);
    const p = (u: number, y: number): Vec3 => add(at(u, y), out);
    if (door.kind === "door") {
      members.push(
        mem("door-jamb-a", "door", p(door.u0, 0), p(door.u0, door.heightMm), 42, "square"),
        mem("door-jamb-b", "door", p(door.u1, 0), p(door.u1, door.heightMm), 42, "square"),
        mem("door-head", "door", p(door.u0, door.heightMm), p(door.u1, door.heightMm), 42, "square"),
        mem("door-handle", "door", p(door.u1 - 140, 950), p(door.u1 - 140, 1100), 24, "round"),
      );
    } else {
      members.push(
        mem("zip-a", "zip", p(door.u0, 0), p(door.u0, door.heightMm), 14),
        mem("zip-b", "zip", p(door.u1, 0), p(door.u1, door.heightMm), 14),
        mem("zip-head", "zip", p(door.u0, door.heightMm), p(door.u1, door.heightMm), 14),
      );
    }
  }

  /* ---------- cat flap ---------- */
  const catFlap: Vec3 | null = attached && c.access.catFlap ? [Math.round(W / 2), 330, 0] : null;

  /* ---------- net guard (lowest 700 mm, skipping the access opening) ---------- */
  const guardSurfaces: Surface[] = attached ? ["front", "left", "right"] : ["front", "left", "right", "back"];
  const netGuard: NetGuardSegment[] = [];
  for (const s of guardSurfaces) {
    const len = frames[s].length;
    if (door.surface === s && door.heightMm > 0) {
      const a0 = Math.max(0, door.u0);
      const a1 = Math.min(len, door.u1);
      if (a0 > 0) netGuard.push({ surface: s, u0: 0, u1: a0 });
      if (a1 < len) netGuard.push({ surface: s, u0: a1, u1: len });
    } else {
      netGuard.push({ surface: s, u0: 0, u1: len });
    }
  }

  /* ---------- tunnel (Caboodle ↔ house) ---------- */
  const tunnel = c.kind === "caboodle" ? buildTunnel(c, d, frames, world) : null;

  /* ---------- slots ---------- */
  const partial = { dims: d, frames, door, tunnel };
  const slots = buildSlots(partial);

  /* ---------- dimension lines ---------- */
  const dimensionLines: DimensionLine[] = [];
  const topY = Math.max(H, Hw) + (c.kind === "caboodle" ? d.ridgeRiseMm : 0);
  dimensionLines.push({
    id: "dim-width",
    label: `${(W / 1000).toFixed(2)} m`,
    a: [0, 0, D],
    b: [W, 0, D],
    offset: [0, 0, 420],
  });
  dimensionLines.push({
    id: "dim-depth",
    label: `${(D / 1000).toFixed(2)} m`,
    a: [W, 0, 0],
    b: [W, 0, D],
    offset: [420, 0, 0],
  });
  dimensionLines.push({
    id: "dim-height",
    label: c.kind === "backyard" ? `${(H / 1000).toFixed(2)} m outer` : `${(H / 1000).toFixed(2)} m`,
    a: [W, 0, D],
    b: [W, H, D],
    offset: [420, 0, 420],
  });
  if (c.kind === "backyard") {
    dimensionLines.push({
      id: "dim-gutter",
      label: `${(Hw / 1000).toFixed(2)} m gutter`,
      a: [W, 0, 0],
      b: [W, Hw, 0],
      offset: [420, 0, -120],
    });
  }

  const bounds = {
    min: [0, 0, 0] as Vec3,
    max: [W, topY, D] as Vec3,
  };

  return {
    dims: d,
    frames,
    members,
    nets,
    door,
    slots,
    dimensionLines,
    netGuard,
    world,
    tunnel,
    postCount: xs.length,
    catFlap,
    bounds,
  };
}

function caboodleOrAttachedSpacing(d: Dims): number {
  return d.kind === "caboodle" ? 2000 : SITE.maxPostSpacingMm;
}

/** Which Caboodle face points most directly at the house, and how far the tunnel must run. */
function buildTunnel(
  c: DesignConfig,
  d: Dims,
  frames: Record<Surface, SurfaceFrame>,
  world: WorldTransform,
): TunnelInfo {
  const toHouse: Vec2 = [0, -1];
  let best: Surface = "back";
  let bestDot = -Infinity;
  (Object.keys(frames) as Surface[]).forEach((s) => {
    const out: Vec3 = scale(frames[s].n, -1); // outward
    const wx = out[0] * Math.cos(world.rotationY) + out[2] * Math.sin(world.rotationY);
    const wz = -out[0] * Math.sin(world.rotationY) + out[2] * Math.cos(world.rotationY);
    const dp = wx * toHouse[0] + wz * toHouse[1];
    if (dp > bestDot + 1e-6) {
      bestDot = dp;
      best = s;
    }
  });
  const f = frames[best];
  const height = Math.min(600, d.heightMm * 0.5);
  const anchor: Vec3 = add(add(f.origin, scale(f.u, f.length / 2)), [0, height, 0]);
  const anchorWorld = localToWorld(world, anchor);
  const targetWorld: Vec3 = [anchorWorld[0], 450, 0];
  // Straight-line length plus a small allowance for the lead-out curve.
  const lengthMm = Math.round(Math.hypot(targetWorld[0] - anchorWorld[0], targetWorld[2] - anchorWorld[2], targetWorld[1] - anchorWorld[1]) + 400);
  void c;
  return { surface: best, anchor, anchorWorld, targetWorld, lengthMm };
}

export { clearAlong };
