import { test } from "node:test";
import assert from "node:assert/strict";
import { nearestExhibit, fitArtwork } from "../src/config/exhibits.ts";
test("no exhibit can be reached from entrance or center aisle", () => {
  assert.equal(nearestExhibit({ x: 0, z: 4 }), null);
  assert.equal(nearestExhibit({ x: 0, z: -3 }), null);
});
test("left and right wall approaches activate only their own artwork", () => {
  assert.equal(nearestExhibit({ x: -2.8, z: -3 })?.id, "left_01");
  assert.equal(nearestExhibit({ x: 2.8, z: -3 })?.id, "right_01");
});
test("outside or behind the wall cannot activate an exhibit", () => {
  assert.equal(nearestExhibit({ x: -4.1, z: -3 }), null);
  assert.equal(nearestExhibit({ x: 2.8, z: 0.1 }), null);
});
test("walking away clears the active exhibit and moving to next selects it", () => {
  assert.equal(nearestExhibit({ x: -2.8, z: -5.25 }), null);
  assert.equal(nearestExhibit({ x: -2.8, z: -7.5 })?.id, "left_02");
});
test("portrait, square and landscape fit without cropping", () => {
  for (const [w, h] of [
    [1600, 1000],
    [1000, 1400],
    [1200, 1200],
  ]) {
    const size = fitArtwork(w, h);
    assert.ok(size.width <= 1.7 && size.height <= 1.45);
    assert.ok(Math.abs(size.width / size.height - w / h) < 1e-10);
  }
});
