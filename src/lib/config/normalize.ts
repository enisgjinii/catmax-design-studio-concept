import { ACCESSORY_BY_ID } from "@/lib/catalog/accessories";
import { CABOODLES } from "@/lib/catalog/products";
import { buildModel } from "@/lib/geometry/model";
import { candidateProblems, findFreeSlot } from "@/lib/geometry/placement";
import { clamp, roundTo } from "@/lib/units";
import { DEMO_CONSTRAINTS, SITE, type Range } from "./constraints";
import { resolveDims, surfaceFrames } from "@/lib/geometry/dims";
import type { AccessoryInstance, AccessoryTypeId, DesignConfig, Surface } from "./types";

export interface FinalizeResult {
  config: DesignConfig;
  /** Human-readable explanations of anything that was adjusted. */
  notes: string[];
}

const snap = (v: number, r: Range): number => clamp(roundTo(v, r.step), r.min, r.max);
const m = (mm: number) => `${(mm / 1000).toFixed(2)} m`;

export function maxQuantityFor(type: AccessoryTypeId, config: Pick<DesignConfig, "kind" | "variant">): number {
  const def = ACCESSORY_BY_ID[type];
  if (!def.kinds.includes(config.kind)) return 0;
  if (type === "caboodle-catwalk") return CABOODLES[config.variant].catwalkKit;
  return def.maxQuantity;
}

/** Smallest unused `${type}-${n}` id. */
export function nextInstanceId(type: AccessoryTypeId, existing: AccessoryInstance[]): string {
  const used = new Set(existing.map((a) => a.id));
  for (let n = 1; ; n++) if (!used.has(`${type}-${n}`)) return `${type}-${n}`;
}

/**
 * The single normalisation pipeline. Every state change (UI, share link, saved design)
 * passes through here, so 3D, summary and quote can never disagree about validity.
 */
export function finalizeConfig(input: DesignConfig): FinalizeResult {
  const notes: string[] = [];
  const c: DesignConfig = structuredClone(input);
  c.name = (c.name ?? "").trim().slice(0, 60) || "My enclosure";

  /* ---- dimensions ---- */
  if (c.kind === "caboodle") {
    const v = CABOODLES[c.variant];
    c.widthMm = v.lengthMm;
    c.depthMm = v.widthMm;
    c.heightMm = v.heightMm;
    c.wallHeightMm = v.heightMm;
  } else {
    const k = DEMO_CONSTRAINTS[c.kind];
    const before = { w: c.widthMm, d: c.depthMm, h: c.heightMm, hw: c.wallHeightMm };
    c.widthMm = snap(c.widthMm, k.width);
    c.depthMm = snap(c.depthMm, k.depth);
    c.heightMm = snap(c.heightMm, k.height);
    c.wallHeightMm = k.independentWallHeight ? snap(c.wallHeightMm, k.wallHeight) : c.heightMm;
    if (c.kind === "backyard" && c.wallHeightMm < c.heightMm) c.wallHeightMm = c.heightMm;
    if (before.w !== c.widthMm) notes.push(`Width adjusted to ${m(c.widthMm)} to stay within the demo range.`);
    if (before.d !== c.depthMm) notes.push(`Depth adjusted to ${m(c.depthMm)} to stay within the demo range.`);
    if (before.h !== c.heightMm) notes.push(`Height adjusted to ${m(c.heightMm)} to stay within the demo range.`);
    if (k.independentWallHeight && before.hw !== c.wallHeightMm) notes.push(`Gutter height adjusted to ${m(c.wallHeightMm)}.`);
  }

  const d = resolveDims(c);

  /* ---- site placement ---- */
  if (c.kind === "caboodle") {
    c.site.rotationDeg = ((roundTo(c.site.rotationDeg, 15) % 360) + 360) % 360;
    const r = (c.site.rotationDeg * Math.PI) / 180;
    const hx = (Math.abs(Math.cos(r)) * d.widthMm + Math.abs(Math.sin(r)) * d.depthMm) / 2;
    const hz = (Math.abs(Math.sin(r)) * d.widthMm + Math.abs(Math.cos(r)) * d.depthMm) / 2;
    const px = clamp(Math.round(c.site.positionMm), hx, SITE.houseWidthMm - hx);
    const dz = clamp(Math.round(c.site.distanceMm), hz + SITE.fenceMarginMm, SITE.yardDepthMm - hz - SITE.fenceMarginMm);
    if (px !== c.site.positionMm || dz !== c.site.distanceMm) notes.push("Moved the Caboodle so it stays inside the yard.");
    c.site.positionMm = px;
    c.site.distanceMm = dz;
  } else {
    const maxPos = Math.max(0, SITE.houseWidthMm - d.widthMm);
    const pos = clamp(roundTo(c.site.positionMm, 100), 0, maxPos);
    if (pos !== c.site.positionMm) notes.push("Moved the enclosure along the house wall so it fits.");
    c.site.positionMm = pos;
    if (d.depthMm > SITE.yardDepthMm - SITE.fenceMarginMm) {
      c.depthMm = SITE.yardDepthMm - SITE.fenceMarginMm;
      notes.push("Depth reduced to stay clear of the boundary fence.");
    }
    c.site.distanceMm = 0;
    c.site.rotationDeg = 0;
  }

  /* ---- access ---- */
  const attached = c.kind !== "caboodle";
  if (attached && c.access.surface === "back") c.access.surface = "front";
  if (!attached) c.access.catFlap = false;
  {
    const frames = surfaceFrames(resolveDims(c));
    let f = frames[c.access.surface as Surface];
    const need = SITE.doorWidthMm + 400;
    if (f.length < need) {
      c.access.surface = "front";
      f = frames.front;
      notes.push("Access moved to the front, where there is room for the opening.");
    }
    const lo = SITE.doorWidthMm / 2 + 200;
    const hi = f.length - SITE.doorWidthMm / 2 - 200;
    c.access.positionMm = clamp(roundTo(c.access.positionMm, 50), lo, Math.max(lo, hi));
  }

  /* ---- accessories ---- */
  const seen = new Set<string>();
  const counts = new Map<AccessoryTypeId, number>();
  const kept: AccessoryInstance[] = [];
  for (const raw of c.accessories) {
    const def = ACCESSORY_BY_ID[raw.type];
    if (!def) continue;
    if (!def.kinds.includes(c.kind)) {
      notes.push(`${def.name} is not available for this enclosure type and was removed.`);
      continue;
    }
    const n = counts.get(raw.type) ?? 0;
    if (n >= maxQuantityFor(raw.type, c)) {
      notes.push(`Only ${maxQuantityFor(raw.type, c)} × ${def.name} fit this design; extras were removed.`);
      continue;
    }
    counts.set(raw.type, n + 1);
    const validOpt = def.options.some((o) => o.value === raw.option);
    const option = def.options.length === 0 ? def.defaultOption : validOpt ? raw.option : def.defaultOption;
    let id = raw.id && !seen.has(raw.id) && raw.id.startsWith(raw.type) ? raw.id : nextInstanceId(raw.type, [...kept]);
    while (seen.has(id)) id = nextInstanceId(raw.type, [...kept, { id, type: raw.type, slotId: null, option }]);
    seen.add(id);
    kept.push({ id, type: raw.type, slotId: raw.slotId, option });
  }

  /* ---- reconcile slots against the (possibly resized) model ---- */
  const model = buildModel({ ...c, accessories: [] });
  const accepted: AccessoryInstance[] = [];
  for (const inst of kept) {
    const slotExists = inst.slotId ? model.slots.some((s) => s.id === inst.slotId) : false;
    if (slotExists && candidateProblems(model, accepted, inst).length === 0) {
      accepted.push(inst);
      continue;
    }
    const free = findFreeSlot(model, accepted, { ...inst, slotId: null });
    const name = ACCESSORY_BY_ID[inst.type].name;
    if (free) {
      if (inst.slotId) notes.push(`${name} was moved to “${free.label}” because its previous position no longer fits.`);
      accepted.push({ ...inst, slotId: free.id });
    } else {
      notes.push(`${name} has no valid position at this size.`);
      accepted.push({ ...inst, slotId: null });
    }
  }
  c.accessories = accepted;
  return { config: c, notes };
}

export type AddResult =
  | { ok: true; config: DesignConfig; notes: string[] }
  | { ok: false; reason: string };

/** Options to try, starting with the requested/default one then the rest from largest to smallest. */
function optionCandidates(type: AccessoryTypeId, requested?: number): number[] {
  const def = ACCESSORY_BY_ID[type];
  const first = requested ?? def.defaultOption;
  const rest = def.options.map((o) => o.value).filter((v) => v !== first).sort((a, b) => b - a);
  return def.options.length === 0 ? [first] : [first, ...rest];
}

/** First option (and slot) at which another `type` fits, or null. An explicit `option` is never substituted. */
function findPlacement(config: DesignConfig, type: AccessoryTypeId, option?: number) {
  const model = buildModel({ ...config, accessories: [] });
  const candidates = option !== undefined ? [option] : optionCandidates(type);
  for (const opt of candidates) {
    const inst: AccessoryInstance = { id: nextInstanceId(type, config.accessories), type, slotId: null, option: opt };
    const slot = findFreeSlot(model, config.accessories, inst);
    if (slot) return { inst: { ...inst, slotId: slot.id } };
  }
  return null;
}

/** Why can't another `type` be added? null when it can. */
export function addBlockedReason(config: DesignConfig, type: AccessoryTypeId, option?: number): string | null {
  const def = ACCESSORY_BY_ID[type];
  if (!def.kinds.includes(config.kind)) return `${def.name} is not available for this enclosure type.`;
  const have = config.accessories.filter((a) => a.type === type).length;
  const max = maxQuantityFor(type, config);
  if (have >= max) return max === 0 ? `${def.name} is not included for this size.` : `Maximum of ${max} reached.`;
  return findPlacement(config, type, option) ? null : "No free compatible position. Move or remove another accessory first.";
}

export function addAccessory(config: DesignConfig, type: AccessoryTypeId, option?: number): AddResult {
  const reason = addBlockedReason(config, type, option);
  if (reason) return { ok: false, reason };
  const found = findPlacement(config, type, option)!;
  const res = finalizeConfig({ ...config, accessories: [...config.accessories, found.inst] });
  return { ok: true, ...res };
}
