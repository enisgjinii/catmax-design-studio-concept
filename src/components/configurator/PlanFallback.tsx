"use client";

import type { DesignConfig } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { resolvePlacements } from "@/lib/geometry/placement";
import { formatMm } from "@/lib/units";

/** Schematic plan (top-down) drawn from the same model as the 3D view. Not a technical drawing. */
export function PlanFallback({ model, config }: { model: EnclosureModel; config: DesignConfig }) {
  const { widthMm: W, depthMm: D } = model.dims;
  const pad = 700;
  const vbW = W + pad * 2;
  const vbH = D + pad * 2 + 300;
  const stroke = Math.max(W, D) / 220;
  const placed = resolvePlacements(model, config.accessories);
  const door = model.door;
  const f = model.frames[door.surface];
  const dx0 = f.origin[0] + f.u[0] * door.u0;
  const dz0 = f.origin[2] + f.u[2] * door.u0;
  const dx1 = f.origin[0] + f.u[0] * door.u1;
  const dz1 = f.origin[2] + f.u[2] * door.u1;
  return (
    <svg
      viewBox={`${-pad} ${-pad - 300} ${vbW} ${vbH}`}
      className="size-full"
      role="img"
      aria-label={`Plan view: ${formatMm(W)} wide by ${formatMm(D)} deep`}
    >
      <rect x={-pad} y={-pad - 300} width={vbW} height={300} className="fill-border" opacity={0.55} />
      <text x={W / 2} y={-pad - 120} textAnchor="middle" className="fill-ink-muted" fontSize={stroke * 7}>
        {config.kind === "caboodle" ? "Back" : "House wall"}
      </text>
      <rect x={0} y={0} width={W} height={D} className="fill-accent-soft stroke-accent" strokeWidth={stroke} />
      {model.members
        .filter((m) => m.role === "post")
        .map((m) => (
          <circle key={m.id} cx={m.a[0]} cy={m.a[2]} r={stroke * 1.6} className="fill-ink" />
        ))}
      {door.heightMm > 0 && <line x1={dx0} y1={dz0} x2={dx1} y2={dz1} className="stroke-warn" strokeWidth={stroke * 2.4} strokeLinecap="round" />}
      {placed.map((p) => {
        const b = p.placement?.box;
        if (!b) return null;
        return (
          <rect key={p.inst.id} x={b.min[0]} y={b.min[2]} width={b.max[0] - b.min[0]} height={b.max[2] - b.min[2]} className="fill-clay/40 stroke-clay" strokeWidth={stroke * 0.7}>
            <title>{p.inst.type}</title>
          </rect>
        );
      })}
      <text x={W / 2} y={D + 460} textAnchor="middle" className="fill-ink" fontSize={stroke * 8}>
        {formatMm(W)} × {formatMm(D)}
      </text>
    </svg>
  );
}
