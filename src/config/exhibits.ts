import { layout } from "./museum-layout.ts";
import type { Position } from "./movement.ts";
export type ExhibitSlot = {
  id: string;
  side: -1 | 1;
  position: [number, number, number];
  rotation: number;
  approach: Position;
};
export const exhibitSlots: ExhibitSlot[] = ([-1, 1] as const).flatMap((side) =>
  layout.bays.map((z, i) => ({
    id: `${side === -1 ? "left" : "right"}_${String(i + 1).padStart(2, "0")}`,
    side,
    position: [side * (layout.halfWidth - 0.27), 1.75, z],
    rotation: (-side * Math.PI) / 2,
    approach: { x: side * (layout.halfWidth - 1.2), z },
  })),
);
export function nearestExhibit(p: Position): ExhibitSlot | null {
  if (p.z >= 0 || p.z <= -layout.length || Math.abs(p.x) >= layout.halfWidth)
    return null;
  let nearest: ExhibitSlot | null = null,
    distance = 1.4 ** 2;
  for (const slot of exhibitSlots) {
    const d = (p.x - slot.approach.x) ** 2 + (p.z - slot.approach.z) ** 2;
    if (d < distance) {
      distance = d;
      nearest = slot;
    }
  }
  return nearest;
}
export function fitArtwork(width: number, height: number) {
  const ratio = width / height;
  return ratio >= 1.7 / 1.45
    ? { width: 1.7, height: 1.7 / ratio }
    : { width: 1.45 * ratio, height: 1.45 };
}
