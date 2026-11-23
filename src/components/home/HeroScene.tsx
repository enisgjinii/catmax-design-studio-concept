"use client";

import { Environment } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type MutableRefObject, Suspense } from "react";
import * as THREE from "three";
import type { DesignConfig } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { Effects, useFxAllowed } from "@/components/scene/Effects";
import { EnclosureScene, Lights } from "@/components/scene/SceneRoot";
import { SKY_FOG } from "@/components/scene/World";

export interface HeroProgress {
  p: number;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scroll progress (0..1) drives the camera orbit; no user input, so it never fights the page scroll. */
function HeroCamera({ progress }: { progress: MutableRefObject<HeroProgress> }) {
  const target = new THREE.Vector3(0, 1.25, 2.1);
  const want = new THREE.Vector3();
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  // Narrow (portrait) screens need to pull back so the whole enclosure still fits horizontally.
  const fit = aspect < 1.3 ? 1 + (1.3 - aspect) * 1.5 : 1;
  useFrame(({ camera }, dt) => {
    const t = ease(Math.min(1, Math.max(0, progress.current.p)));
    const azimuth = lerp(0.98, -0.42, t);
    const elevation = lerp(0.34, 0.2, t);
    const dist = lerp(16.5, 11.2, t) * fit;
    want.set(
      target.x + dist * Math.cos(elevation) * Math.sin(azimuth),
      target.y + dist * Math.sin(elevation),
      target.z + dist * Math.cos(elevation) * Math.cos(azimuth),
    );
    camera.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    camera.lookAt(target);
  });
  return null;
}

function HeroFx() {
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  return useFxAllowed(coarse ? "balanced" : "high") ? <Effects /> : null;
}

export default function HeroScene({ config, model, progress, active, onReady }: { config: DesignConfig; model: EnclosureModel; progress: MutableRefObject<HeroProgress>; active: boolean; onReady: () => void }) {
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 1.6]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 34, near: 0.1, far: 700, position: [12, 6, 13] }}
      gl={{ antialias: true, preserveDrawingBuffer: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
      onCreated={({ scene }) => {
        scene.fog = new THREE.Fog(SKY_FOG, 70, 260);
        onReady();
      }}
      aria-hidden
    >
      <Lights quality="balanced" />
      <Suspense fallback={null}>
        <Environment files="/assets/hdri/sky.hdr" background backgroundBlurriness={0.02} environmentIntensity={0.9} />
      </Suspense>
      <HeroCamera progress={progress} />
      <HeroFx />
      <EnclosureScene
        lite
        config={config}
        model={model}
        selectedAccessoryId={null}
        onMoveAccessory={() => {}}
        command={{ id: 0, view: "perspective" }}
        autoRotate={false}
        showDimensions={false}
        epoch={0}
        quality="balanced"
        reducedMotion
        onContextLost={() => {}}
      />
    </Canvas>
  );
}
