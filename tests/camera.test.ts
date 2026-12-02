import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { cameraClearance } from '../src/config/camera.ts';
test('camera keeps its distance with an unobstructed sightline', () => {
  assert.equal(cameraClearance(new Vector3(), new Vector3(0, 0, 4), [], new Raycaster()), 4);
});
test('a narrow post at the edge of the camera blocks its clearance', () => {
  const post = new Mesh(new BoxGeometry(.15, 3, .4), new MeshBasicMaterial());
  post.position.set(.2, 0, 2);
  post.updateMatrixWorld();
  const distance = cameraClearance(new Vector3(), new Vector3(0, 0, 4), [post], new Raycaster());
  assert.ok(distance > 1 && distance < 1.6);
  post.geometry.dispose();
  post.material.dispose();
});

test('orbit keeps vertical angles safe while allowing full horizontal turns', async () => {
  const { initialOrbit, rotateOrbit } = await import('../src/config/camera.ts');
  assert.equal(rotateOrbit(initialOrbit, 0, -10000).pitch, .12);
  assert.equal(rotateOrbit(initialOrbit, 0, 10000).pitch, 1.1);
  assert.ok(Math.abs(rotateOrbit(initialOrbit, -Math.PI * 2 / .005, 0).yaw) < 1e-10);
});
test('forward and strafe follow camera yaw without changing speed', async () => {
  const { cameraRelativeMovement } = await import('../src/config/camera.ts');
  const forward = cameraRelativeMovement(0, -1, Math.PI / 2);
  assert.ok(Math.abs(forward.x + 1) < 1e-10);
  assert.ok(Math.abs(forward.z) < 1e-10);
  const strafe = cameraRelativeMovement(1, 0, Math.PI / 2);
  assert.ok(Math.abs(strafe.z + 1) < 1e-10);
  for (const yaw of [0, .5, 2, -4]) {
    const diagonal = cameraRelativeMovement(1, -1, yaw);
    assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.z) - Math.SQRT2) < 1e-10);
  }
});
