import { canStand, type Position } from "./movement.ts";
import { gallerySpace, type SpaceDefinition } from "./museum-space.ts";

export function clearPath(a: Position, b: Position, space: SpaceDefinition = gallerySpace) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!canStand(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, space)) return false;
  }
  return true;
}

const graphs = new Map<SpaceDefinition, ReturnType<typeof buildGraph>>();
function buildGraph(space: SpaceDefinition) {
const { layout } = space;
const step = 0.5;
const nodes: Position[] = [];
for (let x = -layout.halfWidth + 0.5; x <= layout.halfWidth - 0.5; x += step) {
  for (let z = -layout.length + 0.5; z <= layout.courtyardEnd - 0.5; z += step) {
    if (canStand(x, z, space)) nodes.push({ x, z });
  }
}

const neighbors = nodes.map(a => nodes.flatMap((b, i) =>
  distance(a, b) > 0 && distance(a, b) <= step * Math.SQRT2 + 0.001 && clearPath(a, b, space) ? [i] : [],
));
return {nodes,neighbors};
}
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z);
function closest(point: Position, nodes: Position[], space: SpaceDefinition) {
  let best = -1, length = Infinity;
  nodes.forEach((node, i) => {
    const d = distance(node, point);
    if (d < length && clearPath(node, point, space)) { best = i; length = d; }
  });
  return best;
}

/** Static walkable grid: A* plus line-of-sight smoothing around shared obstacle footprints. */
export function findRoute(start: Position, goal: Position, space: SpaceDefinition = gallerySpace): Position[] {
  if (!canStand(start.x, start.z, space) || !canStand(goal.x, goal.z, space)) return [];

  if (clearPath(start, goal, space)) return [{ ...goal }];
  if (!graphs.has(space)) graphs.set(space, buildGraph(space));
  const {nodes,neighbors} = graphs.get(space)!;
  const first = closest(start, nodes, space), last = closest(goal, nodes, space);
  if (first < 0 || last < 0) return [];
  const open = new Set([first]);
  const cost = new Map([[first, 0]]);
  const parent = new Map<number, number>();
  while (open.size) {
    let current = first, score = Infinity;
    for (const id of open) {
      const value = cost.get(id)! + distance(nodes[id], nodes[last]);
      if (value < score) { current = id; score = value; }
    }
    if (current === last) {
      const route = [goal, nodes[current]];
      while (parent.has(current)) { current = parent.get(current)!; route.push(nodes[current]); }
      route.reverse();
      const result: Position[] = [];
      let from = start;
      for (let i = 0; i < route.length;) {
        let far = route.length - 1;
        while (far > i && !clearPath(from, route[far], space)) far--;
        result.push({ ...route[far] });
        from = route[far];
        i = far + 1;
      }
      return result;
    }
    open.delete(current);
    for (const next of neighbors[current]) {

      const value = cost.get(current)! + distance(nodes[current], nodes[next]);
      if (value < (cost.get(next) ?? Infinity)) {
        cost.set(next, value); parent.set(next, current); open.add(next);
      }
    }
  }
  return [];
}
