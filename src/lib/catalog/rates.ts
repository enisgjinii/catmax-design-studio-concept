import { SOURCE, SOURCES_RETRIEVED_ON } from "./sources";

/**
 * SINGLE SOURCE OF TRUTH FOR PRICING.
 *
 * Every figure here was read from a public CATMAX product page (see `source`) on
 * SOURCES_RETRIEVED_ON. Nothing is invented: where CATMAX publishes no price the
 * amount is `null` and the quote engine reports "Quote required".
 *
 * Slots reserved for later CATMAX input (all intentionally empty today):
 *  - customEnclosure   : base / material / installation rates and dimension bands
 *  - travelByState     : regional travel charges
 *  - taxes             : GST treatment
 *  - discounts         : approved discounts only
 */

export type RateConfidence = "published" | "published-average" | "quote-required";
export type RateUnit = "each" | "per-metre" | "per-tier";
export type FreightNote = "plus-freight" | "none-stated";

export interface RateRecord {
  id: string;
  label: string;
  unit: RateUnit;
  amountAud: number | null;
  confidence: RateConfidence;
  freight: FreightNote;
  source: string;
  note?: string;
}

const r = (rec: RateRecord): RateRecord => rec;

export const RATES: Record<string, RateRecord> = {
  "caboodle-micro": r({ id: "caboodle-micro", label: "Micro Caboodle", unit: "each", amountAud: 540, confidence: "published", freight: "none-stated", source: SOURCE.micro }),
  "caboodle-mini": r({ id: "caboodle-mini", label: "Mini-Caboodle", unit: "each", amountAud: 1040, confidence: "published", freight: "none-stated", source: SOURCE.mini }),
  "caboodle-maxi": r({ id: "caboodle-maxi", label: "Maxi-Caboodle", unit: "each", amountAud: 1540, confidence: "published", freight: "none-stated", source: SOURCE.maxi }),
  "caboodle-super": r({ id: "caboodle-super", label: "Super-Caboodle", unit: "each", amountAud: 2170, confidence: "published", freight: "none-stated", source: SOURCE.super }),

  "catwalk-800": r({ id: "catwalk-800", label: "Enclosure catwalk 0.8 m", unit: "each", amountAud: 128, confidence: "published", freight: "none-stated", source: SOURCE.enclosureCatwalk }),
  "catwalk-1600": r({ id: "catwalk-1600", label: "Enclosure catwalk 1.6 m", unit: "each", amountAud: 152, confidence: "published", freight: "none-stated", source: SOURCE.enclosureCatwalk }),
  "catwalk-2000": r({ id: "catwalk-2000", label: "Enclosure catwalk 2.0 m", unit: "each", amountAud: 193, confidence: "published", freight: "none-stated", source: SOURCE.enclosureCatwalk }),
  "catwalk-3200": r({ id: "catwalk-3200", label: "Enclosure catwalk 3.2 m", unit: "each", amountAud: 350, confidence: "published", freight: "plus-freight", source: SOURCE.enclosureCatwalk }),

  "caboodle-catwalk": r({ id: "caboodle-catwalk", label: "Caboodle catwalk", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.caboodleCatwalk, note: "CATMAX lists no price for Caboodle catwalks." }),

  step: r({ id: "step", label: "Carpeted step (40 × 30 cm)", unit: "each", amountAud: 70, confidence: "published", freight: "none-stated", source: SOURCE.steps }),
  ramp: r({ id: "ramp", label: "Carpeted ramp (30 cm wide)", unit: "per-metre", amountAud: 93.2, confidence: "published", freight: "none-stated", source: SOURCE.steps }),

  "spiral-maxi": r({ id: "spiral-maxi", label: "Spiral staircase & scratch post, Maxi 172 cm", unit: "each", amountAud: 270, confidence: "published", freight: "plus-freight", source: SOURCE.spiral }),
  "spiral-mini": r({ id: "spiral-mini", label: "Spiral staircase & scratch post, Mini 95 cm", unit: "each", amountAud: 176, confidence: "published", freight: "plus-freight", source: SOURCE.spiral }),

  "pethouse-3tier": r({ id: "pethouse-3tier", label: "PVC pethouse, three tier", unit: "each", amountAud: 475, confidence: "published", freight: "plus-freight", source: SOURCE.pethouse }),
  "pethouse-extra-tier": r({ id: "pethouse-extra-tier", label: "PVC pethouse, additional tier", unit: "per-tier", amountAud: 107, confidence: "published", freight: "plus-freight", source: SOURCE.pethouse }),

  "net-guard": r({ id: "net-guard", label: "Net Guard, 70 cm high", unit: "per-metre", amountAud: 36.3, confidence: "published-average", freight: "none-stated", source: SOURCE.netGuard, note: "CATMAX publishes an average of $36.30 per metre for 70 cm and recommends a free quote." }),

  zip: r({ id: "zip", label: "Catmax zip (standard 3.0 m)", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.zips, note: "CATMAX: price varies by location." }),
  tunnel: r({ id: "tunnel", label: "Air tunnel", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.tunnel }),
  "shade-cover": r({ id: "shade-cover", label: "Caboodle shade cover", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.shadeCover }),
  "caboodle-door": r({ id: "caboodle-door", label: "Caboodle door upgrade (galvanised, replaces zip)", unit: "each", amountAud: 200, confidence: "published", freight: "none-stated", source: SOURCE.caboodleDoor }),

  "custom-enclosure": r({ id: "custom-enclosure", label: "Custom CLEARNET enclosure (supply & install)", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.clearnetEnclosure, note: "Individually quoted by CATMAX after consultation." }),
  "door-custom": r({ id: "door-custom", label: "Access door (custom enclosure)", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.home }),
  "cat-flap": r({ id: "cat-flap", label: "Cat flap to house", unit: "each", amountAud: null, confidence: "quote-required", freight: "none-stated", source: SOURCE.howToChoose }),
};

export const PRICING_META = {
  currency: "AUD",
  retrievedOn: SOURCES_RETRIEVED_ON,
  gstStatement:
    "CATMAX does not state whether these prices include GST. Treat all figures as GST-unconfirmed until CATMAX confirms.",
  /** Reserved for future CATMAX-supplied inputs. Empty on purpose. */
  reserved: {
    customEnclosure: null,
    travelByState: null,
    taxes: null,
    discounts: null,
  },
} as const;

export function getRate(id: string): RateRecord {
  const rec = RATES[id];
  if (!rec) throw new Error(`Unknown rate id: ${id}`);
  return rec;
}
