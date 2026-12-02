"use client";
import { useTexture } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import {
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
  DoubleSide,
  Object3D,
} from "three";
import type { RefObject } from "react";
import type { Group } from "three";
import { Entrance, type DoorPhase } from "./Entrance";
import { WallLabel } from "./WallLabel";
import { layout } from "@/config/museum-layout";
type Triple = [number, number, number];
function Surface({
  texture,
  position,
  size,
  repeat = [1, 1],
  rotation = [0, 0, 0],
  tint = "white",
}: {
  texture: string;
  tint?: string;
  position: Triple;
  size: [number, number];
  repeat?: [number, number];
  rotation?: Triple;
}) {
  const source = useTexture(`/assets/textures/${texture}.png`);
  const [rx, ry] = repeat;
  const map = useMemo(() => {
    const t = source.clone();
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(rx, ry);
    t.magFilter = NearestFilter;
    t.colorSpace = SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [source, rx, ry]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} color={tint} roughness={1} side={DoubleSide} />
    </mesh>
  );
}
function Beam({
  position,
  size,
  color = "#493426",
}: {
  position: Triple;
  size: Triple;
  color?: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}
function Plain({ position, size, rotation = [0, 0, 0], color = "#e1ded1", opacity = 1 }: {
  position: Triple; size: [number, number]; rotation?: Triple; color?: string; opacity?: number;
}) {
  return <mesh position={position} rotation={rotation}>
    <planeGeometry args={size} />
    <meshStandardMaterial color={color} roughness={1} side={DoubleSide} transparent={opacity < 1} opacity={opacity} />
  </mesh>;
}
function PictureLight({ side, z }: { side: number; z: number }) {
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(side * 3.8, 1.65, z);
    return object;
  }, [side, z]);
  return <>
    <primitive object={target} />
    <Beam position={[side * 3.4, 3.4, z]} size={[0.5, 0.04, 0.06]} color="#726d61" />
    <Beam position={[side * 3.15, 3.35, z]} size={[0.12, 0.12, 0.22]} color="#726d61" />
    <spotLight position={[side * 2.7, 3.25, z]} target={target} color="#fff6e5"
      intensity={13} distance={5} angle={0.7} penumbra={1} decay={2} />
  </>;
}
export function Environment({ colliders, door, doorPhase, onDoorOpened, museumName }: { colliders: RefObject<Group | null>; door: RefObject<Group | null>; doorPhase: DoorPhase; onDoorOpened: () => void; museumName: string }) {
  const { halfWidth: w, length, height, doorwayHalfWidth: doorWidth, bench } = layout;
  return <>
    <color attach="background" args={["#d7d4c8"]} />
    <fog attach="fog" args={["#d7d4c8", 35, 65]} />
    <hemisphereLight args={["#fffaf0", "#b4b0a1", 1.5]} />
    <ambientLight intensity={0.5} />
    <directionalLight position={[-2, 8, 5]} intensity={0.65} color="#fff8eb" />
    <Surface texture="floor_wood_planks" position={[0, 0, -12]} size={[8, 24]}
      rotation={[-Math.PI / 2, 0, 0]} repeat={[2, 6]} tint="#c4b7a3" />
    <Plain position={[0, 0.005, -12]} size={[8, 24]} rotation={[-Math.PI / 2, 0, 0]} color="#b6a58b" opacity={0.62} />
    <Surface texture="floor_stone_pattern" position={[0, 0, 5.5]} size={[8, 11]}
      rotation={[-Math.PI / 2, 0, 0]} repeat={[2, 2.75]} tint="#d9d3c3" />
    <Plain position={[0, 0.005, 5.5]} size={[8, 11]} rotation={[-Math.PI / 2, 0, 0]} color="#c8c2af" opacity={0.7} />
    <group ref={colliders}>
      <Entrance museumName={museumName} door={door} phase={doorPhase} onOpened={onDoorOpened} />
      {[-1, 1].map(side => <group key={side}>
        <Plain position={[side * w, 2.25, -12]} size={[24, 4.5]} rotation={[0, -side * Math.PI / 2, 0]} />
        <Surface texture="wall_brick_sand_center" position={[side * (w - 0.01), 0.28, -12]}
          size={[24, 0.56]} rotation={[0, -side * Math.PI / 2, 0]} repeat={[12, 0.3]} tint="#b5ae9e" />
        <Beam position={[side * 3.96, 0.6, -12]} size={[0.08, 0.07, 24]} color="#827661" />
        <Beam position={[side * 3.96, 4.3, -12]} size={[0.12, 0.18, 24]} color="#827661" />
        <Plain position={[side * (w + doorWidth) / 2, height / 2, 0]} size={[w - doorWidth, height]} color="#d7d1be" />
        <Beam position={[side * doorWidth, 1.7, 0]} size={[0.18, 3.4, 0.35]} color="#82705a" />
        <Plain position={[side * w, height / 2, 5.5]} size={[11, height]} rotation={[0, -side * Math.PI / 2, 0]} color="#d7d1be" />
        {[-9.5, -18.5].map(z => <group key={z}>
          <Beam position={[side * 3.96, 2.25, z]} size={[0.12, 4.5, 0.16]} color="#94836b" />
          <Surface texture="window_tall_pane_lit" position={[side * 3.98, 3.45, z + 1]}
            size={[0.55, 0.85]} rotation={[0, -side * Math.PI / 2, 0]} tint="#9babb1" />
        </group>)}
      </group>)}
      <Plain position={[0, 2.25, -length]} size={[8, 4.5]} color="#c8cdbd" />
      <Plain position={[0, 2.25, 11]} size={[8, 4.5]} color="#d7d1be" />
      <Plain position={[0, height, -6.5]} size={[8, 35]} rotation={[Math.PI / 2, 0, 0]} color="#e7e2d5" />
      <Beam position={[0, 3.95, 0]} size={[doorWidth * 2, 1.1, 0.3]} color="#d7d1be" />
      <Beam position={[0, 3.4, 0]} size={[3.2, 0.12, 0.38]} color="#82705a" />
      {[-9.5, -18.5].map(z => <Beam key={z} position={[0, 4.32, z]} size={[8, 0.18, 0.16]} color="#94836b" />)}
      <group position={[bench.x, 0, bench.z]}>
        <Beam position={[0, 0.48, 0]} size={[bench.width, 0.12, bench.depth]} color="#887352" />
        {[-0.65, 0.65].map(z => <Beam key={z} position={[0, 0.23, z]} size={[0.45, 0.46, 0.1]} color="#66665b" />)}
      </group>
    </group>
    {[-1, 1].flatMap(side => layout.bays.map(z => <PictureLight key={`${side}-${z}`} side={side} z={z} />))}
    <WallLabel position={[-2.75, 2.05, 0.025]} width={2.05} height={1.5}
      lines={["숲에서 가져온", "작은 기록들", "풍경을 보고, 잎을 기록하고, 사물을 모읍니다.", "열 점의 그림과 함께하는 조용한 산책", "구경온나  /  첫 번째 전시"]} />
    <WallLabel position={[2.75, 3, 0.025]} width={1.8} height={0.35}
      lines={[`${museumName} / 대표작 미리보기`]} />
    <WallLabel position={[0, 2.2, -23.97]} width={3.5} height={1.25}
      lines={["기록은 산책 뒤에도 남습니다", "마음에 남는 그림 앞에서 조금 더 머물러 보세요.", "숲에서 가져온 작은 기록들  /  구경온나"]} />
  </>;
}
