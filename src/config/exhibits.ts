import { canStand, type Position } from "./movement.ts";
export type ExhibitSlot = {
  id: string; position: [number, number, number]; rotation: number;
  approach: Position; wallId?: string;
};
function slot(id: string, x: number, z: number, rotation = 0, wallId?: string): ExhibitSlot {
  return { id, position: [x, 1.8, z], rotation, wallId,
    approach: { x: x + Math.sin(rotation) * 1.25, z: z + Math.cos(rotation) * 1.25 } };
}
export const exhibitSlots: ExhibitSlot[] = [
  slot("left_01", -4.6, -13.82),
  slot("left_02", -1.7, -13.82),
  slot("left_03", 1.2, -13.82),
  slot("left_04", 4.2, -13.82),
  slot("left_05", -6.82, -10, Math.PI / 2),
  slot("right_01", -6.82, -6.5, Math.PI / 2),
  slot("right_02", -6.82, -3, Math.PI / 2),
  slot("right_03", -3.05, -7.14, 0, "partition-a"),
  slot("right_04", -0.5, -7.14, 0, "partition-a"),
  slot("right_05", 3.16, -4.4, Math.PI / 2, "partition-b"),
];
export function nearestExhibit(p: Position): ExhibitSlot | null {
  if (!canStand(p.x, p.z)) return null;
  let nearest: ExhibitSlot | null = null, distance = 1.15 ** 2;
  for (const slot of exhibitSlots) {
    const front = (p.x - slot.position[0]) * Math.sin(slot.rotation) +
      (p.z - slot.position[2]) * Math.cos(slot.rotation);
    if (front < 0.25) continue;
    const d = (p.x - slot.approach.x) ** 2 + (p.z - slot.approach.z) ** 2;
    if (d < distance) { nearest = slot; distance = d; }
  }
  return nearest;
}
export function fitArtwork(width: number, height: number) {
  const ratio = width / height;
  return ratio >= 2 / 1.65 ? { width: 2, height: 2 / ratio } : { width: 1.65 * ratio, height: 1.65 };
}
