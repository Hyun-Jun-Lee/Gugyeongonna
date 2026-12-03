import type { Appearance } from "../config/museum-appearance.ts";
import type { Artwork } from "./artwork.ts";
export type MuseumGallery = {
  id: string; number: string; floor: number; slot: number;
  ownerId: string; ownerName: string; name: string; title: string; description: string;
  artworks: Artwork[]; appearance: Appearance;
};
export type MuseumFloor = { number: number; title: string; description: string };
