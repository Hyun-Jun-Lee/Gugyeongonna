"use client";
import { useEffect, useState } from "react";
import { TextureLoader, SRGBColorSpace, Texture } from "three";
import type { Artwork } from "@/types/artwork";
import { WallLabel } from "./WallLabel";
import { fitArtwork, type ExhibitSlot } from "@/config/exhibits";
import type { Appearance } from "@/config/museum-appearance";
import { framePalettes } from "@/config/appearance-palette";
export function ArtworkFrame({
  artwork,
  slot,
  active,
  frame,
}: {
  artwork: Artwork;
  slot: ExhibitSlot;
  active: boolean;
  frame: Appearance["frame"];
}) {
  const palette = framePalettes[frame];
  const [texture, setTexture] = useState<Texture | null>(null);
  useEffect(() => {
    let disposed = false;
    setTexture(null);
    let loaded: Texture | undefined;
    new TextureLoader().load(
      artwork.previewSrc,
      (value) => {
        if (disposed) {
          value.dispose();
          return;
        }
        value.colorSpace = SRGBColorSpace;
        value.needsUpdate = true;
        loaded = value;
        setTexture(value);
      },
      undefined,
      () => {
        if (!disposed) setTexture(null);
      },
    );
    return () => {
      disposed = true;
      loaded?.dispose();
    };
  }, [artwork.previewSrc]);
  const { width, height } = fitArtwork(artwork.width, artwork.height);
  return (
    <group position={slot.position} rotation={[0, slot.rotation, 0]} userData={{ exhibitSlotId: slot.id }}>
      <mesh position={[0.015, -0.025, -0.015]}>
        <planeGeometry args={[width + 0.16, height + 0.16]} />
        <meshBasicMaterial color="#5b5547" transparent opacity={0.15} depthWrite={false} />
      </mesh>
      <mesh name={`frame-${slot.id}`}>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.08]} />
        <meshStandardMaterial
          color={active ? palette.active : palette.color}
          roughness={palette.roughness}
          metalness={palette.metalness}
        />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[width + 0.04, height + 0.04]} />
        <meshStandardMaterial color="#f1eee4" roughness={1} />
      </mesh>
      <mesh position={[0, 0, 0.071]}>
        <planeGeometry args={[width, height]} />
        {texture ? (
          <meshStandardMaterial
            key={texture.uuid}
            map={texture}
            roughness={1}
            emissiveMap={texture}
            emissive="white"
            emissiveIntensity={0.15}
          />
        ) : (
          <meshBasicMaterial color="#b7ad95" toneMapped={false} />
        )}
      </mesh>
      {!texture && (
        <mesh position={[0, 0, 0.075]} rotation={[0, 0, Math.PI / 4]}>
          <planeGeometry args={[0.18, 0.18]} />
          <meshBasicMaterial color="#776c54" />
        </mesh>
      )}
      <WallLabel position={[0, -height / 2 - 0.28, 0.08]} width={1.05} height={0.34}
        lines={[artwork.title, `${artwork.artist} · ${artwork.year}`, artwork.mediaUnavailable ? "파일을 불러올 수 없어요" : artwork.kind === "video" ? "▶ 동영상 · 상세에서 재생" : artwork.medium]} />
    </group>
  );
}
