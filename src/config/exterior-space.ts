import { exteriorLayout } from "./exterior-layout.ts";
import type { SpaceDefinition } from "./museum-space.ts";

export const exteriorSpace: SpaceDefinition = {
  id: "exterior", entranceOnly: false,
  layout: { halfWidth: 7, length: 0, height: exteriorLayout.cameraBounds.maxY, wallThickness: .24,
    doorwayHalfWidth: 1.6, playerRadius: .32, courtyardEnd: 5.6, spawn: { ...exteriorLayout.returnPoint }, speed: 3.2 },
  walkBounds: exteriorLayout.walkway, cameraBounds: exteriorLayout.cameraBounds,
  obstacles: exteriorLayout.obstacles.map(obstacle => ({ ...obstacle, height: 1, kind: "bench" })),
};
