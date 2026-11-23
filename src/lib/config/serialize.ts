import { finalizeConfig } from "./normalize";
import { designSchema, envelopeSchema } from "./schema";
import { SCHEMA_VERSION, type DesignConfig } from "./types";

export const SHARE_PARAM = "d";
const MAX_TOKEN_CHARS = 12000;

export type DecodeResult =
  | { ok: true; config: DesignConfig; notes: string[] }
  | { ok: false; error: string };

const toB64Url = (s: string): string => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
};

const fromB64Url = (t: string): string => {
  const pad = t.length % 4 === 0 ? "" : "=".repeat(4 - (t.length % 4));
  const bin = atob(t.replaceAll("-", "+").replaceAll("_", "/") + pad);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

/** Only validated, non-sensitive design state is serialised: no contact details, ever. */
export function toEnvelope(config: DesignConfig): { app: "catmax-concept"; version: number; config: DesignConfig } {
  return { app: "catmax-concept", version: SCHEMA_VERSION, config };
}

export function encodeDesign(config: DesignConfig): string {
  return toB64Url(JSON.stringify(toEnvelope(config)));
}

/** Parse arbitrary JSON (from a link, localStorage or an import) into a finalised config. */
export function parseEnvelope(raw: unknown): DecodeResult {
  const env = envelopeSchema.safeParse(raw);
  if (!env.success) return { ok: false, error: "This doesn’t look like a design from this tool." };
  if (env.data.version > SCHEMA_VERSION) {
    return { ok: false, error: "This design was made with a newer version of the configurator and can’t be opened here." };
  }
  const migrated = migrate(env.data.version, env.data.config);
  const cfg = designSchema.safeParse(migrated);
  if (!cfg.success) return { ok: false, error: "This design is damaged or incomplete, so it couldn’t be restored." };
  const { config, notes } = finalizeConfig(cfg.data as DesignConfig);
  return { ok: true, config, notes };
}

/** Upgrade older schema versions to the current one. Version 1 is current: nothing to do yet. */
function migrate(version: number, config: unknown): unknown {
  switch (version) {
    case 1:
      return config;
    default:
      return config;
  }
}

export function decodeDesign(token: string): DecodeResult {
  if (!token || token.length > MAX_TOKEN_CHARS) return { ok: false, error: "That design link is empty or too long." };
  try {
    return parseEnvelope(JSON.parse(fromB64Url(token.trim())));
  } catch {
    return { ok: false, error: "That design link is damaged and couldn’t be read." };
  }
}

export function exportJson(config: DesignConfig, extra?: Record<string, unknown>): string {
  return JSON.stringify(
    {
      ...toEnvelope(config),
      exportedAt: new Date().toISOString(),
      note: "Design data from an independent concept by ANEN Builds. Not an official CATMAX quotation.",
      ...extra,
    },
    null,
    2,
  );
}

/** Stable short reference derived from the design itself (name excluded). */
export function designReference(config: DesignConfig): string {
  const { name: _name, ...rest } = config;
  void _name;
  const json = JSON.stringify(rest);
  let h = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    h ^= json.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `CMX-${h.toString(16).toUpperCase().padStart(8, "0")}`;
}
