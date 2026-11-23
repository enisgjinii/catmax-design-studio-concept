"use client";

import { Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useState } from "react";
import * as THREE from "three";
import { SCENE_SCALE } from "@/lib/units";
import { localToWorld, type WorldTransform } from "@/lib/geometry/model";
import { labelRegistry, useSlotTip } from "./labels";
import { ACCESSORY_BY_ID } from "@/lib/catalog/accessories";
import type { AccessoryInstance } from "@/lib/config/types";
import type { DimensionLine, EnclosureModel } from "@/lib/geometry/model";
import { placementFor, slotProblems, slotsFor, type RenderSpec } from "@/lib/geometry/placement";
import type { Vec3 } from "@/lib/geometry/vec";

/** Lines live in the canvas; their text labels are DOM nodes positioned by this projector each frame. */
function LabelProjector({ items }: { items: { id: string; world: THREE.Vector3 }[] }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    for (const it of items) {
      const el = labelRegistry.get(it.id);
      if (!el) continue;
      v.copy(it.world).project(camera);
      const hidden = v.z > 1 || v.z < -1;
      el.style.opacity = hidden ? "0" : "1";
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
    }
  });
  return null;
}

export function DimensionLabels({ lines, world }: { lines: DimensionLine[]; world: WorldTransform }) {
  const items = useMemo(
    () =>
      lines.map((l) => {
        const mid: Vec3 = [(l.a[0] + l.b[0]) / 2 + l.offset[0], (l.a[1] + l.b[1]) / 2 + l.offset[1], (l.a[2] + l.b[2]) / 2 + l.offset[2]];
        const w = localToWorld(world, mid);
        return { id: l.id, world: new THREE.Vector3(w[0], w[1], w[2]).multiplyScalar(SCENE_SCALE) };
      }),
    [lines, world],
  );
  return (
    <group name="dimensions">
      {lines.map((l) => {
        const a: Vec3 = [l.a[0] + l.offset[0], l.a[1] + l.offset[1], l.a[2] + l.offset[2]];
        const b: Vec3 = [l.b[0] + l.offset[0], l.b[1] + l.offset[1], l.b[2] + l.offset[2]];
        return (
          <group key={l.id}>
            <Line points={[l.a, a]} color="#2f5a4b" lineWidth={1} transparent opacity={0.45} />
            <Line points={[l.b, b]} color="#2f5a4b" lineWidth={1} transparent opacity={0.45} />
            <Line points={[a, b]} color="#2f5a4b" lineWidth={1.6} />
          </group>
        );
      })}
      <LabelProjector items={items} />
    </group>
  );
}

function pointOf(spec: RenderSpec, fallback: Vec3): Vec3 {
  switch (spec.kind) {
    case "catwalk":
      return [spec.from[0] + (spec.dir[0] * spec.lengthMm) / 2 + spec.n[0] * 150, spec.from[1] + 30, spec.from[2] + (spec.dir[2] * spec.lengthMm) / 2 + spec.n[2] * 150];
    case "steps":
      return [spec.base[0] + spec.dir[0] * 425 + spec.n[0] * 150, 200, spec.base[2] + spec.dir[2] * 425 + spec.n[2] * 150];
    case "ramp":
      return [spec.base[0] + spec.dir[0] * 300 + spec.n[0] * 150, 120, spec.base[2] + spec.dir[2] * 300 + spec.n[2] * 150];
    case "zip":
      return [spec.origin[0] + spec.dir[0] * (spec.widthMm / 2), 1000, spec.origin[2] + spec.dir[2] * (spec.widthMm / 2)];
    case "spiral":
    case "pethouse":
      return [spec.centre[0], 350, spec.centre[2]];
    default:
      return fallback;
  }
}

/** Clickable snap points for the accessory being moved. Green = valid, red = blocked (hover for why). */
export function SlotMarkers({
  model,
  accessories,
  instance,
  onMove,
}: {
  model: EnclosureModel;
  accessories: AccessoryInstance[];
  instance: AccessoryInstance;
  onMove: (slotId: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const setTip = useSlotTip((t) => t.setTip);
  const markers = useMemo(() => {
    return slotsFor(model, instance.type).map((slot) => {
      const problems = slotProblems(model, accessories, instance, slot.id);
      const placement = placementFor(model, instance, slot);
      return { slot, problems, point: pointOf(placement.render, slot.position), current: slot.id === instance.slotId };
    });
  }, [model, accessories, instance]);
  const def = ACCESSORY_BY_ID[instance.type];
  if (def.slotKind === "roof" || def.slotKind === "perimeter" || def.slotKind === "tunnel") return null;

  return (
    <group name="slot-markers">
      {markers.map(({ slot, problems, point, current }) => {
        const ok = problems.length === 0;
        const color = current ? "#2f5a4b" : ok ? "#3f9d6b" : "#c2493d";
        return (
          <group key={slot.id} position={point}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                if (!current) onMove(slot.id);
              }}
              onPointerMove={(e) => {
                e.stopPropagation();
                const ne = e.nativeEvent;
                setTip({ x: ne.clientX, y: ne.clientY, title: slot.label, ok, message: current ? "Current position" : ok ? "Click to move here" : problems[0] });
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHover(slot.id);
                document.body.style.cursor = ok && !current ? "pointer" : "not-allowed";
              }}
              onPointerOut={() => {
                setHover(null);
                setTip(null);
                document.body.style.cursor = "";
              }}
            >
              <sphereGeometry args={[230, 12, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh renderOrder={5}>
              <sphereGeometry args={[hover === slot.id ? 105 : 78, 16, 16]} />
              <meshBasicMaterial color={color} transparent opacity={current ? 0.95 : 0.85} depthTest={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
