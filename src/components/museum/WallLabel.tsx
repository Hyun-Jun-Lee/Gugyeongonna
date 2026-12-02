"use client";
import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/** Local canvas lettering keeps Korean labels independent of font/CDN downloads. */
export function WallLabel({ lines, width, height, position, rotation = [0, 0, 0] }: {
  lines: string[];
  width: number;
  height: number;
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);
  const content = lines.join("\n");
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round(1024 * height / width);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#e9dfc9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const rows = content.split("\n");
    const step = canvas.height / (rows.length + 1);
    ctx.textBaseline = "middle";
    rows.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? "#322c22" : "#625644";
      ctx.font = `${i === 0 ? 600 : 400} ${Math.min(i === 0 ? 64 : 40, step * .65)}px system-ui, sans-serif`;
      ctx.fillText(line, 52, step * (i + 1), 920);
    });
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    setTexture(map);
    return () => map.dispose();
  }, [content, width, height]);
  return <mesh position={position} rotation={rotation}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial key={texture?.uuid ?? "empty"} map={texture} color={texture ? "white" : "#e9dfc9"} toneMapped={false} />
  </mesh>;
}
