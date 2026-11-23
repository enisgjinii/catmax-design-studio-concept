import { create } from "zustand";

/** DOM nodes for dimension labels, keyed by id. The in-canvas projector moves them every frame. */
export const labelRegistry = new Map<string, HTMLElement>();

export interface SlotTip {
  x: number;
  y: number;
  title: string;
  message: string;
  ok: boolean;
}

/** Tooltip for the 3D slot markers, rendered as ordinary DOM outside the canvas. */
export const useSlotTip = create<{ tip: SlotTip | null; setTip: (t: SlotTip | null) => void }>((set) => ({
  tip: null,
  setTip: (tip) => set({ tip }),
}));
