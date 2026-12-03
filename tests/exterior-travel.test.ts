import { test } from "node:test";
import assert from "node:assert/strict";
import { exteriorSpace } from "../src/config/exterior-space.ts";
import { exteriorLayout } from "../src/config/exterior-layout.ts";
import { exteriorDestination } from "../src/config/museum-travel.ts";
import { buildingEntrance, lobbySpace } from "../src/config/lobby-layout.ts";
import { canStand } from "../src/config/movement.ts";
import { findRoute, clearPath } from "../src/config/navigation.ts";
import { OrthographicCamera, Vector3 } from "three";
import { fitGalleryCamera, defaultView } from "../src/config/camera.ts";

test("EXIT arrives on the sidewalk and the museum door is reachable", () => {
  const destination = exteriorDestination();
  assert.equal(destination.location.kind, "exterior");
  assert.ok(canStand(destination.position.x, destination.position.z, exteriorSpace));
  for (const start of [destination.position, exteriorLayout.spawn]) {
    const route = findRoute(start, exteriorLayout.entrance.approach, exteriorSpace);
    assert.ok(route.length > 0);
    let previous = start;
    for (const point of route) { assert.ok(clearPath(previous, point, exteriorSpace)); previous = point; }
  }
  assert.ok(canStand(buildingEntrance.x, buildingEntrance.z, lobbySpace));
});

test("outside movement cannot enter the road, building or planters", () => {
  for (const [x, z] of [[0, 6], [0, 0], [-7, 3], [7, 3], [-4.7, 1.2], [4.7, 3.15]]) assert.equal(canStand(x, z, exteriorSpace), false);
});

test("the whole high-rise fits desktop and mobile exterior cameras", () => {
  const bounds = exteriorLayout.cameraBounds;
  for (const [width, height] of [[1440, 760], [390, 550]]) {
    const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 150);
    fitGalleryCamera(camera, width, height, defaultView(), exteriorSpace);
    for (const x of [bounds.minX, bounds.maxX]) for (const y of [bounds.minY, bounds.maxY]) for (const z of [bounds.minZ, bounds.maxZ]) {
      const p = new Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1);
    }
  }
});
