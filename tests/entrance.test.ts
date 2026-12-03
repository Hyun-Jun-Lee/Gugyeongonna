import { test } from "node:test";
import assert from "node:assert/strict";
import { canStand, movePlayer } from "../src/config/movement.ts";
import { findRoute } from "../src/config/navigation.ts";
import { layout } from "../src/config/museum-layout.ts";
test("the open entrance connects the apron and exhibition without a door action", () => {
  let p={...layout.spawn};
  for(let i=0;i<60;i++) p=movePlayer(p,0,-1,1/60);
  assert.ok(p.z<0); assert.ok(findRoute(layout.spawn,{x:0,z:-3}).length);
});
test("the cutaway front wall and apron edges still prevent walking outside", () => {
  assert.equal(canStand(3,0),false); assert.equal(canStand(2,1),false);
  assert.equal(canStand(0,3),false); assert.equal(canStand(0,0),true);
});
