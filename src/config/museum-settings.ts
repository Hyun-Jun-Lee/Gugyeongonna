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

export const visitorStorageKey = "gugyeongonna:visitor:v1";
export const galleryNameKey = (roomId: string) => `gugyeongonna:gallery:${roomId}:name:v1`;
export function readGalleryName(storage: Pick<Storage, "getItem">, roomId: string, fallback = defaultSettings.museumName): string {
  try {
    const saved = storage.getItem(galleryNameKey(roomId));
    if (saved !== null) return nameError(saved, nameLimits.museumName) ? fallback : saved.trim();
    if (roomId === "101") {
      const legacy = JSON.parse(storage.getItem(settingsStorageKey) ?? "null");
      if (typeof legacy?.museumName === "string" && !nameError(legacy.museumName, nameLimits.museumName)) return legacy.museumName.trim();
    }
  } catch { /* Browser persistence is optional. */ }
  return fallback;
}
export function readSettings(storage: Pick<Storage, "getItem">, roomId: string | undefined = "101", fallbackName = defaultSettings.museumName): MuseumSettings {
  let visitor = { ...defaultSettings };
  try {
    const saved = storage.getItem(visitorStorageKey) ?? storage.getItem(settingsStorageKey);
    if (saved) {
      try { visitor = normalizeSettings(JSON.parse(saved)); }
      catch { visitor.characterId = validCharacter(storage.getItem(characterStorageKey)); }
    } else visitor.characterId = validCharacter(storage.getItem(characterStorageKey));
  } catch { /* Use defaults. */ }
  return { ...visitor, museumName: roomId ? readGalleryName(storage, roomId, fallbackName) : fallbackName };
}
export function writeSettings(storage: Pick<Storage, "setItem">, settings: MuseumSettings, roomId: string | undefined = "101"): boolean {
  const next = normalizeSettings(settings);
  try {
    storage.setItem(visitorStorageKey, JSON.stringify({nickname:next.nickname,characterId:next.characterId}));
    // Only this fixed demo owner can rename a gallery. Real ownership belongs on the server later.
    if (roomId === "101") storage.setItem(galleryNameKey(roomId), next.museumName);
    return true;
  } catch { return false; }
}
