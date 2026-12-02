"use client";
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Box3, Group, Material, Mesh, NearestFilter, Raycaster, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";
import { layout, obstacles, type Obstacle } from "@/config/museum-layout";
import { artworks } from "@/data/artworks";
import { exhibitSlots } from "@/config/exhibits";
import { ArtworkFrame } from "./ArtworkFrame";
import { WallLabel } from "./WallLabel";
import { MuseumObject } from "./MuseumObjects";
import type { Controls } from "./Player";

type Triple = [number, number, number];
function Block({ position, size, color = "#e5e2d7" }: { position: Triple; size: Triple; color?: string }) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.92} />
  </mesh>;
}
function WoodFloor() {
  const source = useTexture("/assets/textures/floor_wood_planks.png");
  const texture = useMemo(() => {
    const map = source.clone();
    map.wrapS = map.wrapT = RepeatWrapping; map.repeat.set(3.5, 3.5);
    map.magFilter = NearestFilter; map.colorSpace = SRGBColorSpace; map.needsUpdate = true;
    return map;
  }, [source]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -7]} receiveShadow userData={{ ground: true }}>
    <planeGeometry args={[14, 14]} />
    <meshStandardMaterial map={texture} color="#e9d9bb" roughness={0.94} />
  </mesh>;
}
function Partition({ obstacle, controls, activeId }: { obstacle: Obstacle; controls: RefObject<Controls>; activeId: string | null }) {
  const root = useRef<Group>(null);
  const { camera } = useThree();
  const faded = useRef(false);
  const originals = useRef(new Map<Material, { opacity: number; transparent: boolean; depthWrite: boolean }>());
  const ray = useMemo(() => new Raycaster(), []);
  const box = useMemo(() => new Box3(
    new Vector3(obstacle.x - obstacle.width / 2, 0, obstacle.z - obstacle.depth / 2),
    new Vector3(obstacle.x + obstacle.width / 2, obstacle.height, obstacle.z + obstacle.depth / 2)), [obstacle]);
  const point = useMemo(() => new Vector3(), []);
  const hit = useMemo(() => new Vector3(), []);
  useFrame(() => {
    if (!root.current) return;
    const p = controls.current.position;
    point.set(p.x, 0.8, p.z);
    // Orthographic sightlines are parallel, regardless of the camera's position.
    const direction = camera.getWorldDirection(new Vector3());
    ray.set(point.clone().addScaledVector(direction, -60), direction);
    const intersection = ray.ray.intersectBox(box, hit);
    const hide = !!intersection && intersection.distanceTo(ray.ray.origin) < 59.8;
    if (hide !== faded.current) {
      faded.current = hide;
      root.current.userData.faded = hide;
    }
    // Newly loaded artwork materials also receive the current opacity.
    root.current.traverse(object => {
      if (!(object instanceof Mesh)) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (!originals.current.has(material)) originals.current.set(material, {
          opacity: material.opacity, transparent: material.transparent, depthWrite: material.depthWrite,
        });
        const original = originals.current.get(material)!;
        const transparent = hide || original.transparent;
        if (material.transparent !== transparent) { material.transparent = transparent; material.needsUpdate = true; }
        material.opacity = original.opacity * (hide ? 0.16 : 1);
        material.depthWrite = hide ? false : original.depthWrite;
      }
    });
  });
  return <group ref={root} userData={{ wallId: obstacle.id }}>
    <Block position={[obstacle.x, obstacle.height / 2, obstacle.z]} size={[obstacle.width, obstacle.height, obstacle.depth]} color="#d2d8ce" />
    <Block position={[obstacle.x, 0.1, obstacle.z]} size={[obstacle.width + 0.06, 0.2, obstacle.depth + 0.06]} color="#a5ad9d" />
    {exhibitSlots.filter(slot => slot.wallId === obstacle.id).map(slot => <ArtworkFrame key={slot.id}
      slot={slot} artwork={artworks.find(art => art.slotId === slot.id)!} active={activeId === slot.id} />)}
  </group>;
}
function Bench({ obstacle: o }: { obstacle: Obstacle }) {
  return <group>
    <Block position={[o.x, 0.45, o.z]} size={[o.width, 0.12, o.depth]} color="#9f7850" />
    {[-0.7, 0.7].map(x => <Block key={x} position={[o.x + x, 0.2, o.z]} size={[0.12, 0.4, o.depth - 0.1]} color="#393e35" />)}
  </group>;
}
export function Environment({ scene, controls, activeId, museumName }: {
  scene: RefObject<Group | null>; controls: RefObject<Controls>; activeId: string | null; museumName: string;
}) {
  return <>
    <color attach="background" args={["#eeede7"]} />
    <hemisphereLight args={["#fffdf2", "#98a68e", 2.2]} />
    <directionalLight position={[-5, 16, 9]} intensity={3.2} color="#fff5df" castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-18} shadow-camera-right={18}
      shadow-camera-top={18} shadow-camera-bottom={-18} shadow-normalBias={0.035} shadow-bias={-0.0001} />
    <group ref={scene}>
      <Block position={[0, -0.26, -7]} size={[14.4, 0.48, 14.4]} color="#4c5148" />
      <WoodFloor />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -7]} receiveShadow userData={{ ground: true }}>
        <planeGeometry args={[14, 14]} /><meshStandardMaterial color="#e0d1b8" transparent opacity={0.42} roughness={1} />
      </mesh>
      <Block position={[0, -0.26, 1.2]} size={[3.2, 0.48, 2.4]} color="#4c5148" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 1.2]} receiveShadow userData={{ ground: true }}>
        <planeGeometry args={[3.2, 2.4]} /><meshStandardMaterial color="#d9d7ca" roughness={1} />
      </mesh>
      <Block position={[0, layout.height / 2, -14]} size={[14.2, layout.height, 0.24]} />
      <Block position={[-7, layout.height / 2, -7]} size={[0.24, layout.height, 14]} />
      <Block position={[0, 3.25, -14]} size={[14.4, 0.09, 0.3]} color="#5f6959" />
      <Block position={[-7, 3.25, -7]} size={[0.3, 0.09, 14]} color="#5f6959" />
      <Block position={[0, 0.12, -13.83]} size={[14, 0.24, 0.07]} color="#9b9e8c" />
      <Block position={[-6.83, 0.12, -7]} size={[0.07, 0.24, 14]} color="#9b9e8c" />
      <Block position={[7, 0.18, -7]} size={[0.24, 0.36, 14]} color="#b9bdac" />
      {[-1, 1].map(side => <Block key={side} position={[side * 4.3, 0.18, 0]} size={[5.4, 0.36, 0.24]} color="#b9bdac" />)}
      {/* Open entrance: low jambs keep the player and floor visible from above. */}
      {[-1, 1].map(side => <Block key={side} position={[side * 1.6, 0.55, 0.05]} size={[0.15, 1.1, 0.28]} color="#647059" />)}
      <WallLabel position={[0, 0.025, 1.55]} rotation={[-Math.PI / 2, 0, 0]} width={2.4} height={0.55} lines={["WELCOME / " + museumName]} />
      {exhibitSlots.filter(slot => !slot.wallId).map(slot => <ArtworkFrame key={slot.id}
        slot={slot} artwork={artworks.find(art => art.slotId === slot.id)!} active={activeId === slot.id} />)}
      {obstacles.map(obstacle => obstacle.kind === "partition" ?
        <Partition key={obstacle.id} obstacle={obstacle} controls={controls} activeId={activeId} /> :
        obstacle.kind === "bench" ? <Bench key={obstacle.id} obstacle={obstacle} /> :
        <MuseumObject key={obstacle.id} obstacle={obstacle} />)}
      {/* Track fixtures suggest gallery lighting without a roof hiding the room. */}
      {[-4.6, -1.7, 1.2, 4.2].map(x => <group key={x}>
        <Block position={[x, 3.13, -13.55]} size={[0.28, 0.16, 0.4]} color="#485042" />
        <mesh position={[x, 3.02, -13.42]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 0.2]} /><meshBasicMaterial color="#fff5ce" />
        </mesh>
      </group>)}
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, -6]} receiveShadow>
      <planeGeometry args={[200, 200]} /><shadowMaterial opacity={0.12} />
    </mesh>
  </>;
}
