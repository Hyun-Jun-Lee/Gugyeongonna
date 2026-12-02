import { Raycaster, Vector3, type Object3D } from "three";

/** Probe the center and edges so narrow doorposts cannot cover the near plane. */
export function cameraClearance(target: Vector3, desired: Vector3, obstacles: Object3D[], ray: Raycaster) {
  const direction = desired.clone().sub(target);
  const distance = direction.length();
  if (!distance) return 0;
  direction.normalize();
  const right = new Vector3().crossVectors(direction, new Vector3(0, 1, 0)).normalize();
  const up = new Vector3().crossVectors(right, direction).normalize();
  let clearance = distance;
  for (const [x, y] of [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const origin = target.clone().addScaledVector(right, x * 0.2).addScaledVector(up, y * 0.2);
    ray.set(origin, direction);
    ray.far = distance;
    const hit = ray.intersectObjects(obstacles, true)[0];
    if (hit) clearance = Math.min(clearance, Math.max(0, hit.distance - 0.3));
  }
  return clearance;
}
