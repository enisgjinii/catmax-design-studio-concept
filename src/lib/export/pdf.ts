import type { jsPDF as JsPDF } from "jspdf";
import { CONCEPT_DISCLAIMER } from "@/lib/catalog/sources";
import { formatMm } from "@/lib/units";
import type { QuoteRequestSummary } from "@/lib/quote/summary";

/** jsPDF's built-in fonts are WinAnsi-only: normalise typographic characters so nothing renders as tofu. */
export const pdfSafe = (s: string): string =>
  s
    .replaceAll("×", "x")
    .replaceAll("–", "-")
    .replaceAll("—", "-")
    .replaceAll("’", "'")
    .replaceAll("‘", "'")
    .replaceAll("“", '"')
    .replaceAll("”", '"')
    .replaceAll("·", "|")
    .replaceAll("…", "...")
    .replaceAll("≈", "~");

const INK: [number, number, number] = [27, 36, 32];
const MUTED: [number, number, number] = [86, 98, 91];
const ACCENT: [number, number, number] = [44, 88, 72];
const RULE: [number, number, number] = [217, 210, 195];
const PAGE = { w: 210, h: 297, m: 16 };

export interface PdfInput {
  summary: QuoteRequestSummary;
  /** data: URL of the 3D view, if available. */
  screenshot?: string | null;
}

export async function buildPdf({ summary, screenshot }: PdfInput): Promise<JsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: false });
  doc.setProperties({ title: `Design summary ${summary.reference}`, subject: "Independent concept - not an official CATMAX quotation", creator: "ANEN Builds concept" });
  let y = PAGE.m;
  const W = PAGE.w - PAGE.m * 2;
  const t = (s: string) => pdfSafe(s);

  const ensure = (h: number) => {
    if (y + h > PAGE.h - 22) {
      doc.addPage();
      y = PAGE.m;
    }
  };
  const text = (s: string, x: number, size = 10, style: "normal" | "bold" = "normal", color = INK, maxW = W) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(t(s), maxW) as string[];
    const lh = size * 0.4;
    ensure(lines.length * lh + 1);
    doc.text(lines, x, y + size * 0.3);
    y += lines.length * lh;
    return lines.length;
  };
  const rule = () => {
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.2);
    doc.line(PAGE.m, y, PAGE.w - PAGE.m, y);
    y += 3;
  };
  const heading = (s: string) => {
    ensure(14);
    y += 3;
    text(s.toUpperCase(), PAGE.m, 8.5, "bold", ACCENT);
    y += 1;
    rule();
  };
  const row = (a: string, b: string, aw = 52) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const bl = doc.splitTextToSize(t(b), W - aw) as string[];
    ensure(bl.length * 4.2 + 1);
    doc.setTextColor(...MUTED);
    doc.text(t(a), PAGE.m, y + 3.2);
    doc.setTextColor(...INK);
    doc.text(bl, PAGE.m + aw, y + 3.2);
    y += Math.max(1, bl.length) * 4.2 + 0.8;
  };

  // Header
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, PAGE.w, 8, "F");
  y = 14;
  text("Cat enclosure design summary", PAGE.m, 20, "bold");
  y += 1;
  text("INDEPENDENT CONCEPT BY ANEN BUILDS. NOT AN OFFICIAL CATMAX QUOTATION.", PAGE.m, 8.5, "bold", [160, 96, 63]);
  y += 3;
  row("Design", summary.design.name);
  row("Reference", summary.reference);
  row("Date", new Date(summary.createdAt).toLocaleDateString("en-AU", { dateStyle: "long" }));

  // Screenshot
  if (screenshot) {
    try {
      const p = doc.getImageProperties(screenshot);
      const w = W;
      const h = Math.min(95, (p.height / p.width) * w);
      ensure(h + 4);
      y += 2;
      doc.addImage(screenshot, "JPEG", PAGE.m, y, w, h, undefined, "FAST");
      y += h + 1;
      text("3D view of the design as configured. Illustrative; not a technical drawing.", PAGE.m, 7.5, "normal", MUTED);
    } catch {
      /* skip an unreadable screenshot rather than fail the export */
    }
  }

  const d = summary.design;
  heading("Enclosure");
  row("Type", d.variant ? `${d.kind} - ${d.variant}` : d.kind);
  row("Width", formatMm(d.widthMm));
  row("Depth", formatMm(d.depthMm));
  row(d.wallHeightMm ? "Height (outer edge)" : "Height", formatMm(d.heightMm));
  if (d.wallHeightMm) row("Height at gutter", formatMm(d.wallHeightMm));
  row("Frame finish", d.frameFinish);
  row("Net tone", d.netTone);
  row("Access", `${d.access}${d.catFlap ? "; cat flap to house" : ""}`);

  heading("Accessories");
  if (d.accessories.length === 0) row("None selected", "");
  d.accessories.forEach((a) => row(a.name, `${a.option} - ${a.position}`, 62));

  heading("Pricing status");
  text(summary.pricing.headline, PAGE.m, 13, "bold");
  y += 1;
  text(summary.pricing.subline, PAGE.m, 9.5, "normal", MUTED);
  y += 2;
  summary.pricing.lines.forEach((l) => {
    const left = `${l.qty > 1 ? `${l.qty} x ` : ""}${l.label}${l.detail ? ` (${l.detail})` : ""}`;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(t(left), W - 48) as string[];
    ensure(lines.length * 4.2 + 1);
    doc.setTextColor(...INK);
    doc.text(lines, PAGE.m, y + 3.2);
    doc.text(t(l.amount), PAGE.w - PAGE.m, y + 3.2, { align: "right" });
    y += lines.length * 4.2 + 0.8;
  });
  y += 1;
  summary.pricing.notes.forEach((n) => text(`- ${n}`, PAGE.m, 8.5, "normal", MUTED));

  if (summary.customer) {
    const c = summary.customer;
    heading("Customer details (as entered, not sent)");
    row("Name", `${c.firstName} ${c.lastName}`);
    row("Email", c.email);
    row("Phone", c.phone);
    row("Location", `${c.suburb} ${c.state} ${c.postcode}`);
    row("Cats", c.numberOfCats);
    row("Install location", c.location);
    if (c.requirements) row("Requirements", c.requirements);
    if (c.photoNames.length) row("Photos", `${c.photoNames.join(", ")} (attach separately)`);
  }

  heading("Assumptions and limits");
  [
    "Dimensions and ranges are demonstration values, not CATMAX engineering limits.",
    "Post spacing, rafters and fixings are schematic. No structural approval is implied.",
    "Installation, travel and site-specific work are not included in any figure.",
    "Final design and pricing are confirmed by CATMAX after consultation.",
  ].forEach((s) => text(`- ${s}`, PAGE.m, 9, "normal", INK));

  // Footers
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...RULE);
    doc.line(PAGE.m, PAGE.h - 18, PAGE.w - PAGE.m, PAGE.h - 18);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(t(CONCEPT_DISCLAIMER), W - 24) as string[], PAGE.m, PAGE.h - 14.5);
    doc.text(`Page ${i} of ${pages}`, PAGE.w - PAGE.m, PAGE.h - 14.5, { align: "right" });
  }
  return doc;
}

export async function pdfBlob(input: PdfInput): Promise<Blob> {
  const doc = await buildPdf(input);
  return doc.output("blob");
}
