"use client";

import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { SITE } from "@/lib/config/constraints";
import type { EnclosureKind } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { Prop, preloadProps, usePbr } from "./assets";
import { GrassTufts, patchLawn, type Rect } from "./Lawn";

const HW = SITE.houseWidthMm;
const YD = SITE.yardDepthMm;

preloadProps(["concrete_cat_statue", "planter_box_01", "shrub_04", "potted_plant_01", "painted_wooden_bench", "outdoor_table_chair_set_01", "watering_can_metal_01"]);

type V3 = [number, number, number];

function Box({ p, s, color, rough = 0.85, metal = 0, cast = true }: { p: V3; s: V3; color: string; rough?: number; metal?: number; cast?: boolean }) {
  return (
    <mesh position={p} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  );
}

function Window({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <group position={[x, y, 8]}>
      <Box p={[0, 0, 0]} s={[w + 140, h + 140, 50]} color="#f1eee7" cast={false} />
      <mesh position={[0, 0, 28]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial color="#1c2a31" roughness={0.04} metalness={0.2} clearcoat={1} envMapIntensity={1.6} />
      </mesh>
      <Box p={[0, 0, 32]} s={[34, h, 14]} color="#e8e5dd" cast={false} />
      <Box p={[0, -h / 2 - 50, 52]} s={[w + 220, 40, 120]} color="#d9d5cb" cast={false} />
    </group>
  );
}

/** House facade standing at z ≤ 0; its height follows the gutter height for backyards. */
function Facade({ kind, top, bottom }: { kind: EnclosureKind; top: number; bottom: number }) {
  const height = top - bottom;
  const wall = usePbr("wall", HW, height, 2200);
  const roofTex = usePbr("roofSlate", HW + 700, 3400, 1400);
  return (
    <group name="house">
      <mesh position={[0, bottom + height / 2, -150]} castShadow receiveShadow>
        <boxGeometry args={[HW, height, 300]} />
        <meshStandardMaterial {...wall} color="#f4efe6" />
      </mesh>
      <Box p={[0, top + 40, 40]} s={[HW + 500, 110, 170]} color="#3f4749" metal={0.5} rough={0.4} />
      <Box p={[0, top - 40, 70]} s={[HW + 500, 70, 90]} color="#e6e2d8" />
      <mesh position={[0, top + 700, -1100]} rotation={[0.42, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[HW + 700, 120, 3200]} />
        <meshStandardMaterial {...roofTex} color="#6b7280" />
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
          <Box p={[0, 0, 0]} s={[2400, 2260, 50]} color="#f1eee7" cast={false} />
          <mesh position={[0, 0, 28]}>
            <planeGeometry args={[2200, 2100]} />
            <meshPhysicalMaterial color="#1a272d" roughness={0.04} metalness={0.2} clearcoat={1} envMapIntensity={1.6} />
          </mesh>
          <Box p={[0, 0, 32]} s={[34, 2100, 14]} color="#cfcbc1" cast={false} />
        </group>
      )}
    </group>
  );
}

function Ground({ y = 0, balcony = false }: { y?: number; balcony?: boolean }) {
  const grass = usePbr("grass", 320000, 320000, 2400);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ ...grass, color: balcony ? "#8f9a8a" : "#9fc27c" });
    if (!balcony) {
      m.onBeforeCompile = patchLawn;
      m.customProgramCacheKey = () => "lawn-v1";
    }
    return m;
  }, [grass, balcony]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 2, 6000]} receiveShadow material={material}>
      <circleGeometry args={[160000, 48]} />
    </mesh>
  );
}

/**
 * Boundary fence as single-sided panels that face INTO the yard. Seen from inside they are solid timber;
 * from outside (where the orbit camera often sits) they are culled, so a fence can never block the view
 * of the enclosure. Shadows still fall because the shadow pass renders both sides.
 */
function Fence() {
  const rear = usePbr("fence", HW, 1800, 1500);
  const side = usePbr("fence", YD, 1800, 1500);
  const rearMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ ...rear, color: "#d9c7b0", side: THREE.FrontSide });
    m.shadowSide = THREE.DoubleSide;
    return m;
  }, [rear]);
  const sideMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ ...side, color: "#d9c7b0", side: THREE.FrontSide });
    m.shadowSide = THREE.DoubleSide;
    return m;
  }, [side]);
  useEffect(() => () => { rearMat.dispose(); sideMat.dispose(); }, [rearMat, sideMat]);
  return (
    <group name="fence">
      <mesh position={[0, 900, YD]} rotation={[0, Math.PI, 0]} castShadow receiveShadow material={rearMat}>
        <planeGeometry args={[HW, 1800]} />
      </mesh>
      <mesh position={[-HW / 2, 900, YD / 2]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow material={sideMat}>
        <planeGeometry args={[YD, 1800]} />
      </mesh>
      <mesh position={[HW / 2, 900, YD / 2]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow material={sideMat}>
        <planeGeometry args={[YD, 1800]} />
      </mesh>
    </group>
  );
}

/** Real photoscanned garden props, arranged to frame the scene without crowding the enclosure. */
function Garden({ kind }: { kind: EnclosureKind }) {
  return (
    <group name="garden">
      {[-1, 1].map((side) => (
        <group key={side}>
          {[0, 1, 2].map((i) => (
            <group key={i} position={[side * (HW / 2 - 700), 0, 1800 + i * 1900]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
              <Prop name="planter_box_01" scale={1.5} />
              {[-330, 330].map((dx) => (
                <Prop key={dx} name="shrub_04" position={[dx, 600, 0]} rotationY={dx} scale={1.9} />
              ))}
            </group>
          ))}
        </group>
      ))}
      <Prop name="potted_plant_01" position={[-HW / 2 + 900, 0, 5200]} scale={1.3} />
      <Prop name="watering_can_metal_01" position={[HW / 2 - 1900, 0, 700]} rotationY={0.6} scale={1.4} />
      {kind === "patio" && null}
    </group>
  );
}

function Paving({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const tex = usePbr("pavers", x1 - x0, z1 - z0, 1000);
  return (
    <mesh position={[(x0 + x1) / 2, 4, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[x1 - x0, z1 - z0]} />
      <meshStandardMaterial {...tex} color="#d8d3c8" />
    </mesh>
  );
}

function Veranda({ model }: { model: EnclosureModel }) {
  const { widthMm: W, depthMm: D, heightMm: H } = model.dims;
  const roof = usePbr("roofMetal", W + 600, D + 900, 700);
  const rise = 340;
  const len = Math.hypot(D + 450, rise);
  const ang = Math.atan2(rise, D + 450);
  return (
    <group name="veranda">
      <mesh position={[W / 2, H + 20 + rise / 2 + 85, (D + 450) / 2]} rotation={[ang, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 600, 50, len]} />
        <meshStandardMaterial {...roof} color="#9aa4a6" metalness={0.5} />
      </mesh>
      <Prop name="painted_wooden_bench" position={[W + 700, 0, D * 0.55]} rotationY={-Math.PI / 2} scale={1.1} />
      <Prop name="outdoor_table_chair_set_01" position={[-900, 0, D * 0.5]} rotationY={Math.PI / 2} scale={1.1} />
    </group>
  );
}

function Balcony({ model }: { model: EnclosureModel }) {
  const { widthMm: W, depthMm: D, heightMm: H } = model.dims;
  const slab = usePbr("slab", W + 400, D + 500, 1200);
  const bal = SITE.balustradeMm;
  const inset = 90;
  return (
    <group name="balcony">
      <mesh position={[W / 2, -110, D / 2 - 50]} castShadow receiveShadow>
        <boxGeometry args={[W + 400, 220, D + 500]} />
        <meshStandardMaterial {...slab} color="#cfcac0" />
      </mesh>
      <mesh position={[W / 2, 3, D / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial {...slab} color="#bfb9ac" />
      </mesh>
      <mesh position={[W / 2, H + 130, D / 2 - 50]} castShadow receiveShadow>
        <boxGeometry args={[W + 400, 260, D + 500]} />
        <meshStandardMaterial {...slab} color="#e4dfd4" />
      </mesh>
      {[
        { p: [W / 2, bal / 2, D - inset] as V3, s: [W - 2 * inset, bal - 140, 14] as V3 },
        { p: [inset, bal / 2, (D - inset) / 2] as V3, s: [14, bal - 140, D - inset] as V3 },
        { p: [W - inset, bal / 2, (D - inset) / 2] as V3, s: [14, bal - 140, D - inset] as V3 },
      ].map((g, i) => (
        <mesh key={i} position={[g.p[0], g.p[1] + 10, g.p[2]]}>
          <boxGeometry args={g.s} />
          <meshPhysicalMaterial color="#cfe3e1" transparent opacity={0.22} roughness={0.02} metalness={0} transmission={0} envMapIntensity={1.4} />
        </mesh>
      ))}
      <Prop name="potted_plant_01" position={[W - 500, 3, 500]} scale={1.1} />
    </group>
  );
}

export function World({ model, kind, lite = false }: { model: EnclosureModel; kind: EnclosureKind; lite?: boolean }) {
  const { widthMm: W, depthMm: D, heightMm: H, wallHeightMm: Hw } = model.dims;
  const originX = model.world.centre[0];
  const balcony = kind === "balcony";
  const facade = (() => {
    switch (kind) {
      case "backyard": return { top: Hw + 250, bottom: 0 };
      case "patio": return { top: Math.max(3600, H + 800), bottom: 0 };
      case "balcony": return { top: Math.max(6600, H + 3000), bottom: -3400 };
      default: return { top: 3400, bottom: 0 };
    }
  })();

  // Keep tufts out of the enclosure footprint; quantised so dragging a slider does not rebuild them every step.
  const q = (v: number) => Math.round(v / 500) * 500;
  const cx = model.world.centre[0];
  const cz = model.world.centre[1];
  const reach = kind === "caboodle" ? Math.max(W, D) / 2 + 600 : 0;
  const ex0 = kind === "caboodle" ? q(cx - reach) : q(originX - 500);
  const ex1 = kind === "caboodle" ? q(cx + reach) : q(originX + W + 500);
  const ez0 = kind === "caboodle" ? q(cz - reach) : -1;
  const ez1 = kind === "caboodle" ? q(cz + reach) : q(D + 500);
  const exclude = useMemo<Rect>(() => ({ x0: ex0, x1: ex1, z0: ez0, z1: ez1 }), [ex0, ex1, ez0, ez1]);

  return (
    <group name="world">
      <Suspense fallback={null}>
        <Ground y={balcony ? -3400 : 0} balcony={balcony} />
        <Facade kind={kind} top={facade.top} bottom={facade.bottom} />
        {!balcony && <Fence />}
        {!balcony && <GrassTufts exclude={exclude} />}
        {!balcony && !lite && <Garden kind={kind} />}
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
      </Suspense>
    </group>
  );
}

export const SKY_FOG = new THREE.Color("#d5e2ea");
