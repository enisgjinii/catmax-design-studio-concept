"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SITE } from "@/lib/config/constraints";

/**
 * Procedural lawn realism on top of the PBR grass texture:
 *  - alternating mowing stripes (1.2 m bands) so the ground reads as a maintained lawn,
 *  - low-frequency colour variation that breaks up visible texture tiling.
 * Done in the material shader using world position, so it costs nothing in geometry.
 */
export function patchLawn(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vLawnWP;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLawnWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      varying vec3 vLawnWP;
      float lawnHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float lawnNoise(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(lawnHash(i), lawnHash(i+vec2(1,0)), f.x), mix(lawnHash(i+vec2(0,1)), lawnHash(i+vec2(1,1)), f.x), f.y);
      }`,
    )
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      float lawnStripe = smoothstep(0.46, 0.54, fract(vLawnWP.z / 2.4));
      float lawnMacro = lawnNoise(vLawnWP.xz * 0.07) * 0.6 + lawnNoise(vLawnWP.xz * 0.33) * 0.4;
      diffuseColor.rgb *= mix(0.92, 1.07, lawnStripe) * mix(0.8, 1.14, lawnMacro);`,
    );
}

/** Seeded RNG so the lawn looks the same every render. */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Clumps of blades, instanced: ~2k draw-call-free tufts, denser along fences and borders. */
export function GrassTufts({ exclude, count = 2200 }: { exclude: Rect; count?: number }) {
  const geometry = useMemo(() => {
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const r = rng(11);
    const base = new THREE.Color("#32501f");
    const tip = new THREE.Color("#a3c068");
    const blades = 7;
    for (let b = 0; b < blades; b++) {
      const ang = (b / blades) * Math.PI * 2 + r() * 0.6;
      const lean = 0.18 + r() * 0.32;
      const h = 0.7 + r() * 0.3;
      const w = 0.045 + r() * 0.03;
      const ox = Math.cos(ang) * 0.2;
      const oz = Math.sin(ang) * 0.2;
      const segs = 3;
      const v0 = pos.length / 3;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const y = t * h;
        const bend = lean * t * t * h;
        const width = w * (1 - t * 0.92);
        const dx = Math.cos(ang + Math.PI / 2) * width * 0.5;
        const dz = Math.sin(ang + Math.PI / 2) * width * 0.5;
        const cx = ox + Math.cos(ang) * bend;
        const cz = oz + Math.sin(ang) * bend;
        pos.push(cx - dx, y, cz - dz, cx + dx, y, cz + dz);
        const c = base.clone().lerp(tip, t);
        col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
      for (let s = 0; s < segs; s++) {
        const a = v0 + s * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

  const matrices = useMemo(() => {
    const r = rng(7);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const out: THREE.Matrix4[] = [];
    const hw = SITE.houseWidthMm / 2;
    const yd = SITE.yardDepthMm;
    let guard = 0;
    while (out.length < count && guard++ < count * 8) {
      let x: number, z: number;
      if (r() < 0.45) {
        // along the fence line and side fences, where grass is left longer
        const edge = r();
        if (edge < 0.4) { x = (r() * 2 - 1) * (hw - 200); z = yd - 200 - r() * 900; }
        else { x = (edge < 0.7 ? -1 : 1) * (hw - 200 - r() * 900); z = 1600 + r() * (yd - 1800); }
      } else {
        x = (r() * 2 - 1) * (hw - 300);
        z = 1700 + r() * (yd - 1900);
      }
      if (x > exclude.x0 && x < exclude.x1 && z > exclude.z0 && z < exclude.z1) continue;
      const s = 0.7 + r() * 1.1;
      e.set(0, r() * Math.PI * 2, 0);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s * 170, s * 210, s * 170));
      out.push(m.clone());
    }
    return out;
  }, [exclude, count]);

  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  return (
    <instancedMesh
      key={matrices.length}
      args={[geometry, material, matrices.length]}
      ref={(mesh) => {
        if (!mesh) return;
        matrices.forEach((mt, i) => mesh.setMatrixAt(i, mt));
        mesh.instanceMatrix.needsUpdate = true;
      }}
      frustumCulled={false}
    />
  );
}
