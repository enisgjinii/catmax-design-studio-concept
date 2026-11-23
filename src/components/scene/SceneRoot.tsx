"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SCENE_SCALE } from "@/lib/units";
import type { DesignConfig } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { resolvePlacements } from "@/lib/geometry/placement";
import type { AccessoryInstance } from "@/lib/config/types";
import type { CameraCommand } from "@/lib/store/configurator-store";
import { AccessoryMeshes, CatFlap, NetGuard, ShadeCover, Tunnel } from "./Accessories3D";
import { CameraRig, FOV } from "./CameraRig";
import { Frame } from "./Frame";
import { NetPanelMesh } from "./NetPanel";
import { DimensionLabels, SlotMarkers } from "./Overlays";
import { SkyDome, World } from "./World";
import { registerCapture } from "./capture";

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
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/jpeg", 0.92);
    });
    // Diagnostics for end-to-end tests: where is the camera right now?
    window.__CATMAX_CAMERA__ = () => ({ position: camera.position.toArray().map((n) => Math.round(n * 100) / 100), distance: Math.round(camera.position.length() * 100) / 100 });
    return () => registerCapture(null);
  }, [gl, scene, camera]);
  return null;
}

function Lights({ quality }: { quality: "high" | "balanced" }) {
  const map = quality === "high" ? 2048 : 1024;
  return (
    <>
      <hemisphereLight args={["#dce9ef", "#8b9a7c", 0.62]} />
      <directionalLight
        position={[9, 14, 11]}
        intensity={2.3}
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
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.4} position={[0, 7, 6]} scale={[14, 6, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={0.8} position={[-8, 3, 2]} rotation-y={Math.PI / 2} scale={[8, 5, 1]} color="#dfeaf0" />
        <Lightformer form="rect" intensity={0.6} position={[8, 3, 2]} rotation-y={-Math.PI / 2} scale={[8, 5, 1]} color="#fff4e2" />
      </Environment>
    </>
  );
}

function EnclosureScene(p: SceneProps) {
  const { config, model } = p;
  const placed = useMemo(() => resolvePlacements(model, config.accessories), [model, config.accessories]);
  const has = (t: string) => config.accessories.some((a) => a.type === t);
  const w = model.world;
  const selected = config.accessories.find((a) => a.id === p.selectedAccessoryId) ?? null;

  return (
    <group scale={SCENE_SCALE}>
      <World model={model} kind={config.kind} />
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

export default function SceneRoot(p: SceneProps) {
  const high = p.quality === "high";
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={high ? [1, 2] : [1, 1.5]}
      frameloop={p.autoRotate ? "always" : "demand"}
      camera={{ fov: FOV, near: 0.1, far: 700, position: [9, 6, 11] }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
      onCreated={({ gl, scene }) => {
        scene.fog = new THREE.Fog("#e6ede8", 55, 230);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          p.onContextLost();
        });
      }}
      style={{ touchAction: "none" }}
      aria-label="Interactive 3D view of the enclosure"
    >
      <SkyDome />
      <Lights quality={p.quality} />
      <CameraRig model={p.model} command={p.command} autoRotate={p.autoRotate} epoch={p.epoch} reducedMotion={p.reducedMotion} />
      <EnclosureScene {...p} />
      <RenderProbe model={p.model} accessories={p.config.accessories} />
      <CaptureBridge />
    </Canvas>
  );
}
