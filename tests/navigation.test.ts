import { test } from "node:test";
import assert from "node:assert/strict";
import { findRoute, clearPath } from "../src/config/navigation.ts";
import { canStand, movePlayer } from "../src/config/movement.ts";
import { layout, obstacles } from "../src/config/museum-layout.ts";
import { exhibitSlots } from "../src/config/exhibits.ts";
test("open floor routes are direct and invalid destinations are rejected", () => {
  assert.deepEqual(findRoute(layout.spawn,{x:0,z:-2}),[{x:0,z:-2}]);
  for(const goal of [...obstacles.map(o=>({x:o.x,z:o.z})),{x:9,z:0},{x:0,z:4}])
    assert.deepEqual(findRoute(layout.spawn,goal),[]);
});
test("every artwork is reachable from the entrance and every other artwork", () => {
  const points=[layout.spawn,...exhibitSlots.map(s=>s.approach)];
  for(const start of points) for(const goal of points) {
    const route=findRoute(start,goal);
    assert.ok(route.length,JSON.stringify({start,goal}));
    let position={...start};
    for(const waypoint of route) {
      assert.ok(clearPath(position,waypoint));
      for(let i=0;i<2000 && Math.hypot(position.x-waypoint.x,position.z-waypoint.z)>.001;i++) {
        const dx=waypoint.x-position.x,dz=waypoint.z-position.z;
        position=movePlayer(position,dx,dz,Math.min(1/60,Math.hypot(dx,dz)/layout.speed));
        assert.ok(canStand(position.x,position.z));
      }
      assert.ok(Math.hypot(position.x-waypoint.x,position.z-waypoint.z)<.001,"route must not stick at a wall corner");
    }
  }
});
test("routes go around both freestanding walls", () => {
  for(const wall of obstacles.filter(o=>o.kind==="partition")) {
    const a=wall.width>wall.depth?{x:wall.x,z:wall.z-1.2}:{x:wall.x-1.2,z:wall.z};
    const b=wall.width>wall.depth?{x:wall.x,z:wall.z+1.2}:{x:wall.x+1.2,z:wall.z};
    assert.equal(clearPath(a,b),false); assert.ok(findRoute(a,b).length>1);
  }
});
