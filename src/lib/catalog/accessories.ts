import type { AccessoryTypeId, EnclosureKind } from "@/lib/config/types";
import { SOURCE } from "./sources";

export type SlotKind = "run" | "floor" | "climb" | "zip" | "roof" | "tunnel" | "perimeter";
export type AccessoryCategory = "Catwalks" | "Climbing" | "Rest & play" | "Protection" | "Access & links";

export interface OptionChoice {
  value: number;
  label: string;
}

export interface AccessoryDef {
  id: AccessoryTypeId;
  name: string;
  category: AccessoryCategory;
  description: string;
  /** Compatibility, written for humans. */
  compatibility: string;
  kinds: EnclosureKind[];
  slotKind: SlotKind;
  maxQuantity: number;
  optionLabel: string | null;
  options: OptionChoice[];
  defaultOption: number;
  source: string;
  /** What CATMAX published vs what the demo assumes. */
  published: string;
  /** Visible in the 3D scene. */
  rendered: true;
}

const CUSTOM: EnclosureKind[] = ["backyard", "patio", "balcony"];

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: "enclosure-catwalk",
    name: "Catmax Enclosure Catwalk",
    category: "Catwalks",
    description: "Soft open-weave catwalk on galvanised tubing. CATMAX’s best-selling accessory; best positioned up high.",
    compatibility: "Custom enclosures. Mounts to a wall or net line with enough clear length; lengths 0.8, 1.6, 2.0 and 3.2 m.",
    kinds: CUSTOM,
    slotKind: "run",
    maxQuantity: 6,
    optionLabel: "Length",
    options: [
      { value: 800, label: "0.8 m" },
      { value: 1600, label: "1.6 m" },
      { value: 2000, label: "2.0 m" },
      { value: 3200, label: "3.2 m" },
    ],
    defaultOption: 2000,
    source: SOURCE.enclosureCatwalk,
    published: "Lengths, prices, galvanised tubing, 30-minute install time.",
    rendered: true,
  },
  {
    id: "caboodle-catwalk",
    name: "Catmax Caboodle Catwalk",
    category: "Catwalks",
    description: "Caboodle catwalk kit on galvanised tubing. Mini takes one 2 m catwalk; Maxi and Super take two.",
    compatibility: "Caboodles only. Fits the number of 2 m catwalks CATMAX lists for each size.",
    kinds: ["caboodle"],
    slotKind: "run",
    maxQuantity: 2,
    optionLabel: null,
    options: [],
    defaultOption: 2000,
    source: SOURCE.caboodleCatwalk,
    published: "Kit contents per Caboodle size. No price is listed.",
    rendered: true,
  },
  {
    id: "steps",
    name: "Carpeted steps",
    category: "Climbing",
    description: "Exterior hardwood ply with Dura Scratch carpet. Stack steps up a wall to reach a catwalk or a window.",
    compatibility: "All enclosures. Needs about 0.8 m of clear wall and enough height for the number of steps.",
    kinds: ["backyard", "patio", "balcony", "caboodle"],
    slotKind: "climb",
    maxQuantity: 4,
    optionLabel: "Steps in flight",
    options: [2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n} steps` })),
    defaultOption: 4,
    source: SOURCE.steps,
    published: "40 × 30 cm steps, $70 each, 20 minutes install per step.",
    rendered: true,
  },
  {
    id: "ramp",
    name: "Carpeted ramp",
    category: "Climbing",
    description: "30 cm wide carpeted ramp up to 2.4 m long, ideal for a gentle route to a veranda or perch.",
    compatibility: "All enclosures. Needs a clear wall run of about 2 m for the longest ramp.",
    kinds: ["backyard", "patio", "balcony", "caboodle"],
    slotKind: "climb",
    maxQuantity: 2,
    optionLabel: "Length",
    options: [1200, 1800, 2400].map((n) => ({ value: n, label: `${(n / 1000).toFixed(1)} m` })),
    defaultOption: 1800,
    source: SOURCE.steps,
    published: "30 cm wide, up to 2.4 m, $93.20 per metre. The 30° angle here is a demo assumption.",
    rendered: true,
  },
  {
    id: "spiral-post",
    name: "Spiral staircase & scratch post",
    category: "Climbing",
    description: "Dura Scratch carpet over hardened PVC with painted timber steps. For leaping up to catwalks and keeping claws in shape.",
    compatibility: "All enclosures. Floor-standing; height must fit under the roof at its position.",
    kinds: ["backyard", "patio", "balcony", "caboodle"],
    slotKind: "floor",
    maxQuantity: 3,
    optionLabel: "Size",
    options: [
      { value: 950, label: "Mini 95 cm" },
      { value: 1720, label: "Maxi 172 cm" },
    ],
    defaultOption: 1720,
    source: SOURCE.spiral,
    published: "Maxi 172 cm $270 and Mini 95 cm $176, both plus freight. 15 minutes install.",
    rendered: true,
  },
  {
    id: "pethouse",
    name: "Catmax PVC pethouse",
    category: "Rest & play",
    description: "Flat-packed multi-tier cat house with open-weave sky beds. Each bunk leads up to the next.",
    compatibility: "All enclosures. Floor-standing, 60 × 60 cm base; needs 1.3 m of headroom for three tiers.",
    kinds: ["backyard", "patio", "balcony", "caboodle"],
    slotKind: "floor",
    maxQuantity: 3,
    optionLabel: "Tiers",
    options: [3, 4, 5].map((n) => ({ value: n, label: `${n} tiers` })),
    defaultOption: 3,
    source: SOURCE.pethouse,
    published: "Three tier: 130 cm high, 60 × 60 cm base, $475 plus freight; additional tiers $107 plus freight.",
    rendered: true,
  },
  {
    id: "net-guard",
    name: "Catmax Net Guard",
    category: "Protection",
    description: "Fibreglass-reinforced, UV-stabilised open weave run along the lower edge of the enclosure to resist dogs, teething kittens and snakes.",
    compatibility: "All enclosures. Runs around the lowest 70 cm of the perimeter, skipping the access opening.",
    kinds: ["backyard", "patio", "balcony", "caboodle"],
    slotKind: "perimeter",
    maxQuantity: 1,
    optionLabel: null,
    options: [],
    defaultOption: 0,
    source: SOURCE.netGuard,
    published: "70 cm high recommended, average $36.30 per metre, Black or Sandstone. CATMAX recommends a free quote.",
    rendered: true,
  },
  {
    id: "zip",
    name: "Catmax zip",
    category: "Access & links",
    description: "Weatherproof, UV-stabilised 10 mm zip. Add convenient access for gardening, gutter cleaning or a second entry.",
    compatibility: "All enclosures. Standard length 3.0 m, installable on any net surface.",
    kinds: ["backyard", "patio", "balcony", "caboodle"],
    slotKind: "zip",
    maxQuantity: 3,
    optionLabel: null,
    options: [],
    defaultOption: 0,
    source: SOURCE.zips,
    published: "Standard length 3.0 m, any size available. Price varies by location, so call for a quote.",
    rendered: true,
  },
  {
    id: "tunnel",
    name: "Catmax air tunnel",
    category: "Access & links",
    description: "Marine-grade carpet, galvanised steel and CLEARNET tunnel that links a Caboodle to the house so cats can come and go.",
    compatibility: "Caboodles only. The demo limits tunnel length to 6 m between the Caboodle and the house wall.",
    kinds: ["caboodle"],
    slotKind: "tunnel",
    maxQuantity: 1,
    optionLabel: null,
    options: [],
    defaultOption: 0,
    source: SOURCE.tunnel,
    published: "Description only. No dimensions or price are listed; the 6 m limit is a demo assumption.",
    rendered: true,
  },
  {
    id: "shade-cover",
    name: "Caboodle shade cover",
    category: "Protection",
    description: "Protects cats from strong summer sun or wet winter rain.",
    compatibility: "Caboodles only. Covers the roof.",
    kinds: ["caboodle"],
    slotKind: "roof",
    maxQuantity: 1,
    optionLabel: null,
    options: [],
    defaultOption: 0,
    source: SOURCE.shadeCover,
    published: "Description only. No dimensions or price are listed.",
    rendered: true,
  },
];

export const ACCESSORY_BY_ID: Record<AccessoryTypeId, AccessoryDef> = Object.fromEntries(
  ACCESSORIES.map((a) => [a.id, a]),
) as Record<AccessoryTypeId, AccessoryDef>;

export function accessoriesForKind(kind: EnclosureKind): AccessoryDef[] {
  return ACCESSORIES.filter((a) => a.kinds.includes(kind));
}
