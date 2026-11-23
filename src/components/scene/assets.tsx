"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Real, CC0 assets from Poly Haven (see public/assets/CREDITS.md). */
export type PbrName = "grass" | "wall" | "pavers" | "fence" | "roofMetal" | "roofSlate" | "slab";
const PBR_PATH = (n: PbrName) => ({
  map: `/assets/textures/${n}/diff.jpg`,
  normalMap: `/assets/textures/${n}/nor.jpg`,
  roughnessMap: `/assets/textures/${n}/rough.jpg`,
});

export type ModelName = "potted_plant_01" | "planter_box_01" | "shrub_04" | "outdoor_table_chair_set_01" | "painted_wooden_bench" | "concrete_cat_statue" | "watering_can_metal_01";
export const MODEL_URL = (n: ModelName) => `/assets/models/${n}/${n}.gltf`;

/**
 * Physically based material props with a tile size in MILLIMETRES, so brick, paving and grass
 * keep a true-to-scale texel density whatever the surface dimensions are.
 */
export function usePbr(name: PbrName, widthMm: number, heightMm: number, tileMm = 2000) {
  const base = useTexture(PBR_PATH(name));
  const tex = useMemo(() => {
    const out = {} as Record<"map" | "normalMap" | "roughnessMap", THREE.Texture>;
    (Object.keys(base) as (keyof typeof base)[]).forEach((k) => {
      const t = (base[k] as THREE.Texture).clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(widthMm / tileMm, heightMm / tileMm);
      t.anisotropy = 8;
      t.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.needsUpdate = true;
      out[k] = t;
    });
    return out;
  }, [base, widthMm, heightMm, tileMm]);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  return tex;
}

/** A glTF prop. Scene units are millimetres, glTF is metres, hence ×1000. */
export function Prop({ name, position = [0, 0, 0], rotationY = 0, scale = 1, castShadow = true }: { name: ModelName; position?: [number, number, number]; rotationY?: number; scale?: number; castShadow?: boolean }) {
  const { scene } = useGLTF(MODEL_URL(name));
  const clone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = castShadow;
        m.receiveShadow = true;
      }
    });
    return c;
  }, [scene, castShadow]);
  return <primitive object={clone} position={position} rotation={[0, rotationY, 0]} scale={1000 * scale} />;
}

export const preloadProps = (names: ModelName[]) => names.forEach((n) => useGLTF.preload(MODEL_URL(n)));
