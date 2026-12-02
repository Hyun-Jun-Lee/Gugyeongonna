import { Raycaster, Vector3, type Object3D } from "three";

export const initialOrbit = { yaw: 0, pitch: Math.atan2(1.8, 4.2) };
export const orbitRadius = Math.hypot(1.8, 4.2);

export function rotateOrbit(orbit: { yaw: number; pitch: number }, dx: number, dy: number) {
  return {
    yaw: (orbit.yaw - dx * 0.005) % (Math.PI * 2),
    pitch: Math.max(0.12, Math.min(1.1, orbit.pitch + dy * 0.005)),
  };
}

/** Map screen-forward movement onto the ground, independent of camera pitch. */
export function cameraRelativeMovement(x: number, z: number, yaw: number) {
  return {
    x: x * Math.cos(yaw) + z * Math.sin(yaw),
    z: -x * Math.sin(yaw) + z * Math.cos(yaw),
  };
}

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
