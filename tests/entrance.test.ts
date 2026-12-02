import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canStand, movePlayer } from '../src/config/movement.ts';
import { findRoute, clearPath } from '../src/config/navigation.ts';

test('closed door blocks both keyboard travel and click routes in either direction', () => {
  for (const side of [-1, 1]) {
    let pos = { x: 0, z: side * 2 };
    for (let i = 0; i < 100; i++) pos = movePlayer(pos, 0, -side, 1 / 60, false);
    assert.ok(pos.z * side >= 0.5);
    assert.deepEqual(findRoute({ x: 0, z: side * 3 }, { x: 0, z: -side * 3 }, false), []);
    assert.equal(clearPath({ x: 0, z: side * 3 }, { x: 0, z: -side * 3 }, false), false);
  }
  assert.equal(canStand(0, 0, false), false);
  assert.ok(findRoute({ x: 0, z: 4.5 }, { x: 0, z: 1.5 }, false).length);
});
test('fully opened door allows crossing without changing wall collision', () => {
  assert.ok(findRoute({ x: 0, z: 2 }, { x: 0, z: -3 }, true).length);
  assert.equal(canStand(0, 0, true), true);
  assert.equal(canStand(2, 0, true), false);
});
