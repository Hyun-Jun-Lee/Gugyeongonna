"use client";

import { Component, Suspense, useRef, useState, type ReactNode } from "react";
import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { CharacterModel } from "./Player";
import { advanceNpc, createNpcWalk, createNpcVisitors, type NpcVisitor as Visitor, type NpcWalk } from "@/config/museum-npcs";

// Optional scenery must not prevent visitors from opening the gallery if an asset fails.
class NpcAssetBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function NpcVisitor({ visitor, paused }: { visitor: Visitor; paused: boolean }) {
  const gltf = useGLTF(`/assets/characters/${visitor.character}.glb`);
  const walk = useRef<NpcWalk | null>(null);
  if (!walk.current) walk.current = createNpcWalk(visitor);
  const root = useRef<Group>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const animation = useRef("idle");
  useFrame((_, delta) => {
    const state = walk.current!;
    advanceNpc(state, delta, paused);
    animation.current = state.moving ? "walk" : "idle";
    if (root.current) {
      root.current.position.set(state.position.x, 0, state.position.z);
      root.current.rotation.y = state.rotation;
    }
    if (tag.current) {
      tag.current.dataset.x = state.position.x.toFixed(3);
      tag.current.dataset.z = state.position.z.toFixed(3);
      tag.current.dataset.moving = String(state.moving);
    }
  });
  return <group ref={root} position={[walk.current.position.x, 0, walk.current.position.z]} rotation={[0, walk.current.rotation, 0]} userData={{ noPick: true }}>
    <CharacterModel gltf={gltf} animation={animation} />
    <Html center position={[0, 1.9, 0]} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
      <span ref={tag} className="player-name npc-name" data-npc={visitor.id} data-character={visitor.character}>{visitor.name}</span>
    </Html>
  </group>;
}

export function NpcVisitors({ paused }: { paused: boolean }) {
  const [visitors] = useState(() => createNpcVisitors());
  return <>{visitors.map((visitor) => <NpcAssetBoundary key={visitor.id}>
    <Suspense fallback={null}><NpcVisitor visitor={visitor} paused={paused} /></Suspense>
  </NpcAssetBoundary>)}</>;
}
