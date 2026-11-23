import { CABOODLES } from "@/lib/catalog/products";
import { finalizeConfig } from "./normalize";
import { SCHEMA_VERSION, type AccessoryInstance, type DesignConfig, type EnclosureKind } from "./types";

const base = (): Omit<DesignConfig, "kind" | "name"> => ({
  v: SCHEMA_VERSION,
  widthMm: 5400,
  depthMm: 3600,
  heightMm: 2400,
  wallHeightMm: 2400,
  variant: "maxi",
  site: { positionMm: 4300, distanceMm: 0, rotationDeg: 0 },
  finish: { frame: "galvanised", net: "black" },
  access: { kind: "zip", surface: "front", positionMm: 2700, catFlap: true },
  accessories: [],
});

const acc = (type: AccessoryInstance["type"], option: number, slotId: string | null, n = 1): AccessoryInstance => ({
  id: `${type}-${n}`,
  type,
  option,
  slotId,
});

export const DEFAULT_NAMES: Record<EnclosureKind, string> = {
  backyard: "Backyard enclosure",
  patio: "Patio enclosure",
  balcony: "Balcony enclosure",
  caboodle: "Caboodle run",
};

const RAW: Record<EnclosureKind, DesignConfig> = {
  backyard: { ...base(), kind: "backyard", name: DEFAULT_NAMES.backyard, widthMm: 5400, depthMm: 3600, heightMm: 2400, wallHeightMm: 3000, site: { positionMm: 4300, distanceMm: 0, rotationDeg: 0 }, access: { kind: "zip", surface: "front", positionMm: 2700, catFlap: true } },
  patio: { ...base(), kind: "patio", name: DEFAULT_NAMES.patio, widthMm: 5000, depthMm: 3200, heightMm: 2700, wallHeightMm: 2700, site: { positionMm: 4500, distanceMm: 0, rotationDeg: 0 }, access: { kind: "door", surface: "front", positionMm: 2500, catFlap: true } },
  balcony: { ...base(), kind: "balcony", name: DEFAULT_NAMES.balcony, widthMm: 3600, depthMm: 1800, heightMm: 2500, wallHeightMm: 2500, site: { positionMm: 5200, distanceMm: 0, rotationDeg: 0 }, access: { kind: "zip", surface: "right", positionMm: 900, catFlap: false } },
  caboodle: { ...base(), kind: "caboodle", name: DEFAULT_NAMES.caboodle, variant: "maxi", widthMm: CABOODLES.maxi.lengthMm, depthMm: CABOODLES.maxi.widthMm, heightMm: CABOODLES.maxi.heightMm, wallHeightMm: CABOODLES.maxi.heightMm, site: { positionMm: 7000, distanceMm: 4200, rotationDeg: 0 }, access: { kind: "zip", surface: "front", positionMm: 2000, catFlap: false } },
};

export function defaultConfig(kind: EnclosureKind): DesignConfig {
  return finalizeConfig(RAW[kind]).config;
}

export interface Preset {
  id: string;
  title: string;
  blurb: string;
  config: DesignConfig;
  /** Pre-rendered independent demo image. */
  image: string;
}

const mk = (c: DesignConfig) => finalizeConfig(c).config;

export const PRESETS: Preset[] = [
  {
    id: "backyard-family-run",
    title: "Backyard family run",
    blurb: "Gutter-to-fence CLEARNET run with a high catwalk, spiral post and a zip entry.",
    image: "/renders/backyard.jpg",
    config: mk({
      ...RAW.backyard,
      name: "Backyard family run",
      accessories: [acc("enclosure-catwalk", 3200, null), acc("enclosure-catwalk", 2000, null, 2), acc("spiral-post", 1720, null), acc("pethouse", 3, null)],
    }),
  },
  {
    id: "balcony-lounge",
    title: "Balcony lounge",
    blurb: "A slab-to-soffit balcony enclosure with a catwalk and a perch, sized for a townhouse.",
    image: "/renders/balcony.jpg",
    config: mk({
      ...RAW.balcony,
      name: "Balcony lounge",
      accessories: [acc("enclosure-catwalk", 2000, null), acc("steps", 4, null)],
    }),
  },
  {
    id: "caboodle-maxi-garden",
    title: "Maxi-Caboodle garden run",
    blurb: "Freestanding Maxi-Caboodle with its catwalk kit, a Mini spiral post and an air tunnel to the house.",
    image: "/renders/caboodle.jpg",
    config: mk({
      ...RAW.caboodle,
      name: "Maxi-Caboodle garden run",
      accessories: [acc("caboodle-catwalk", 2000, null), acc("caboodle-catwalk", 2000, null, 2), acc("spiral-post", 950, null), acc("tunnel", 0, null)],
    }),
  },
  {
    id: "patio-alfresco",
    title: "Alfresco patio lounge",
    blurb: "Veranda sides netted in, with a door entry, catwalk and net guard along the base.",
    image: "/renders/patio.jpg",
    config: mk({
      ...RAW.patio,
      name: "Alfresco patio lounge",
      accessories: [acc("enclosure-catwalk", 2000, null), acc("net-guard", 0, null), acc("ramp", 1800, null)],
    }),
  },
];

export const presetById = (id: string): Preset | undefined => PRESETS.find((p) => p.id === id);
