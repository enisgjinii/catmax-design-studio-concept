"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { NetPanel as NetPanelData } from "@/lib/geometry/model";
import { SITE } from "@/lib/config/constraints";
import type { NetTone } from "@/lib/config/types";

/**
 * Procedural diamond-mesh net. One quad per panel; the mesh pattern is computed in the
 * fragment shader from physical millimetre coordinates, so:
 *  - mesh size is physically constant on every panel and at every dimension,
 *  - line width is anti-aliased from screen-space derivatives and fades to a uniform haze
 *    with distance instead of shimmering/aliasing (no mipmap or geometry cost),
 *  - the cost is one draw call per panel, regardless of how fine the mesh is.
 */
const vertex = /* glsl */ `
  attribute vec2 aMm;
  varying vec2 vMm;
  void main() {
    vMm = aMm;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;
  uniform float uMesh;
  uniform float uLine;
  uniform float uOpacity;
  uniform float uHaze;
  uniform vec4 uHole;
  varying vec2 vMm;

  float gridLines(vec2 uv, float lineWidth) {
    vec2 ddx = dFdx(uv);
    vec2 ddy = dFdy(uv);
    vec2 deriv = vec2(length(vec2(ddx.x, ddy.x)), length(vec2(ddx.y, ddy.y)));
    vec2 lw = vec2(lineWidth);
    vec2 drawWidth = max(lw, deriv);
    vec2 aa = deriv * 1.5;
    vec2 g = 1.0 - abs(fract(uv) * 2.0 - 1.0);
    vec2 g2 = smoothstep(drawWidth + aa, drawWidth - aa, g);
    g2 *= clamp(lw / drawWidth, 0.0, 1.0);
    g2 = mix(g2, lw, clamp(deriv * 2.0 - 1.0, 0.0, 1.0));
    return mix(g2.x, 1.0, g2.y);
  }

  void main() {
    if (vMm.x > uHole.x && vMm.x < uHole.z && vMm.y > uHole.y && vMm.y < uHole.w) discard;
    vec2 p = vMm / uMesh;
    vec2 q = vec2(p.x + p.y, p.x - p.y) * 0.5;
    float g = gridLines(q, uLine);
    float a = clamp(g * 0.9 + uHaze, 0.0, 1.0) * uOpacity;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

const NET_COLOUR: Record<NetTone, string> = { black: "#101214", white: "#f2f2ee", sandstone: "#c2ad86" };
const NET_OPACITY: Record<NetTone, number> = { black: 0.95, white: 0.9, sandstone: 0.9 };

export function NetPanelMesh({ panel, tone, mesh = SITE.netMeshMm }: { panel: NetPanelData; tone: NetTone; mesh?: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(panel.corners.flat());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aMm", new THREE.BufferAttribute(new Float32Array(panel.uvMm.flat()), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeBoundingSphere();
    return g;
  }, [panel]);

  const material = useMemo(() => {
    const h = panel.holes[0];
    return new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(NET_COLOUR[tone]) },
        uMesh: { value: mesh },
        uLine: { value: 0.085 },
        uOpacity: { value: NET_OPACITY[tone] },
        uHaze: { value: tone === "black" ? 0.035 : 0.05 },
        uHole: { value: new THREE.Vector4(h ? h.u0 : -1, h ? h.v0 : -1, h ? h.u1 : -1, h ? h.v1 : -1) },
      },
    });
  }, [panel.holes, tone, mesh]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  return <mesh geometry={geometry} material={material} renderOrder={2} userData={{ kind: "net", id: panel.id }} />;
}
