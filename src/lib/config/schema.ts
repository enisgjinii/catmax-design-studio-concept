import { z } from "zod";
import { SCHEMA_VERSION } from "./types";

const kind = z.enum(["backyard", "patio", "balcony", "caboodle"]);
const surface = z.enum(["back", "front", "left", "right"]);
const mm = z.number().finite().min(0).max(100000);

export const accessorySchema = z.object({
  id: z.string().min(1).max(40),
  type: z.enum([
    "enclosure-catwalk", "caboodle-catwalk", "steps", "ramp", "spiral-post", "pethouse",
    "net-guard", "zip", "tunnel", "shade-cover",
  ]),
  slotId: z.string().max(60).nullable(),
  option: z.number().finite().min(0).max(100000),
});

export const designSchema = z.object({
  v: z.literal(SCHEMA_VERSION),
  name: z.string().max(120),
  kind,
  widthMm: mm,
  depthMm: mm,
  heightMm: mm,
  wallHeightMm: mm,
  variant: z.enum(["micro", "mini", "maxi", "super"]),
  site: z.object({
    positionMm: z.number().finite().min(-100000).max(100000),
    distanceMm: z.number().finite().min(-100000).max(100000),
    rotationDeg: z.number().finite().min(-3600).max(3600),
  }),
  finish: z.object({
    frame: z.enum(["galvanised", "black", "white", "sandstone"]),
    net: z.enum(["black", "white", "sandstone"]),
  }),
  access: z.object({
    kind: z.enum(["zip", "door"]),
    surface,
    positionMm: z.number().finite().min(-100000).max(100000),
    catFlap: z.boolean(),
  }),
  accessories: z.array(accessorySchema).max(30),
});

export type DesignInput = z.infer<typeof designSchema>;

/** The versioned envelope used for share links, saved designs and JSON export. */
export const envelopeSchema = z.object({
  app: z.literal("catmax-concept"),
  version: z.number().int().min(1),
  config: z.unknown(),
});
