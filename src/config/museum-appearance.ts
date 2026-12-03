export type SculptureType = "ring" | "bird" | "vase";
export type PlinthId = "plinth" | "bird-plinth" | "vase-plinth";
export type Appearance = {
  wall: "sage" | "ivory" | "charcoal";
  floor: "light-wood" | "dark-wood" | "stone";
  frame: "wood" | "dark" | "brass";
  furniture: "natural" | "light" | "dark";
  lighting: "warm" | "neutral" | "soft";
  sculptures: Record<PlinthId, SculptureType>;
};
export type StyleKey = Exclude<keyof Appearance, "sculptures">;
export const appearanceStorageKey = "gugyeongonna:appearance:v1";
export const styleKeys: StyleKey[] = ["wall", "floor", "frame", "furniture", "lighting"];
export const appearanceOptions = {
  wall: [{ id: "sage", name: "세이지", color: "#d2d8ce" }, { id: "ivory", name: "아이보리", color: "#eeeae1" }, { id: "charcoal", name: "차콜", color: "#454b49" }],
  floor: [{ id: "light-wood", name: "밝은 나무", color: "#e0d1b8" }, { id: "dark-wood", name: "짙은 나무", color: "#8a6850" }, { id: "stone", name: "석재", color: "#c6c7c0" }],
  frame: [{ id: "wood", name: "내추럴 우드", color: "#70634f" }, { id: "dark", name: "다크 우드", color: "#3e3430" }, { id: "brass", name: "황동", color: "#b39a61" }],
  furniture: [{ id: "natural", name: "내추럴", color: "#9f7850" }, { id: "light", name: "라이트", color: "#dedbd0" }, { id: "dark", name: "다크", color: "#525149" }],
  lighting: [{ id: "warm", name: "따뜻한 빛", color: "#fff0ca" }, { id: "neutral", name: "중성광", color: "#f6f8ff" }, { id: "soft", name: "차분한 빛", color: "#dce4db" }],
} as const;
export const sculptureOptions: { id: SculptureType; name: string; glyph: string }[] = [
  { id: "ring", name: "고리", glyph: "◎" }, { id: "bird", name: "새", glyph: "◇" }, { id: "vase", name: "화병", glyph: "♧" },
];
export const plinthOptions: { id: PlinthId; name: string; description: string }[] = [
  { id: "plinth", name: "왼쪽 받침대", description: "낮고 넓은 받침대" },
  { id: "bird-plinth", name: "가운데 받침대", description: "높은 받침대" },
  { id: "vase-plinth", name: "오른쪽 받침대", description: "작은 받침대" },
];
export const defaultAppearance: Appearance = {
  wall: "sage", floor: "light-wood", frame: "wood", furniture: "natural", lighting: "warm",
  sculptures: { plinth: "ring", "bird-plinth": "bird", "vase-plinth": "vase" },
};
export const themes = [
  { id: "natural", name: "자연사 전시관", description: "나무와 초록, 따뜻한 빛", colors: ["#d2d8ce", "#e0d1b8", "#9f7850"], style: { wall: "sage", floor: "light-wood", frame: "wood", furniture: "natural", lighting: "warm" } },
  { id: "white", name: "화이트 갤러리", description: "밝은 벽과 담백한 석재", colors: ["#eeeae1", "#c6c7c0", "#dedbd0"], style: { wall: "ivory", floor: "stone", frame: "dark", furniture: "light", lighting: "neutral" } },
  { id: "classic", name: "클래식 박물관", description: "깊은 색과 황동의 온기", colors: ["#454b49", "#8a6850", "#b39a61"], style: { wall: "charcoal", floor: "dark-wood", frame: "brass", furniture: "dark", lighting: "soft" } },
] as const;
export type ThemeId = typeof themes[number]["id"];

export function normalizeAppearance(value: unknown): Appearance {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const sculptures = data.sculptures && typeof data.sculptures === "object" ? data.sculptures as Record<string, unknown> : {};
  const valid = <K extends StyleKey>(key: K): Appearance[K] =>
    appearanceOptions[key].some(option => option.id === data[key]) ? data[key] as Appearance[K] : defaultAppearance[key];
  const sculpture = (id: PlinthId) => sculptureOptions.some(option => option.id === sculptures[id])
    ? sculptures[id] as SculptureType : defaultAppearance.sculptures[id];
  return {
    wall: valid("wall"), floor: valid("floor"), frame: valid("frame"), furniture: valid("furniture"), lighting: valid("lighting"),
    sculptures: { plinth: sculpture("plinth"), "bird-plinth": sculpture("bird-plinth"), "vase-plinth": sculpture("vase-plinth") },
  };
}
export function applyTheme(appearance: Appearance, id: ThemeId): Appearance {
  const theme = themes.find(theme => theme.id === id)!;
  return { ...theme.style, sculptures: { ...appearance.sculptures } };
}
export function matchingTheme(appearance: Appearance): ThemeId | null {
  return themes.find(theme => styleKeys.every(key => theme.style[key] === appearance[key]))?.id ?? null;
}
export const galleryAppearanceKey = (roomId: string) => `gugyeongonna:gallery:${roomId}:appearance:v1`;
export function readAppearance(storage: Pick<Storage, "getItem">, roomId?: string, fallback: Appearance = defaultAppearance): Appearance {
  try {
    const saved = storage.getItem(roomId ? galleryAppearanceKey(roomId) : appearanceStorageKey);
    if (saved !== null) return normalizeAppearance(JSON.parse(saved));
    if (roomId === "101") {
      const legacy = storage.getItem(appearanceStorageKey);
      if (legacy !== null) return normalizeAppearance(JSON.parse(legacy));
    }
  } catch { /* Corrupt or unavailable storage must not prevent viewing a room. */ }
  return normalizeAppearance(fallback);
}
export function writeAppearance(storage: Pick<Storage, "setItem">, appearance: Appearance, roomId?: string): boolean {
  try { storage.setItem(roomId ? galleryAppearanceKey(roomId) : appearanceStorageKey, JSON.stringify(normalizeAppearance(appearance))); return true; }
  catch { return false; }
}
