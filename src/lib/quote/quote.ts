import { ACCESSORY_BY_ID } from "@/lib/catalog/accessories";
import { CABOODLES } from "@/lib/catalog/products";
import { PRICING_META, type RateRecord, getRate } from "@/lib/catalog/rates";
import type { DesignConfig } from "@/lib/config/types";
import { buildModel, type EnclosureModel } from "@/lib/geometry/model";
import { formatAud } from "@/lib/units";

export type LineStatus = "published" | "published-average" | "quote-required" | "included";

export interface QuoteLine {
  key: string;
  label: string;
  detail?: string;
  qty: number;
  /** Total for the line, AUD. null when CATMAX has not published a price. */
  amountAud: number | null;
  status: LineStatus;
  freight: boolean;
  /** Link to the CATMAX page the price came from. */
  source?: string;
}

export type QuoteStatus = "custom-quote" | "indicative-complete" | "indicative-partial";

export interface QuoteSummary {
  status: QuoteStatus;
  lines: QuoteLine[];
  /** Sum of every published price in the design (AUD), or null if there are none. */
  publishedSubtotalAud: number | null;
  /** Lines CATMAX must quote. */
  quoteRequiredCount: number;
  freightLines: number;
  headline: string;
  subline: string;
  gstStatement: string;
  notes: string[];
}

const cents = (n: number) => Math.round(n * 100) / 100;

function line(rate: RateRecord, qty: number, label: string, detail: string | undefined, amount: number | null): QuoteLine {
  const status: LineStatus =
    rate.confidence === "quote-required" || amount === null
      ? "quote-required"
      : rate.confidence === "published-average"
        ? "published-average"
        : "published";
  return {
    key: `${rate.id}:${label}`,
    label,
    detail,
    qty,
    amountAud: amount === null ? null : cents(amount),
    status,
    freight: rate.freight === "plus-freight",
    source: rate.source,
  };
}

export function netGuardLengthMm(model: EnclosureModel): number {
  return model.netGuard.reduce((sum, s) => sum + (s.u1 - s.u0), 0);
}

export function buildQuote(config: DesignConfig, model: EnclosureModel = buildModel(config)): QuoteSummary {
  const lines: QuoteLine[] = [];
  const d = model.dims;
  const dimText = `${(d.widthMm / 1000).toFixed(2)} × ${(d.depthMm / 1000).toFixed(2)} × ${(d.heightMm / 1000).toFixed(2)} m`;

  if (config.kind === "caboodle") {
    const v = CABOODLES[config.variant];
    lines.push(line(getRate(v.rateId), 1, v.name, `${dimText} · kit`, getRate(v.rateId).amountAud));
    if (config.access.kind === "door") {
      lines.push(line(getRate("caboodle-door"), 1, "Caboodle door upgrade", "Replaces the standard zip", getRate("caboodle-door").amountAud));
    } else {
      lines.push({ key: "zip-standard", label: "Standard zip entry", detail: "Part of the kit", qty: 1, amountAud: 0, status: "included", freight: false });
    }
  } else {
    const rate = getRate("custom-enclosure");
    lines.push(line(rate, 1, "Custom CLEARNET enclosure", `${dimText}${config.kind === "backyard" ? ` · gutter ${(d.wallHeightMm / 1000).toFixed(2)} m` : ""}`, null));
    lines.push(
      config.access.kind === "door"
        ? line(getRate("door-custom"), 1, "Access door", "Custom door in the net frame", null)
        : { key: "zip-custom", label: "Zip access", detail: "Part of the custom quote", qty: 1, amountAud: null, status: "included" as const, freight: false },
    );
    if (config.access.catFlap) lines.push(line(getRate("cat-flap"), 1, "Cat flap to house", undefined, null));
  }

  // Aggregate accessories by type + option.
  const groups = new Map<string, { type: (typeof config.accessories)[number]["type"]; option: number; qty: number }>();
  for (const a of config.accessories) {
    const k = `${a.type}:${a.option}`;
    const g = groups.get(k);
    if (g) g.qty += 1;
    else groups.set(k, { type: a.type, option: a.option, qty: 1 });
  }
  for (const g of groups.values()) {
    const def = ACCESSORY_BY_ID[g.type];
    const q = g.qty;
    switch (g.type) {
      case "enclosure-catwalk": {
        const rate = getRate(`catwalk-${g.option}`);
        lines.push(line(rate, q, `${def.name} ${(g.option / 1000).toFixed(1)} m`, undefined, (rate.amountAud ?? 0) * q));
        break;
      }
      case "caboodle-catwalk":
        lines.push(line(getRate("caboodle-catwalk"), q, def.name, "2 m catwalk", null));
        break;
      case "steps": {
        const rate = getRate("step");
        lines.push(line(rate, q, `${def.name}`, `${g.option} steps × ${q} flight${q > 1 ? "s" : ""}`, (rate.amountAud ?? 0) * g.option * q));
        break;
      }
      case "ramp": {
        const rate = getRate("ramp");
        lines.push(line(rate, q, `${def.name} ${(g.option / 1000).toFixed(1)} m`, undefined, (rate.amountAud ?? 0) * (g.option / 1000) * q));
        break;
      }
      case "spiral-post": {
        const rate = getRate(g.option >= 1720 ? "spiral-maxi" : "spiral-mini");
        lines.push(line(rate, q, `${def.name}, ${g.option >= 1720 ? "Maxi 172 cm" : "Mini 95 cm"}`, undefined, (rate.amountAud ?? 0) * q));
        break;
      }
      case "pethouse": {
        const base = getRate("pethouse-3tier");
        const extra = getRate("pethouse-extra-tier");
        const per = (base.amountAud ?? 0) + Math.max(0, g.option - 3) * (extra.amountAud ?? 0);
        lines.push(line(base, q, `${def.name}, ${g.option} tiers`, undefined, per * q));
        break;
      }
      case "net-guard": {
        const rate = getRate("net-guard");
        const metres = netGuardLengthMm(model) / 1000;
        lines.push(line(rate, 1, `${def.name} (70 cm)`, `${metres.toFixed(1)} m of perimeter · average published rate`, (rate.amountAud ?? 0) * metres));
        break;
      }
      case "zip":
        lines.push(line(getRate("zip"), q, `${def.name}`, "Standard 3.0 m", null));
        break;
      case "tunnel":
        lines.push(line(getRate("tunnel"), q, def.name, model.tunnel ? `About ${(model.tunnel.lengthMm / 1000).toFixed(1)} m run` : undefined, null));
        break;
      case "shade-cover":
        lines.push(line(getRate("shade-cover"), q, def.name, undefined, null));
        break;
    }
  }

  const priced = lines.filter((l) => l.amountAud !== null && l.status !== "quote-required");
  const publishedSubtotal = priced.reduce((s, l) => s + (l.amountAud ?? 0), 0);
  const quoteRequiredCount = lines.filter((l) => l.status === "quote-required").length;
  const freightLines = lines.filter((l) => l.freight).length;
  const anyPublished = priced.some((l) => (l.amountAud ?? 0) > 0);
  const publishedSubtotalAud = anyPublished ? cents(publishedSubtotal) : null;

  const custom = config.kind !== "caboodle";
  const status: QuoteStatus = custom ? "custom-quote" : quoteRequiredCount > 0 ? "indicative-partial" : "indicative-complete";

  let headline: string;
  let subline: string;
  if (custom) {
    headline = "Custom quote required";
    subline =
      publishedSubtotalAud !== null
        ? `CATMAX quotes custom enclosures individually. Published accessory prices in this design add up to ${formatAud(publishedSubtotalAud)}.`
        : "CATMAX quotes custom enclosures individually after consultation. No total is shown because none has been published.";
  } else if (status === "indicative-complete") {
    headline = `${formatAud(publishedSubtotalAud ?? 0)} indicative`;
    subline = "Sum of CATMAX’s published prices for the items selected.";
  } else {
    headline = `${formatAud(publishedSubtotalAud ?? 0)} + quote items`;
    subline = `Published prices only. ${quoteRequiredCount} item${quoteRequiredCount === 1 ? "" : "s"} must be quoted by CATMAX.`;
  }

  const notes = [
    `Prices were read from catmax.com.au on ${PRICING_META.retrievedOn} and may have changed.`,
    PRICING_META.gstStatement,
    ...(freightLines > 0 ? ["Some items are listed by CATMAX as “plus freight”. Freight is not included."] : []),
    "Installation, travel and site-specific work are not included in any figure.",
  ];

  return {
    status,
    lines,
    publishedSubtotalAud,
    quoteRequiredCount,
    freightLines,
    headline,
    subline,
    gstStatement: PRICING_META.gstStatement,
    notes,
  };
}
