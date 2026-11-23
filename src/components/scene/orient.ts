import type { Vec3 } from "@/lib/geometry/vec";

/**
 * Orientation helper for wall-mounted accessories. Returns the Y rotation that sends local +X
 * along the surface, and `side` (±1) so local +Z·side points into the enclosure.
 */
export function orient(u: Vec3, n: Vec3): { rotY: number; side: 1 | -1 } {
  const rotY = Math.atan2(-u[2], u[0]);
  const zAxis: Vec3 = [-u[2], 0, u[0]];
  const side = zAxis[0] * n[0] + zAxis[2] * n[2] >= 0 ? 1 : -1;
  return { rotY, side };
}
