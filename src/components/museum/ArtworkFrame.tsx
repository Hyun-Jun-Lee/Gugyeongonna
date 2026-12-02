"use client";
import { useEffect, useState } from "react";
import { TextureLoader, SRGBColorSpace, Texture } from "three";
import type { Artwork } from "@/types/artwork";
import { WallLabel } from "./WallLabel";
import { fitArtwork, type ExhibitSlot } from "@/config/exhibits";
export function ArtworkFrame({
  artwork,
  slot,
  active,
}: {
  artwork: Artwork;
  slot: ExhibitSlot;
  active: boolean;
}) {
  const [texture, setTexture] = useState<Texture | null>(null);
  useEffect(() => {
    let disposed = false;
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
      <mesh>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.08]} />
        <meshStandardMaterial
          color={active ? "#998568" : "#70634f"}
          roughness={0.85}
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
        lines={[`${artwork.id}  ${artwork.title}`, `${artwork.artist} · ${artwork.year}`, "디지털 일러스트"]} />
    </group>
  );
}
