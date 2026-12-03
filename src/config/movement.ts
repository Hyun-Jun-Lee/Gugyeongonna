import { gallerySpace, type SpaceDefinition } from "./museum-space.ts";
export type Position = { x: number; z: number };
export function canStand(x: number, z: number, space: SpaceDefinition = gallerySpace) {
  const { layout, obstacles } = space;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (space.walkBounds && (x < space.walkBounds.minX || x > space.walkBounds.maxX || z < space.walkBounds.minZ || z > space.walkBounds.maxZ)) return false;
  const margin = layout.playerRadius + layout.wallThickness / 2;
  if (!space.walkBounds && (Math.abs(x) > layout.halfWidth - margin || z < -layout.length + margin || z > layout.courtyardEnd - margin)) return false;
  // Only the entrance apron extends beyond the front wall.
  if (space.entranceOnly && z > -margin && Math.abs(x) > layout.doorwayHalfWidth - margin) return false;
  return !obstacles.some(o =>
    Math.abs(x - o.x) < o.width / 2 + layout.playerRadius &&
    Math.abs(z - o.z) < o.depth / 2 + layout.playerRadius);
}
export function movePlayer(p: Position, x: number, z: number, delta: number, space: SpaceDefinition = gallerySpace): Position {
  const { layout } = space;
  const length = Math.hypot(x, z);
  if (!length) return p;
  const step = layout.speed * Math.min(Math.max(delta, 0), 0.05) / length;
  const nx = p.x + x * step;
  const nextX = canStand(nx, p.z, space) ? nx : p.x;
  const nz = p.z + z * step;
  return { x: nextX, z: canStand(nextX, nz, space) ? nz : p.z };
}
