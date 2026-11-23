import { ACCESSORY_BY_ID, type AccessoryDef } from "@/lib/catalog/accessories";
import { SITE } from "@/lib/config/constraints";
import type { AccessoryInstance, AccessoryTypeId, Issue } from "@/lib/config/types";
import { clearAlong, isAttached, minRoofHeight } from "./dims";
import type { EnclosureModel } from "./model";
import type { SlotDef } from "./slots";
import { type Vec3, add, scale } from "./vec";

export interface Box {
  min: Vec3;
  max: Vec3;
}

export type RenderSpec =
  | { kind: "catwalk"; from: Vec3; dir: Vec3; n: Vec3; lengthMm: number }
  | { kind: "steps"; base: Vec3; dir: Vec3; n: Vec3; count: number }
  | { kind: "ramp"; base: Vec3; dir: Vec3; n: Vec3; lengthMm: number }
  | { kind: "spiral"; centre: Vec3; heightMm: number }
  | { kind: "pethouse"; centre: Vec3; tiers: number }
  | { kind: "zip"; origin: Vec3; dir: Vec3; n: Vec3; widthMm: number; heightMm: number }
  | { kind: "tunnel" }
  | { kind: "shade" }
  | { kind: "netguard" };

export interface Placement {
  box: Box | null;
  render: RenderSpec;
  /** Intrinsic problems at this slot (bay too short, no headroom, outside footprint). */
  problems: Issue[];
}

export const CATWALK_WIDTH = 300;
export const STEP_RISE = 300;
export const RAMP_ANGLE_DEG = 30;
export const PETHOUSE_TIER_MM = 400;
export const SPIRAL_RADIUS = 400;
export const PETHOUSE_BASE = 600;
const HEADROOM = 350;
const m = (n: number) => `${(n / 1000).toFixed(1)} m`;

export const TYPE_SLOT_KIND: Record<AccessoryTypeId, AccessoryDef["slotKind"]> = Object.fromEntries(
  Object.values(ACCESSORY_BY_ID).map((a) => [a.id, a.slotKind]),
) as Record<AccessoryTypeId, AccessoryDef["slotKind"]>;

export function slotsFor(model: EnclosureModel, type: AccessoryTypeId): SlotDef[] {
  const kind = TYPE_SLOT_KIND[type];
  return model.slots.filter((s) => s.kind === kind);
}

const boxOf = (pts: Vec3[], pad: Vec3 = [0, 0, 0]): Box => ({
  min: [Math.min(...pts.map((p) => p[0])) - pad[0], Math.min(...pts.map((p) => p[1])) - pad[1], Math.min(...pts.map((p) => p[2])) - pad[2]],
  max: [Math.max(...pts.map((p) => p[0])) + pad[0], Math.max(...pts.map((p) => p[1])) + pad[1], Math.max(...pts.map((p) => p[2])) + pad[2]],
});

/** Compute the physical footprint and render spec of an accessory placed in a slot. */
export function placementFor(
  model: EnclosureModel,
  inst: Pick<AccessoryInstance, "type" | "option">,
  slot: SlotDef,
): Placement {
  const d = model.dims;
  const problems: Issue[] = [];
  const def = ACCESSORY_BY_ID[inst.type];
  const name = def.name;
  const f = slot.surface ? model.frames[slot.surface] : null;

  const headroomProblem = (topY: number, zA: number, zB: number, need = 0) => {
    const clear = minRoofHeight(d, zA, zB);
    if (topY + need > clear) {
      problems.push({
        code: "ACC_HEADROOM",
        severity: "error",
        message: `${name} is ${m(topY)} tall here but the roof is only ${m(clear)} high.`,
      });
    }
  };

  switch (inst.type) {
    case "enclosure-catwalk":
    case "caboodle-catwalk": {
      if (!f) break;
      const L = inst.option;
      if (L > slot.maxLengthMm) {
        problems.push({
          code: "ACC_BAY",
          severity: "error",
          message: `${name} (${m(L)}) is longer than the ${m(slot.maxLengthMm)} of clear run on this wall.`,
        });
      }
      const usable = slot.maxLengthMm;
      const gap = isAttached(d.kind) ? 50 : 0;
      const startU =
        slot.anchor === "z" ? slot.startMm + usable - L - gap : slot.anchor === "m" ? slot.startMm + (usable - L) / 2 : slot.startMm + gap;
      const from = add(add(f.origin, scale(f.u, startU)), [0, slot.levelMm, 0]);
      const to = add(from, scale(f.u, L));
      const box = boxOf([from, add(to, scale(f.n, CATWALK_WIDTH))]);
      const b: Box = { min: [box.min[0], slot.levelMm - 60, box.min[2]], max: [box.max[0], slot.levelMm + HEADROOM, box.max[2]] };
      if (slot.levelMm + HEADROOM > clearAlong(d, f.surface, startU, startU + L)) {
        problems.push({ code: "ACC_HEADROOM", severity: "error", message: `Not enough headroom above the ${name.toLowerCase()} in this position.` });
      }
      return { box: b, render: { kind: "catwalk", from, dir: f.u, n: f.n, lengthMm: L }, problems };
    }
    case "steps": {
      if (!f) break;
      const k = inst.option;
      const topY = STEP_RISE * k + 60;
      const base = add(f.origin, scale(f.u, slot.startMm));
      const end = add(base, scale(f.u, 850));
      const bb = boxOf([base, add(end, scale(f.n, 300))]);
      const zr: [number, number] = f.surface === "left" || f.surface === "right" ? [base[2], end[2]] : [base[2], base[2]];
      headroomProblem(topY, zr[0], zr[1]);
      if (850 > f.length - slot.startMm) problems.push({ code: "ACC_BAY", severity: "error", message: "Not enough wall for the steps here." });
      return { box: { min: [bb.min[0], 0, bb.min[2]], max: [bb.max[0], topY, bb.max[2]] }, render: { kind: "steps", base, dir: f.u, n: f.n, count: k }, problems };
    }
    case "ramp": {
      if (!f) break;
      const L = inst.option;
      const run = L * Math.cos((RAMP_ANGLE_DEG * Math.PI) / 180);
      const rise = L * Math.sin((RAMP_ANGLE_DEG * Math.PI) / 180);
      const base = add(f.origin, scale(f.u, slot.startMm));
      const end = add(base, scale(f.u, run));
      const bb = boxOf([base, add(end, scale(f.n, 300))]);
      if (run > f.length - slot.startMm) {
        problems.push({ code: "ACC_BAY", severity: "error", message: `A ${m(L)} ramp needs ${m(run)} of clear wall from here.` });
      }
      const zr: [number, number] = f.surface === "left" || f.surface === "right" ? [base[2], end[2]] : [base[2], base[2]];
      headroomProblem(rise + 60, zr[0], zr[1]);
      return { box: { min: [bb.min[0], 0, bb.min[2]], max: [bb.max[0], rise + 60, bb.max[2]] }, render: { kind: "ramp", base, dir: f.u, n: f.n, lengthMm: L }, problems };
    }
    case "spiral-post": {
      const c = slot.position;
      headroomProblem(inst.option, c[2] - SPIRAL_RADIUS, c[2] + SPIRAL_RADIUS, 100);
      const box: Box = { min: [c[0] - SPIRAL_RADIUS, 0, c[2] - SPIRAL_RADIUS], max: [c[0] + SPIRAL_RADIUS, inst.option, c[2] + SPIRAL_RADIUS] };
      return { box, render: { kind: "spiral", centre: c, heightMm: inst.option }, problems };
    }
    case "pethouse": {
      const c = slot.position;
      const h = inst.option * PETHOUSE_TIER_MM + 100;
      const half = PETHOUSE_BASE / 2;
      headroomProblem(h, c[2] - half, c[2] + half, 100);
      const box: Box = { min: [c[0] - half, 0, c[2] - half], max: [c[0] + half, h, c[2] + half] };
      return { box, render: { kind: "pethouse", centre: c, tiers: inst.option }, problems };
    }
    case "zip": {
      if (!f) break;
      const w = SITE.doorWidthMm;
      const u0 = slot.startMm - w / 2;
      const u1 = slot.startMm + w / 2;
      const h = Math.max(600, Math.min(SITE.doorHeightMm, clearAlong(d, f.surface, u0, u1) - 150));
      const a = add(f.origin, scale(f.u, u0));
      const b = add(f.origin, scale(f.u, u1));
      const bb = boxOf([a, add(b, scale(f.n, 60))]);
      return { box: { min: [bb.min[0], 0, bb.min[2]], max: [bb.max[0], h, bb.max[2]] }, render: { kind: "zip", origin: a, dir: f.u, n: f.n, widthMm: w, heightMm: h }, problems };
    }
    case "tunnel": {
      if (model.tunnel && model.tunnel.lengthMm > SITE.maxTunnelMm) {
        problems.push({
          code: "TUNNEL_LENGTH",
          severity: "error",
          message: `The tunnel would need to be about ${m(model.tunnel.lengthMm)} long; this demo allows up to ${m(SITE.maxTunnelMm)}. Move the Caboodle closer to the house.`,
        });
      }
      return { box: null, render: { kind: "tunnel" }, problems };
    }
    case "shade-cover":
      return { box: null, render: { kind: "shade" }, problems };
    case "net-guard":
      return { box: null, render: { kind: "netguard" }, problems };
  }
  return { box: null, render: { kind: "netguard" }, problems };
}

/** The door opening plus the clear space an owner needs inside it. */
export function doorZone(model: EnclosureModel): Box | null {
  const { door } = model;
  if (door.heightMm <= 0) return null;
  const f = model.frames[door.surface];
  const a = add(f.origin, scale(f.u, door.u0 - 150));
  const b = add(add(f.origin, scale(f.u, door.u1 + 150)), scale(f.n, 650));
  const bb = boxOf([a, b]);
  return { min: [bb.min[0], 0, bb.min[2]], max: [bb.max[0], door.heightMm + 100, bb.max[2]] };
}

export const overlaps = (a: Box, b: Box): boolean =>
  a.min[0] < b.max[0] && a.max[0] > b.min[0] && a.min[1] < b.max[1] && a.max[1] > b.min[1] && a.min[2] < b.max[2] && a.max[2] > b.min[2];

export interface PlacedAccessory {
  inst: AccessoryInstance;
  slot: SlotDef | null;
  placement: Placement | null;
}

/** Resolve every accessory to its slot + placement (null when unplaced). */
export function resolvePlacements(model: EnclosureModel, accessories: AccessoryInstance[]): PlacedAccessory[] {
  const bySlot = new Map(model.slots.map((s) => [s.id, s]));
  return accessories.map((inst) => {
    const slot = inst.slotId ? bySlot.get(inst.slotId) ?? null : null;
    if (!slot || slot.kind !== TYPE_SLOT_KIND[inst.type]) return { inst, slot: null, placement: null };
    return { inst, slot, placement: placementFor(model, inst, slot) };
  });
}

function issuesForOne(model: EnclosureModel, p: PlacedAccessory, zone: Box | null): Issue[] {
  const issues: Issue[] = [];
  const name = ACCESSORY_BY_ID[p.inst.type].name;
  const w = model.dims.widthMm;
  const dd = model.dims.depthMm;
  if (!p.slot || !p.placement) {
    return [{ code: "ACC_NO_POSITION", severity: "error", message: `${name} has no valid position at the current size. Move it or remove it.`, accessoryId: p.inst.id }];
  }
  for (const pr of p.placement.problems) issues.push({ ...pr, accessoryId: p.inst.id });
  const box = p.placement.box;
  if (box) {
    if (box.min[0] < -1 || box.min[2] < -1 || box.max[0] > w + 1 || box.max[2] > dd + 1) {
      issues.push({ code: "ACC_OUTSIDE", severity: "error", message: `${name} extends outside the enclosure here.`, accessoryId: p.inst.id });
    }
    if (zone && overlaps(box, zone)) {
      issues.push({ code: "ACC_BLOCKS_ACCESS", severity: "error", message: `${name} would block the access opening.`, accessoryId: p.inst.id });
    }
  }
  return issues;
}

const overlapIssue = (a: PlacedAccessory, b: PlacedAccessory): Issue => ({
  code: "ACC_OVERLAP",
  severity: "error",
  message: `${ACCESSORY_BY_ID[a.inst.type].name} overlaps ${ACCESSORY_BY_ID[b.inst.type].name}.`,
  accessoryId: a.inst.id,
});

/** All collision and fit issues for a list of accessories. */
export function layoutIssues(model: EnclosureModel, accessories: AccessoryInstance[]): Issue[] {
  const placed = resolvePlacements(model, accessories);
  const zone = doorZone(model);
  const issues = placed.flatMap((p) => issuesForOne(model, p, zone));
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i].placement?.box;
      const b = placed[j].placement?.box;
      if (a && b && overlaps(a, b)) issues.push(overlapIssue(placed[i], placed[j]));
    }
  }
  return issues;
}

/** Problems that would arise if `inst` (at its current slotId) were added next to `others`. */
export function candidateProblems(model: EnclosureModel, others: AccessoryInstance[], inst: AccessoryInstance): Issue[] {
  const [self] = resolvePlacements(model, [inst]);
  const issues = issuesForOne(model, self, doorZone(model));
  for (const o of resolvePlacements(model, others)) {
    const a = self.placement?.box;
    const b = o.placement?.box;
    if (a && b && overlaps(a, b)) issues.push(overlapIssue(self, o));
  }
  return issues;
}

/** Can `inst` sit in `slotId` with everything else where it is? Returns the blocking reasons. */
export function slotProblems(model: EnclosureModel, accessories: AccessoryInstance[], inst: AccessoryInstance, slotId: string): string[] {
  const others = accessories.filter((a) => a.id !== inst.id);
  return [...new Set(candidateProblems(model, others, { ...inst, slotId }).map((i) => i.message))];
}

const PREFERRED_ORDER: Record<string, number> = { back: 0, left: 1, right: 2, front: 3 };

/** Deterministic candidate order: high catwalks on the back wall first, floor items near the house first. */
export function orderedSlots(model: EnclosureModel, type: AccessoryTypeId): SlotDef[] {
  const slots = slotsFor(model, type);
  const rank = (s: SlotDef) => {
    if (s.kind === "run") return s.levelMm * -1000 + (PREFERRED_ORDER[s.surface ?? "front"] ?? 4) * 100 + ({ a: 0, z: 1, m: 2 }[s.anchor ?? "a"]);
    if (s.kind === "floor") return s.position[2] * 10 + s.position[0] / 1000;
    if (s.kind === "climb" || s.kind === "zip") return (PREFERRED_ORDER[s.surface ?? "front"] ?? 4) * 100000 + s.startMm;
    return 0;
  };
  return [...slots].sort((a, b) => rank(a) - rank(b));
}

export function findFreeSlot(
  model: EnclosureModel,
  accessories: AccessoryInstance[],
  inst: AccessoryInstance,
): SlotDef | null {
  const others = accessories.filter((a) => a.id !== inst.id);
  for (const slot of orderedSlots(model, inst.type)) {
    if (candidateProblems(model, others, { ...inst, slotId: slot.id }).length === 0) return slot;
  }
  return null;
}
