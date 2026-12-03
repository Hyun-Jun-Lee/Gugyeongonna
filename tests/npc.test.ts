import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceNpc, createNpcWalk, npcVisitors } from "../src/config/museum-npcs.ts";
import { canStand } from "../src/config/movement.ts";

test("two NPCs repeatedly reach every stop without crossing walls or furniture", () => {
  assert.equal(npcVisitors.length, 2);
  for (let index = 0; index < npcVisitors.length; index++) {
    const walk = createNpcWalk(index);
    const arrived = new Set<number>();
    let movingFrames = 0;
    for (let frame = 0; frame < 60 * 300; frame++) {
      advanceNpc(walk, index, 1 / 60, false);
      assert.ok(canStand(walk.position.x, walk.position.z));
      if (walk.moving) movingFrames++;
      if (walk.wait > 0 && !walk.route.length) arrived.add(walk.stop);
    }
    assert.equal(arrived.size, npcVisitors[index].stops.length);
    assert.ok(movingFrames > 60);
  }
});

test("NPC pause preserves position and route, and long frames cannot teleport", () => {
  const walk = createNpcWalk(0);
  walk.wait = 0;
  advanceNpc(walk, 0, .016, false);
  const position = { ...walk.position }, route = [...walk.route];
  advanceNpc(walk, 0, 10, true);
  assert.deepEqual(walk.position, position);
  assert.deepEqual(walk.route, route);
  assert.equal(walk.moving, false);
  advanceNpc(walk, 0, 10, false);
  assert.ok(Math.hypot(walk.position.x - position.x, walk.position.z - position.z) <= .05501);
});
