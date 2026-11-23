"use client";

import { Environment } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { SCENE_SCALE } from "@/lib/units";
import type { DesignConfig } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { resolvePlacements } from "@/lib/geometry/placement";
import type { AccessoryInstance } from "@/lib/config/types";
import type { CameraCommand } from "@/lib/store/configurator-store";
import { Prop } from "./assets";
import { AccessoryMeshes, CatFlap, NetGuard, ShadeCover, Tunnel } from "./Accessories3D";
import { CameraRig, FOV } from "./CameraRig";
import { Frame } from "./Frame";
import { NetPanelMesh } from "./NetPanel";
import { DimensionLabels, SlotMarkers } from "./Overlays";
import { SKY_FOG, World } from "./World";
import { registerCapture } from "./capture";
import { Effects, fxState, useFxAllowed } from "./Effects";

export interface SceneProps {
  config: DesignConfig;
  model: EnclosureModel;
  selectedAccessoryId: string | null;
  onMoveAccessory: (id: string, slotId: string) => void;
  command: CameraCommand;
  autoRotate: boolean;
  showDimensions: boolean;
  epoch: number;
  quality: "high" | "balanced";
  reducedMotion: boolean;
  onContextLost: () => void;
}

declare global {
  interface Window {
    __CATMAX_RENDERED__?: Record<string, unknown>;
    __CATMAX_CAMERA__?: () => { position: number[]; distance: number };
  }
}

/** Measures what was ACTUALLY built in the three.js graph (used by end-to-end tests and diagnostics). */
function RenderProbe({ model, accessories }: { model: EnclosureModel; accessories: AccessoryInstance[] }) {
  const { scene, gl } = useThree();
  useEffect(() => {
    const frame = scene.getObjectByName("frame");
    if (!frame) return;
    scene.updateMatrixWorld(true); // make sure the 0.001 scene scale is applied before measuring
    const box = new THREE.Box3().setFromObject(frame);
    const size = box.getSize(new THREE.Vector3()).multiplyScalar(1 / SCENE_SCALE);
    const counts = { instances: 0, nets: 0 };
    scene.traverse((o) => {
      if ((o as THREE.InstancedMesh).isInstancedMesh && o.parent?.name === "frame") counts.instances += (o as THREE.InstancedMesh).count;
      if (o.userData?.kind === "net") counts.nets += 1;
    });
    const accGroup = scene.getObjectByName("accessories");
    const types: string[] = [];
    accGroup?.traverse((o) => {
      if (o.userData?.accessory) types.push(o.userData.accessory as string);
    });
    const info = {
      frameWidthMm: Math.round(size.x),
      frameDepthMm: Math.round(size.z),
      frameHeightMm: Math.round(size.y),
      frameInstances: counts.instances,
      netPanels: counts.nets,
      accessoryMeshes: types.length,
      accessoryTypes: types.sort(),
      modelWidthMm: model.dims.widthMm,
      accessoryCount: accessories.length,
    };
    window.__CATMAX_RENDERED__ = info;
    gl.domElement.setAttribute("data-rendered", JSON.stringify(info));
  }, [scene, gl, model, accessories]);
  return null;
}

function CaptureBridge() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    registerCapture(() => {
      // With the effect composer active the last drawn frame is already the finished image.
      if (!fxState.active) gl.render(scene, camera);
      return gl.domElement.toDataURL("image/jpeg", 0.92);
    });
    // Diagnostics for end-to-end tests: where is the camera right now?
    window.__CATMAX_CAMERA__ = () => ({ position: camera.position.toArray().map((n) => Math.round(n * 100) / 100), distance: Math.round(camera.position.length() * 100) / 100 });
    return () => registerCapture(null);
  }, [gl, scene, camera]);
  return null;
}

export function Lights({ quality }: { quality: "high" | "balanced" }) {
  // 4 mm/texel shadows only where a real GPU can afford them.
  const map = useFxAllowed(quality) ? 4096 : 1024;
  return (
    <>
      <hemisphereLight args={["#dce9ef", "#8b9a7c", 0.25]} />
      <directionalLight
        position={[9, 14, 11]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[map, map]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <Suspense fallback={null}>
        <Environment files="/assets/hdri/sky.hdr" background backgroundBlurriness={0.02} environmentIntensity={0.9} />
      </Suspense>
    </>
  );
}

export function EnclosureScene(p: SceneProps & { lite?: boolean }) {
  const { config, model } = p;
  const placed = useMemo(() => resolvePlacements(model, config.accessories), [model, config.accessories]);
  const has = (t: string) => config.accessories.some((a) => a.type === t);
  const w = model.world;
  const selected = config.accessories.find((a) => a.id === p.selectedAccessoryId) ?? null;

  return (
    <group scale={SCENE_SCALE}>
      <World model={model} kind={config.kind} lite={p.lite} />
      <group name="enclosure-root" position={[w.centre[0], 0, w.centre[1]]} rotation={[0, w.rotationY, 0]}>
        <group position={[-w.pivotLocal[0], 0, -w.pivotLocal[1]]}>
          <Frame members={model.members} finish={config.finish.frame} />
          {model.nets.map((n) => (
            <NetPanelMesh key={n.id} panel={n} tone={config.finish.net} />
          ))}
          <AccessoryMeshes placed={placed} selectedId={p.selectedAccessoryId} />
          {has("net-guard") && <NetGuard model={model} tone={config.finish.net} />}
          {has("shade-cover") && <ShadeCover model={model} />}
          {model.catFlap && <CatFlap at={model.catFlap} />}
          <Suspense fallback={null}>
            {/* Real cat-sized scale reference (CC0 photoscan of a garden cat statue). */}
            <Prop name="concrete_cat_statue" position={[Math.min(420, model.dims.widthMm / 3), 0, model.dims.depthMm - 420]} rotationY={2.4} scale={1.2} />
          </Suspense>
          {p.showDimensions && <DimensionLabels lines={model.dimensionLines} world={model.world} />}
          {selected && (
            <SlotMarkers
              model={model}
              accessories={config.accessories}
              instance={selected}
              onMove={(slotId) => p.onMoveAccessory(selected.id, slotId)}
            />
          )}
        </group>
      </group>
      {has("tunnel") && <Tunnel model={model} />}
    </group>
  );
}

function FxLayer({ quality }: { quality: "high" | "balanced" }) {
  return useFxAllowed(quality) ? <Effects /> : null;
}

export default function SceneRoot(p: SceneProps) {
  const high = p.quality === "high";
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={high ? [1, 2] : [1, 1.5]}
      frameloop={p.autoRotate ? "always" : "demand"}
      camera={{ fov: FOV, near: 0.1, far: 700, position: [9, 6, 11] }}
      gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
      onCreated={({ gl, scene }) => {
        scene.fog = new THREE.Fog(SKY_FOG, 70, 260);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          p.onContextLost();
        });
      }}
      style={{ touchAction: "none" }}
      aria-label="Interactive 3D view of the enclosure"
    >
      <Lights quality={p.quality} />
      <CameraRig model={p.model} command={p.command} autoRotate={p.autoRotate} epoch={p.epoch} reducedMotion={p.reducedMotion} />
      <EnclosureScene {...p} />
      <RenderProbe model={p.model} accessories={p.config.accessories} />
      <CaptureBridge />
      <FxLayer quality={p.quality} />
    </Canvas>
  );
}
