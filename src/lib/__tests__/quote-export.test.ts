import { describe, expect, it } from "vitest";
import { PRESETS, defaultConfig } from "@/lib/config/defaults";
import { buildPdf, pdfSafe } from "@/lib/export/pdf";
import { buildModel } from "@/lib/geometry/model";
import { buildQuote } from "@/lib/quote/quote";
import { contactSchema } from "@/lib/quote/contact-schema";
import { postcodeMatchesState, quoteRequestSchema, validatePhoto } from "@/lib/quote/request-schema";
import { getSubmitter, previewOnlySubmitter } from "@/lib/quote/submit";
import { buildSummary, summaryText } from "@/lib/quote/summary";

const valid = {
  firstName: "Sam", lastName: "Lee", email: "sam@example.com", phone: "0412 345 678",
  suburb: "Bowen Hills", state: "QLD", postcode: "4006", enclosureType: "backyard",
  numberOfCats: "2", location: "backyard", requirements: "", consent: true,
};

describe("postcode and request validation", () => {
  it("matches postcodes to states", () => {
    expect(postcodeMatchesState("4006", "QLD")).toBe(true);
    expect(postcodeMatchesState("2000", "NSW")).toBe(true);
    expect(postcodeMatchesState("2601", "ACT")).toBe(true);
    expect(postcodeMatchesState("3000", "QLD")).toBe(false);
    expect(postcodeMatchesState("abcd", "QLD")).toBe(false);
  });

  it("accepts a valid request and rejects each broken field with a human message", () => {
    expect(quoteRequestSchema.safeParse(valid).success).toBe(true);
    const bad = quoteRequestSchema.safeParse({ ...valid, firstName: "", email: "nope", phone: "123", postcode: "12", consent: false });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      const msgs = Object.fromEntries(bad.error.issues.map((i) => [i.path[0], i.message]));
      expect(msgs.firstName).toMatch(/first name/i);
      expect(msgs.email).toMatch(/valid email/i);
      expect(msgs.phone).toMatch(/Australian phone/i);
      expect(msgs.postcode).toMatch(/4-digit/);
      expect(msgs.consent).toMatch(/tick/i);
    }
  });

  it("flags a postcode/state mismatch on the postcode field", () => {
    const r = quoteRequestSchema.safeParse({ ...valid, state: "NSW" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["postcode"]);
  });

  it("accepts common Australian phone formats", () => {
    for (const p of ["0412 345 678", "0412345678", "+61 412 345 678", "(07) 3123 4567", "1300306605".replace("1300", "0730")]) {
      expect(quoteRequestSchema.safeParse({ ...valid, phone: p }).success, p).toBe(true);
    }
  });

  it("validates the contact form the same way", () => {
    expect(contactSchema.safeParse({ name: "A", email: "a@b.co", state: "VIC", postcode: "3000", topic: "quote", message: "Hello there, please help", consent: true }).success).toBe(true);
    expect(contactSchema.safeParse({ name: "A", email: "a@b.co", state: "VIC", postcode: "3000", topic: "quote", message: "short", consent: true }).success).toBe(false);
  });

  it("validates reference photos", () => {
    expect(validatePhoto({ name: "a.jpg", size: 1000, type: "image/jpeg" }, 0)).toBeNull();
    expect(validatePhoto({ name: "a.pdf", size: 1000, type: "application/pdf" }, 0)).toMatch(/isn’t a JPEG/);
    expect(validatePhoto({ name: "big.jpg", size: 6 * 1024 * 1024, type: "image/jpeg" }, 0)).toMatch(/5 MB/);
    expect(validatePhoto({ name: "d.jpg", size: 10, type: "image/jpeg" }, 3)).toMatch(/up to 3/);
  });
});

describe("submission safety", () => {
  it("never transmits by default", async () => {
    expect(getSubmitter().transmits).toBe(false);
    const r = await previewOnlySubmitter.submit({} as never);
    expect(r.kind).toBe("preview-only");
  });
});

describe("summary and PDF", () => {
  const cfg = PRESETS.find((p) => p.id === "caboodle-maxi-garden")!.config;
  const model = buildModel(cfg);
  const quote = buildQuote(cfg, model);
  const summary = buildSummary(cfg, model, quote, undefined, new Date("2026-11-22T10:00:00Z"));

  it("summary carries exact dimensions, accessories and the disclaimer", () => {
    const text = summaryText(summary);
    expect(text).toContain("4.00 m wide × 1.80 m deep × 1.50 m high");
    expect(text).toContain("Catmax Caboodle Catwalk");
    expect(text).toMatch(/NOT AN OFFICIAL CATMAX QUOTATION/);
    expect(text).toMatch(/Independent concept by ANEN Builds/);
    expect(summary.pricing.lines.some((l) => l.amount === "Quote required")).toBe(true);
    expect(text).toContain("$1,540");
  });

  it("builds a multi-section PDF with correct dimensions and no official-quote claim", async () => {
    const doc = await buildPdf({ summary });
    const raw = doc.output();
    expect(raw.startsWith("%PDF")).toBe(true);
    expect(raw).toContain("4.00 m");
    expect(raw).toContain("1.80 m");
    expect(raw).toContain("1.50 m");
    expect(raw).toContain("Maxi-Caboodle");
    expect(raw).toContain("Quote required");
    expect(raw).toContain("NOT AN OFFICIAL CATMAX QUOTATION");
    expect(raw).toMatch(/Page 1 of \d/);
  });

  it("paginates long accessory lists without losing rows", async () => {
    let c = defaultConfig("backyard");
    c = { ...c, accessories: Array.from({ length: 30 }, (_, i) => ({ id: `zip-${i + 1}`, type: "zip" as const, slotId: null, option: 0 })) };
    const m = buildModel(c);
    const s = buildSummary(c, m, buildQuote(c, m));
    const doc = await buildPdf({ summary: s });
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    expect((doc.output().match(/Catmax zip/g) ?? []).length).toBeGreaterThanOrEqual(30);
  });

  it("normalises characters outside WinAnsi", () => {
    expect(pdfSafe("4 × 3 – “quote” ’s")).toBe('4 x 3 - "quote" \'s');
  });
});
