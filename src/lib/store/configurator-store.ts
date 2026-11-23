"use client";

import { create } from "zustand";
import { ACCESSORY_BY_ID } from "@/lib/catalog/accessories";
import { DEFAULT_NAMES, defaultConfig, presetById } from "@/lib/config/defaults";
import { addAccessory, addBlockedReason, finalizeConfig } from "@/lib/config/normalize";
import { decodeDesign, SHARE_PARAM } from "@/lib/config/serialize";
import type { AccessoryTypeId, DesignConfig, EnclosureKind } from "@/lib/config/types";
import { slotProblems } from "@/lib/geometry/placement";
import { buildModel } from "@/lib/geometry/model";
import { loadDraft, loadSaved, persistSaved, saveDraft, type SavedDesign } from "./persist";

export type CameraView = "perspective" | "front" | "side" | "top" | "fit";
export interface CameraCommand {
  id: number;
  view: CameraView;
}

const HISTORY_LIMIT = 60;
/** Consecutive adjustments of the same control merge into ONE undo step until this much idle time. */
const COALESCE_MS = 4000;

interface State {
  config: DesignConfig;
  past: DesignConfig[];
  future: DesignConfig[];
  lastKey: string | null;
  lastAt: number;
  /** Plain-language explanation of automatic adjustments from the last change. */
  notes: string[];
  /** Polite screen-reader announcement. */
  announcement: string;
  saved: SavedDesign[];
  /** Messages about recovered / corrupted data. */
  notices: string[];
  hydrated: boolean;
  selectedAccessoryId: string | null;
  camera: CameraCommand;
  autoRotate: boolean;
  showDimensions: boolean;
  /** Increments whenever the user starts a new design, so the scene can reframe. */
  designEpoch: number;
  /** Render-only mode used to generate gallery images. */
  captureMode: boolean;

  hydrate: (search: string) => void;
  dismissNotices: () => void;
  announce: (msg: string) => void;
  setKind: (kind: EnclosureKind) => void;
  update: (fn: (c: DesignConfig) => DesignConfig, opts?: { key?: string; announce?: string }) => void;
  addAccessory: (type: AccessoryTypeId, option?: number) => string | null;
  removeAccessory: (id: string) => void;
  removeLastOfType: (type: AccessoryTypeId) => void;
  setAccessoryOption: (id: string, option: number) => void;
  moveAccessory: (id: string, slotId: string) => string | null;
  selectAccessory: (id: string | null) => void;
  loadConfig: (config: DesignConfig, announce?: string) => void;
  loadPreset: (id: string) => void;
  reset: () => void;
  undo: () => void;
  redo: () => void;
  rename: (name: string) => void;
  saveCurrent: () => SavedDesign | null;
  openSaved: (id: string) => void;
  duplicateSaved: (id: string) => void;
  deleteSaved: (id: string) => void;
  setCamera: (view: CameraView) => void;
  toggleAutoRotate: () => void;
  toggleDimensions: () => void;
}

const uid = () => `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const useConfigurator = create<State>((set, get) => {
  /** Apply a new config, recording history. */
  const commit = (next: DesignConfig, notes: string[], opts?: { key?: string; announce?: string; reframe?: boolean }) => {
    const s = get();
    if (JSON.stringify(next) === JSON.stringify(s.config)) {
      if (notes.length) set({ notes });
      return;
    }
    const now = Date.now();
    const coalesce = !!opts?.key && opts.key === s.lastKey && now - s.lastAt < COALESCE_MS;
    const past = coalesce ? s.past : [...s.past, s.config].slice(-HISTORY_LIMIT);
    saveDraft(next);
    set({
      config: next,
      past,
      future: [],
      lastKey: opts?.key ?? null,
      lastAt: now,
      notes,
      announcement: opts?.announce ?? s.announcement,
      selectedAccessoryId:
        s.selectedAccessoryId && next.accessories.some((a) => a.id === s.selectedAccessoryId) ? s.selectedAccessoryId : null,
      designEpoch: opts?.reframe ? s.designEpoch + 1 : s.designEpoch,
    });
  };

  return {
    config: defaultConfig("backyard"),
    past: [],
    future: [],
    lastKey: null,
    lastAt: 0,
    notes: [],
    announcement: "",
    saved: [],
    notices: [],
    hydrated: false,
    selectedAccessoryId: null,
    camera: { id: 0, view: "perspective" },
    autoRotate: false,
    showDimensions: true,
    designEpoch: 0,
    captureMode: false,

    hydrate: (search) => {
      if (get().hydrated) return;
      const notices: string[] = [];
      const params = new URLSearchParams(search);
      const { designs, dropped } = loadSaved();
      if (dropped > 0) notices.push(`${dropped} saved design${dropped === 1 ? "" : "s"} could not be read and ${dropped === 1 ? "was" : "were"} skipped.`);

      let config: DesignConfig | null = null;
      let notes: string[] = [];
      const token = params.get(SHARE_PARAM);
      if (token) {
        const r = decodeDesign(token);
        if (r.ok) {
          config = r.config;
          notes = r.notes;
          notices.push("Opened the shared design.");
        } else {
          notices.push(`${r.error} Showing your last design instead.`);
        }
      }
      if (!config) {
        const presetId = params.get("preset");
        const kind = params.get("kind") as EnclosureKind | null;
        const preset = presetId ? presetById(presetId) : undefined;
        if (preset) config = preset.config;
        else if (kind && ["backyard", "patio", "balcony", "caboodle"].includes(kind)) config = defaultConfig(kind);
      }
      if (!config) {
        const draft = loadDraft();
        if (draft.corrupted) notices.push("Your previous draft was damaged and has been reset.");
        config = draft.config ?? defaultConfig("backyard");
      }
      saveDraft(config);
      set({ config, notes, saved: designs, notices, hydrated: true, designEpoch: get().designEpoch + 1 });
    },
    dismissNotices: () => set({ notices: [] }),
    announce: (announcement) => set({ announcement }),

    setKind: (kind) => {
      const cur = get().config;
      if (cur.kind === kind) return;
      const fresh = defaultConfig(kind);
      const nameWasDefault = Object.values(DEFAULT_NAMES).includes(cur.name);
      const r = finalizeConfig({
        ...fresh,
        name: nameWasDefault ? fresh.name : cur.name,
        finish: cur.finish,
        accessories: cur.accessories.map((a) => ({ ...a, slotId: null })),
      });
      commit(r.config, r.notes, { announce: `Switched to ${DEFAULT_NAMES[kind]}.`, reframe: true });
    },

    update: (fn, opts) => {
      const r = finalizeConfig(fn(get().config));
      commit(r.config, r.notes, opts);
    },

    addAccessory: (type, option) => {
      const res = addAccessory(get().config, type, option);
      if (!res.ok) {
        set({ announcement: res.reason });
        return res.reason;
      }
      commit(res.config, res.notes, { announce: `${ACCESSORY_BY_ID[type].name} added.` });
      const added = res.config.accessories.filter((a) => a.type === type).at(-1);
      set({ selectedAccessoryId: added?.id ?? null });
      return null;
    },

    removeAccessory: (id) => {
      const c = get().config;
      const a = c.accessories.find((x) => x.id === id);
      if (!a) return;
      const r = finalizeConfig({ ...c, accessories: c.accessories.filter((x) => x.id !== id) });
      commit(r.config, r.notes, { announce: `${ACCESSORY_BY_ID[a.type].name} removed.` });
    },

    removeLastOfType: (type) => {
      const c = get().config;
      const last = [...c.accessories].reverse().find((a) => a.type === type);
      if (last) get().removeAccessory(last.id);
    },

    setAccessoryOption: (id, option) => {
      const c = get().config;
      const r = finalizeConfig({ ...c, accessories: c.accessories.map((a) => (a.id === id ? { ...a, option } : a)) });
      commit(r.config, r.notes, { announce: "Accessory size updated." });
    },

    moveAccessory: (id, slotId) => {
      const c = get().config;
      const inst = c.accessories.find((a) => a.id === id);
      if (!inst) return "Accessory not found.";
      const model = buildModel({ ...c, accessories: [] });
      const problems = slotProblems(model, c.accessories, inst, slotId);
      if (problems.length) {
        set({ announcement: `Can’t move there. ${problems[0]}` });
        return problems[0];
      }
      const slot = model.slots.find((s) => s.id === slotId);
      commit({ ...c, accessories: c.accessories.map((a) => (a.id === id ? { ...a, slotId } : a)) }, [], {
        announce: `${ACCESSORY_BY_ID[inst.type].name} moved to ${slot?.label ?? "new position"}.`,
      });
      return null;
    },

    selectAccessory: (id) => set({ selectedAccessoryId: id }),

    loadConfig: (config, announce) => {
      const r = finalizeConfig(config);
      commit(r.config, r.notes, { announce: announce ?? "Design loaded.", reframe: true });
    },
    loadPreset: (id) => {
      const p = presetById(id);
      if (p) get().loadConfig(p.config, `Loaded ${p.title}.`);
    },
    reset: () => {
      const c = get().config;
      commit(defaultConfig(c.kind), [], { announce: "Design reset to defaults.", reframe: true });
    },

    undo: () => {
      const { past, config, future } = get();
      const prev = past.at(-1);
      if (!prev) return;
      saveDraft(prev);
      set({ config: prev, past: past.slice(0, -1), future: [config, ...future], lastKey: null, announcement: "Undid last change.", notes: [] });
    },
    redo: () => {
      const { past, config, future } = get();
      const next = future[0];
      if (!next) return;
      saveDraft(next);
      set({ config: next, past: [...past, config], future: future.slice(1), lastKey: null, announcement: "Redid change.", notes: [] });
    },

    rename: (name) => {
      const c = get().config;
      const trimmed = name.slice(0, 60);
      if (trimmed === c.name) return;
      commit({ ...c, name: trimmed }, [], { key: "rename" });
    },

    saveCurrent: () => {
      const c = get().config;
      const existing = get().saved.find((d) => d.name === c.name);
      const entry: SavedDesign = { id: existing?.id ?? uid(), name: c.name || "My enclosure", savedAt: new Date().toISOString(), config: c };
      const saved = [entry, ...get().saved.filter((d) => d.id !== entry.id)].slice(0, 30);
      const ok = persistSaved(saved);
      set({
        saved,
        announcement: ok ? `Saved “${entry.name}” on this device.` : "Couldn’t save: browser storage is unavailable.",
        notices: ok ? get().notices : ["Browser storage is unavailable, so this design can’t be saved on this device. Use the share link or JSON export instead."],
      });
      return ok ? entry : null;
    },
    openSaved: (id) => {
      const d = get().saved.find((x) => x.id === id);
      if (d) get().loadConfig(d.config, `Opened “${d.name}”.`);
    },
    duplicateSaved: (id) => {
      const d = get().saved.find((x) => x.id === id);
      if (!d) return;
      const copy: SavedDesign = { ...d, id: uid(), name: `${d.name} copy`.slice(0, 60), savedAt: new Date().toISOString(), config: { ...d.config, name: `${d.name} copy`.slice(0, 60) } };
      const saved = [copy, ...get().saved].slice(0, 30);
      persistSaved(saved);
      set({ saved, announcement: `Duplicated “${d.name}”.` });
    },
    deleteSaved: (id) => {
      const saved = get().saved.filter((x) => x.id !== id);
      persistSaved(saved);
      set({ saved, announcement: "Saved design deleted." });
    },

    setCamera: (view) => set({ camera: { id: get().camera.id + 1, view } }),
    toggleAutoRotate: () => set({ autoRotate: !get().autoRotate }),
    toggleDimensions: () => set({ showDimensions: !get().showDimensions }),
  };
});

export { addBlockedReason };
