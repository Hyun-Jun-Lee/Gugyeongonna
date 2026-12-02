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
