import { exhibitSlots } from "./exhibits.ts";
import { characters } from "../data/characters.ts";
import { movePlayer, type Position } from "./movement.ts";
import { gallerySpace } from "./museum-space.ts";
import { findRoute } from "./navigation.ts";

export type NpcVisitor = { id: string; name: string; character: string; startStop: number };
export type NpcWalk = { position: Position; route: Position[]; stop: number; wait: number; rotation: number; moving: boolean; speed: number };
type Random = () => number;
const between = (random: Random, min: number, max: number) => min + random() * (max - min);
function takeRandom<T>(pool: T[], random: Random): T {
  return pool.splice(Math.floor(random() * pool.length), 1)[0];
}

// Pick once per gallery visit, outside the model-loading Suspense boundary.
export function createNpcVisitors(random: Random = Math.random): NpcVisitor[] {
  const models = characters.map(character => character.id);
  const starts = exhibitSlots.map((_, index) => index);
  return ["산책이", "구경이"].map((name, index) => ({
    id: `npc-${index + 1}`, name: `${name} · NPC`,
    character: takeRandom(models, random), startStop: takeRandom(starts, random),
  }));
}

export function createNpcWalk(visitor: NpcVisitor, random: Random = Math.random): NpcWalk {
  const slot = exhibitSlots[visitor.startStop];
  return { position: { ...slot.approach }, route: [], stop: visitor.startStop,
    wait: between(random, .5, 3), speed: between(random, .85, 1.45),
    rotation: slot.rotation + Math.PI, moving: false };
}

// Random choices occur at destinations, never every frame or React render.
export function advanceNpc(walk: NpcWalk, delta: number, paused: boolean, random: Random = Math.random) {
  walk.moving = false;
  if (paused) return;
  const dt = Math.min(Math.max(delta, 0), .05);
  if (walk.wait > 0) { walk.wait = Math.max(0, walk.wait - dt); return; }
  if (!walk.route.length) {
    const candidates = exhibitSlots.map((_, index) => index).filter(index => index !== walk.stop);
    walk.stop = takeRandom(candidates, random);
    walk.speed = between(random, .85, 1.45);
    walk.route = findRoute(walk.position, exhibitSlots[walk.stop].approach);
    if (!walk.route.length) { walk.wait = between(random, 2, 8); return; }
  }
  const goal = walk.route[0];
  const x = goal.x - walk.position.x, z = goal.z - walk.position.z;
  const stepTime = Math.min(dt, Math.hypot(x, z) / walk.speed);
  const next = movePlayer(walk.position, x, z, stepTime * walk.speed / gallerySpace.layout.speed);
  walk.moving = Math.hypot(next.x - walk.position.x, next.z - walk.position.z) > .00001;
  walk.position = next;
  if (walk.moving) walk.rotation = Math.atan2(x, z);
  if (Math.hypot(next.x - goal.x, next.z - goal.z) < .001) {
    walk.route.shift();
    if (!walk.route.length) {
      walk.wait = between(random, 2, 8);
      walk.rotation = exhibitSlots[walk.stop].rotation + Math.PI;
      walk.moving = false;
    }
  } else if (!walk.moving && dt > 0) { walk.route = []; walk.wait = between(random, 2, 8); }
}
