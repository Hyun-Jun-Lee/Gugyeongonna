import { exhibitSlots } from "./exhibits.ts";
import { movePlayer, type Position } from "./movement.ts";
import { gallerySpace } from "./museum-space.ts";
import { findRoute } from "./navigation.ts";

export const npcVisitors = [
  { id: "npc-1", name: "산책이 · NPC", character: "character-female-b", stops: [6, 5, 4, 0, 1] },
  { id: "npc-2", name: "구경이 · NPC", character: "character-male-c", stops: [9, 3, 2, 8, 7] },
] as const;
export type NpcWalk = { position: Position; route: Position[]; stop: number; wait: number; rotation: number; moving: boolean };
const walkingSpace = { ...gallerySpace, layout: { ...gallerySpace.layout, speed: 1.1 } };

export function createNpcWalk(index: number): NpcWalk {
  const slot = exhibitSlots[npcVisitors[index].stops[0]];
  return { position: { ...slot.approach }, route: [], stop: 0, wait: 2 + index * 2, rotation: slot.rotation + Math.PI, moving: false };
}

// Mutable per-character state keeps animation independent of React renders.
export function advanceNpc(walk: NpcWalk, index: number, delta: number, paused: boolean) {
  walk.moving = false;
  if (paused) return;
  const dt = Math.min(Math.max(delta, 0), .05);
  if (walk.wait > 0) { walk.wait = Math.max(0, walk.wait - dt); return; }
  const stops = npcVisitors[index].stops;
  if (!walk.route.length) {
    walk.stop = (walk.stop + 1) % stops.length;
    walk.route = findRoute(walk.position, exhibitSlots[stops[walk.stop]].approach);
    if (!walk.route.length) { walk.wait = 2; return; }
  }
  const goal = walk.route[0];
  const x = goal.x - walk.position.x, z = goal.z - walk.position.z;
  const next = movePlayer(walk.position, x, z, Math.min(dt, Math.hypot(x, z) / walkingSpace.layout.speed), walkingSpace);
  walk.moving = Math.hypot(next.x - walk.position.x, next.z - walk.position.z) > .00001;
  walk.position = next;
  if (walk.moving) walk.rotation = Math.atan2(x, z);
  if (Math.hypot(next.x - goal.x, next.z - goal.z) < .001) {
    walk.route.shift();
    if (!walk.route.length) {
      walk.wait = 4 + index * 2;
      walk.rotation = exhibitSlots[stops[walk.stop]].rotation + Math.PI;
      walk.moving = false;
    }
  } else if (!walk.moving && dt > 0) { walk.route = []; walk.wait = 2; }
}
