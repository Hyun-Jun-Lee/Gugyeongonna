import { layout } from "./museum-layout.ts";
export type Position = { x: number; z: number };
const margin = layout.playerRadius + layout.wallThickness / 2;
export function canStand(x: number, z: number, doorOpen = true) {
  const bench = layout.bench;
  return (
    (doorOpen || Math.abs(z) >= margin) &&
    !(Math.abs(x - bench.x) < bench.width / 2 + layout.playerRadius &&
      Math.abs(z - bench.z) < bench.depth / 2 + layout.playerRadius) &&
    Math.abs(x) <= layout.halfWidth - margin &&
    z >= -layout.length + margin &&
    z <= layout.courtyardEnd - margin &&
    !(Math.abs(z) < margin && Math.abs(x) > layout.doorwayHalfWidth - margin)
  );
}
export function movePlayer(
  p: Position,
  x: number,
  z: number,
  delta: number,
  doorOpen = true,
): Position {
  const length = Math.hypot(x, z);
  if (!length) return p;
  const step = (layout.speed * Math.min(Math.max(delta, 0), 0.05)) / length;
  const nx = p.x + x * step;
  const nextX = canStand(nx, p.z, doorOpen) ? nx : p.x;
  const nz = p.z + z * step;
  return { x: nextX, z: canStand(nextX, nz, doorOpen) ? nz : p.z };
}
