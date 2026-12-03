// Visual floors are independent of the building's available lobby floors.
const floors = 8;
const groundFloorHeight = 2.4;
const upperFloorHeight = 1.8;
const height = groundFloorHeight + (floors - 1) * upperFloorHeight;

export const exteriorBuilding = {
  floors,
  width: 6,
  depth: 6,
  groundFloorHeight,
  upperFloorHeight,
  height,
  roofHeight: height + 0.4,
  door: { x: 0, z: 0 },
  bounds: { minX: -3.3, maxX: 3.3, minZ: -6.3, maxZ: 0.3, minY: 0, maxY: height + 0.4 },
} as const;

export const exteriorAssets = {
  wall: "/assets/buildings/wall.glb",
  window: "/assets/buildings/wall-window-square-detailed.glb",
  doorway: "/assets/buildings/wall-doorway-square.glb",
  door: "/assets/buildings/door-rotate-square-a.glb",
  roofCenter: "/assets/buildings/roof-flat-center.glb",
  roofSide: "/assets/buildings/roof-flat-side.glb",
  roofCorner: "/assets/buildings/roof-flat-corner.glb",
  column: "/assets/buildings/column.glb",
} as const;
