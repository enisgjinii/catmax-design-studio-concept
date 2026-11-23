import { parseEnvelope, toEnvelope } from "@/lib/config/serialize";
import type { DesignConfig } from "@/lib/config/types";

const DRAFT_KEY = "catmax-concept:draft:v1";
const SAVED_KEY = "catmax-concept:saved:v1";

export interface SavedDesign {
  id: string;
  name: string;
  savedAt: string;
  config: DesignConfig;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadDraft(): { config: DesignConfig | null; corrupted: boolean } {
  const s = storage();
  if (!s) return { config: null, corrupted: false };
  try {
    const raw = s.getItem(DRAFT_KEY);
    if (!raw) return { config: null, corrupted: false };
    const r = parseEnvelope(JSON.parse(raw));
    if (r.ok) return { config: r.config, corrupted: false };
    s.removeItem(DRAFT_KEY);
    return { config: null, corrupted: true };
  } catch {
    try {
      s.removeItem(DRAFT_KEY);
    } catch {
      /* storage unavailable */
    }
    return { config: null, corrupted: true };
  }
}

export function saveDraft(config: DesignConfig): void {
  try {
    storage()?.setItem(DRAFT_KEY, JSON.stringify(toEnvelope(config)));
  } catch {
    /* quota or blocked storage: the design simply isn't persisted */
  }
}

export function loadSaved(): { designs: SavedDesign[]; dropped: number } {
  const s = storage();
  if (!s) return { designs: [], dropped: 0 };
  try {
    const raw = s.getItem(SAVED_KEY);
    if (!raw) return { designs: [], dropped: 0 };
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) {
      s.removeItem(SAVED_KEY);
      return { designs: [], dropped: 1 };
    }
    const designs: SavedDesign[] = [];
    let dropped = 0;
    for (const item of arr) {
      if (item && typeof item === "object" && typeof (item as SavedDesign).id === "string") {
        const r = parseEnvelope({ app: "catmax-concept", version: (item as { version?: number }).version ?? 1, config: (item as SavedDesign).config });
        if (r.ok) {
          designs.push({
            id: String((item as SavedDesign).id).slice(0, 40),
            name: String((item as SavedDesign).name ?? r.config.name).slice(0, 60),
            savedAt: typeof (item as SavedDesign).savedAt === "string" ? (item as SavedDesign).savedAt : new Date(0).toISOString(),
            config: r.config,
          });
          continue;
        }
      }
      dropped++;
    }
    return { designs, dropped };
  } catch {
    try {
      s.removeItem(SAVED_KEY);
    } catch {
      /* ignore */
    }
    return { designs: [], dropped: 1 };
  }
}

export function persistSaved(designs: SavedDesign[]): boolean {
  try {
    const s = storage();
    if (!s) return false;
    s.setItem(SAVED_KEY, JSON.stringify(designs.map((d) => ({ ...d, version: 1 }))));
    return true;
  } catch {
    return false;
  }
}
