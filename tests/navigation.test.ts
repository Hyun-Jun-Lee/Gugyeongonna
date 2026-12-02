import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findRoute, clearPath } from '../src/config/navigation.ts';
import { canStand, movePlayer } from '../src/config/movement.ts';
import { layout } from '../src/config/museum-layout.ts';

test('open floor uses one exact destination; invalid destinations are rejected', () => {
  assert.deepEqual(findRoute({x:0,z:4.5},{x:0,z:-5}), [{x:0,z:-5}]);
  for (const goal of [{x:layout.bench.x,z:layout.bench.z},{x:10,z:0},{x:3,z:0},{x:0,z:-30}]) {
    assert.deepEqual(findRoute(layout.spawn,goal),[]);
  }
});
test('routes avoid the bench and pass through the entrance instead of a wall', () => {
  for (const [start, goal] of [
    [{x:layout.bench.x,z:layout.bench.z+3},{x:layout.bench.x,z:layout.bench.z-3}],
    [{x:3,z:3},{x:3,z:-3}],
    [{x:-3,z:-3},{x:3,z:3}],
    [{x:0,z:4.5},{x:0,z:-21}],
  ]) {
    const route = findRoute(start,goal);
    assert.ok(route.length >= 1);
    let pos = start;
    for (const point of route) {
      assert.ok(clearPath(pos,point));
      for(let i=0;i<2000 && Math.hypot(point.x-pos.x,point.z-pos.z)>.001;i++) {
        const dx=point.x-pos.x,dz=point.z-pos.z;
        pos=movePlayer(pos,dx,dz,Math.min(1/60,Math.hypot(dx,dz)/layout.speed));
        assert.ok(canStand(pos.x,pos.z));
      }
      assert.ok(Math.hypot(point.x-pos.x,point.z-pos.z)<.001, 'must reach every waypoint without sticking');
    }
    assert.ok(Math.hypot(goal.x-pos.x,goal.z-pos.z)<.001);
  }
});
