"use client";
import { Html, useAnimations } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { MutableRefObject, RefObject } from "react";
import { Box3, Group, Vector2, Vector3, Plane, Raycaster, Mesh, SkinnedMesh, NearestFilter } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { layout } from "@/config/museum-layout";
import { exhibitSlots, nearestExhibit, type ExhibitSlot } from "@/config/exhibits";
import { movePlayer, type Position } from "@/config/movement";
import { findRoute } from "@/config/navigation";
import { cameraClearance, cameraRelativeMovement, orbitRadius } from "@/config/camera";
import { useOrbitCamera } from "./useOrbitCamera";
export type Controls = {
  keys: Set<string>;
  paused: boolean;
  doorOpen: boolean;
  viewing: ExhibitSlot | null;
  route: Position[];
  targetExhibit: string | null;
};
export function Player({
  controls,
  colliders,
  exhibition,
  marker,
  onReady,
  onNearest,
  onView,
  cameraEnabled,
  gltf,
  nickname,
  door,
  onDoorClick,
  onDoorNear,
}: {
  controls: MutableRefObject<Controls>;
  colliders: RefObject<Group | null>;
  exhibition: RefObject<Group | null>;
  marker: RefObject<HTMLSpanElement | null>;
  onReady: () => void;
  onNearest: (id: string | null) => void;
  onView: (id: string) => void;
  cameraEnabled: boolean;
  gltf: GLTF;
  nickname: string;
  door: RefObject<Group | null>;
  onDoorClick: () => void;
  onDoorNear: (near: boolean) => void;
}) {
  const root = useRef<Group>(null);
  const nameTag = useRef<HTMLSpanElement>(null);
  const animation = useRef("idle");
  const { camera, gl } = useThree();
  const pos = useRef({ ...layout.spawn });
  const destination = useRef<Mesh>(null);
  const onGroundClick = useCallback((x: number, y: number) => {
    if (controls.current.paused) return;
    const bounds = gl.domElement.getBoundingClientRect();
    if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return;
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x - bounds.left) / bounds.width * 2 - 1, 1 - (y - bounds.top) / bounds.height * 2), camera);
    colliders.current?.updateWorldMatrix(true, true);
    exhibition.current?.updateWorldMatrix(true, true);
    const artHit = exhibition.current && ray.intersectObjects(exhibition.current.children, true)[0];
    const wallHit = colliders.current && ray.intersectObjects(colliders.current.children, true)[0];
    const doorHit = door.current && ray.intersectObjects(door.current.children, true)[0];
    if (!controls.current.doorOpen && doorHit && (!wallHit || doorHit.distance <= wallHit.distance + 0.001)) {
      onDoorClick();
      return;
    }
    if (artHit && (!wallHit || artHit.distance < wallHit.distance)) {
      let object = artHit.object;
      while (!object.userData.exhibitSlotId && object.parent) object = object.parent;
      const slot = exhibitSlots.find(item => item.id === object.userData.exhibitSlotId);
      if (slot) {
        const route = findRoute(pos.current, slot.approach, controls.current.doorOpen);
        if (route.length) {
          controls.current.route = route;
          controls.current.targetExhibit = slot.id;
        }
      }
      return;
    }
    const point = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3());
    if (!point) return;
    // Never select hidden floor through a wall, ceiling, or bench.
    ray.far = ray.ray.origin.distanceTo(point) - 0.03;
    colliders.current?.updateWorldMatrix(true, true);
    if (colliders.current && ray.intersectObjects(colliders.current.children, true).length) return;
    const route = findRoute(pos.current, { x: point.x, z: point.z }, controls.current.doorOpen);
    if (route.length) {
      controls.current.route = route;
      controls.current.targetExhibit = null;
    }
  }, [camera, gl, controls, colliders, exhibition, door, onDoorClick]);
  const orbit = useOrbitCamera(cameraEnabled, onGroundClick);
  const state = useRef<{
    nearest: string | null;
    doorNear: boolean;
  }>({ nearest: null, doorNear: false });
  const vectors = useMemo(
    () => ({
      target: new Vector3(),
      desired: new Vector3(),
      direction: new Vector3(),
      ray: new Raycaster(),
    }),
    [],
  );
  useEffect(() => {
    onReady();
    return () => {
      controls.current.keys.clear();
    };
  }, [onReady, controls]);
  useFrame((_, delta) => {
    const input = controls.current;
    const dt = Math.min(delta, 0.05);
    const x = input.paused
      ? 0
      : Number(input.keys.has("KeyD") || input.keys.has("ArrowRight")) -
        Number(input.keys.has("KeyA") || input.keys.has("ArrowLeft"));
    const z = input.paused
      ? 0
      : Number(input.keys.has("KeyS") || input.keys.has("ArrowDown")) -
        Number(input.keys.has("KeyW") || input.keys.has("ArrowUp"));
    if (input.paused || x || z) {
      input.route = [];
      input.targetExhibit = null;
    }
    const waypoint = input.route[0];
    const movement = waypoint
      ? { x: waypoint.x - pos.current.x, z: waypoint.z - pos.current.z }
      : cameraRelativeMovement(x, z, orbit.current.yaw);
    const remaining = Math.hypot(movement.x, movement.z);
    const travelTime = waypoint ? Math.min(dt, remaining / layout.speed) : dt;
    const next = movePlayer(pos.current, movement.x, movement.z, travelTime, input.doorOpen);
    if (waypoint && Math.hypot(next.x - waypoint.x, next.z - waypoint.z) < 0.001) input.route.shift();
    const moving =
      Math.hypot(next.x - pos.current.x, next.z - pos.current.z) > 0.0001;
    if (waypoint && remaining > 0.001 && !moving && dt > 0) {
      input.route = [];
      input.targetExhibit = null;
    }
    pos.current = next;
    const doorNear = Math.hypot(next.x, next.z) <= 2.3;
    if (doorNear !== state.current.doorNear) {
      state.current.doorNear = doorNear;
      onDoorNear(doorNear);
    }
    if (destination.current) {
      const goal = input.route.at(-1);
      destination.current.visible = !!goal;
      if (goal) destination.current.position.set(goal.x, 0.025, goal.z);
    }
    const nearest = nearestExhibit(next)?.id ?? null;
    if (nearest !== state.current.nearest) {
      state.current.nearest = nearest;
      onNearest(nearest);
    }
    if (!input.route.length && input.targetExhibit) {
      const id = input.targetExhibit;
      input.targetExhibit = null;
      if (nearest === id) {
        input.paused = true;
        onView(id);
      }
    }
    animation.current = moving ? "walk" : "idle";
    if (root.current) {
      root.current.position.set(next.x, 0, next.z);
      if (moving) {
        const angle = Math.atan2(movement.x, movement.z);
        root.current.rotation.y = angle;
      }
    }
    const { target, desired, direction, ray } = vectors;
    target.set(next.x, 1.65, next.z);
    const { yaw, pitch } = orbit.current;
    const horizontal = orbitRadius * Math.cos(pitch);
    desired.set(
      next.x + horizontal * Math.sin(yaw),
      target.y + orbitRadius * Math.sin(pitch),
      next.z + horizontal * Math.cos(yaw),
    );
    if (input.viewing) {
      const slot = input.viewing;
      target.set(...slot.position);
      desired.set(slot.side * 0.4, slot.position[1] + 0.15, slot.position[2]);
    }
    direction.subVectors(desired, target);
    direction.normalize();
    if (colliders.current) {
      colliders.current.updateWorldMatrix(true, true);
      const distance = cameraClearance(target, desired, colliders.current.children, ray);
      desired.copy(target).addScaledVector(direction, distance);
    }
    // Apply collision-safe camera directly; easing can briefly pass through a wall.
    const visible = !input.viewing && desired.distanceTo(target) >= 1.8;
    if (root.current) root.current.visible = visible;
    if (nameTag.current) nameTag.current.hidden = !visible;
    camera.position.copy(desired);
    camera.lookAt(target);
    if (marker.current) {
      marker.current.style.left = `${50 + (next.x / (layout.halfWidth * 2)) * 76}%`;
      marker.current.style.top = `${8 + ((next.z + layout.length) / (layout.length + layout.courtyardEnd)) * 84}%`;
    }
  });
  return (
    <>
    <mesh ref={destination} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.18, 0.24, 32]} />
      <meshBasicMaterial color="#edcf88" transparent opacity={0.85} depthWrite={false} />
    </mesh>
    <group
      ref={root}
      rotation={[0, Math.PI, 0]}
      position={[0, 0, layout.spawn.z]}
    >
      <Html center position={[0, 1.85, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <span ref={nameTag} className="player-name">{nickname}</span>
      </Html>
      <CharacterModel key={gltf.scene.uuid} gltf={gltf} animation={animation} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#392f26" transparent opacity={0.25} />
      </mesh>
    </group>
    </>
  );
}

function CharacterModel({ gltf, animation }: { gltf: GLTF; animation: MutableRefObject<string> }) {
  const model = useMemo(() => {
    const scene = clone(gltf.scene);
    scene.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = true;
        const materials = Array.isArray(o.material) ? o.material : [o.material];
        materials.forEach((m) => {
          if (m.map) {
            m.map.magFilter = NearestFilter;
            m.map.needsUpdate = true;
          }
        });
      }
    });
    const box = new Box3().setFromObject(scene);
    const scale = 1.55 / (box.max.y - box.min.y);
    return { scene, scale, offset: -box.min.y * scale };
  }, [gltf.scene]);
  const root = useRef<Group>(null);
  const { actions } = useAnimations(gltf.animations, root);
  useEffect(() => () => {
    model.scene.traverse(object => {
      if (object instanceof SkinnedMesh) object.skeleton.dispose();
    });
  }, [model]);
  const previous = useRef("");
  useFrame(() => {
    const name = animation.current;
    if (previous.current === name) return;
    actions[previous.current]?.fadeOut(0.18);
    actions[name]?.reset().fadeIn(0.18).play();
    previous.current = name;
  });
  return <group ref={root} position={[0, model.offset, 0]} scale={model.scale}>
    <primitive object={model.scene} />
  </group>;

}
