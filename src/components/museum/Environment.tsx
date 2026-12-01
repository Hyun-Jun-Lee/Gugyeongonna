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
import { layout } from "@/config/museum-layout";
type Triple = [number, number, number];
function Surface({
  texture,
  position,
  size,
  repeat = [1, 1],
  rotation = [0, 0, 0],
}: {
  texture: string;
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
      <meshStandardMaterial map={map} roughness={1} side={DoubleSide} />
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
      <hemisphereLight args={["#fff0cf", "#696b51", 1.4]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[-5, 10, 7]} intensity={2} color="#ffe5b6" />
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
      </group>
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
                position={[side * (w - 0.03), 3.15, z]}
                rotation={[0, (-side * Math.PI) / 2, 0]}
                size={[1, 1.65]}
              />
              <pointLight
                position={[side * (w - 1.3), 2.9, z]}
                color="#ffcb82"
                intensity={10}
                distance={6}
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
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#899075" />
      </mesh>
    </>
  );
}
