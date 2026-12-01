"use client";
import { useGLTF, useAnimations } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject, RefObject } from "react";
import { Box3, Group, Vector3, Raycaster, Mesh, NearestFilter } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { layout } from "@/config/museum-layout";
import { nearestExhibit, type ExhibitSlot } from "@/config/exhibits";
import { movePlayer } from "@/config/movement";
export type Controls = {
  keys: Set<string>;
  paused: boolean;
  reset: number;
  viewing: ExhibitSlot | null;
};
export function Player({
  controls,
  colliders,
  marker,
  onReady,
  onZone,
  onNearest,
}: {
  controls: MutableRefObject<Controls>;
  colliders: RefObject<Group | null>;
  marker: RefObject<HTMLSpanElement | null>;
  onReady: () => void;
  onZone: (inside: boolean) => void;
  onNearest: (id: string | null) => void;
}) {
  const gltf = useGLTF("/assets/character/character-a.glb");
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
  const { camera } = useThree();
  const pos = useRef({ ...layout.spawn });
  const state = useRef<{
    animation: string;
    reset: number;
    inside: boolean;
    nearest: string | null;
  }>({ animation: "", reset: 0, inside: false, nearest: null });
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
    if (state.current.reset !== input.reset) {
      pos.current = { ...layout.spawn };
      state.current.reset = input.reset;
      if (root.current) root.current.rotation.y = Math.PI;
    }
    const x = input.paused
      ? 0
      : Number(input.keys.has("KeyD") || input.keys.has("ArrowRight")) -
        Number(input.keys.has("KeyA") || input.keys.has("ArrowLeft"));
    const z = input.paused
      ? 0
      : Number(input.keys.has("KeyS") || input.keys.has("ArrowDown")) -
        Number(input.keys.has("KeyW") || input.keys.has("ArrowUp"));
    const next = movePlayer(pos.current, x, z, dt);
    const moving =
      Math.hypot(next.x - pos.current.x, next.z - pos.current.z) > 0.0001;
    pos.current = next;
    const nearest = nearestExhibit(next)?.id ?? null;
    if (nearest !== state.current.nearest) {
      state.current.nearest = nearest;
      onNearest(nearest);
    }
    const name = moving ? "walk" : "idle";
    if (name !== state.current.animation) {
      actions[state.current.animation]?.fadeOut(0.18);
      actions[name]?.reset().fadeIn(0.18).play();
      state.current.animation = name;
    }
    if (root.current) {
      root.current.position.set(next.x, 0, next.z);
      if (moving) {
        const angle = Math.atan2(x, z);
        root.current.rotation.y = angle;
      }
    }
    const { target, desired, direction, ray } = vectors;
    target.set(next.x, 1.2, next.z);
    desired.set(next.x, 3.0, next.z + 4.2);
    if (input.viewing) {
      const slot = input.viewing;
      target.set(...slot.position);
      desired.set(slot.side * 0.4, slot.position[1] + 0.15, slot.position[2]);
    }
    direction.subVectors(desired, target);
    const distance = direction.length();
    direction.normalize();
    ray.set(target, direction);
    ray.far = distance;
    if (colliders.current) {
      colliders.current.updateWorldMatrix(true, true);
      const hit = ray.intersectObjects(colliders.current.children, true)[0];
      if (hit)
        desired
          .copy(target)
          .addScaledVector(direction, Math.max(0.25, hit.distance - 0.25));
    }
    // Apply collision-safe camera directly; easing can briefly pass through a wall.
    model.scene.visible = !input.viewing && desired.distanceTo(target) >= 1.8;
    camera.position.copy(desired);
    camera.lookAt(target);
    if (marker.current) {
      marker.current.style.left = `${50 + (next.x / (layout.halfWidth * 2)) * 76}%`;
      marker.current.style.top = `${8 + ((next.z + layout.length) / (layout.length + layout.courtyardEnd)) * 84}%`;
    }
    const inside = next.z < 0;
    if (inside !== state.current.inside) {
      state.current.inside = inside;
      onZone(inside);
    }
  });
  return (
    <group
      ref={root}
      rotation={[0, Math.PI, 0]}
      position={[0, 0, layout.spawn.z]}
    >
      <group position={[0, model.offset, 0]} scale={model.scale}>
        <primitive object={model.scene} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#392f26" transparent opacity={0.25} />
      </mesh>
    </group>
  );
}
