export const layout = {
  halfWidth: 7, length: 14, height: 3.25, wallThickness: 0.24,
  doorwayHalfWidth: 1.6, playerRadius: 0.32, courtyardEnd: 2.4,
  spawn: { x: 0, z: 1.2 }, speed: 3.2,
};
export type Obstacle = {
  id: string; x: number; z: number; width: number; depth: number;
  height: number; kind: "partition" | "bench" | "plinth" | "display-case" | "lectern";
};
// Rendering and walking share these footprints, including visually faded walls.
export const obstacles: Obstacle[] = [
  { id: "partition-a", kind: "partition", x: -1.8, z: -7.3, width: 4.8, depth: 0.24, height: 2.65 },
  { id: "partition-b", kind: "partition", x: 3, z: -4.4, width: 0.24, depth: 4.2, height: 2.65 },
  { id: "bench-a", kind: "bench", x: -3.7, z: -2.6, width: 2.2, depth: 0.6, height: 0.48 },
  { id: "bench-b", kind: "bench", x: 3.7, z: -10.5, width: 2.2, depth: 0.6, height: 0.48 },
  { id: "plinth", kind: "plinth", x: -3.8, z: -10.5, width: 1.1, depth: 1.1, height: 0.7 },
  { id: "bird-plinth", kind: "plinth", x: -2.1, z: -10.7, width: 0.72, depth: 0.72, height: 0.88 },
  { id: "vase-plinth", kind: "plinth", x: -0.55, z: -10.3, width: 0.72, depth: 0.72, height: 0.58 },
  { id: "specimen-case", kind: "display-case", x: 5.65, z: -7.65, width: 1.65, depth: 2.3, height: 1.25 },
  { id: "exhibition-lectern", kind: "lectern", x: -2.3, z: -0.95, width: 0.95, depth: 0.8, height: 1.12 },
];
