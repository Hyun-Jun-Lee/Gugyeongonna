import { characterStorageKey, defaultCharacter, validCharacter } from "../data/characters.ts";

export type MuseumSettings = { museumName: string; nickname: string; characterId: string };
export const settingsStorageKey = "gugyeongonna:settings:v1";
export const defaultSettings: MuseumSettings = {
  museumName: "숲길 박물관", nickname: "관람객", characterId: defaultCharacter,
};
export const nameLimits = { museumName: 16, nickname: 12 };

export function nameError(value: string, limit: number): string | null {
  if (!value.trim()) return "이름을 입력해 주세요.";
  if (Array.from(value.trim()).length > limit) return `${limit}자 이내로 입력해 주세요.`;
  if (/[\u0000-\u001f\u007f]/u.test(value)) return "줄바꿈이나 제어 문자는 사용할 수 없어요.";
  return null;
}

export function normalizeSettings(value: unknown): MuseumSettings {
  const data = value && typeof value === "object" ? value as Partial<MuseumSettings> : {};
  const name = (key: "museumName" | "nickname") =>
    typeof data[key] === "string" && !nameError(data[key], nameLimits[key]) ? data[key].trim() : defaultSettings[key];
  return {
    museumName: name("museumName"), nickname: name("nickname"),
    characterId: validCharacter(typeof data.characterId === "string" ? data.characterId : null),
  };
}

// Keep browser persistence separate from the UI so a future account store can replace it.
export function readSettings(storage: Pick<Storage, "getItem">): MuseumSettings {
  try {
    const saved = storage.getItem(settingsStorageKey);
    if (saved) {
      try { return normalizeSettings(JSON.parse(saved)); } catch { /* Try the previous character preference. */ }
    }
    return { ...defaultSettings, characterId: validCharacter(storage.getItem(characterStorageKey)) };
  } catch { return { ...defaultSettings }; }
}

export function writeSettings(storage: Pick<Storage, "setItem">, settings: MuseumSettings): boolean {
  try {
    storage.setItem(settingsStorageKey, JSON.stringify(normalizeSettings(settings)));
    return true;
  } catch { return false; }
}
