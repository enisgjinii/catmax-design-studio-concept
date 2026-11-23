"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { FrameFinish } from "@/lib/config/types";
import type { Member } from "@/lib/geometry/model";

const FRAME_STYLE: Record<FrameFinish, { color: string; metalness: number; roughness: number }> = {
  galvanised: { color: "#b3b9bb", metalness: 0.78, roughness: 0.36 },
  black: { color: "#202326", metalness: 0.45, roughness: 0.5 },
  white: { color: "#ebe9e3", metalness: 0.15, roughness: 0.5 },
  sandstone: { color: "#b8a888", metalness: 0.2, roughness: 0.55 },
};

type Group = "frame" | "dark" | "env" | "zip";
const groupOf = (m: Member): Group => {
  switch (m.role) {
    case "foot":
    case "bracket":
      return "dark";
    case "zip":
      return "zip";
    case "env":
      return "env";
    default:
      return "frame";
  }
};

const UP = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpM = new THREE.Matrix4();

function Instanced({ members, shape, material }: { members: Member[]; shape: "round" | "square"; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(
    () => (shape === "round" ? new THREE.CylinderGeometry(0.5, 0.5, 1, 12) : new THREE.BoxGeometry(1, 1, 1)),
    [shape],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    members.forEach((m, i) => {
      tmpA.set(...m.a);
      tmpB.set(...m.b);
      tmpDir.subVectors(tmpB, tmpA);
      const length = tmpDir.length();
      tmpDir.normalize();
      tmpQ.setFromUnitVectors(UP, tmpDir);
      tmpP.addVectors(tmpA, tmpB).multiplyScalar(0.5);
      tmpS.set(m.size, length, m.size);
      tmpM.compose(tmpP, tmpQ, tmpS);
      mesh.setMatrixAt(i, tmpM);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  }, [members]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  if (members.length === 0) return null;
  return (
    <instancedMesh
      // Re-create the buffer when the member count changes.
      key={`${shape}-${members.length}`}
      ref={ref}
      args={[geometry, material, members.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

/** The whole structural frame in ≤ 8 draw calls, however many posts and rails it has. */
export function Frame({ members, finish }: { members: Member[]; finish: FrameFinish }) {
  const materials = useMemo(() => {
    const f = FRAME_STYLE[finish];
    return {
      frame: new THREE.MeshStandardMaterial({ color: f.color, metalness: f.metalness, roughness: f.roughness }),
      dark: new THREE.MeshStandardMaterial({ color: "#3a3d40", metalness: 0.5, roughness: 0.6 }),
      env: new THREE.MeshStandardMaterial({ color: "#d9d6cd", metalness: 0.1, roughness: 0.7 }),
      zip: new THREE.MeshStandardMaterial({ color: "#161718", roughness: 0.8 }),
    };
  }, [finish]);
  useLayoutEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  const buckets = useMemo(() => {
    const out: Record<string, Member[]> = {};
    for (const m of members) {
      const k = `${groupOf(m)}|${m.shape}`;
      (out[k] ??= []).push(m);
    }
    return Object.entries(out);
  }, [members]);

  return (
    <group name="frame">
      {buckets.map(([k, list]) => {
        const [g, shape] = k.split("|") as [Group, "round" | "square"];
        return <Instanced key={k} members={list} shape={shape} material={materials[g]} />;
      })}
    </group>
  );
}
