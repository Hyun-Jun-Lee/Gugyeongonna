import { test } from "node:test";
import assert from "node:assert/strict";
import { canStand, movePlayer } from "../src/config/movement.ts";
import { obstacles, layout } from "../src/config/museum-layout.ts";
test("all visible furniture footprints also block walking with character clearance", () => {
  for(const o of obstacles) {
    assert.equal(canStand(o.x,o.z),false);
    assert.equal(canStand(o.x+o.width/2+layout.playerRadius-.01,o.z),false);
  }
  assert.equal(canStand(NaN,0),false); assert.equal(canStand(0,Infinity),false);
});
test("room boundaries contain walking even after large frame delays", () => {
  let p={x:6,z:-8};
  for(let i=0;i<100;i++) p=movePlayer(p,1,0,4);
  assert.ok(p.x<=layout.halfWidth-layout.playerRadius);
  assert.equal(canStand(7,-8),false); assert.equal(canStand(0,-15),false);
});
test("diagonal and axial movement cover the same distance", () => {
  const p={x:0,z:-3};
  const a=movePlayer(p,1,0,1/60),b=movePlayer(p,1,1,1/60);
  assert.ok(Math.abs(Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))<1e-10);
});
