import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceNpc, createNpcWalk, createNpcVisitors } from "../src/config/museum-npcs.ts";
import { canStand } from "../src/config/movement.ts";
import { characters } from "../src/data/characters.ts";

function seeded(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

test("each visit picks two distinct valid characters and safe distinct starting positions", () => {
  const selections = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) {
    const random = seeded(seed * 99991);
    const visitors = createNpcVisitors(random);
    assert.equal(visitors.length, 2);
    assert.notEqual(visitors[0].character, visitors[1].character);
    assert.notEqual(visitors[0].startStop, visitors[1].startStop);
    selections.add(visitors.map(v => `${v.character}:${v.startStop}`).join("/"));
    for (const visitor of visitors) {
      assert.ok(characters.some(character => character.id === visitor.character));
      const walk = createNpcWalk(visitor, random);
      assert.ok(canStand(walk.position.x, walk.position.z));
    }
  }
  assert.ok(selections.size > 30);
});

test("random tours vary stops, speeds and dwell times while avoiding walls and furniture", () => {
  for (let seed = 1; seed <= 5; seed++) {
    const random = seeded(seed);
    for (const visitor of createNpcVisitors(random)) {
      const walk = createNpcWalk(visitor, random);
      const arrived = new Set<number>(), speeds = new Set<number>(), waits = new Set<number>();
      let movingFrames = 0;
      for (let frame = 0; frame < 60 * 300; frame++) {
        const previousStop = walk.stop, wasWaiting = walk.wait > 0;
        const startingLeg = !wasWaiting && walk.route.length === 0;
        advanceNpc(walk, 1 / 60, false, random);
        assert.ok(canStand(walk.position.x, walk.position.z));
        assert.ok(walk.speed >= .85 && walk.speed <= 1.45);
        if (startingLeg) { assert.notEqual(walk.stop, previousStop); speeds.add(walk.speed); }
        if (walk.moving) movingFrames++;
        if (walk.wait > 0 && !walk.route.length) arrived.add(walk.stop);
        if (!wasWaiting && walk.wait > 0) { assert.ok(walk.wait >= 2 && walk.wait <= 8); waits.add(walk.wait); }
      }
      assert.ok(arrived.size >= 3);
      assert.ok(speeds.size > 3 && waits.size > 3);
      assert.ok(movingFrames > 60);
    }
  }
});

test("NPC pause consumes no randomness and long frames cannot teleport", () => {
  const random = seeded(100);
  const walk = createNpcWalk(createNpcVisitors(random)[0], random);
  walk.wait = 0;
  advanceNpc(walk, .016, false, random);
  const position = { ...walk.position }, route = [...walk.route], stop = walk.stop, speed = walk.speed;
  advanceNpc(walk, 10, true, () => { throw new Error("paused NPC must not reroll"); });
  assert.deepEqual(walk.position, position);
  assert.deepEqual(walk.route, route);
  assert.equal(walk.stop, stop);
  assert.equal(walk.speed, speed);
  assert.equal(walk.moving, false);
  advanceNpc(walk, 10, false, random);
  assert.ok(Math.hypot(walk.position.x - position.x, walk.position.z - position.z) <= 1.45 * .05 + .00001);
});
