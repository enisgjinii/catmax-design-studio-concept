import { z } from "zod";

export const AU_STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"] as const;
export type AuState = (typeof AU_STATES)[number];

/** Published Australia Post postcode ranges, by state. Used only to catch obvious typos. */
const RANGES: Record<AuState, [number, number][]> = {
  ACT: [[200, 299], [2600, 2618], [2900, 2920]],
  NSW: [[1000, 2599], [2619, 2899], [2921, 2999]],
  NT: [[800, 999]],
  QLD: [[4000, 4999], [9000, 9999]],
  SA: [[5000, 5999]],
  TAS: [[7000, 7999]],
  VIC: [[3000, 3999], [8000, 8999]],
  WA: [[6000, 6999]],
};

export function postcodeMatchesState(postcode: string, state: AuState): boolean {
  if (!/^\d{4}$/.test(postcode)) return false;
  const n = Number(postcode);
  return RANGES[state].some(([a, b]) => n >= a && n <= b);
}

export const INSTALL_LOCATIONS = [
  { value: "backyard", label: "Backyard / garden" },
  { value: "patio", label: "Patio or veranda" },
  { value: "balcony", label: "Balcony" },
  { value: "side", label: "Side passage" },
  { value: "courtyard", label: "Courtyard" },
  { value: "other", label: "Somewhere else" },
] as const;

export const ENCLOSURE_TYPE_OPTIONS = [
  { value: "backyard", label: "Custom backyard CLEARNET enclosure" },
  { value: "patio", label: "Patio / veranda enclosure" },
  { value: "balcony", label: "Balcony enclosure" },
  { value: "caboodle", label: "Freestanding Caboodle" },
  { value: "unsure", label: "Not sure yet" },
] as const;

const phone = z
  .string()
  .trim()
  .min(1, "Enter a phone number")
  .refine((v) => /^(?:\+?61|0)[2-478]\d{8}$/.test(v.replace(/[\s()-]/g, "")), "Enter an Australian phone number, e.g. 0412 345 678");

export const quoteRequestSchema = z
  .object({
    firstName: z.string().trim().min(1, "Enter your first name").max(60, "That’s a bit long: please shorten it"),
    lastName: z.string().trim().min(1, "Enter your last name").max(60, "That’s a bit long: please shorten it"),
    email: z.string().trim().min(1, "Enter your email address").max(120).email("Enter a valid email address, like name@example.com"),
    phone,
    suburb: z.string().trim().min(1, "Enter your suburb").max(80),
    state: z.enum(AU_STATES, { error: "Choose your state or territory" }),
    postcode: z.string().trim().regex(/^\d{4}$/, "Enter a 4-digit Australian postcode"),
    enclosureType: z.enum(["backyard", "patio", "balcony", "caboodle", "unsure"]),
    numberOfCats: z.string().regex(/^([1-9]|1\d|20)$/, "Choose how many cats (1–20)"),
    location: z.enum(["backyard", "patio", "balcony", "side", "courtyard", "other"], { error: "Choose where it would be installed" }),
    requirements: z.string().trim().max(1500, "Please keep this under 1,500 characters").optional(),
    consent: z.boolean().refine((v) => v === true, { message: "Please tick this box to continue" }),
  })
  .superRefine((v, ctx) => {
    if (/^\d{4}$/.test(v.postcode) && !postcodeMatchesState(v.postcode, v.state)) {
      ctx.addIssue({ code: "custom", path: ["postcode"], message: `That postcode doesn’t look like it’s in ${v.state}` });
    }
  });

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;

export const PHOTO_RULES = { maxFiles: 3, maxBytes: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp", "image/heic"] } as const;

export function validatePhoto(file: { name: string; size: number; type: string }, existing: number): string | null {
  if (existing >= PHOTO_RULES.maxFiles) return `You can add up to ${PHOTO_RULES.maxFiles} photos.`;
  if (!(PHOTO_RULES.types as readonly string[]).includes(file.type)) return `“${file.name}” isn’t a JPEG, PNG, WebP or HEIC image.`;
  if (file.size > PHOTO_RULES.maxBytes) return `“${file.name}” is larger than 5 MB. CATMAX asks for photos under 5 MB.`;
  return null;
}
