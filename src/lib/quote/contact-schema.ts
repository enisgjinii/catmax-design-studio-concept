import { z } from "zod";
import { AU_STATES, postcodeMatchesState } from "./request-schema";

export const contactSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(80),
    email: z.string().trim().min(1, "Enter your email address").email("Enter a valid email address, like name@example.com"),
    state: z.enum(AU_STATES, { error: "Choose your state or territory" }),
    postcode: z.string().trim().regex(/^\d{4}$/, "Enter a 4-digit Australian postcode"),
    topic: z.enum(["quote", "caboodle", "accessories", "other"], { error: "Choose a topic" }),
    message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(1500, "Please keep this under 1,500 characters"),
    consent: z.boolean().refine((v) => v === true, { message: "Please tick this box to continue" }),
  })
  .superRefine((v, ctx) => {
    if (/^\d{4}$/.test(v.postcode) && !postcodeMatchesState(v.postcode, v.state)) {
      ctx.addIssue({ code: "custom", path: ["postcode"], message: `That postcode doesn’t look like it’s in ${v.state}` });
    }
  });

export type ContactInput = z.infer<typeof contactSchema>;
