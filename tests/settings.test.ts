import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultSettings, nameError, normalizeSettings, readSettings, settingsStorageKey, writeSettings } from "../src/config/museum-settings.ts";
import { characterStorageKey } from "../src/data/characters.ts";

test("settings validate Unicode length, blank names and control characters", () => {
  assert.equal(nameError("   ", 16), "이름을 입력해 주세요.");
  assert.equal(nameError("🌳".repeat(16), 16), null);
  assert.ok(nameError("가".repeat(17), 16));
  assert.ok(nameError("이름\n", 16));
  assert.equal(normalizeSettings({ museumName: "  별빛 박물관  ", nickname: " 밤산책 ", characterId: "character-zombie" }).museumName, "별빛 박물관");
  assert.deepEqual(normalizeSettings({ museumName: 12, nickname: "", characterId: "../bad" }), defaultSettings);
});

test("browser settings migrate legacy characters, recover malformed data and save together", () => {
  const data = new Map([[characterStorageKey, "character-robot"]]);
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
  assert.equal(readSettings(storage).characterId, "character-robot");
  data.set(settingsStorageKey, "broken JSON");
  assert.equal(readSettings(storage).characterId, "character-robot");
  const settings = { museumName: "별빛 박물관", nickname: "밤산책", characterId: "character-knight" };
  assert.equal(writeSettings(storage, settings), true);
  assert.deepEqual(readSettings(storage), settings);
  const denied = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("quota"); } };
  assert.deepEqual(readSettings(denied), defaultSettings);
  assert.equal(writeSettings(denied, settings), false);
});
