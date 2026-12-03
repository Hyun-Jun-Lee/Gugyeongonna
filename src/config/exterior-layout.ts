import { exteriorBuilding } from "./museum-exterior.ts";

/** Exterior coordinates are independent of the number of occupied museum floors.
 * Adapt this descriptor to the lobby's shared SpaceDefinition once that contract lands.
 */
export const exteriorLayout = {
  id: "museum-exterior",
  playerRadius: 0.32,
  spawn: { x: -4.8, z: 4.3 },
  returnPoint: { x: 0, z: 2.2 },
  entrance: { id: "building-entry", approach: { x: 0, z: 1.15 }, radius: 1.1 },
  // Keep walking in front of the building, where the isometric camera can see it.
  walkway: { minX: -6.2, maxX: 6.2, minZ: 0.6, maxZ: 5.1 },
  site: { minX: -7, maxX: 7, minZ: -7, maxZ: 9 },
  cameraBounds: { minX: -7, maxX: 7, minZ: -7, maxZ: 9, minY: -0.62, maxY: exteriorBuilding.roofHeight + 0.2 },
  road: { minZ: 5.5, maxZ: 9 },
  obstacles: [
    { id: "planter-west", x: -4.7, z: 1.2, width: 1.35, depth: 1.15 },
    { id: "planter-east", x: 4.7, z: 1.2, width: 1.35, depth: 1.15 },
    { id: "bench-east", x: 4.7, z: 3.15, width: 1.8, depth: 0.6 },
  ],
} as const;
