import { describe, expect, it } from "vitest";
import { ACCESSORIES } from "@/lib/catalog/accessories";
import { RATES } from "@/lib/catalog/rates";
import { DEMO_CONSTRAINTS, SITE } from "@/lib/config/constraints";
import { PRESETS, defaultConfig } from "@/lib/config/defaults";
import { addAccessory, addBlockedReason, finalizeConfig } from "@/lib/config/normalize";
import { decodeDesign, designReference, encodeDesign, exportJson, parseEnvelope } from "@/lib/config/serialize";
import { validateDesign } from "@/lib/config/validate";
import type { DesignConfig, EnclosureKind } from "@/lib/config/types";
import { resolveDims, roofHeightAt } from "@/lib/geometry/dims";
import { buildModel, evenPositions, localToWorld } from "@/lib/geometry/model";
import { layoutIssues, overlaps, resolvePlacements } from "@/lib/geometry/placement";
import { buildQuote, netGuardLengthMm } from "@/lib/quote/quote";

const kinds: EnclosureKind[] = ["backyard", "patio", "balcony", "caboodle"];
const withDims = (c: DesignConfig, p: Partial<DesignConfig>) => finalizeConfig({ ...c, ...p }).config;

describe("geometry model", () => {
  it.each(kinds)("builds a coherent model for %s", (kind) => {
    const c = defaultConfig(kind);
    const m = buildModel(c);
    expect(m.members.length).toBeGreaterThan(10);
    expect(m.nets.length).toBeGreaterThanOrEqual(3);
    // every post stays on the footprint and below the roof
    for (const mem of m.members.filter((x) => x.role === "post")) {
      expect(mem.a[0]).toBeGreaterThanOrEqual(0);
      expect(mem.a[0]).toBeLessThanOrEqual(m.dims.widthMm);
      expect(mem.b[1]).toBeCloseTo(roofHeightAt(m.dims, mem.a[2]), 3);
    }
  });

  it("different kinds produce visibly different structures", () => {
    const sig = (k: EnclosureKind) => {
      const m = buildModel(defaultConfig(k));
      return `${m.nets.map((n) => n.id).join(",")}|${m.members.some((x) => x.id === "rail-ridge")}|${m.members.some((x) => x.id.startsWith("rafter"))}|${m.members.filter((x) => x.role === "env").map((x) => x.id.split("-")[0]).join(",")}`;
    };
    expect(new Set(kinds.map(sig)).size).toBe(4);
  });

  it("widening the enclosure moves net corners and adds posts", () => {
    const base = defaultConfig("backyard");
    const wide = withDims(base, { widthMm: 9000 });
    const a = buildModel(base);
    const b = buildModel(wide);
    expect(b.dims.widthMm).toBe(9000);
    const front = (m: ReturnType<typeof buildModel>) => m.nets.find((n) => n.id === "net-front")!;
    expect(front(a).corners[1][0]).toBe(base.widthMm);
    expect(front(b).corners[1][0]).toBe(9000);
    expect(b.postCount).toBeGreaterThan(a.postCount);
  });

  it("net corners always coincide with the frame top rail", () => {
    for (const k of kinds) {
      const m = buildModel(defaultConfig(k));
      for (const n of m.nets.filter((p) => p.role === "wall")) {
        n.corners.forEach((p) => {
          expect(p[0]).toBeGreaterThanOrEqual(0);
          expect(p[0]).toBeLessThanOrEqual(m.dims.widthMm);
          expect(p[1]).toBeLessThanOrEqual(roofHeightAt(m.dims, p[2]) + 1e-6);
        });
      }
    }
  });

  it("uses a sloped roof only for the backyard", () => {
    const b = buildModel(defaultConfig("backyard")).dims;
    expect(roofHeightAt(b, 0)).toBeGreaterThan(roofHeightAt(b, b.depthMm));
    const p = buildModel(defaultConfig("patio")).dims;
    expect(roofHeightAt(p, 0)).toBe(roofHeightAt(p, p.depthMm));
  });

  it("evenPositions never exceeds the maximum spacing", () => {
    for (const len of [1200, 2400, 2401, 5400, 10000]) {
      const p = evenPositions(len, 2400);
      expect(p[0]).toBe(0);
      expect(p.at(-1)).toBe(len);
      for (let i = 1; i < p.length; i++) expect(p[i] - p[i - 1]).toBeLessThanOrEqual(2400 + 1);
    }
  });

  it("places a hole in the access panel only", () => {
    const m = buildModel(defaultConfig("backyard"));
    const holes = m.nets.filter((n) => n.holes.length);
    expect(holes).toHaveLength(1);
    expect(holes[0].surface).toBe(m.door.surface);
  });

  it("localToWorld rotates a Caboodle about its centre", () => {
    const c = defaultConfig("caboodle");
    const m = buildModel(c);
    const centre = localToWorld(m.world, [m.dims.widthMm / 2, 0, m.dims.depthMm / 2]);
    expect(centre[0]).toBeCloseTo(m.world.centre[0], 6);
    expect(centre[2]).toBeCloseTo(m.world.centre[1], 6);
    const rotated = buildModel(withDims(c, { site: { ...c.site, rotationDeg: 90 } }));
    const c2 = localToWorld(rotated.world, [rotated.dims.widthMm / 2, 0, rotated.dims.depthMm / 2]);
    expect(c2[2]).toBeCloseTo(rotated.world.centre[1], 6);
  });
});

describe("dimension rules", () => {
  it.each(["backyard", "patio", "balcony"] as const)("clamps out-of-range dimensions for %s", (kind) => {
    const k = DEMO_CONSTRAINTS[kind];
    const c = finalizeConfig({ ...defaultConfig(kind), widthMm: 999999, depthMm: -5, heightMm: 99 }).config;
    expect(c.widthMm).toBe(k.width.max);
    expect(c.depthMm).toBe(k.depth.min);
    expect(c.heightMm).toBe(k.height.min);
  });

  it("derives Caboodle dimensions from the published variant", () => {
    const c = finalizeConfig({ ...defaultConfig("caboodle"), variant: "mini", widthMm: 1 }).config;
    expect(c.widthMm).toBe(2000);
    expect(c.depthMm).toBe(1800);
    expect(c.heightMm).toBe(1500);
  });

  it("keeps the enclosure within the house wall and moves it with a note", () => {
    const c = defaultConfig("patio");
    const r = finalizeConfig({ ...c, widthMm: 9000, site: { ...c.site, positionMm: 13000 } });
    expect(r.config.site.positionMm + r.config.widthMm).toBeLessThanOrEqual(SITE.houseWidthMm);
    expect(r.notes.join(" ")).toMatch(/fits/);
  });

  it("flags a too-steep backyard roof as an error, not silently", () => {
    const c = withDims(defaultConfig("backyard"), { depthMm: 1500, wallHeightMm: 4000, heightMm: 1800 });
    const v = validateDesign(c);
    expect(v.valid).toBe(false);
    expect(v.errors.map((e) => e.code)).toContain("ROOF_TOO_STEEP");
  });

  it("every default and preset is valid", () => {
    for (const k of kinds) expect(validateDesign(defaultConfig(k)).errors).toEqual([]);
    for (const p of PRESETS) expect(validateDesign(p.config).errors, p.id).toEqual([]);
  });
});

describe("accessories", () => {
  it("has a rate for every catwalk length and compatibility for every kind", () => {
    for (const a of ACCESSORIES) {
      expect(a.kinds.length).toBeGreaterThan(0);
      expect(a.defaultOption).toBeGreaterThanOrEqual(0);
    }
    for (const l of [800, 1600, 2000, 3200]) expect(RATES[`catwalk-${l}`].amountAud).not.toBeNull();
  });

  it("adds a catwalk at a valid slot and removes it again", () => {
    const c = defaultConfig("backyard");
    const r = addAccessory(c, "enclosure-catwalk");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.config.accessories).toHaveLength(1);
    expect(r.config.accessories[0].slotId).toMatch(/^run:/);
    expect(layoutIssues(buildModel(r.config), r.config.accessories)).toEqual([]);
    const removed = finalizeConfig({ ...r.config, accessories: [] }).config;
    expect(removed.accessories).toHaveLength(0);
  });

  it("places multiple catwalks without overlap", () => {
    let c = defaultConfig("backyard");
    for (let i = 0; i < 5; i++) {
      const r = addAccessory(c, "enclosure-catwalk");
      expect(r.ok).toBe(true);
      if (r.ok) c = r.config;
    }
    const model = buildModel(c);
    const boxes = resolvePlacements(model, c.accessories).map((p) => p.placement!.box!);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(overlaps(boxes[i], boxes[j])).toBe(false);
    expect(new Set(c.accessories.map((a) => a.slotId)).size).toBe(5);
  });

  it("falls back to a size that fits instead of disabling the add button", () => {
    // Default Maxi spiral post (1.72 m) cannot stand under a 1.5 m Caboodle roof; the Mini (0.95 m) can.
    const r = addAccessory(defaultConfig("caboodle"), "spiral-post");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.config.accessories[0].option).toBe(950);
    // an explicitly requested size is never silently substituted
    expect(addAccessory(defaultConfig("caboodle"), "spiral-post", 1720).ok).toBe(false);
  });

  it("refuses accessories that are incompatible with the enclosure", () => {
    expect(addAccessory(defaultConfig("backyard"), "tunnel").ok).toBe(false);
    expect(addBlockedReason(defaultConfig("balcony"), "shade-cover")).toMatch(/not available/);
    expect(addBlockedReason(defaultConfig("caboodle"), "enclosure-catwalk")).toMatch(/not available/);
  });

  it("strips incompatible accessories when the enclosure type changes", () => {
    const caboodle = PRESETS.find((p) => p.id === "caboodle-maxi-garden")!.config;
    const r = finalizeConfig({ ...caboodle, kind: "backyard", widthMm: 5400, depthMm: 3600, heightMm: 2400, wallHeightMm: 3000 });
    expect(r.config.accessories.map((a) => a.type)).not.toContain("tunnel");
    expect(r.config.accessories.map((a) => a.type)).not.toContain("caboodle-catwalk");
    expect(r.notes.join(" ")).toMatch(/not available/);
  });

  it("limits Caboodle catwalks to the published kit per size", () => {
    const mini = withDims(defaultConfig("caboodle"), { variant: "mini" });
    expect(addBlockedReason(mini, "caboodle-catwalk")).toBeNull();
    const withOne = addAccessory(mini, "caboodle-catwalk");
    expect(withOne.ok && addBlockedReason(withOne.config, "caboodle-catwalk")).toMatch(/Maximum/);
    const micro = withDims(defaultConfig("caboodle"), { variant: "micro" });
    expect(addBlockedReason(micro, "caboodle-catwalk")).toMatch(/not included/);
  });

  it("re-seats accessories when the enclosure shrinks and never leaves overlaps", () => {
    const start = PRESETS.find((p) => p.id === "backyard-family-run")!.config;
    const shrunk = finalizeConfig({ ...start, widthMm: 2400, depthMm: 2000 });
    const issues = layoutIssues(buildModel(shrunk.config), shrunk.config.accessories);
    // either every accessory is validly placed or the problem is reported - never silent
    for (const a of shrunk.config.accessories) {
      if (a.slotId === null) expect(issues.some((i) => i.accessoryId === a.id)).toBe(true);
    }
    expect(issues.filter((i) => i.code === "ACC_OVERLAP")).toEqual([]);
  });

  it("reports a headroom error for a pethouse under a low roof edge", () => {
    const c = withDims(defaultConfig("backyard"), { heightMm: 1800, wallHeightMm: 2400, depthMm: 3000 });
    const model = buildModel(c);
    const low = model.slots.filter((s) => s.kind === "floor").sort((a, b) => b.position[2] - a.position[2])[0];
    const issues = layoutIssues(model, [{ id: "pethouse-1", type: "pethouse", slotId: low.id, option: 5 }]);
    expect(issues.some((i) => i.code === "ACC_HEADROOM")).toBe(true);
  });

  it("blocks accessories from covering the access opening", () => {
    const c = defaultConfig("patio");
    const model = buildModel(c);
    const zipSlot = model.slots
      .filter((s) => s.kind === "zip" && s.surface === c.access.surface)
      .sort((a, b) => Math.abs(a.startMm - c.access.positionMm) - Math.abs(b.startMm - c.access.positionMm))[0];
    const issues = layoutIssues(model, [{ id: "zip-1", type: "zip", slotId: zipSlot.id, option: 0 }]);
    expect(issues.some((i) => i.code === "ACC_BLOCKS_ACCESS")).toBe(true);
  });

  it("rejects a tunnel that would be too long and accepts one close to the house", () => {
    const near = defaultConfig("caboodle");
    const farCfg = { ...near, site: { ...near.site, distanceMm: 8000 } };
    const far = finalizeConfig(farCfg).config;
    const tunnel = { id: "tunnel-1", type: "tunnel" as const, slotId: "tunnel:0", option: 0 };
    expect(layoutIssues(buildModel(far), [tunnel]).some((i) => i.code === "TUNNEL_LENGTH")).toBe(true);
    expect(layoutIssues(buildModel(near), [tunnel])).toEqual([]);
  });
});

describe("quote", () => {
  it("never invents a total for a custom enclosure", () => {
    const q = buildQuote(defaultConfig("backyard"));
    expect(q.status).toBe("custom-quote");
    expect(q.headline).toBe("Custom quote required");
    expect(q.publishedSubtotalAud).toBeNull();
  });

  it("sums only published accessory prices on a custom enclosure and says so", () => {
    const c = addAccessory(defaultConfig("backyard"), "enclosure-catwalk", 3200);
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const q = buildQuote(c.config);
    expect(q.publishedSubtotalAud).toBe(350);
    expect(q.freightLines).toBe(1);
    expect(q.subline).toContain("$350");
  });

  it("prices a bare Maxi-Caboodle at the published $1,540", () => {
    const q = buildQuote(defaultConfig("caboodle"));
    expect(q.status).toBe("indicative-complete");
    expect(q.publishedSubtotalAud).toBe(1540);
  });

  it("adds the door upgrade and flags unpriced Caboodle accessories as quote items", () => {
    let c = withDims(defaultConfig("caboodle"), { access: { ...defaultConfig("caboodle").access, kind: "door" } });
    const r = addAccessory(c, "tunnel");
    expect(r.ok).toBe(true);
    if (r.ok) c = r.config;
    const q = buildQuote(c);
    expect(q.status).toBe("indicative-partial");
    expect(q.publishedSubtotalAud).toBe(1540 + 200);
    expect(q.quoteRequiredCount).toBe(1);
  });

  it("computes steps, ramps and pethouse tiers from published rates", () => {
    let c = defaultConfig("caboodle");
    for (const [t, o] of [["steps", 4], ["ramp", 1200], ["pethouse", 3]] as const) {
      const r = addAccessory(c, t, o);
      expect(r.ok, t).toBe(true);
      if (r.ok) c = r.config;
    }
    const q = buildQuote(c);
    const sub = 1540 + 70 * 4 + 93.2 * 1.2 + 475;
    expect(q.publishedSubtotalAud).toBeCloseTo(sub, 2);
  });

  it("prices net guard from real perimeter length minus the opening", () => {
    const c = defaultConfig("caboodle");
    const model = buildModel(c);
    const full = 2 * (model.dims.widthMm + model.dims.depthMm);
    expect(netGuardLengthMm(model)).toBe(full - 1000);
  });

  it("states GST is unconfirmed", () => {
    expect(buildQuote(defaultConfig("caboodle")).gstStatement).toMatch(/GST/);
  });
});

describe("serialization", () => {
  it("round-trips every preset exactly", () => {
    for (const p of PRESETS) {
      const back = decodeDesign(encodeDesign(p.config));
      expect(back.ok).toBe(true);
      if (back.ok) expect(back.config).toEqual(p.config);
    }
  });

  it("produces a stable reference independent of the design name", () => {
    const c = defaultConfig("balcony");
    expect(designReference(c)).toBe(designReference({ ...c, name: "Something else" }));
    expect(designReference(c)).not.toBe(designReference({ ...c, widthMm: c.widthMm + 100 }));
    expect(designReference(c)).toMatch(/^CMX-[0-9A-F]{8}$/);
  });

  it("rejects garbage, truncated and oversized tokens without throwing", () => {
    for (const t of ["", "not base64!!", "e30", encodeDesign(defaultConfig("patio")).slice(0, 40), "A".repeat(20000)]) {
      const r = decodeDesign(t);
      expect(r.ok).toBe(false);
    }
  });

  it("rejects a future schema version and an unknown app", () => {
    const c = defaultConfig("patio");
    expect(parseEnvelope({ app: "catmax-concept", version: 99, config: c }).ok).toBe(false);
    expect(parseEnvelope({ app: "other", version: 1, config: c }).ok).toBe(false);
  });

  it("repairs a tampered but well-formed design instead of trusting it", () => {
    const c = { ...defaultConfig("backyard"), widthMm: 500000 };
    const r = parseEnvelope({ app: "catmax-concept", version: 1, config: c });
    expect(r.ok).toBe(false); // out of schema bounds
    const c2 = { ...defaultConfig("backyard"), widthMm: 60000 };
    const r2 = parseEnvelope({ app: "catmax-concept", version: 1, config: c2 });
    expect(r2.ok && r2.config.widthMm).toBe(DEMO_CONSTRAINTS.backyard.width.max);
    expect(r2.ok && r2.notes.length).toBeGreaterThan(0);
  });

  it("contains no personal data fields in the export", () => {
    const json = exportJson(defaultConfig("caboodle"));
    expect(json).not.toMatch(/email|phone|postcode|firstName/i);
  });

  it("exposes the resolved dims used by the scene", () => {
    expect(resolveDims(defaultConfig("balcony")).heightMm).toBe(2500);
  });
});
