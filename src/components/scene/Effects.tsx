"use client";

import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo } from "react";

/** True while the composer (ambient occlusion etc.) is what draws the frame; used by screenshot capture. */
export const fxState = { active: false };

/** Software renderers (SwiftShader, llvmpipe) cannot afford screen-space effects; real GPUs can. */
export function useFxAllowed(quality: "high" | "balanced"): boolean {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const forced = new URLSearchParams(window.location.search).get("fx");
    if (forced === "off") return false;
    if (forced === "on") return true;
    if (quality !== "high") return false;
    const ctx = gl.getContext();
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    return !/swiftshader|llvmpipe|software|basic render/i.test(name);
  }, [gl, quality]);
}

/**
 * Screen-space ambient occlusion (N8AO) grounds every object with soft contact darkening, SMAA smooths
 * edges, and a filmic tone-map + faint vignette gives the frame a photographic finish.
 */
export function Effects() {
  useEffect(() => {
    fxState.active = true;
    return () => {
      fxState.active = false;
    };
  }, []);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.9} distanceFalloff={0.8} intensity={2.6} color="#10150f" quality="medium" halfRes />
      <SMAA />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.38} />
    </EffectComposer>
  );
}
