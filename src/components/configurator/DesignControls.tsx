"use client";

import { CABOODLES, KIND_LABEL } from "@/lib/catalog/products";
import { RATES } from "@/lib/catalog/rates";
import { CABOODLE_VARIANT_ORDER, DEMO_CONSTRAINTS, SITE } from "@/lib/config/constraints";
import type { CaboodleVariant, EnclosureKind, FrameFinish, NetTone, Surface } from "@/lib/config/types";
import { resolveDims, surfaceFrames } from "@/lib/geometry/dims";
import { useConfigurator } from "@/lib/store/configurator-store";
import { formatAud, formatMm } from "@/lib/units";
import { cn } from "@/lib/utils";
import { Chip, Segmented, SliderField, SwitchField } from "@/components/ui/primitives";

const KINDS: { kind: EnclosureKind; blurb: string }[] = [
  { kind: "backyard", blurb: "Gutter to fence, netted roof" },
  { kind: "patio", blurb: "Closes in a veranda" },
  { kind: "balcony", blurb: "Slab to soffit" },
  { kind: "caboodle", blurb: "Freestanding kit" },
];

export function KindPicker() {
  const kind = useConfigurator((s) => s.config.kind);
  const setKind = useConfigurator((s) => s.setKind);
  return (
    <div role="radiogroup" aria-label="Enclosure type" className="grid grid-cols-2 gap-2">
      {KINDS.map((k) => (
        <button
          key={k.kind}
          type="button"
          role="radio"
          aria-checked={kind === k.kind}
          data-testid={`kind-${k.kind}`}
          onClick={() => setKind(k.kind)}
          className={cn(
            "rounded-md border p-3 text-left transition-colors",
            kind === k.kind ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong",
          )}
        >
          <span className="block text-sm font-semibold leading-tight">{KIND_LABEL[k.kind]}</span>
          <span className="mt-0.5 block text-xs text-ink-muted">{k.blurb}</span>
        </button>
      ))}
    </div>
  );
}

export function SizeControls() {
  const config = useConfigurator((s) => s.config);
  const update = useConfigurator((s) => s.update);

  if (config.kind === "caboodle") {
    const v = CABOODLES[config.variant];
    return (
      <div className="space-y-3">
        <Segmented<CaboodleVariant>
          label="Caboodle size"
          value={config.variant}
          onChange={(variant) => update((c) => ({ ...c, variant }), { announce: `${CABOODLES[variant].name} selected.` })}
          options={CABOODLE_VARIANT_ORDER.map((id) => ({ value: id, label: id[0].toUpperCase() + id.slice(1), sr: CABOODLES[id].name, testId: `variant-${id}` }))}
        />
        <dl className="grid grid-cols-3 gap-2 text-center" data-testid="caboodle-dims">
          {[["Length", v.lengthMm], ["Width", v.widthMm], ["Height", v.heightMm]].map(([l, mm]) => (
            <div key={l as string} className="rounded-md bg-surface-2 px-2 py-2">
              <dt className="text-[11px] uppercase tracking-wide text-ink-muted">{l}</dt>
              <dd className="text-sm font-semibold tabular-nums">{formatMm(mm as number)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm">
          <span className="font-medium">{v.name}</span> · {formatAud(RATES[v.rateId].amountAud ?? 0)} listed by CATMAX
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Chip tone={v.dimensionStatus === "published" ? "verified" : "warn"}>{v.dimensionStatus === "published" ? "Size published by CATMAX" : "Published size is ambiguous"}</Chip>
        </div>
        <p className="text-xs text-ink-muted">{v.dimensionNote}</p>
      </div>
    );
  }

  const k = DEMO_CONSTRAINTS[config.kind];
  return (
    <div>
      <SliderField testId="slider-width" label="Width" value={config.widthMm} min={k.width.min} max={k.width.max} step={k.width.step} format={formatMm} onChange={(v) => update((c) => ({ ...c, widthMm: v }), { key: "w", announce: `Width ${formatMm(v)}.` })} />
      <SliderField testId="slider-depth" label={config.kind === "backyard" ? "Depth (house to outer edge)" : "Depth"} value={config.depthMm} min={k.depth.min} max={k.depth.max} step={k.depth.step} format={formatMm} onChange={(v) => update((c) => ({ ...c, depthMm: v }), { key: "d", announce: `Depth ${formatMm(v)}.` })} />
      <SliderField testId="slider-height" label={config.kind === "backyard" ? "Height at outer edge" : config.kind === "patio" ? "Height under veranda" : "Height to soffit"} value={config.heightMm} min={k.height.min} max={k.height.max} step={k.height.step} format={formatMm} onChange={(v) => update((c) => ({ ...c, heightMm: v }), { key: "h", announce: `Height ${formatMm(v)}.` })} />
      {k.independentWallHeight && (
        <SliderField testId="slider-gutter" label="Height to gutters" value={config.wallHeightMm} min={k.wallHeight.min} max={k.wallHeight.max} step={k.wallHeight.step} format={formatMm} onChange={(v) => update((c) => ({ ...c, wallHeightMm: v }), { key: "hw", announce: `Gutter height ${formatMm(v)}.` })} help="CATMAX asks for this" />
      )}
      <p className="mt-2 text-xs text-ink-muted">
        <span className="font-medium">Demo ranges.</span> These limits keep the demonstration sensible; they are not CATMAX engineering limits.
      </p>
    </div>
  );
}

export function PositionControls() {
  const config = useConfigurator((s) => s.config);
  const update = useConfigurator((s) => s.update);
  const d = resolveDims(config);
  if (config.kind === "caboodle") {
    const r = (config.site.rotationDeg * Math.PI) / 180;
    const hx = (Math.abs(Math.cos(r)) * d.widthMm + Math.abs(Math.sin(r)) * d.depthMm) / 2;
    const hz = (Math.abs(Math.sin(r)) * d.widthMm + Math.abs(Math.cos(r)) * d.depthMm) / 2;
    return (
      <div>
        <SliderField testId="slider-posx" label="Left–right in the yard" value={config.site.positionMm} min={Math.ceil(hx)} max={Math.floor(SITE.houseWidthMm - hx)} step={100} format={(v) => formatMm(v)} onChange={(v) => update((c) => ({ ...c, site: { ...c.site, positionMm: v } }), { key: "px" })} />
        <SliderField testId="slider-distance" label="Distance from house" value={config.site.distanceMm} min={Math.ceil(hz + SITE.fenceMarginMm)} max={Math.floor(SITE.yardDepthMm - hz - SITE.fenceMarginMm)} step={100} format={formatMm} onChange={(v) => update((c) => ({ ...c, site: { ...c.site, distanceMm: v } }), { key: "pz" })} />
        <SliderField testId="slider-rotation" label="Orientation" value={config.site.rotationDeg} min={0} max={345} step={15} format={(v) => `${v}°`} onChange={(v) => update((c) => ({ ...c, site: { ...c.site, rotationDeg: v } }), { key: "rot" })} />
      </div>
    );
  }
  return (
    <SliderField
      testId="slider-position"
      label="Position along the house wall"
      value={config.site.positionMm}
      min={0}
      max={Math.max(100, SITE.houseWidthMm - d.widthMm)}
      step={100}
      format={formatMm}
      onChange={(v) => update((c) => ({ ...c, site: { ...c.site, positionMm: v } }), { key: "pos" })}
      help={`wall ${formatMm(SITE.houseWidthMm)}`}
    />
  );
}

const FRAME_SWATCH: Record<FrameFinish, { label: string; color: string }> = {
  galvanised: { label: "Galvanised", color: "#b3b9bb" },
  black: { label: "Black", color: "#202326" },
  white: { label: "White", color: "#ebe9e3" },
  sandstone: { label: "Sandstone", color: "#b8a888" },
};
const NET_SWATCH: Record<NetTone, { label: string; color: string }> = {
  black: { label: "Black", color: "#101214" },
  white: { label: "White", color: "#f2f2ee" },
  sandstone: { label: "Sandstone", color: "#c2ad86" },
};

function Swatches<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: Record<V, { label: string; color: string }>; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {(Object.keys(options) as V[]).map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={cn("flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm transition-colors", value === k ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong")}
        >
          <span className="size-4 rounded-full border border-black/20" style={{ background: options[k].color }} aria-hidden />
          {options[k].label}
        </button>
      ))}
    </div>
  );
}

export function FinishControls() {
  const finish = useConfigurator((s) => s.config.finish);
  const update = useConfigurator((s) => s.update);
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium">Frame finish</p>
        <Swatches label="Frame finish" value={finish.frame} options={FRAME_SWATCH} onChange={(frame) => update((c) => ({ ...c, finish: { ...c.finish, frame } }))} />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Net tone</p>
        <Swatches label="Net tone" value={finish.net} options={NET_SWATCH} onChange={(net) => update((c) => ({ ...c, finish: { ...c.finish, net } }))} />
      </div>
      <p className="text-xs text-ink-muted">Finish and net colour options are illustrative. CATMAX confirms what is available.</p>
    </div>
  );
}

export function AccessControls() {
  const config = useConfigurator((s) => s.config);
  const update = useConfigurator((s) => s.update);
  const d = resolveDims(config);
  const frames = surfaceFrames(d);
  const attached = config.kind !== "caboodle";
  const surfaces: Surface[] = attached ? ["front", "left", "right"] : ["front", "back", "left", "right"];
  const f = frames[config.access.surface];
  const lo = SITE.doorWidthMm / 2 + 200;
  const hi = Math.max(lo + 50, f.length - SITE.doorWidthMm / 2 - 200);
  const caboodleDoor = config.kind === "caboodle";
  return (
    <div className="space-y-3">
      <Segmented
        label="Access type"
        value={config.access.kind}
        onChange={(kind) => update((c) => ({ ...c, access: { ...c.access, kind } }), { announce: kind === "door" ? "Door selected." : "Zip selected." })}
        options={[
          { value: "zip", label: "Zip", sr: "Zip entry", testId: "access-zip" },
          { value: "door", label: caboodleDoor ? `Door +${formatAud(RATES["caboodle-door"].amountAud ?? 0)}` : "Door", sr: "Door", testId: "access-door" },
        ]}
      />
      <div>
        <p className="mb-1.5 text-sm font-medium">Opening on the</p>
        <Segmented<Surface>
          label="Access placement"
          value={config.access.surface}
          onChange={(surface) => update((c) => ({ ...c, access: { ...c.access, surface, positionMm: surfaceFrames(resolveDims(c))[surface].length / 2 } }))}
          options={surfaces.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), testId: `access-${s}` }))}
        />
      </div>
      <SliderField testId="slider-access" label="Opening position" value={Math.min(Math.max(config.access.positionMm, lo), hi)} min={lo} max={hi} step={50} format={formatMm} onChange={(v) => update((c) => ({ ...c, access: { ...c.access, positionMm: v } }), { key: "acc" })} />
      {attached && (
        <SwitchField testId="switch-catflap" label="Cat flap to the house" help="Lets cats move between the house and the enclosure. Quoted by CATMAX." checked={config.access.catFlap} onChange={(catFlap) => update((c) => ({ ...c, access: { ...c.access, catFlap } }))} />
      )}
    </div>
  );
}
