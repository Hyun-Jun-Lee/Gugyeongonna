"use client";
import type { Obstacle } from "@/config/museum-layout";
import { WallLabel } from "./WallLabel";

type Triple = [number, number, number];
function Box({ position, size, color }: { position: Triple; size: Triple; color: string }) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.85} />
  </mesh>;
}

function SpecimenCase({ obstacle: o }: { obstacle: Obstacle }) {
  const glassBottom = 0.76, glassHeight = o.height - glassBottom;
  return <group position={[o.x, 0, o.z]}>
    <Box position={[0, 0.08, 0]} size={[o.width - 0.12, 0.16, o.depth - 0.12]} color="#4b5747" />
    <Box position={[0, 0.41, 0]} size={[o.width, 0.66, o.depth]} color="#b2a489" />
    <Box position={[0, 0.75, 0]} size={[o.width - 0.08, 0.06, o.depth - 0.08]} color="#f0e7d0" />
    {/* Simple tinted glass keeps the pixel scene legible without refraction. */}
    <mesh position={[0, glassBottom + glassHeight / 2, 0]}>
      <boxGeometry args={[o.width - 0.04, glassHeight, o.depth - 0.04]} />
      <meshStandardMaterial color="#b9ddd4" transparent opacity={0.12} depthWrite={false} roughness={0.3} />
    </mesh>
    {[-1, 1].map(x => [-1, 1].map(z => <Box key={`${x}-${z}`}
      position={[x * (o.width / 2 - 0.025), glassBottom + glassHeight / 2, z * (o.depth / 2 - 0.025)]}
      size={[0.035, glassHeight, 0.035]} color="#637567" />))}
    {[glassBottom, o.height].map(y => <group key={y}>
      {[-1, 1].map(side => <group key={side}>
        <Box position={[side * (o.width / 2 - 0.025), y, 0]} size={[0.035, 0.035, o.depth]} color="#637567" />
        <Box position={[0, y, side * (o.depth / 2 - 0.025)]} size={[o.width, 0.035, 0.035]} color="#637567" />
      </group>)}
    </group>)}
    {/* Pressed leaf on an archival card. */}
    <Box position={[-0.35, 0.79, -0.65]} size={[0.65, 0.025, 0.65]} color="#fffae8" />
    <group position={[-0.35, 0.82, -0.65]} rotation={[0, -0.35, 0]}>
      <Box position={[0, 0, 0]} size={[0.025, 0.018, 0.5]} color="#8e865b" />
      {[-1, 1].map(side => [0, 1, 2].map(i => <mesh key={`${side}-${i}`}
        position={[side * 0.11, 0.018, -0.16 + i * 0.13]} rotation={[0, side * 0.65, 0]} scale={[0.6, 0.18, 1]}>
        <sphereGeometry args={[0.13, 5, 3]} /><meshStandardMaterial color={i % 2 ? "#879454" : "#5e754a"} roughness={1} />
      </mesh>))}
    </group>
    {/* A pine cone and collected stones, each resting on its own small tray. */}
    <Box position={[0.36, 0.79, -0.65]} size={[0.57, 0.025, 0.65]} color="#ddd5bf" />
    <group position={[0.36, 0.83, -0.65]}>
      {[0, 1, 2, 3].map(i => <mesh key={i} position={[0, i * 0.065, 0]} rotation={[0, i * 0.7, 0]}>
        <coneGeometry args={[0.14 - i * 0.018, 0.14, 5]} /><meshStandardMaterial color={i % 2 ? "#8e6942" : "#aa8050"} roughness={1} />
      </mesh>)}
    </group>
    {[-0.4, 0, 0.4].map((x, i) => <mesh key={x} position={[x, 0.87, -0.08]} scale={[1, 0.65, 0.8]} rotation={[0, i, 0]} castShadow>
      <dodecahedronGeometry args={[0.13 + i * 0.018, 0]} /><meshStandardMaterial color={["#a2a398", "#c1b296", "#7d8a83"][i]} roughness={1} />
    </mesh>)}
    {/* Open botanical field notebook. */}
    <group position={[0, 0.82, 0.57]} rotation={[0, -0.12, 0]}>
      <Box position={[0, -0.015, 0]} size={[1.08, 0.045, 0.61]} color="#5d6e52" />
      {[-1, 1].map(side => <group key={side} position={[side * 0.26, 0.025, 0]} rotation={[0, 0, -side * 0.045]}>
        <Box position={[0, 0, 0]} size={[0.49, 0.04, 0.55]} color="#fff4d7" />
        {side < 0 ? <group>
          <Box position={[0, 0.03, 0]} size={[0.018, 0.01, 0.36]} color="#718153" />
          {[-1, 1].map(s => <mesh key={s} position={[s * 0.08, 0.04, 0]} rotation={[0, s * 0.6, 0]} scale={[0.55, 0.08, 1]}>
            <sphereGeometry args={[0.14, 5, 3]} /><meshStandardMaterial color="#718153" />
          </mesh>)}
        </group> : [-0.15, -0.06, 0.03, 0.12].map(z => <Box key={z} position={[0, 0.025, z]} size={[0.3, 0.008, 0.012]} color="#b9b090" />)}
      </group>)}
    </group>
    <WallLabel position={[0, 0.48, o.depth / 2 + 0.006]} width={1.15} height={0.26} lines={["숲의 표본들", "FIELD NOTES · 모형 컬렉션"]} />
  </group>;
}

function Sculpture({ obstacle: o }: { obstacle: Obstacle }) {
  return <group position={[o.x, 0, o.z]}>
    <Box position={[0, o.height / 2, 0]} size={[o.width, o.height, o.depth]} color="#d3d0c3" />
    {o.id === "bird-plinth" ? <group position={[0, o.height, 0]} rotation={[0, 0.5, 0]}>
      {[-0.08, 0.08].map(x => <Box key={x} position={[x, 0.07, 0]} size={[0.025, 0.14, 0.025]} color="#857249" />)}
      <mesh position={[0, 0.27, 0]} scale={[0.9, 1, 1.35]} castShadow>
        <dodecahedronGeometry args={[0.2, 0]} /><meshStandardMaterial color="#708770" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.44, 0.17]} castShadow><sphereGeometry args={[0.13, 6, 4]} /><meshStandardMaterial color="#96a38a" /></mesh>
      <mesh position={[0, 0.43, 0.33]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.055, 0.16, 4]} /><meshStandardMaterial color="#c2a15d" /></mesh>
      {[-0.12, 0.12].map(x => <mesh key={x} position={[x, 0.46, 0.22]}><boxGeometry args={[0.025, 0.025, 0.025]} /><meshBasicMaterial color="#354237" /></mesh>)}
      <mesh position={[0, 0.3, -0.25]} rotation={[-0.5, 0, 0]} castShadow><coneGeometry args={[0.14, 0.32, 4]} /><meshStandardMaterial color="#536e59" /></mesh>
    </group> : o.id === "vase-plinth" ? <group position={[0, o.height, 0]}>
      <mesh position={[0, 0.23, 0]} castShadow><cylinderGeometry args={[0.15, 0.23, 0.46, 8]} /><meshStandardMaterial color="#ba825e" roughness={0.85} /></mesh>
      <mesh position={[0, 0.49, 0]} castShadow><cylinderGeometry args={[0.17, 0.13, 0.13, 8]} /><meshStandardMaterial color="#cc9b70" roughness={0.85} /></mesh>
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.135, 0.035, 4, 8]} /><meshStandardMaterial color="#d1a47c" /></mesh>
      <mesh position={[0, 0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.115, 8]} /><meshStandardMaterial color="#655044" /></mesh>
    </group> : <mesh position={[0, o.height + 0.53, 0]} rotation={[0.2, Math.PI / 4, 0.2]} castShadow>
      <torusGeometry args={[0.43, 0.14, 4, 8]} /><meshStandardMaterial color="#a58c59" roughness={0.55} metalness={0.25} />
    </mesh>}
    <WallLabel position={[0, o.height * 0.55, o.depth / 2 + 0.006]} width={o.width * 0.75} height={0.16}
      lines={[o.id === "bird-plinth" ? "작은 숲새" : o.id === "vase-plinth" ? "흙의 그릇" : "이어지는 숲"]} />
  </group>;
}

function ExhibitionLectern({ obstacle: o }: { obstacle: Obstacle }) {
  return <group position={[o.x, 0, o.z]} userData={{ action: "exhibition-intro" }}>
    <Box position={[0, 0.045, 0]} size={[0.65, 0.09, 0.55]} color="#4b5747" />
    <Box position={[0, 0.48, 0]} size={[0.13, 0.88, 0.13]} color="#6a775b" />
    <group position={[0, 0.96, 0]} rotation={[0.28, 0, 0]}>
      <Box position={[0, 0, 0]} size={[o.width, 0.08, o.depth]} color="#56664c" />
      <WallLabel position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]} width={0.84} height={0.66}
        lines={["숲에서 가져온", "작은 기록들", "전시 소개 ↗"]} />
    </group>
  </group>;
}

export function MuseumObject({ obstacle }: { obstacle: Obstacle }) {
  if (obstacle.kind === "display-case") return <SpecimenCase obstacle={obstacle} />;
  if (obstacle.kind === "lectern") return <ExhibitionLectern obstacle={obstacle} />;
  return <Sculpture obstacle={obstacle} />;
}
