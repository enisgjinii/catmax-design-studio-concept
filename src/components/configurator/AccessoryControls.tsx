"use client";

import { Crosshair, Minus, Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { ACCESSORIES, ACCESSORY_BY_ID, type AccessoryDef } from "@/lib/catalog/accessories";
import { RATES } from "@/lib/catalog/rates";
import { addBlockedReason, maxQuantityFor } from "@/lib/config/normalize";
import type { AccessoryInstance, AccessoryTypeId } from "@/lib/config/types";
import { buildModel } from "@/lib/geometry/model";
import { slotProblems, slotsFor } from "@/lib/geometry/placement";
import { useConfigurator } from "@/lib/store/configurator-store";
import { formatAud } from "@/lib/units";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/ui/primitives";

const priceHint = (def: AccessoryDef): string => {
  const ids: Record<AccessoryTypeId, string[]> = {
    "enclosure-catwalk": ["catwalk-800", "catwalk-3200"],
    "caboodle-catwalk": ["caboodle-catwalk"],
    steps: ["step"],
    ramp: ["ramp"],
    "spiral-post": ["spiral-mini", "spiral-maxi"],
    pethouse: ["pethouse-3tier"],
    "net-guard": ["net-guard"],
    zip: ["zip"],
    tunnel: ["tunnel"],
    "shade-cover": ["shade-cover"],
  };
  const rs = ids[def.id].map((i) => RATES[i]);
  if (rs.every((r) => r.amountAud === null)) return "Quote required";
  const amounts = rs.map((r) => r.amountAud ?? 0);
  const unit = rs[0].unit === "per-metre" ? "/m" : "";
  const from = Math.min(...amounts);
  const to = Math.max(...amounts);
  return from === to ? `${formatAud(from)}${unit}` : `${formatAud(from)}–${formatAud(to)}`;
};

function InstanceRow({ inst, index }: { inst: AccessoryInstance; index: number }) {
  const config = useConfigurator((s) => s.config);
  const selected = useConfigurator((s) => s.selectedAccessoryId === inst.id);
  const select = useConfigurator((s) => s.selectAccessory);
  const move = useConfigurator((s) => s.moveAccessory);
  const setOption = useConfigurator((s) => s.setAccessoryOption);
  const remove = useConfigurator((s) => s.removeAccessory);
  const def = ACCESSORY_BY_ID[inst.type];

  const slotChoices = useMemo(() => {
    if (!selected) return [];
    const model = buildModel({ ...config, accessories: [] });
    return slotsFor(model, inst.type).map((s) => ({ slot: s, problem: s.id === inst.slotId ? null : slotProblems(model, config.accessories, inst, s.id)[0] ?? null }));
  }, [selected, config, inst]);
  const current = useMemo(() => {
    const model = buildModel({ ...config, accessories: [] });
    return model.slots.find((s) => s.id === inst.slotId)?.label ?? null;
  }, [config, inst.slotId]);

  return (
    <li className={cn("rounded-md border px-3 py-2.5", selected ? "border-accent bg-accent-soft/50" : "border-border bg-surface")} data-testid={`instance-${inst.id}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {def.name} <span className="text-ink-faint">#{index + 1}</span>
          </p>
          <p className={cn("truncate text-xs", current ? "text-ink-muted" : "text-danger")}>{current ?? "No valid position at this size"}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {def.slotKind !== "roof" && def.slotKind !== "perimeter" && def.slotKind !== "tunnel" && (
            <button type="button" className="btn btn-ghost btn-icon" aria-pressed={selected} aria-label={`${selected ? "Hide" : "Show"} positions for ${def.name} ${index + 1} in 3D`} onClick={() => select(selected ? null : inst.id)} data-testid={`move-${inst.id}`}>
              <Crosshair className="size-4" aria-hidden />
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-icon" aria-label={`Remove ${def.name} ${index + 1}`} onClick={() => remove(inst.id)} data-testid={`remove-${inst.id}`}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      {def.options.length > 0 && (
        <div className="mt-2">
          <label className="sr-only" htmlFor={`opt-${inst.id}`}>{def.optionLabel}</label>
          <select id={`opt-${inst.id}`} className="input !min-h-10 !py-1 text-sm" value={inst.option} onChange={(e) => setOption(inst.id, Number(e.target.value))}>
            {def.options.map((o) => (
              <option key={o.value} value={o.value}>{def.optionLabel}: {o.label}</option>
            ))}
          </select>
        </div>
      )}
      {selected && slotChoices.length > 0 && (
        <div className="mt-2">
          <label className="mb-1 block text-xs font-medium" htmlFor={`slot-${inst.id}`}>Move to</label>
          <select id={`slot-${inst.id}`} className="input !min-h-10 !py-1 text-sm" value={inst.slotId ?? ""} onChange={(e) => move(inst.id, e.target.value)}>
            {inst.slotId === null && <option value="">Choose a position…</option>}
            {slotChoices.map(({ slot, problem }) => (
              <option key={slot.id} value={slot.id} disabled={!!problem}>
                {slot.label}{problem ? " — unavailable" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-ink-muted">Or click a green dot in the 3D view. Red dots are blocked; hover to see why.</p>
        </div>
      )}
    </li>
  );
}

export function AccessoryControls() {
  const config = useConfigurator((s) => s.config);
  const add = useConfigurator((s) => s.addAccessory);
  const removeLast = useConfigurator((s) => s.removeLastOfType);

  const available = useMemo(() => ACCESSORIES.filter((a) => a.kinds.includes(config.kind)), [config.kind]);
  const groups = useMemo(() => {
    const m = new Map<string, AccessoryDef[]>();
    available.forEach((a) => m.set(a.category, [...(m.get(a.category) ?? []), a]));
    return [...m.entries()];
  }, [available]);

  return (
    <div className="space-y-5">
      {groups.map(([cat, defs]) => (
        <div key={cat}>
          <h4 className="eyebrow mb-2">{cat}</h4>
          <ul className="space-y-3">
            {defs.map((def) => {
              const mine = config.accessories.filter((a) => a.type === def.id);
              const max = maxQuantityFor(def.id, config);
              const blocked = addBlockedReason(config, def.id);
              const reasonId = `reason-${def.id}`;
              return (
                <li key={def.id} className="rounded-lg border border-border bg-surface p-3" data-testid={`acc-${def.id}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{def.name}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">{def.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`${def.name} quantity`}>
                      <button type="button" className="btn btn-secondary btn-icon !size-10" aria-label={`Remove one ${def.name}`} disabled={mine.length === 0} onClick={() => removeLast(def.id)} data-testid={`dec-${def.id}`}>
                        <Minus className="size-4" aria-hidden />
                      </button>
                      <output className="w-6 text-center text-sm font-semibold tabular-nums" data-testid={`qty-${def.id}`} aria-live="polite">{mine.length}</output>
                      <button type="button" className="btn btn-secondary btn-icon !size-10" aria-label={`Add one ${def.name}`} aria-describedby={blocked ? reasonId : undefined} disabled={!!blocked} onClick={() => add(def.id)} data-testid={`inc-${def.id}`}>
                        <Plus className="size-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Chip tone={priceHint(def) === "Quote required" ? "warn" : "verified"} title={def.published}>{priceHint(def)}</Chip>
                    <Chip>max {max}</Chip>
                  </div>
                  <p className="mt-2 text-xs text-ink-muted">{def.compatibility}</p>
                  {blocked && mine.length < max && (
                    <p id={reasonId} className="mt-1 text-xs text-warn">{blocked}</p>
                  )}
                  {mine.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {mine.map((inst, i) => <InstanceRow key={inst.id} inst={inst} index={i} />)}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
