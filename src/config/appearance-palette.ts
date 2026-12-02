import type { Appearance } from "./museum-appearance";

export const wallPalettes = {
  sage: { wall: "#e5e2d7", partition: "#d2d8ce", partitionBase: "#a5ad9d", trim: "#5f6959", baseboard: "#9b9e8c", lowWall: "#b9bdac", entrance: "#647059" },
  ivory: { wall: "#f1f0e9", partition: "#e8e7df", partitionBase: "#c9c9bd", trim: "#8b8e84", baseboard: "#c5c6ba", lowWall: "#d4d6ca", entrance: "#9da394" },
  charcoal: { wall: "#48534f", partition: "#56615a", partitionBase: "#39433e", trim: "#303d36", baseboard: "#85867a", lowWall: "#616e62", entrance: "#8c927a" },
} satisfies Record<Appearance["wall"], Record<string, string>>;

export const floorPalettes = {
  "light-wood": { src: "/assets/textures/floor_wood_planks.png", color: "#e9d9bb", overlay: "#e0d1b8", opacity: 0.42 },
  "dark-wood": { src: "/assets/textures/floor_wood_planks.png", color: "#92745b", overlay: "#8e6a4b", opacity: 0.3 },
  stone: { src: "/assets/textures/floor_stone_pattern.png", color: "#dddcd3", overlay: "#e6e4da", opacity: 0.2 },
} satisfies Record<Appearance["floor"], { src: string; color: string; overlay: string; opacity: number }>;

export const framePalettes = {
  wood: { color: "#70634f", active: "#998568", roughness: 0.85, metalness: 0 },
  dark: { color: "#3e3a35", active: "#86765f", roughness: 0.85, metalness: 0 },
  brass: { color: "#b69a5c", active: "#d5bc7e", roughness: 0.55, metalness: 0.25 },
} satisfies Record<Appearance["frame"], { color: string; active: string; roughness: number; metalness: number }>;

export const furniturePalettes = {
  natural: { bench: "#9f7850", legs: "#393e35", plinth: "#d3d0c3", caseBase: "#4b5747", caseBody: "#b2a489", caseTop: "#f0e7d0", caseFrame: "#637567", lecternPost: "#6a775b", lecternTop: "#56664c" },
  light: { bench: "#c6b99e", legs: "#858b7c", plinth: "#e6e3d8", caseBase: "#a5ab9e", caseBody: "#d9d4c5", caseTop: "#faf5e7", caseFrame: "#919e91", lecternPost: "#a5af99", lecternTop: "#b8c1ac" },
  dark: { bench: "#69533f", legs: "#303932", plinth: "#6d7268", caseBase: "#303e35", caseBody: "#695f4e", caseTop: "#c9bda2", caseFrame: "#8a8e71", lecternPost: "#4c5849", lecternTop: "#3e4c3f" },
} satisfies Record<Appearance["furniture"], Record<string, string>>;
export type FurniturePalette = typeof furniturePalettes[Appearance["furniture"]];

export const lightPalettes = {
  warm: { sky: "#fffdf2", ground: "#98a68e", ambient: 2.2, color: "#fff5df", intensity: 3.2, fixture: "#fff5ce" },
  neutral: { sky: "#ffffff", ground: "#a1aaa5", ambient: 2.3, color: "#f5f8ff", intensity: 3, fixture: "#f5f8ff" },
  soft: { sky: "#f6f0e5", ground: "#8b998c", ambient: 1.85, color: "#ffe4bf", intensity: 2.5, fixture: "#ffe4bf" },
} satisfies Record<Appearance["lighting"], { sky: string; ground: string; ambient: number; color: string; intensity: number; fixture: string }>;
