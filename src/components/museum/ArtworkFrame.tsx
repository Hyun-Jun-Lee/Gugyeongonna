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
    <group position={slot.position} rotation={[0, slot.rotation, 0]}>
      <mesh>
        <boxGeometry args={[width + 0.22, height + 0.22, 0.12]} />
        <meshStandardMaterial
          color={active ? "#b48c49" : "#63462d"}
          roughness={0.85}
        />
      </mesh>
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[width + 0.08, height + 0.08]} />
        <meshBasicMaterial color="#e5d9bf" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.071]}>
        <planeGeometry args={[width, height]} />
        {texture ? (
          <meshBasicMaterial
            key={texture.uuid}
            map={texture}
            toneMapped={false}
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
      <WallLabel position={[0, -height / 2 - 0.32, 0.08]} width={1.12} height={0.4}
        lines={[`${artwork.id}  ${artwork.title}`, `${artwork.artist} · ${artwork.year}`, "디지털 일러스트"]} />
    </group>
  );
}
