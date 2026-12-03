"use client";
import { Html, useAnimations } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { MutableRefObject, RefObject } from "react";
import { Box3, Group, Vector2, Raycaster, Mesh, SkinnedMesh, NearestFilter, type Object3D } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { gallerySpace, type SpaceDefinition, type InteractionTarget } from "@/config/museum-space";
import { exhibitSlots, nearestExhibit } from "@/config/exhibits";
import { movePlayer, type Position } from "@/config/movement";
import { findRoute } from "@/config/navigation";
import { cameraRelativeMovement, type GalleryView } from "@/config/camera";
import { useGalleryInput } from "./useGalleryInput";
export type Controls = {
  keys: Set<string>; paused: boolean; position: Position;
  route: Position[]; targetExhibit: string | null;
};
function pickable(object: Object3D) {
  let node: Object3D | null = object;
  while (node) {
    if (!node.visible || node.userData.faded || node.userData.noPick) return false;
    node = node.parent;
  }
  return true;
}
export function Player({ controls, scene, view, onNearest, onTravel, onNotice, onIntroduction, enabled, gltf, nickname, space = gallerySpace, interactions = [], onInteraction, onPosition }: {
  controls: MutableRefObject<Controls>; scene: RefObject<Group | null>; view: RefObject<GalleryView>;
  space?: SpaceDefinition; interactions?: InteractionTarget[]; onInteraction?: (id: string | null) => void; onPosition?: (position: {x:number;z:number}) => void;
  onNearest: (id: string | null) => void; onTravel: (id: string | null) => void;
  onNotice: (notice: string) => void; onIntroduction: () => void; enabled: boolean; gltf: GLTF; nickname: string;
}) {
  const {layout} = space;
  const root = useRef<Group>(null);
  const nameTag = useRef<HTMLSpanElement>(null);
  const destination = useRef<Mesh>(null);
  const animation = useRef("idle");
  const { camera, gl } = useThree();
  const onGroundClick = useCallback((x: number, y: number) => {
    if (controls.current.paused || !scene.current) return;
    const bounds = gl.domElement.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x - bounds.left) / bounds.width * 2 - 1, 1 - (y - bounds.top) / bounds.height * 2), camera);
    scene.current.updateWorldMatrix(true, true);
    const hit = ray.intersectObjects(scene.current.children, true).find(item => pickable(item.object));
    if (!hit) return;
    let object = hit.object;
    while (!object.userData.exhibitSlotId && !object.userData.action && !object.userData.interactionId && object.parent && object !== scene.current) object = object.parent;
    if (object.userData.action === "exhibition-intro") { onIntroduction(); return; }
    const interaction = interactions.find(item => item.id === object.userData.interactionId);
    if (interaction?.disabled) { onNotice("전시 준비 중인 관이에요."); return; }
    const slot = space.id === "gallery" ? exhibitSlots.find(item => item.id === object.userData.exhibitSlotId) : undefined;
    if (!slot && !interaction && !hit.object.userData.ground) return;
    const route = findRoute(controls.current.position, interaction?.approach ?? slot?.approach ?? { x: hit.point.x, z: hit.point.z }, space);
    if (!route.length) { onNotice("이곳으로는 이동할 수 없어요. 빈 바닥을 선택해 주세요."); return; }
    controls.current.route = route;
    controls.current.targetExhibit = slot?.id ?? null;
    onTravel(slot?.id ?? null);
    onNotice("");
  }, [camera, gl, controls, scene, onTravel, onNotice, onIntroduction, interactions, space]);
  useGalleryInput(enabled, onGroundClick, view);
  const previous = useRef<{ nearest: string | null; travelling: boolean; interaction: string | null }>({ nearest: null, travelling: false, interaction: null });

  useFrame((_, delta) => {
    const input = controls.current;
    const x = input.paused ? 0 : Number(input.keys.has("KeyD") || input.keys.has("ArrowRight")) - Number(input.keys.has("KeyA") || input.keys.has("ArrowLeft"));
    const z = input.paused ? 0 : Number(input.keys.has("KeyS") || input.keys.has("ArrowDown")) - Number(input.keys.has("KeyW") || input.keys.has("ArrowUp"));
    if (input.paused || x || z) { input.route = []; input.targetExhibit = null; }
    const waypoint = input.route[0];
    const movement = waypoint ? { x: waypoint.x - input.position.x, z: waypoint.z - input.position.z } : cameraRelativeMovement(x, z);
    const remaining = Math.hypot(movement.x, movement.z);
    const dt = Math.min(delta, 0.05, waypoint ? remaining / layout.speed : Infinity);
    const next = movePlayer(input.position, movement.x, movement.z, dt, space);
    const moving = Math.hypot(next.x - input.position.x, next.z - input.position.z) > 0.0001;
    if (waypoint && Math.hypot(next.x - waypoint.x, next.z - waypoint.z) < 0.001) input.route.shift();
    if (waypoint && remaining > 0.001 && !moving && dt > 0) {
      input.route = []; input.targetExhibit = null;
      onNotice("길이 막혀 있어요. 다른 위치를 선택해 주세요.");
    }
    input.position = next;
    onPosition?.(next);
    const interaction = interactions.find(item => !item.disabled && Math.hypot(next.x-item.approach.x,next.z-item.approach.z) < .85)?.id ?? null;
    if (interaction !== previous.current.interaction) { previous.current.interaction = interaction; onInteraction?.(interaction); }
    const nearest = space.id === "gallery" ? nearestExhibit(next)?.id ?? null : null;
    if (nearest !== previous.current.nearest) { previous.current.nearest = nearest; onNearest(nearest); }
    if (!input.route.length && (previous.current.travelling || input.targetExhibit)) {
      input.targetExhibit = null; onTravel(null);
    }
    previous.current.travelling = input.route.length > 0;
    const goal = input.route.at(-1);
    if (destination.current) {
      destination.current.visible = !!goal;
      if (goal) destination.current.position.set(goal.x, 0.025, goal.z);
    }
    animation.current = moving ? "walk" : "idle";
    if (root.current) {
      root.current.position.set(next.x, 0, next.z);
      if (moving) root.current.rotation.y = Math.atan2(movement.x, movement.z);
    }
    if (nameTag.current) {
      nameTag.current.dataset.x = next.x.toFixed(3);
      nameTag.current.dataset.z = next.z.toFixed(3);
      nameTag.current.dataset.moving = String(moving);
    }
  });
  return <>
    <mesh ref={destination} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.2, 0.29, 8]} /><meshBasicMaterial color="#b17735" transparent opacity={0.9} depthWrite={false} />
    </mesh>
    <group ref={root} position={[layout.spawn.x, 0, layout.spawn.z]}>
      <Html center position={[0, 1.9, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <span ref={nameTag} className="player-name">{nickname}</span>
      </Html>
      <CharacterModel key={gltf.scene.uuid} gltf={gltf} animation={animation} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.31, 0.38, 8]} /><meshBasicMaterial color="#566549" transparent opacity={0.7} />
      </mesh>
    </group>
  </>;
}

export function CharacterModel({ gltf, animation }: { gltf: Pick<GLTF, "scene" | "animations">; animation: MutableRefObject<string> }) {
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
