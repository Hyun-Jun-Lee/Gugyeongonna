"use client";
import { useEffect, useMemo, useState } from "react";
import { NearestFilter, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from "three";
import type { Appearance } from "@/config/museum-appearance";
import { floorPalettes } from "@/config/appearance-palette";

export function GalleryFloor({ floor, retry, onError }: {
  floor: Appearance["floor"]; retry: number; onError: (failed: boolean) => void;
}) {
  const palette = floorPalettes[floor];
  const request = useMemo(() => ({ src: palette.src, retry }), [palette.src, retry]);
  const [loaded, setLoaded] = useState<{ request: typeof request; texture: Texture } | null>(null);
  useEffect(() => {
    let disposed = false;
    setLoaded(null);
    onError(false);
    const texture = new TextureLoader().load(request.src, map => {
      if (disposed) { map.dispose(); return; }
      map.wrapS = map.wrapT = RepeatWrapping;
      map.repeat.set(3.5, 3.5);
      map.magFilter = NearestFilter;
      map.colorSpace = SRGBColorSpace;
      map.needsUpdate = true;
      setLoaded({ request, texture: map });
    }, undefined, () => { if (!disposed) onError(true); });
    return () => { disposed = true; texture.dispose(); };
  }, [request, onError]);
  const texture = loaded?.request === request ? loaded.texture : null;
  return <>
    <mesh name="gallery-floor" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -7]} receiveShadow userData={{ ground: true }}>
      <planeGeometry args={[14, 14]} />
      <meshStandardMaterial key={texture?.uuid ?? "fallback"} map={texture} color={palette.color} roughness={0.94} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -7]} receiveShadow userData={{ ground: true }}>
      <planeGeometry args={[14, 14]} />
      <meshStandardMaterial color={palette.overlay} transparent opacity={palette.opacity} roughness={1} />
    </mesh>
  </>;
}
