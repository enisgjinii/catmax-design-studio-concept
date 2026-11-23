"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { SCENE_SCALE } from "@/lib/units";
import type { EnclosureModel } from "@/lib/geometry/model";
import { localToWorld } from "@/lib/geometry/model";
import type { CameraCommand, CameraView } from "@/lib/store/configurator-store";

const FOV = 36;
const DIRS: Record<Exclude<CameraView, "fit">, THREE.Vector3> = {
  perspective: new THREE.Vector3(0.6, 0.31, 0.74).normalize(),
  front: new THREE.Vector3(0, 0.1, 1).normalize(),
  side: new THREE.Vector3(1, 0.1, 0.02).normalize(),
  top: new THREE.Vector3(0.0001, 1, 0.012).normalize(),
};

/** World-space bounding sphere (metres) of the enclosure + a little context. */
export function worldSphere(model: EnclosureModel): { centre: THREE.Vector3; radius: number } {
  const { min, max } = model.bounds;
  const box = new THREE.Box3();
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
    const w = localToWorld(model.world, [x, y, z]);
    box.expandByPoint(new THREE.Vector3(w[0], w[1], w[2]).multiplyScalar(SCENE_SCALE));
  }
  if (model.tunnel) box.expandByPoint(new THREE.Vector3(...model.tunnel.targetWorld).multiplyScalar(SCENE_SCALE));
  const centre = box.getCenter(new THREE.Vector3());
  const radius = box.getSize(new THREE.Vector3()).length() / 2;
  return { centre, radius: Math.max(radius, 1.2) };
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

interface Tween {
  t: number;
  dur: number;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
}

export function CameraRig({
  model,
  command,
  autoRotate,
  epoch,
  reducedMotion,
}: {
  model: EnclosureModel;
  command: CameraCommand;
  autoRotate: boolean;
  epoch: number;
  reducedMotion: boolean;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, size, invalidate } = useThree();
  const tween = useRef<Tween | null>(null);
  const sphere = useMemo(() => worldSphere(model), [model]);
  const lastRadius = useRef(sphere.radius);
  const lastEpoch = useRef(-1);
  const lastCmd = useRef(-1);

  const distanceFor = (radius: number) => {
    const aspect = size.width / Math.max(1, size.height);
    const vHalf = THREE.MathUtils.degToRad(FOV / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    return Math.max(radius / Math.sin(vHalf), radius / Math.sin(hHalf)) * 1.3;
  };

  const flyTo = (dir: THREE.Vector3, immediate: boolean) => {
    const c = controls.current;
    if (!c) return;
    const target = sphere.centre.clone();
    const dist = distanceFor(sphere.radius);
    const toPos = target.clone().addScaledVector(dir, dist);
    if (immediate || reducedMotion) {
      camera.position.copy(toPos);
      c.target.copy(target);
      c.update();
      invalidate();
      return;
    }
    tween.current = { t: 0, dur: 0.75, fromPos: camera.position.clone(), toPos, fromTarget: c.target.clone(), toTarget: target };
    invalidate();
  };

  // Commands from the toolbar.
  useEffect(() => {
    if (command.id === lastCmd.current) return;
    lastCmd.current = command.id;
    const c = controls.current;
    if (!c) return;
    const dir =
      command.view === "fit"
        ? camera.position.clone().sub(c.target).normalize()
        : DIRS[command.view].clone();
    flyTo(dir, command.id === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  // New design (preset / kind switch / hydrate): reframe without surprise.
  useEffect(() => {
    if (epoch === lastEpoch.current) return;
    lastEpoch.current = epoch;
    flyTo(DIRS.perspective.clone(), lastEpoch.current <= 1);
    lastRadius.current = sphere.radius;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epoch]);

  // Dimension changes: gently refit (keeping the user's viewing angle) once the size has really changed.
  useEffect(() => {
    const ratio = sphere.radius / lastRadius.current;
    if (ratio > 1.12 || ratio < 0.88) {
      const id = window.setTimeout(() => {
        const c = controls.current;
        if (!c) return;
        lastRadius.current = sphere.radius;
        flyTo(camera.position.clone().sub(c.target).normalize(), false);
      }, 450);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sphere.radius]);

  const dirSign = useRef(1);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const tw = tween.current;
    if (tw) {
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const k = ease(tw.t);
      camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
      c.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
      c.update();
      if (tw.t >= 1) tween.current = null;
      invalidate();
    }
    // Clamp panning so the model can't be lost off-screen.
    const t = c.target;
    t.x = THREE.MathUtils.clamp(t.x, -14, 14);
    t.y = THREE.MathUtils.clamp(t.y, -0.5, 7);
    t.z = THREE.MathUtils.clamp(t.z, -2, 14);
    if (autoRotate) {
      const az = c.getAzimuthalAngle();
      if (az > 1.0) dirSign.current = -1;
      if (az < -1.0) dirSign.current = 1;
      c.autoRotateSpeed = 1.4 * dirSign.current;
      invalidate();
    }
  });

  const maxDist = Math.max(40, sphere.radius * 6);
  return (
    <>
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.09}
        minDistance={1.8}
        maxDistance={maxDist}
        minPolarAngle={0.01}
        maxPolarAngle={Math.PI / 2 - 0.035}
        minAzimuthAngle={-1.75}
        maxAzimuthAngle={1.75}
        autoRotate={autoRotate && !reducedMotion}
        screenSpacePanning
        rotateSpeed={0.7}
        zoomSpeed={0.85}
        panSpeed={0.8}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      />
    </>
  );
}

export { FOV };
