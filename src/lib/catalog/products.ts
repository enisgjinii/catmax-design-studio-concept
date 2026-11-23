import type { CaboodleVariant, EnclosureKind } from "@/lib/config/types";
import { SOURCE } from "./sources";

export type DataStatus = "published" | "published-ambiguous" | "illustrative";

export interface CaboodleSpec {
  id: CaboodleVariant;
  name: string;
  /** Published dimensions, interpreted as millimetres, order length × width × height. */
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  rateId: string;
  source: string;
  dimensionStatus: DataStatus;
  /** Included catwalk kit per CATMAX Caboodle catwalk page (2 m catwalks). */
  catwalkKit: number;
  /** Compatible spiral staircase size. */
  dimensionNote: string;
}

const PUBLISHED_NOTE =
  "Published on catmax.com.au as “L × W × H cm”. The figures only make sense as millimetres, so they are read as mm and the L × W × H order is assumed. Confirm with CATMAX.";

export const CABOODLES: Record<CaboodleVariant, CaboodleSpec> = {
  micro: { id: "micro", name: "Micro Caboodle", lengthMm: 1300, widthMm: 1000, heightMm: 1200, rateId: "caboodle-micro", source: SOURCE.micro, dimensionStatus: "published", catwalkKit: 0, dimensionNote: PUBLISHED_NOTE },
  mini: { id: "mini", name: "Mini-Caboodle", lengthMm: 2000, widthMm: 1800, heightMm: 1500, rateId: "caboodle-mini", source: SOURCE.mini, dimensionStatus: "published", catwalkKit: 1, dimensionNote: PUBLISHED_NOTE },
  maxi: { id: "maxi", name: "Maxi-Caboodle", lengthMm: 4000, widthMm: 1800, heightMm: 1500, rateId: "caboodle-maxi", source: SOURCE.maxi, dimensionStatus: "published", catwalkKit: 2, dimensionNote: PUBLISHED_NOTE },
  super: {
    id: "super", name: "Super-Caboodle", lengthMm: 4000, widthMm: 3000, heightMm: 1800, rateId: "caboodle-super", source: SOURCE.super,
    dimensionStatus: "published-ambiguous", catwalkKit: 2,
    dimensionNote: "Published as “40000 × 3000 × 1800 cm”. The 40000 figure appears to be a typo; this demo models a 4000 mm length. Confirm with CATMAX.",
  },
};

export interface EnclosureProduct {
  slug: string;
  kind: EnclosureKind;
  name: string;
  tagline: string;
  summary: string;
  /** Statements taken from catmax.com.au (published) vs concept-only. */
  verified: string[];
  concept: string[];
  suits: string[];
  installation: string;
  faq: { q: string; a: string }[];
  heroRender: string;
  related: string[];
  officialUrl: string;
}

export const ENCLOSURE_PRODUCTS: EnclosureProduct[] = [
  {
    slug: "backyard",
    kind: "backyard",
    name: "Custom backyard CLEARNET enclosure",
    tagline: "From the gutter line out to your garden.",
    summary:
      "A tailored CLEARNET enclosure built from the house wall out across a lawn or paved yard, with a netted roof that follows the height from your gutters to the outer posts.",
    verified: [
      "CLEARNET is a knotted, pre-stretched, low-visibility cat netting (CATMAX).",
      "Custom-built enclosures are designed, supplied and installed by CATMAX.",
      "CATMAX asks for three measurements: height to gutters, distance from gutter to fence, and height of fence.",
      "A cat flap can be requested for free movement between the house and enclosure.",
    ],
    concept: [
      "The width, depth and height ranges in this configurator are demonstration limits, not CATMAX engineering limits.",
      "Post spacing, rafter layout and fixings are schematic.",
    ],
    suits: ["Backyards and side yards", "Gutter-to-fence runs", "Gardens with an existing fence"],
    installation: "Designed and installed by CATMAX after consultation. Final design depends on a site visit.",
    faq: [
      { q: "What do I need to measure?", a: "CATMAX asks for the height to your gutters, the distance from the gutter to the fence and the height of the fence, plus photos of the area." },
      { q: "Can my cat come and go from the house?", a: "CATMAX can fit a cat flap so cats can move between the house and the enclosure. Ask for it in your quote request." },
    ],
    heroRender: "/renders/backyard.jpg",
    related: ["patio", "caboodle"],
    officialUrl: SOURCE.clearnetEnclosure,
  },
  {
    slug: "patio",
    kind: "patio",
    name: "Patio & veranda enclosure",
    tagline: "Turn a covered outdoor room into a safe cat lounge.",
    summary:
      "CLEARNET netting closes the open sides of an existing veranda or patio roof, leaving the structure above untouched and the view unobstructed.",
    verified: [
      "CATMAX nets are designed for veranda sections and side awnings.",
      "CLEARNET stays taut: it is heat-set and pre-stretched, so it does not sag.",
    ],
    concept: [
      "The veranda roof in the 3D model is a generic structure. Real installations depend on your existing roof and posts.",
      "Dimension ranges are demonstration values.",
    ],
    suits: ["Existing verandas and pergolas", "Alfresco and BBQ areas", "Covered side access"],
    installation: "Designed and installed by CATMAX. Suitability of the existing roof structure is assessed on site.",
    faq: [
      { q: "Does the veranda have to be a certain height?", a: "This concept allows 2.2–3.2 m as a demonstration range. CATMAX confirms what is suitable for your structure." },
    ],
    heroRender: "/renders/patio.jpg",
    related: ["balcony", "backyard"],
    officialUrl: SOURCE.clearnet,
  },
  {
    slug: "balcony",
    kind: "balcony",
    name: "Balcony enclosure",
    tagline: "Fresh air above the street, secured from slab to soffit.",
    summary:
      "A netted enclosure fitted between a balcony floor and the overhead structure, around the existing balustrade, keeping cats in and the view out.",
    verified: [
      "CATMAX lists balconies among the spaces its enclosures are designed to fit (photo gallery page).",
    ],
    concept: [
      "Balconies in strata buildings typically need approvals. This concept does not assess that.",
      "Dimension ranges and the balustrade shown are demonstration values.",
    ],
    suits: ["Apartment and townhouse balconies", "Upper-storey decks"],
    installation: "Designed and installed by CATMAX. Building and strata requirements are the owner's responsibility.",
    faq: [
      { q: "Do I need approval?", a: "Possibly. Owners corporations and councils have their own rules. Check before you order." },
    ],
    heroRender: "/renders/balcony.jpg",
    related: ["patio", "caboodle"],
    officialUrl: SOURCE.clearnet,
  },
  {
    slug: "caboodle",
    kind: "caboodle",
    name: "Freestanding Caboodle",
    tagline: "A cat run you can set up over a weekend.",
    summary:
      "The Catmax Caboodle is a freestanding cat run and enclosure available in kit form, flexible enough to assemble and disassemble. It comes in Micro, Mini, Maxi and Super sizes and can be fitted out with Catmax gym equipment.",
    verified: [
      "Freestanding, in kit form, assembled and disassembled by the owner (how-to-choose page).",
      "Four sizes are listed with prices: Micro, Mini, Maxi and Super (see the variant table).",
      "Accessories include catwalks, spiral staircase and scratch post, PVC pethouse, door upgrade, shade cover and an air tunnel to link the Caboodle to the house.",
    ],
    concept: [
      "The pitched roof and tube layout in the 3D model are schematic and not CATMAX frame drawings.",
      "The Super-Caboodle length is ambiguous on the CATMAX page and modelled as 4.0 m.",
    ],
    suits: ["Renters (portable)", "DIY installers", "Lawns and paved areas"],
    installation: "Kit form. CATMAX describes it as something you can set up yourself over a weekend.",
    faq: [
      { q: "Can I take it with me if I move?", a: "CATMAX describes Caboodles as flexible enough to assemble and disassemble when necessary." },
      { q: "Can it link to my house?", a: "The Catmax air tunnel links a Caboodle to the house so cats can come and go." },
    ],
    heroRender: "/renders/caboodle.jpg",
    related: ["backyard", "patio"],
    officialUrl: "https://catmax.com.au/product-category/catmax-caboodles/",
  },
];

export const KIND_LABEL: Record<EnclosureKind, string> = {
  backyard: "Backyard CLEARNET",
  patio: "Patio / veranda",
  balcony: "Balcony",
  caboodle: "Freestanding Caboodle",
};

export function productBySlug(slug: string): EnclosureProduct | undefined {
  return ENCLOSURE_PRODUCTS.find((p) => p.slug === slug);
}
