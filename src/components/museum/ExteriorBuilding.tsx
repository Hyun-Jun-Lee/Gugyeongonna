"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AnimationMixer, Group, InstancedMesh, LoopOnce, Matrix4, Mesh, Quaternion, Vector3 } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { exteriorAssets, exteriorBuilding as building } from "@/config/museum-exterior";

type Placement = { x: number; y: number; z: number; yaw?: number; scaleY?: number };
type Model = Pick<GLTF, "scene" | "animations">;
const axisY = new Vector3(0, 1, 0);
const assetNames = Object.keys(exteriorAssets) as (keyof typeof exteriorAssets)[];
const assetUrls = assetNames.map(name => exteriorAssets[name]);

function modules() {
  const windows: Placement[] = [], walls: Placement[] = [], columns: Placement[] = [];
  for (let floor = 0; floor < building.floors; floor++) {
    const y = floor === 0 ? 0 : building.groundFloorHeight + (floor - 1) * building.upperFloorHeight;
    const scaleY = floor === 0 ? 1 : building.upperFloorHeight / building.groundFloorHeight;
    for (const offset of [-2, 0, 2]) {
      if (floor !== 0 || offset !== 0) windows.push({ x: offset, y, z: 0, yaw: -Math.PI / 2, scaleY });
      windows.push({ x: 3, y, z: -3 + offset, scaleY });
      walls.push({ x: offset, y, z: -6, yaw: Math.PI / 2, scaleY });
      windows.push({ x: -3, y, z: -3 + offset, yaw: Math.PI, scaleY });
    }
    for (const x of [-3, 3]) for (const z of [-6, 0]) columns.push({ x, y, z, scaleY });
  }
  const roofCenter: Placement[] = [{ x: 0, y: building.height, z: -3 }];
  const roofSide: Placement[] = [
    { x: 2, y: building.height, z: -3 }, { x: -2, y: building.height, z: -3, yaw: Math.PI },
    { x: 0, y: building.height, z: -1, yaw: -Math.PI / 2 },
    { x: 0, y: building.height, z: -5, yaw: Math.PI / 2 },
  ];
  const roofCorner: Placement[] = [
    { x: 2, y: building.height, z: -1 },
    { x: -2, y: building.height, z: -1, yaw: -Math.PI / 2 },
    { x: -2, y: building.height, z: -5, yaw: Math.PI },
    { x: 2, y: building.height, z: -5, yaw: Math.PI / 2 },
  ];
  return { window: windows, wall: walls, column: columns, roofCenter, roofSide, roofCorner,
    doorway: [{ x: 0, y: 0, z: 0, yaw: -Math.PI / 2 }] };
}
const placements = modules();

/** Repeated walls share draw calls as well as geometry and material. */
function Modules({ gltf, positions }: { gltf: Model; positions: Placement[] }) {
  const objects = useMemo(() => {
    gltf.scene.updateMatrixWorld(true);
    const group = new Group();
    gltf.scene.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const instances = new InstancedMesh(object.geometry, object.material, positions.length);
      instances.castShadow = true;
      instances.receiveShadow = true;
      positions.forEach((p, index) => {
        const transform = new Matrix4().compose(new Vector3(p.x, p.y, p.z),
          new Quaternion().setFromAxisAngle(axisY, p.yaw ?? 0), new Vector3(1, p.scaleY ?? 1, 1));
        instances.setMatrixAt(index, transform.multiply(object.matrixWorld));
      });
      instances.instanceMatrix.needsUpdate = true;
      instances.computeBoundingSphere();
      group.add(instances);
    });
    return group;
  }, [gltf, positions]);
  useEffect(() => () => {
    objects.children.forEach(object => { if (object instanceof InstancedMesh) object.dispose(); });
  }, [objects]);
  // Geometry/material belong to useGLTF's shared cache, not this mounted instance.
  return <primitive object={objects} dispose={null} />;
}

function Door({ gltf, open, reducedMotion, onOpened }: {
  gltf: Model; open: boolean; reducedMotion: boolean; onOpened?: () => void;
}) {
  const object = useMemo(() => {
    const copy = clone(gltf.scene);
    copy.traverse(node => { if (node instanceof Mesh) { node.castShadow = true; node.receiveShadow = true; } });
    return copy;
  }, [gltf]);
  const mixer = useMemo(() => new AnimationMixer(object), [object]);
  const onOpenedRef = useRef(onOpened);
  onOpenedRef.current = onOpened;
  const completed = useRef(false);
  const notifiedOpen = useRef(false);
  const hasOpened = useRef(false);
  const elapsed = useRef(0);
  const duration = useRef(0);
  const notifyOpened = () => {
    if (notifiedOpen.current) return;
    notifiedOpen.current = true;
    onOpenedRef.current?.();
  };

  useEffect(() => {
    if (!open) notifiedOpen.current = false;
    completed.current = false;
    elapsed.current = 0;
    mixer.stopAllAction();
    const clip = gltf.animations.find(item => item.name === (open ? "open" : "close"));
    if (!clip) {
      // A missing animation must not leave the entry controller waiting indefinitely.
      completed.current = true;
      if (open) notifyOpened();
      return;
    }
    const action = mixer.clipAction(clip).reset().setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    duration.current = clip.duration;
    if (reducedMotion || (!open && !hasOpened.current) || (open && notifiedOpen.current)) {
      mixer.update(clip.duration);
      completed.current = true;
      if (open) notifyOpened();
    }
    if (open) hasOpened.current = true;
    return () => { action.stop(); };
  }, [gltf, mixer, open, reducedMotion]);

  useEffect(() => () => { mixer.stopAllAction(); mixer.uncacheRoot(object); }, [mixer, object]);
  useFrame((_, delta) => {
    if (completed.current) return;
    mixer.update(delta);
    elapsed.current += delta;
    if (elapsed.current >= duration.current) {
      completed.current = true;
      if (open) notifyOpened();
    }
  });
  // The source door pivots at local z=0; shifting by half its width centers it in the doorway.
  return <group position={[0.45, 0, 0]} rotation={[0, -Math.PI / 2, 0]} userData={{ interactionId: "building-entry" }}>
    <primitive object={object} dispose={null} />
  </group>;
}

export function preloadExteriorBuilding() {
  assetUrls.forEach(url => useGLTF.preload(url));
}

export function ExteriorBuilding({ doorOpen = false, reducedMotion = false, onDoorOpened, onReady }: {
  doorOpen?: boolean; reducedMotion?: boolean; onDoorOpened?: () => void; onReady?: () => void;
}) {
  const loaded = useGLTF(assetUrls);
  const models: Record<string, Model> = Object.fromEntries(assetNames.map((name, index) => [name, loaded[index]]));
  useEffect(() => { onReady?.(); }, [onReady]);
  return <group name="museum-exterior-building">
    {/* A recessed dark interior makes window panes and the opened entrance readable. */}
    <mesh position={[0, building.height / 2, -3.45]} castShadow receiveShadow>
      <boxGeometry args={[5.6, building.height - 0.1, 4.7]} />
      <meshStandardMaterial color="#2e4044" roughness={0.95} />
    </mesh>
    {(Object.keys(placements) as (keyof typeof placements)[]).filter(name => name !== "doorway").map(name =>
      <Modules key={name} gltf={models[name]} positions={placements[name]} />)}
    <group userData={{ interactionId: "building-entry" }}>
      <Modules gltf={models.doorway} positions={placements.doorway} />
      <Door gltf={models.door} open={doorOpen} reducedMotion={reducedMotion} onOpened={onDoorOpened} />
    </group>
  </group>;
}
