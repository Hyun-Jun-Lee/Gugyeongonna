import test from 'node:test';
import assert from 'node:assert/strict';
import { lobbySpace, lobbyDoors, elevatorApproach } from '../src/config/lobby-layout.ts';
import { canStand } from '../src/config/movement.ts';
import { findRoute } from '../src/config/navigation.ts';
import { galleryDestination, lobbyDestination } from '../src/config/museum-travel.ts';
test('all lobby destinations are reachable and inside the shared collision boundary', () => {
  for (const goal of [...lobbyDoors.map(d => d.approach), elevatorApproach]) {
    assert.equal(canStand(goal.x, goal.z, lobbySpace), true);
    assert.ok(findRoute(lobbySpace.layout.spawn, goal, lobbySpace).length);
  }
  assert.equal(canStand(100, 100, lobbySpace), false);
});
test('gallery entrance and return use distinct safe destinations', () => {
  assert.ok(galleryDestination('102',1).position.z < 0);
  assert.deepEqual(lobbyDestination(1,2).position, lobbyDoors[1].approach);
  assert.deepEqual(lobbyDestination(2).position, lobbySpace.layout.spawn);
});
