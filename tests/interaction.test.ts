import { test } from "node:test";
import assert from "node:assert/strict";
import { exhibitSlots, fitArtwork, nearestExhibit } from "../src/config/exhibits.ts";
import { layout } from "../src/config/museum-layout.ts";
import { canStand } from "../src/config/movement.ts";
test("each wall and partition artwork activates from its own accessible viewing position", () => {
  assert.equal(nearestExhibit(layout.spawn),null);
  for(const slot of exhibitSlots) {
    assert.ok(canStand(slot.approach.x,slot.approach.z));
    assert.equal(nearestExhibit(slot.approach)?.id,slot.id);
  }
});
test("a freestanding artwork cannot activate through the back of its wall", () => {
  for(const slot of exhibitSlots.filter(s=>s.wallId)) {
    const p={x:slot.position[0]-Math.sin(slot.rotation)*.6,z:slot.position[2]-Math.cos(slot.rotation)*.6};
    assert.notEqual(nearestExhibit(p)?.id,slot.id);
  }
  assert.equal(nearestExhibit({x:99,z:99}),null);
});
test("frames preserve portrait, landscape and square image ratios within their bounds", () => {
  for(const [w,h] of [[1600,1000],[1000,1400],[1200,1200]]) {
    const size=fitArtwork(w,h);
    assert.ok(size.width<=2 && size.height<=1.65);
    assert.ok(Math.abs(size.width/size.height-w/h)<1e-10);
  }
});
