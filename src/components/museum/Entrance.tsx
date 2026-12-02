"use client";
import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { WallLabel } from "./WallLabel";

export type DoorPhase = "closed" | "opening" | "open";

function Wood({ position, size, color = "#594332" }: {
  position: [number, number, number]; size: [number, number, number]; color?: string;
}) {
  return <mesh position={position}>
    <boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.8} />
  </mesh>;
}

/** Opens into the gallery and folds against the wall, leaving the doorway clear. */
export function Entrance({ door, phase, onOpened, museumName }: {
  door: RefObject<Group | null>; phase: DoorPhase; onOpened: () => void; museumName: string;
}) {
  const left = useRef<Group>(null), right = useRef<Group>(null);
  const progress = useRef(0);
  useFrame((_, delta) => {
    if (phase !== "opening") return;
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) / 1.2);
    const t = progress.current;
    const angle = Math.PI * t * t * (3 - 2 * t);
    if (left.current) left.current.rotation.y = angle;
    if (right.current) right.current.rotation.y = -angle;
    if (t === 1) onOpened();
  });
  return <>
    <group ref={door}>
      {[-1, 1].map(side => <group key={side} ref={side < 0 ? left : right}
        position={[side * 1.4, 0, -0.12]}>
        <group position={[-side * 0.69, 0, 0]}>
          <Wood position={[0, 0.61, 0]} size={[1.37, 1.14, 0.12]} />
          <Wood position={[0, 0.61, 0.075]} size={[1.05, 0.82, 0.035]} color="#72573e" />
          {[-0.63, 0.63].map(x => <Wood key={x} position={[x, 2.2, 0]} size={[0.12, 2.15, 0.14]} />)}
          {[1.2, 3.25].map(y => <Wood key={y} position={[0, y, 0]} size={[1.38, 0.13, 0.14]} />)}
          <mesh position={[0, 2.22, 0]}>
            <boxGeometry args={[1.13, 1.9, 0.04]} />
            <meshStandardMaterial color="#b3c1b8" transparent opacity={0.3} roughness={0.25} depthWrite={false} />
          </mesh>
          <Wood position={[0, 2.2, 0]} size={[0.055, 2, 0.07]} />
          <Wood position={[0, 2.4, 0]} size={[1.15, 0.055, 0.07]} />
          <Wood position={[-side * 0.46, 1.39, 0.13]} size={[0.055, 0.36, 0.09]} color="#b79a56" />
          <Wood position={[0, 0.16, 0.075]} size={[1.17, 0.13, 0.02]} color="#a9905e" />
        </group>
      </group>)}
    </group>
    <Wood position={[0, 3.92, 0.18]} size={[3.28, 0.75, 0.16]} color="#a58c5b" />
    <WallLabel position={[0, 3.92, 0.27]} width={3.16} height={0.63} lines={[museumName]} sign />
    {[-1, 1].map(side => <group key={side} position={[side * 1.83, 3.4, 0.25]}>
      <Wood position={[0, 0, -0.1]} size={[0.14, 0.36, 0.12]} color="#64553d" />
      <mesh><boxGeometry args={[0.15, 0.26, 0.18]} />
        <meshStandardMaterial color="#f7dda0" emissive="#f7dda0" emissiveIntensity={0.5} />
      </mesh>
      <pointLight position={[0, 0.12, 0.15]} color="#ffe0a3" intensity={2} distance={2.5} decay={2} />
    </group>)}
  </>;
}
