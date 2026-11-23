import { ACCESSORY_BY_ID } from "@/lib/catalog/accessories";
import { CABOODLES, KIND_LABEL } from "@/lib/catalog/products";
import { CONCEPT_DISCLAIMER } from "@/lib/catalog/sources";
import { designReference } from "@/lib/config/serialize";
import type { DesignConfig } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { resolvePlacements } from "@/lib/geometry/placement";
import { formatAud, formatMm } from "@/lib/units";
import type { QuoteSummary } from "./quote";
import type { QuoteRequestInput } from "./request-schema";

export interface AccessoryRow {
  name: string;
  option: string;
  position: string;
}

export interface QuoteRequestSummary {
  reference: string;
  createdAt: string;
  disclaimer: string;
  design: {
    name: string;
    kind: string;
    variant?: string;
    widthMm: number;
    depthMm: number;
    heightMm: number;
    wallHeightMm?: number;
    frameFinish: string;
    netTone: string;
    access: string;
    catFlap: boolean;
    accessories: AccessoryRow[];
  };
  pricing: {
    status: QuoteSummary["status"];
    headline: string;
    subline: string;
    publishedSubtotalAud: number | null;
    lines: { label: string; detail?: string; qty: number; amount: string }[];
    notes: string[];
  };
  customer?: Omit<QuoteRequestInput, "consent"> & { consentAcknowledged: boolean; photoNames: string[] };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function accessoryRows(config: DesignConfig, model: EnclosureModel): AccessoryRow[] {
  return resolvePlacements(model, config.accessories).map((p) => {
    const def = ACCESSORY_BY_ID[p.inst.type];
    const opt = def.options.find((o) => o.value === p.inst.option)?.label ?? "Standard";
    return { name: def.name, option: opt, position: p.slot?.label ?? "No valid position" };
  });
}

export function buildSummary(
  config: DesignConfig,
  model: EnclosureModel,
  quote: QuoteSummary,
  customer?: QuoteRequestSummary["customer"],
  now: Date = new Date(),
): QuoteRequestSummary {
  const d = model.dims;
  return {
    reference: designReference(config),
    createdAt: now.toISOString(),
    disclaimer: CONCEPT_DISCLAIMER,
    design: {
      name: config.name,
      kind: KIND_LABEL[config.kind],
      variant: config.kind === "caboodle" ? CABOODLES[config.variant].name : undefined,
      widthMm: d.widthMm,
      depthMm: d.depthMm,
      heightMm: d.heightMm,
      wallHeightMm: config.kind === "backyard" ? d.wallHeightMm : undefined,
      frameFinish: cap(config.finish.frame),
      netTone: cap(config.finish.net),
      access: `${config.access.kind === "door" ? "Door" : "Zip"} on the ${config.access.surface === "back" ? "back" : config.access.surface}`,
      catFlap: config.access.catFlap,
      accessories: accessoryRows(config, model),
    },
    pricing: {
      status: quote.status,
      headline: quote.headline,
      subline: quote.subline,
      publishedSubtotalAud: quote.publishedSubtotalAud,
      lines: quote.lines.map((l) => ({
        label: l.label,
        detail: l.detail,
        qty: l.qty,
        amount: l.status === "included" ? "Included" : l.amountAud === null || l.status === "quote-required" ? "Quote required" : `${formatAud(l.amountAud)}${l.status === "published-average" ? " (avg rate)" : ""}${l.freight ? " + freight" : ""}`,
      })),
      notes: quote.notes,
    },
    customer,
  };
}

export function summaryText(s: QuoteRequestSummary): string {
  const d = s.design;
  const out: string[] = [
    "CAT ENCLOSURE DESIGN SUMMARY (DEMO — NOT AN OFFICIAL CATMAX QUOTATION)",
    `Reference: ${s.reference}`,
    `Date: ${new Date(s.createdAt).toLocaleDateString("en-AU", { dateStyle: "long" })}`,
    "",
    `Design: ${d.name}`,
    `Type: ${d.kind}${d.variant ? ` (${d.variant})` : ""}`,
    `Size: ${formatMm(d.widthMm)} wide × ${formatMm(d.depthMm)} deep × ${formatMm(d.heightMm)} high${d.wallHeightMm ? ` (gutter height ${formatMm(d.wallHeightMm)})` : ""}`,
    `Frame: ${d.frameFinish} · Net tone: ${d.netTone}`,
    `Access: ${d.access}${d.catFlap ? " · cat flap to house" : ""}`,
    "",
    "Accessories:",
    ...(d.accessories.length ? d.accessories.map((a) => `  - ${a.name} (${a.option}) — ${a.position}`) : ["  none"]),
    "",
    `Pricing: ${s.pricing.headline}`,
    s.pricing.subline,
    ...s.pricing.lines.map((l) => `  - ${l.qty > 1 ? `${l.qty} × ` : ""}${l.label}${l.detail ? ` (${l.detail})` : ""}: ${l.amount}`),
    ...s.pricing.notes.map((n) => `  * ${n}`),
  ];
  if (s.customer) {
    const c = s.customer;
    out.push(
      "",
      "Customer:",
      `  ${c.firstName} ${c.lastName} · ${c.email} · ${c.phone}`,
      `  ${c.suburb} ${c.state} ${c.postcode}`,
      `  Cats: ${c.numberOfCats} · Location: ${c.location} · Enclosure: ${c.enclosureType}`,
      ...(c.requirements ? [`  Requirements: ${c.requirements}`] : []),
      ...(c.photoNames.length ? [`  Photos to attach separately: ${c.photoNames.join(", ")}`] : []),
    );
  }
  out.push("", s.disclaimer);
  return out.join("\n");
}
