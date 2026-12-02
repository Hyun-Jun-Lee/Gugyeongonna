import { test } from "node:test";
import assert from "node:assert/strict";
import { OrthographicCamera, Vector3 } from "three";
import { defaultView, fitGalleryCamera, zoomView, cameraRelativeMovement } from "../src/config/camera.ts";
import { layout } from "../src/config/museum-layout.ts";
test("the complete building fits desktop, portrait and landscape viewports", () => {
  for (const [width, height] of [[1408,660], [382,499], [830,260]]) {
    const camera = new OrthographicCamera(-1,1,1,-1,.1,150);
    fitGalleryCamera(camera,width,height,defaultView());
    for (const x of [-7.2,7.2]) for(const y of [-.48,3.3]) for(const z of [-14.2,2.4]) {
      const p = new Vector3(x,y,z).project(camera);
      assert.ok(Math.abs(p.x)<1 && Math.abs(p.y)<1, "building must remain fully in frame");
    }
  }
});
test("zoom and pan reset restore the same camera and keep view bounds finite", () => {
  const camera = new OrthographicCamera(-1,1,1,-1,.1,150), view = defaultView();
  fitGalleryCamera(camera,1000,700,view); const before = camera.projectionMatrix.clone(), position = camera.position.clone();
  zoomView(view,100); assert.equal(view.zoom,3);
  view.panX=999; view.panY=-999; zoomView(view,1);
  assert.equal(view.panX,10); assert.equal(view.panY,-10);
  zoomView(view,.001); assert.deepEqual(view,defaultView());
  fitGalleryCamera(camera,1000,700,view);
  assert.ok(camera.projectionMatrix.equals(before)); assert.ok(camera.position.equals(position));
});
test("keyboard movement follows the fixed diagonal camera without changing speed", () => {
  const direction = cameraRelativeMovement(0,-1);
  assert.ok(direction.x<0 && direction.z<0);
  assert.ok(Math.abs(Math.hypot(direction.x,direction.z)-1)<1e-10);
  assert.ok(layout.spawn.z > 0);
});
