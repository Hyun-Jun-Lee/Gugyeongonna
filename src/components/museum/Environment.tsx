"use client";
import { useTexture } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import {
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
  DoubleSide,
} from "three";
import type { RefObject } from "react";
import type { Group } from "three";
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
export function Environment({
  colliders,
}: {
  colliders: RefObject<Group | null>;
}) {
  const { halfWidth: w, length, height, doorwayHalfWidth: door } = layout;
  const centerZ = -length / 2;
  const lowerWall = 2.2;
  return (
    <>
      <color attach="background" args={["#b9b5a0"]} />
      <fog attach="fog" args={["#b9b5a0", 24, 55]} />
      <hemisphereLight args={["#fff0cf", "#696b51", 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-5, 10, 7]} intensity={1.1} color="#ffe5b6" />
      <Surface
        texture="floor_stone_pattern"
        position={[0, -0.01, 4]}
        rotation={[-Math.PI / 2, 0, 0]}
        size={[12, 9]}
        repeat={[6, 4.5]}
      />
      <Surface
        texture="floor_wood_planks"
        position={[0, 0, centerZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        size={[w * 2, length]}
        repeat={[w, length / 2]}
      />
      <group ref={colliders}>
        {[-1, 1].map((side) => (
            <group key={side}>
              <Surface
                texture="wall_brick_sand_center"
                position={[side * w, lowerWall / 2, centerZ]}
                rotation={[0, (-side * Math.PI) / 2, 0]}
                size={[length, lowerWall]}
                repeat={[length / 2, 1]}
              />
              <Surface
                texture="wall_timber"
                position={[side * w, (height + lowerWall) / 2, centerZ]}
                rotation={[0, (-side * Math.PI) / 2, 0]}
                size={[length, height - lowerWall]}
                repeat={[length / 3, 1]}
              />
              <Surface
                texture="wall_brick_sand_center"
                position={[(side * (w + door)) / 2, height / 2, 0]}
                size={[w - door, height]}
                repeat={[1, 2]}
              />
            </group>
          ))}
          <Surface
            texture="wall_timber"
            position={[0, height / 2, -length]}
            size={[w * 2, height]}
            repeat={[3, 2]}
          />
          <Beam position={[0, height - 0.55, 0]} size={[door * 2, 1.1, 0.35]} />
          <Surface
            texture="floor_wood_planks"
            position={[0, height, centerZ]}
            rotation={[Math.PI / 2, 0, 0]}
            size={[w * 2, length]}
            repeat={[w, length / 2]}
          />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Beam
              position={[side * (w - 0.06), 0.15, centerZ]}
              size={[0.14, 0.3, length]}
            />
            <Beam
              position={[side * (w - 0.06), lowerWall, centerZ]}
              size={[0.16, 0.17, length]}
            />
            <Beam position={[side * door, 1.7, 0]} size={[0.25, 3.4, 0.4]} />
            <Beam
              position={[side * (w - 0.05), height - 0.15, centerZ]}
              size={[0.2, 0.3, length]}
            />
            {layout.bays.map((z) => (
              <group key={z}>
                <Beam
                  position={[side * (w - 0.09), height / 2, z + 2]}
                  size={[0.18, height - 0.1, 0.2]}
                />
                <Surface
                  texture="window_tall_pane_lit"
                  tint="#8b816b"
                  position={[side * (w - 0.03), 3.15, z]}
                  rotation={[0, (-side * Math.PI) / 2, 0]}
                  size={[1, 1.65]}
                />
                <Beam position={[side * (w - 0.5), 2.55, z]} size={[0.5, 0.08, 0.1]} color="#453d32" />
                <Beam position={[side * (w - 0.72), 2.51, z]} size={[0.12, 0.08, 0.65]} color="#b59a64" />
                <pointLight
                  position={[side * (w - 0.85), 2.4, z]}
                  color="#ffcb82"
                  intensity={4}
                  distance={2.5}
                  decay={2}
                />
              </group>
            ))}
          </group>
        ))}
        {[0, -4.5, -9, -13.5, -18, -23.5].map((z) => (
          <Beam
            key={z}
            position={[0, height - 0.25, z]}
            size={[w * 2, 0.28, 0.28]}
          />
        ))}
        <Surface
          texture="door_wood"
          position={[0, 1.4, -length + 0.03]}
          size={[1.8, 2.8]}
        />
        <Beam position={[0, 3.45, 0.05]} size={[3.4, 0.24, 0.45]} />
        <Beam position={[0, 0.04, -0.1]} size={[3, 0.08, 0.5]} color="#9d8c73" />
        <group position={[layout.bench.x, 0, layout.bench.z]}>
          <Beam position={[0, 0.48, 0]} size={[layout.bench.width, 0.14, layout.bench.depth]} color="#775537" />
          {[-0.65, 0.65].map(x => <Beam key={x} position={[x, 0.22, 0]} size={[0.16, 0.44, 0.5]} />)}
        </group>
      </group>
      <WallLabel position={[-2.75, 2, 0.025]} width={2.05} height={1.35}
        lines={["숲에서 가져온 작은 기록들", "풍경을 보고, 잎을 기록하고, 사물을 모읍니다.", "열 점의 작은 그림 사이를 천천히 걸어 보세요.", "구경온나  /  첫 번째 샘플 전시"]} />
      {[
        { z: -1, title: "01  풍경과 발견" },
        { z: -10, title: "02  식물과 정물" },
        { z: -19, title: "03  수집과 기억" },
      ].map(section => <group key={section.z}>
        <WallLabel position={[0, 3.45, section.z]} width={2.2} height={0.42} lines={[section.title]} />
        <Beam position={[-0.85, 3.92, section.z]} size={[0.025, 0.6, 0.025]} color="#897650" />
        <Beam position={[0.85, 3.92, section.z]} size={[0.025, 0.6, 0.025]} color="#897650" />
      </group>)}
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#899075" />
      </mesh>
    </>
  );
}
