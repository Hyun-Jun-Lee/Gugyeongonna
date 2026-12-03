"use client";

import type { ComponentProps, RefObject } from "react";
import type { Group } from "three";
import { exteriorLayout } from "@/config/exterior-layout";
import { ExteriorBuilding } from "./ExteriorBuilding";

type Triple = [number, number, number];
function Block({ position, size, color, ground = false }: {
  position: Triple; size: Triple; color: string; ground?: boolean;
}) {
  return <mesh position={position} castShadow receiveShadow userData={{ ground }}>
    <boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.95} />
  </mesh>;
}

function Tree({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <Block position={[0, 0.2, 0]} size={[1.35, 0.4, 1.15]} color="#b2b2a0" />
    <Block position={[0, 0.42, 0]} size={[1.15, 0.06, 0.95]} color="#797d5e" />
    <Block position={[0, 1.15, 0]} size={[0.17, 1.5, 0.17]} color="#78684f" />
    <mesh position={[0, 2.1, 0]} castShadow>
      <icosahedronGeometry args={[0.85, 0]} /><meshStandardMaterial color="#9aaf73" flatShading />
    </mesh>
    <mesh position={[0.2, 1.65, 0.1]} castShadow>
      <icosahedronGeometry args={[0.65, 0]} /><meshStandardMaterial color="#799363" flatShading />
    </mesh>
  </group>;
}

/** Presentational scene: loading/error recovery and movement belong to the experience controller. */
export function ExteriorEnvironment({ scene, ...buildingProps }: ComponentProps<typeof ExteriorBuilding> & {
  scene?: RefObject<Group | null>;
}) {
  const { site, road } = exteriorLayout;
  return <>
    <color attach="background" args={["#eeede7"]} />
    <hemisphereLight args={["#fff9ec", "#a4aa95", 2.5]} />
    <directionalLight position={[-9, 24, 12]} intensity={3} color="#fff2d8" castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-17} shadow-camera-right={17}
      shadow-camera-top={22} shadow-camera-bottom={-17} shadow-camera-far={70}
      shadow-normalBias={0.04} shadow-bias={-0.0001} />
    <group ref={scene} name="museum-exterior">
      <Block position={[0, -0.32, 1]} size={[site.maxX - site.minX, 0.6, site.maxZ - site.minZ]} color="#9a9683" />
      <Block position={[0, -0.05, -1]} size={[14, 0.1, 12]} color="#cfd1be" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 2.8]} receiveShadow userData={{ ground: true }}>
        <planeGeometry args={[14, 5.4]} /><meshStandardMaterial color="#ded8c7" roughness={1} />
      </mesh>
      {/* Inlaid paving joints are non-pickable so they cannot interrupt ground clicks. */}
      <group userData={{ noPick: true }}>
        {[-6, -4, -2, 0, 2, 4, 6].map(x => <Block key={x} position={[x, 0.009, 2.8]} size={[0.018, 0.006, 5.4]} color="#c9c4b4" />)}
        {[1, 2.8, 4.6].map(z => <Block key={z} position={[0, 0.009, z]} size={[14, 0.006, 0.018]} color="#c9c4b4" />)}
      </group>
      <Block position={[0, -0.02, (road.minZ + road.maxZ) / 2]} size={[14, 0.04, road.maxZ - road.minZ]} color="#636966" />
      <Block position={[0, -0.015, 5.4]} size={[14, 0.16, 0.2]} color="#eee8d8" />
      <Block position={[0, -0.015, 8.85]} size={[14, 0.16, 0.25]} color="#bbb7a4" />
      {[-5, -2.5, 0, 2.5, 5].map(x => <Block key={x} position={[x, 0.008, 7.3]} size={[1.15, 0.012, 0.09]} color="#e9d6a3" />)}
      {exteriorLayout.obstacles.filter(o => o.id.startsWith("planter")).map(o => <Tree key={o.id} x={o.x} z={o.z} />)}
      <group position={[4.7, 0, 3.15]}>
        <Block position={[0, 0.48, 0]} size={[1.8, 0.12, 0.6]} color="#977955" />
        <Block position={[0, 0.78, -0.25]} size={[1.8, 0.38, 0.09]} color="#977955" />
        {[-0.65, 0.65].map(x => <Block key={x} position={[x, 0.23, 0]} size={[0.12, 0.46, 0.48]} color="#515b54" />)}
      </group>
      <ExteriorBuilding {...buildingProps} />
    </group>
  </>;
}
