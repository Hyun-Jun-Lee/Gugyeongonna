"use client";
import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/** Local canvas lettering keeps Korean labels independent of font/CDN downloads. */
export function WallLabel({ lines, width, height, position, rotation = [0, 0, 0], sign = false }: {
  sign?: boolean;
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
    ctx.fillStyle = sign ? "#393c30" : "#e7e4d9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const rows = content.split("\n");
    const step = canvas.height / (rows.length + 1);
    ctx.textAlign = sign ? "center" : "left";
    ctx.textBaseline = "middle";
    rows.forEach((line, i) => {
      ctx.fillStyle = sign ? "#f5e8c9" : i === 0 ? "#302f29" : "#514e44";
      const weight = i === 0 ? 600 : 400;
      let fontSize = Math.min(i === 0 ? 64 : 40, step * .65);
      ctx.font = `${weight} ${fontSize}px system-ui, sans-serif`;
      const measured = ctx.measureText(line).width;
      if (measured > 920) {
        fontSize *= 920 / measured;
        ctx.font = `${weight} ${fontSize}px system-ui, sans-serif`;
      }
      ctx.fillText(line, sign ? 512 : 52, step * (i + 1), 920);
    });
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    setTexture(map);
    return () => map.dispose();
  }, [content, width, height, sign]);
  return <mesh position={position} rotation={rotation} userData={{ noPick: true }}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial key={texture?.uuid ?? "empty"} map={texture} color={texture ? "white" : "#e9dfc9"} toneMapped={false} />
  </mesh>;
}
