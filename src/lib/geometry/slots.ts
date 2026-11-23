import type { SlotKind } from "@/lib/catalog/accessories";
import type { Surface } from "@/lib/config/types";
import { roundTo } from "@/lib/units";
import { type Dims, type DoorGeometry, type SurfaceFrame, isAttached } from "./dims";
import type { TunnelInfo } from "./model";
import { type Vec3, add, scale } from "./vec";

/**
 * A slot is a named, semantic mounting position (not a coordinate). Because ids are semantic
 * (`run:left:high:0`) an accessory keeps its position when the enclosure is resized, and is
 * only moved when its slot genuinely disappears.
 */
export interface SlotDef {
  id: string;
  kind: SlotKind;
  label: string;
  surface?: Surface;
  /** Anchor point in local mm. */
  position: Vec3;
  /** Distance along the surface where the slot begins. */
  startMm: number;
  /** Clear run available (run slots), mm. */
  maxLengthMm: number;
  /** Run slots: where along the available run the catwalk sits. */
  anchor?: "a" | "m" | "z";
  /** Walkway height (run slots), mm. */
  levelMm: number;
}

export interface SlotInput {
  dims: Dims;
  frames: Record<Surface, SurfaceFrame>;
  door: DoorGeometry;
  tunnel: TunnelInfo | null;
}

const SURFACE_LABEL = (s: Surface, attached: boolean): string =>
  ({ back: attached ? "House wall" : "Back", front: "Front", left: "Left side", right: "Right side" })[s];

const CORNER_INSET = 400;

export function runLevels(d: Dims): number[] {
  // Limiting headroom = lowest point of the roof.
  const lowest = Math.min(d.heightMm, d.wallHeightMm);
  return [roundTo(lowest - 500, 50), roundTo(lowest - 1200, 50)].filter((y) => y >= 600);
}

export function buildSlots(inp: SlotInput): SlotDef[] {
  const { dims: d, frames } = inp;
  const attached = isAttached(d.kind);
  const slots: SlotDef[] = [];
  const surfaces: Surface[] = ["back", "left", "right", "front"];
  const levels = runLevels(d);
  const levelNames = ["high", "low"];

  for (const s of surfaces) {
    const f = frames[s];
    const label = SURFACE_LABEL(s, attached);

    // Catwalk runs: three anchors (start / centre / end) per wall and level.
    const inset = attached ? CORNER_INSET : 0;
    const usable = f.length - 2 * inset;
    if (usable >= 800) {
      levels.forEach((y, li) => {
        (["a", "z", "m"] as const).forEach((anchor) => {
          const where = { a: "start", m: "centre", z: "end" }[anchor];
          slots.push({
            id: `run:${s}:${levelNames[li]}:${anchor}`,
            kind: "run",
            label: `${label} · ${levelNames[li]} · ${where}`,
            surface: s,
            position: add(add(f.origin, scale(f.u, inset)), [0, y, 0]),
            startMm: inset,
            maxLengthMm: Math.floor(usable),
            levelMm: y,
            anchor,
          });
        });
      });
    }

    // Climbing (steps / ramps) start at floor level along the wall
    for (let i = 0, start = CORNER_INSET; start + 800 <= f.length - CORNER_INSET && i < 6; i++, start += 1000) {
      slots.push({
        id: `climb:${s}:${i}`,
        kind: "climb",
        label: `${label} · position ${i + 1}`,
        surface: s,
        position: add(f.origin, scale(f.u, start)),
        startMm: start,
        maxLengthMm: 0,
        levelMm: 0,
      });
    }

    // Zips (not on the house wall)
    if (!(attached && s === "back")) {
      const fractions = f.length >= 3000 ? [0.25, 0.5, 0.75] : [0.5];
      fractions.forEach((fr, i) => {
        const centre = Math.round(f.length * fr);
        slots.push({
          id: `zip:${s}:${i}`,
          kind: "zip",
          label: `${label} · ${fractions.length === 1 ? "centre" : ["left", "centre", "right"][i]}`,
          surface: s,
          position: add(f.origin, scale(f.u, centre)),
          startMm: centre,
          maxLengthMm: 0,
          levelMm: 0,
        });
      });
    }
  }

  // Floor grid
  const mx = Math.min(550, d.widthMm / 2);
  const mz = Math.min(550, d.depthMm / 2);
  const nx = Math.min(8, Math.max(1, Math.floor((d.widthMm - 2 * mx) / 900) + 1));
  const nz = Math.min(6, Math.max(1, Math.floor((d.depthMm - 2 * mz) / 900) + 1));
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = nx === 1 ? d.widthMm / 2 : mx + (ix * (d.widthMm - 2 * mx)) / (nx - 1);
      const z = nz === 1 ? d.depthMm / 2 : mz + (iz * (d.depthMm - 2 * mz)) / (nz - 1);
      slots.push({
        id: `floor:${ix}:${iz}`,
        kind: "floor",
        label: `Floor · ${["near house", "second row", "third row", "fourth row", "fifth row", "front row"][Math.min(iz, 5)]}, ${ix + 1} of ${nx}`,
        position: [Math.round(x), 0, Math.round(z)],
        startMm: 0,
        maxLengthMm: 0,
        levelMm: 0,
      });
    }
  }

  slots.push({
    id: "roof:0",
    kind: "roof",
    label: "Roof",
    position: [d.widthMm / 2, d.heightMm, d.depthMm / 2],
    startMm: 0,
    maxLengthMm: 0,
    levelMm: 0,
  });
  slots.push({
    id: "perimeter:0",
    kind: "perimeter",
    label: "Lower perimeter",
    position: [0, 0, 0],
    startMm: 0,
    maxLengthMm: 0,
    levelMm: 0,
  });
  if (inp.tunnel) {
    slots.push({
      id: "tunnel:0",
      kind: "tunnel",
      label: `${SURFACE_LABEL(inp.tunnel.surface, false)} face (toward house)`,
      surface: inp.tunnel.surface,
      position: inp.tunnel.anchor,
      startMm: 0,
      maxLengthMm: 0,
      levelMm: 0,
    });
  }
  return slots;
}
