"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SITE } from "@/lib/config/constraints";
import type { EnclosureKind } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { corrugatedTexture, grassTexture, pavingTexture, renderWallTexture, tileTexture, timberTexture } from "./textures";

const HW = SITE.houseWidthMm;
const YD = SITE.yardDepthMm;

function useTex<T extends THREE.Texture>(make: () => T, deps: unknown[] = []): T {
  // Deliberately dynamic: callers pass the values the texture depends on.
  // eslint-disable-next-line react-hooks/use-memo, react-hooks/exhaustive-deps
  const t = useMemo(make, deps);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}

function Box({ p, s, color, rough = 0.85, metal = 0, cast = true, map, opacity }: { p: [number, number, number]; s: [number, number, number]; color?: string; rough?: number; metal?: number; cast?: boolean; map?: THREE.Texture; opacity?: number }) {
  return (
    <mesh position={p} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color ?? "#fff"} roughness={rough} metalness={metal} map={map} transparent={opacity !== undefined} opacity={opacity ?? 1} />
    </mesh>
  );
}

function Window({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <group position={[x, y, 8]}>
      <Box p={[0, 0, 0]} s={[w + 120, h + 120, 40]} color="#f4f1ea" cast={false} />
      <mesh position={[0, 0, 22]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#2c3a42" roughness={0.12} metalness={0.4} />
      </mesh>
      <Box p={[0, 0, 24]} s={[30, h, 12]} color="#f4f1ea" cast={false} />
    </group>
  );
}

/** House facade standing at z ≤ 0; its height follows the gutter height for backyards. */
function Facade({ kind, top, bottom }: { kind: EnclosureKind; top: number; bottom: number }) {
  const wall = useTex(renderWallTexture);
  const height = top - bottom;
  const wallColor = "#f0e9dc";
  return (
    <group name="house">
      <mesh position={[0, bottom + height / 2, -150]} castShadow receiveShadow>
        <boxGeometry args={[HW, height, 300]} />
        <meshStandardMaterial map={wall} color={wallColor} roughness={0.95} />
      </mesh>
      {/* gutter + fascia */}
      <Box p={[0, top + 40, 40]} s={[HW + 500, 110, 170]} color="#4b5254" metal={0.4} rough={0.5} />
      <Box p={[0, top - 40, 70]} s={[HW + 500, 70, 90]} color="#d8d3c7" />
      {/* roof above facade */}
      <mesh position={[0, top + 700, -1100]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[HW + 700, 120, 3200]} />
        <meshStandardMaterial color="#59616a" roughness={0.7} />
      </mesh>
      {kind === "balcony" ? (
        <>
          <Window x={-5200} y={bottom + 2300} w={1500} h={1300} />
          <Window x={5200} y={bottom + 2300} w={1500} h={1300} />
          <Window x={-5200} y={top - 1500} w={1500} h={1300} />
          <Window x={5200} y={top - 1500} w={1500} h={1300} />
        </>
      ) : (
        <>
          <Window x={-5200} y={1500} w={1700} h={1300} />
          <Window x={5200} y={1500} w={1700} h={1300} />
          <Window x={-2600} y={1500} w={1700} h={1300} />
          <Window x={2600} y={1500} w={1700} h={1300} />
        </>
      )}
      {kind !== "balcony" && (
        <group position={[0, 1050, 10]}>
          <Box p={[0, 0, 0]} s={[2300, 2160, 40]} color="#f4f1ea" cast={false} />
          <mesh position={[0, 0, 22]}>
            <planeGeometry args={[2150, 2060]} />
            <meshStandardMaterial color="#2a373e" roughness={0.1} metalness={0.45} />
          </mesh>
          <Box p={[0, 0, 24]} s={[30, 2060, 12]} color="#cfcbc1" cast={false} />
        </group>
      )}
    </group>
  );
}

function Ground({ y = 0, balcony = false }: { y?: number; balcony?: boolean }) {
  const grass = useTex(grassTexture);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 2, 6000]} receiveShadow>
      <circleGeometry args={[160000, 48]} />
      <meshStandardMaterial map={balcony ? undefined : grass} color={balcony ? "#8b9686" : "#ffffff"} roughness={1} />
    </mesh>
  );
}

function Fence() {
  const timber = useTex(() => {
    const t = timberTexture();
    t.repeat.set(HW / 1500, 1);
    return t;
  });
  const side = useTex(() => {
    const t = timberTexture();
    t.repeat.set(YD / 1500, 1);
    return t;
  });
  return (
    <group name="fence">
      <Box p={[0, 900, YD + 30]} s={[HW + 40, 1800, 40]} map={timber} color="#ffffff" />
      <Box p={[-HW / 2, 900, YD / 2]} s={[40, 1800, YD]} map={side} color="#ffffff" />
      <Box p={[HW / 2, 900, YD / 2]} s={[40, 1800, YD]} map={side} color="#ffffff" />
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} p={[-HW / 2 + (HW * i) / 9, 930, YD - 5]} s={[90, 1860, 90]} color="#6b5337" />
      ))}
    </group>
  );
}

function Shrubs() {
  const items = useMemo(
    () => [
      [-6200, 600, 2600, 700], [-6300, 800, 5200, 900], [6200, 650, 3200, 750], [6250, 900, 6200, 1000],
      [-6600, 900, 800, 800], [6600, 700, 800, 700],
    ],
    [],
  );
  return (
    <group name="shrubs">
      {items.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
          <icosahedronGeometry args={[r, 3]} />
          <meshStandardMaterial color={i % 2 ? "#566f4d" : "#617c55"} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Paving({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const tex = useTex(() => {
    const t = pavingTexture();
    t.repeat.set((x1 - x0) / 800, (z1 - z0) / 800);
    return t;
  }, [x0, x1, z0, z1]);
  return (
    <mesh position={[(x0 + x1) / 2, 4, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[x1 - x0, z1 - z0]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
}

function Veranda({ model }: { model: EnclosureModel }) {
  const roof = useTex(() => {
    const t = corrugatedTexture();
    t.repeat.set(model.dims.widthMm / 400, 1);
    return t;
  }, [model.dims.widthMm]);
  const { widthMm: W, depthMm: D, heightMm: H } = model.dims;
  const rise = 340;
  const len = Math.hypot(D + 450, rise);
  const ang = Math.atan2(rise, D + 450);
  return (
    <group name="veranda">
      <mesh position={[W / 2, H + 20 + rise / 2 + 85, (D + 450) / 2]} rotation={[ang, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 600, 50, len]} />
        <meshStandardMaterial map={roof} roughness={0.55} metalness={0.3} />
      </mesh>
    </group>
  );
}

function Balcony({ model }: { model: EnclosureModel }) {
  const tile = useTex(() => {
    const t = tileTexture();
    t.repeat.set(model.dims.widthMm / 600, model.dims.depthMm / 600);
    return t;
  }, [model.dims.widthMm, model.dims.depthMm]);
  const { widthMm: W, depthMm: D, heightMm: H } = model.dims;
  const bal = SITE.balustradeMm;
  const inset = 90;
  return (
    <group name="balcony">
      <mesh position={[W / 2, -110, D / 2 - 50]} castShadow receiveShadow>
        <boxGeometry args={[W + 400, 220, D + 500]} />
        <meshStandardMaterial color="#cfcac0" roughness={0.9} />
      </mesh>
      <mesh position={[W / 2, 3, D / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={tile} roughness={0.9} />
      </mesh>
      {/* soffit of the level above */}
      <mesh position={[W / 2, H + 130, D / 2 - 50]} castShadow receiveShadow>
        <boxGeometry args={[W + 400, 260, D + 500]} />
        <meshStandardMaterial color="#e2ddd2" roughness={0.9} />
      </mesh>
      {/* glass balustrade panels */}
      {[
        { p: [W / 2, bal / 2, D - inset] as [number, number, number], s: [W - 2 * inset, bal - 140, 14] as [number, number, number] },
        { p: [inset, bal / 2, (D - inset) / 2] as [number, number, number], s: [14, bal - 140, D - inset] as [number, number, number] },
        { p: [W - inset, bal / 2, (D - inset) / 2] as [number, number, number], s: [14, bal - 140, D - inset] as [number, number, number] },
      ].map((g, i) => (
        <mesh key={i} position={[g.p[0], g.p[1] + 10, g.p[2]]}>
          <boxGeometry args={g.s} />
          <meshStandardMaterial color="#bcd6d4" transparent opacity={0.28} roughness={0.05} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

function Lawn() {
  return null;
}
void Lawn;

export function World({ model, kind }: { model: EnclosureModel; kind: EnclosureKind }) {
  const { widthMm: W, depthMm: D, heightMm: H, wallHeightMm: Hw } = model.dims;
  const originX = model.world.centre[0];
  const balcony = kind === "balcony";

  const facade = useMemo(() => {
    switch (kind) {
      case "backyard": return { top: Hw + 250, bottom: 0 };
      case "patio": return { top: Math.max(3600, H + 800), bottom: 0 };
      case "balcony": return { top: Math.max(6600, H + 3000), bottom: -3400 };
      default: return { top: 3400, bottom: 0 };
    }
  }, [kind, H, Hw]);

  return (
    <group name="world">
      <Ground y={balcony ? -3400 : 0} balcony={balcony} />
      <Facade kind={kind} top={facade.top} bottom={facade.bottom} />
      {!balcony && <Fence />}
      {!balcony && <Shrubs />}
      {kind === "patio" && <Paving x0={originX - 300} x1={originX + W + 300} z0={0} z1={D + 800} />}
      {kind === "backyard" && <Paving x0={originX - 600} x1={originX + W + 600} z0={0} z1={1200} />}
      {kind === "caboodle" && <Paving x0={-HW / 2 + 400} x1={HW / 2 - 400} z0={0} z1={1200} />}
      {balcony && (
        <group position={[originX, 0, 0]}>
          <Balcony model={model} />
        </group>
      )}
      {kind === "patio" && (
        <group position={[originX, 0, 0]}>
          <Veranda model={model} />
        </group>
      )}
    </group>
  );
}

export function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color("#a9c4d6") }, bottom: { value: new THREE.Color("#e9efe9") } },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} ",
        fragmentShader:
          "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0);\n#include <colorspace_fragment>\n}",
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh material={material} renderOrder={-10}>
      <sphereGeometry args={[320, 24, 16]} />
    </mesh>
  );
}
