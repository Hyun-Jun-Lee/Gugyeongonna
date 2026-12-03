import { OrthographicCamera, Vector3 } from "three";
import { gallerySpace, type SpaceDefinition } from "./museum-space.ts";
export type GalleryView = { zoom: number; panX: number; panY: number };
export const defaultView = (): GalleryView => ({ zoom: 1, panX: 0, panY: 0 });
export const galleryYaw = Math.PI / 4;
export function cameraRelativeMovement(x: number, z: number, yaw = galleryYaw) {
  return { x: x * Math.cos(yaw) + z * Math.sin(yaw), z: -x * Math.sin(yaw) + z * Math.cos(yaw) };
}
export function zoomView(view: GalleryView, factor: number) {
  view.zoom = Math.max(1, Math.min(3, view.zoom * factor));
  if (view.zoom === 1) { view.panX = 0; view.panY = 0; return; }
  const limit = (view.zoom - 1) * 5;
  view.panX = Math.max(-limit, Math.min(limit, view.panX));
  view.panY = Math.max(-limit, Math.min(limit, view.panY));
}
export function fitGalleryCamera(camera: OrthographicCamera, width: number, height: number, view: GalleryView, space: SpaceDefinition = gallerySpace) {
  const { layout } = space;
  const bounds = space.cameraBounds ?? {minX:-layout.halfWidth-.4,maxX:layout.halfWidth+.4,minY:-.5,maxY:layout.height+.3,minZ:-layout.length-.4,maxZ:layout.courtyardEnd+.4};
  const center = new Vector3((bounds.minX+bounds.maxX)/2, space.cameraBounds ? (bounds.minY+bounds.maxY)/2 : 1.4, (bounds.minZ+bounds.maxZ)/2);
  camera.position.copy(center).add(new Vector3(22, 24.2, 22));
  camera.lookAt(center);
  camera.updateMatrixWorld();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const x of [bounds.minX,bounds.maxX])
    for (const y of [bounds.minY,bounds.maxY])
      for (const z of [bounds.minZ,bounds.maxZ]) {
        const p = new Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
  camera.left = -width / 2; camera.right = width / 2;
  camera.top = height / 2; camera.bottom = -height / 2;
  camera.zoom = Math.min(width / ((maxX - minX) * 1.08), height / ((maxY - minY) * 1.08)) * view.zoom;
  const offset = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(view.panX)
    .add(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(view.panY));
  camera.position.add(offset);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
}
