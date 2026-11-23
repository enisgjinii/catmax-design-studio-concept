"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { NetTone } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { localToWorld } from "@/lib/geometry/model";
import { PETHOUSE_BASE, PETHOUSE_TIER_MM, RAMP_ANGLE_DEG, type PlacedAccessory, type RenderSpec } from "@/lib/geometry/placement";
import { orient } from "./orient";
import { weaveTexture } from "./textures";

const CARPET = "#8d7c64";
const TIMBER = "#bf9f6e";
const PVC = "#d9d0be";
const GALV = "#b3b9bb";

function useWeave(repeatX: number, repeatY: number) {
  const tex = useMemo(() => {
    const t = weaveTexture();
    t.repeat.set(repeatX, repeatY);
    return t;
  }, [repeatX, repeatY]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

const Tube = ({ length, y = 0, z = 0, r = 18 }: { length: number; y?: number; z?: number; r?: number }) => (
  <mesh position={[length / 2, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
    <cylinderGeometry args={[r, r, length, 10]} />
    <meshStandardMaterial color={GALV} metalness={0.75} roughness={0.38} />
  </mesh>
);

function Catwalk({ spec }: { spec: Extract<RenderSpec, { kind: "catwalk" }> }) {
  const { rotY, side } = orient(spec.dir, spec.n);
  const L = spec.lengthMm;
  const weave = useWeave(L / 70, 4);
  const brackets = Math.max(2, Math.ceil(L / 1000) + 1);
  return (
    <group position={spec.from} rotation={[0, rotY, 0]} userData={{ accessory: "catwalk" }}>
      <mesh position={[L / 2, 0, side * 150]} castShadow receiveShadow>
        <boxGeometry args={[L, 14, 290]} />
        <meshStandardMaterial map={weave} roughness={0.95} />
      </mesh>
      <Tube length={L} y={-24} z={side * 20} />
      <Tube length={L} y={-24} z={side * 280} />
      {Array.from({ length: brackets }, (_, i) => (
        <mesh key={i} position={[(L * i) / (brackets - 1), -22, side * 150]} castShadow>
          <boxGeometry args={[26, 26, 300]} />
          <meshStandardMaterial color={GALV} metalness={0.75} roughness={0.4} />
        </mesh>
      ))}
      {[0, L].map((x, i) => (
        <mesh key={i} position={[x, -40, side * 4]} castShadow>
          <boxGeometry args={[40, 110, 22]} />
          <meshStandardMaterial color="#44484b" metalness={0.5} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Steps({ spec }: { spec: Extract<RenderSpec, { kind: "steps" }> }) {
  const { rotY, side } = orient(spec.dir, spec.n);
  return (
    <group position={spec.base} rotation={[0, rotY, 0]} userData={{ accessory: "steps" }}>
      {Array.from({ length: spec.count }, (_, i) => {
        const x = (i % 2) * 450 + 200;
        const y = 300 * (i + 1) - 17;
        return (
          <group key={i} position={[x, y, side * 150]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[400, 14, 300]} />
              <meshStandardMaterial color={CARPET} roughness={1} />
            </mesh>
            <mesh position={[0, -14, 0]} castShadow>
              <boxGeometry args={[400, 16, 300]} />
              <meshStandardMaterial color={TIMBER} roughness={0.85} />
            </mesh>
            <mesh position={[0, -42, -side * 140]} castShadow>
              <boxGeometry args={[60, 44, 20]} />
              <meshStandardMaterial color="#44484b" metalness={0.5} roughness={0.55} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Ramp({ spec }: { spec: Extract<RenderSpec, { kind: "ramp" }> }) {
  const { rotY, side } = orient(spec.dir, spec.n);
  const a = (RAMP_ANGLE_DEG * Math.PI) / 180;
  const L = spec.lengthMm;
  const run = L * Math.cos(a);
  const rise = L * Math.sin(a);
  return (
    <group position={spec.base} rotation={[0, rotY, 0]} userData={{ accessory: "ramp" }}>
      <mesh position={[run / 2, rise / 2 + 12, side * 150]} rotation={[0, 0, a]} castShadow receiveShadow>
        <boxGeometry args={[L, 24, 300]} />
        <meshStandardMaterial color={CARPET} roughness={1} />
      </mesh>
      <mesh position={[run / 2, rise / 2 - 8, side * 150]} rotation={[0, 0, a]} castShadow>
        <boxGeometry args={[L, 14, 296]} />
        <meshStandardMaterial color={TIMBER} roughness={0.85} />
      </mesh>
    </group>
  );
}

function Spiral({ spec }: { spec: Extract<RenderSpec, { kind: "spiral" }> }) {
  const h = spec.heightMm;
  const n = Math.max(3, Math.round(h / 230));
  return (
    <group position={[spec.centre[0], 0, spec.centre[2]]} userData={{ accessory: "spiral" }}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[55, 55, h, 16]} />
        <meshStandardMaterial color={CARPET} roughness={1} />
      </mesh>
      <mesh position={[0, 15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[280, 280, 30, 20]} />
        <meshStandardMaterial color={TIMBER} roughness={0.85} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const y = 150 + (i * (h - 260)) / Math.max(1, n - 1);
        return (
          <group key={i} position={[0, y, 0]} rotation={[0, (i * 55 * Math.PI) / 180, 0]}>
            <mesh position={[170, 0, 0]} castShadow>
              <boxGeometry args={[250, 30, 130]} />
              <meshStandardMaterial color={TIMBER} roughness={0.8} />
            </mesh>
            <mesh position={[170, 17, 0]}>
              <boxGeometry args={[246, 5, 126]} />
              <meshStandardMaterial color={CARPET} roughness={1} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, h - 10, 0]} castShadow>
        <cylinderGeometry args={[230, 230, 24, 20]} />
        <meshStandardMaterial color={TIMBER} roughness={0.85} />
      </mesh>
    </group>
  );
}

function Pethouse({ spec }: { spec: Extract<RenderSpec, { kind: "pethouse" }> }) {
  const half = PETHOUSE_BASE / 2;
  const bed = useWeave(5, 5);
  return (
    <group position={[spec.centre[0], 0, spec.centre[2]]} userData={{ accessory: "pethouse" }}>
      {Array.from({ length: spec.tiers }, (_, i) => {
        const y0 = 50 + i * PETHOUSE_TIER_MM;
        return (
          <group key={i} position={[0, y0, 0]}>
            {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => (
              <mesh key={k} position={[sx * (half - 18), PETHOUSE_TIER_MM / 2, sz * (half - 18)]} castShadow>
                <boxGeometry args={[34, PETHOUSE_TIER_MM, 34]} />
                <meshStandardMaterial color={PVC} roughness={0.6} />
              </mesh>
            ))}
            <mesh position={[0, 90, 0]} castShadow receiveShadow>
              <boxGeometry args={[PETHOUSE_BASE - 40, 18, PETHOUSE_BASE - 40]} />
              <meshStandardMaterial map={bed} roughness={1} />
            </mesh>
            {[[0, -1], [0, 1]].map(([, sz], k) => (
              <mesh key={`r${k}`} position={[0, PETHOUSE_TIER_MM - 12, sz * (half - 18)]} castShadow>
                <boxGeometry args={[PETHOUSE_BASE, 24, 26]} />
                <meshStandardMaterial color={PVC} roughness={0.6} />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh position={[0, 50 + spec.tiers * PETHOUSE_TIER_MM + 10, 0]} castShadow>
        <boxGeometry args={[PETHOUSE_BASE + 80, 30, PETHOUSE_BASE + 80]} />
        <meshStandardMaterial color="#b7ad9a" roughness={0.7} />
      </mesh>
    </group>
  );
}

function ZipAccessory({ spec }: { spec: Extract<RenderSpec, { kind: "zip" }> }) {
  const { rotY, side } = orient(spec.dir, spec.n);
  const { widthMm: w, heightMm: h } = spec;
  const z = -side * 16;
  return (
    <group position={spec.origin} rotation={[0, rotY, 0]} userData={{ accessory: "zip" }}>
      {[
        { p: [0, h / 2, z], s: [14, h, 14] },
        { p: [w, h / 2, z], s: [14, h, 14] },
        { p: [w / 2, h, z], s: [w, 14, 14] },
      ].map((b, i) => (
        <mesh key={i} position={b.p as [number, number, number]} castShadow>
          <boxGeometry args={b.s as [number, number, number]} />
          <meshStandardMaterial color="#161718" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[w - 120, 1000, z]}>
        <boxGeometry args={[30, 70, 18]} />
        <meshStandardMaterial color="#8a8d90" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

export function AccessoryMeshes({ placed, selectedId }: { placed: PlacedAccessory[]; selectedId: string | null }) {
  return (
    <group name="accessories">
      {placed.map((p) => {
        if (!p.placement) return null;
        const r = p.placement.render;
        const key = p.inst.id;
        const el = (() => {
          switch (r.kind) {
            case "catwalk": return <Catwalk spec={r} />;
            case "steps": return <Steps spec={r} />;
            case "ramp": return <Ramp spec={r} />;
            case "spiral": return <Spiral spec={r} />;
            case "pethouse": return <Pethouse spec={r} />;
            case "zip": return <ZipAccessory spec={r} />;
            default: return null;
          }
        })();
        if (!el) return null;
        return (
          <group key={key} name={`acc-${key}`} userData={{ accessoryId: key, selected: selectedId === key }}>
            {el}
          </group>
        );
      })}
    </group>
  );
}

export function NetGuard({ model, tone }: { model: EnclosureModel; tone: NetTone }) {
  const color = tone === "black" ? "#17181a" : "#b5a58a";
  const geoms = useMemo(
    () =>
      model.netGuard.map((seg) => {
        const f = model.frames[seg.surface];
        const out = [-f.n[0] * 10, 0, -f.n[2] * 10];
        const p = (u: number, y: number): [number, number, number] => [f.origin[0] + f.u[0] * u + out[0], y, f.origin[2] + f.u[2] * u + out[2]];
        const a = p(seg.u0, 0), b = p(seg.u1, 0), c = p(seg.u1, 700), d = p(seg.u0, 700);
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c, ...d]), 3));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        g.computeVertexNormals();
        return g;
      }),
    [model],
  );
  useEffect(() => () => geoms.forEach((g) => g.dispose()), [geoms]);
  return (
    <group name="net-guard">
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={1}>
          <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.95} transparent opacity={0.94} />
        </mesh>
      ))}
    </group>
  );
}

export function ShadeCover({ model }: { model: EnclosureModel }) {
  const geoms = useMemo(
    () =>
      model.nets
        .filter((n) => n.role === "roof")
        .map((n) => {
          const g = new THREE.BufferGeometry();
          const pts = n.corners.flatMap((c) => [c[0], c[1] + 36, c[2]]);
          g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
          g.setIndex([0, 1, 2, 0, 2, 3]);
          g.computeVertexNormals();
          return g;
        }),
    [model],
  );
  useEffect(() => () => geoms.forEach((g) => g.dispose()), [geoms]);
  return (
    <group name="shade-cover">
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g} castShadow receiveShadow renderOrder={3}>
          <meshStandardMaterial color="#e9e2d1" side={THREE.DoubleSide} transparent opacity={0.84} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** Rendered in WORLD space, because it connects the (possibly rotated) Caboodle to the house. */
export function Tunnel({ model }: { model: EnclosureModel }) {
  const t = model.tunnel;
  const geometry = useMemo(() => {
    if (!t) return null;
    const outLocal = localToWorld(model.world, [t.anchor[0] - model.frames[t.surface].n[0] * 1000, t.anchor[1], t.anchor[2] - model.frames[t.surface].n[2] * 1000]);
    const dir = new THREE.Vector3(outLocal[0] - t.anchorWorld[0], 0, outLocal[2] - t.anchorWorld[2]).normalize();
    const p0 = new THREE.Vector3(...t.anchorWorld);
    const p1 = p0.clone().addScaledVector(dir, 700);
    const p3 = new THREE.Vector3(...t.targetWorld);
    const p2 = p3.clone().add(new THREE.Vector3(0, 0, 700));
    const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    return new THREE.TubeGeometry(curve, 48, 215, 14, false);
  }, [t, model]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!t || !geometry) return null;
  return (
    <group name="tunnel">
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color="#8a8672" roughness={0.95} />
      </mesh>
      <mesh position={[t.targetWorld[0], t.targetWorld[1], 6]}>
        <torusGeometry args={[240, 26, 10, 24]} />
        <meshStandardMaterial color="#3d4144" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

export function CatFlap({ at }: { at: readonly [number, number, number] }) {
  return (
    <group position={[at[0], at[1], 14]} name="cat-flap">
      <mesh castShadow>
        <boxGeometry args={[290, 330, 20]} />
        <meshStandardMaterial color="#e9e6df" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 12]}>
        <boxGeometry args={[220, 250, 6]} />
        <meshStandardMaterial color="#454b4f" transparent opacity={0.85} roughness={0.3} />
      </mesh>
    </group>
  );
}
