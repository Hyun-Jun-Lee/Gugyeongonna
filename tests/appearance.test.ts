import { test } from "node:test";
import assert from "node:assert/strict";
import {
  appearanceStorageKey, applyTheme, defaultAppearance, matchingTheme, normalizeAppearance, readAppearance, writeAppearance,
} from "../src/config/museum-appearance.ts";
import { settingsStorageKey } from "../src/config/museum-settings.ts";

test("appearance normalizes absent, malformed and unknown options without sharing defaults", () => {
  for (const input of [undefined, null, [], 12, "bad", { wall: "../texture", sculptures: null }]) {
    assert.deepEqual(normalizeAppearance(input), defaultAppearance);
  }
  const result = normalizeAppearance({ wall: "ivory", sculptures: { plinth: "vase", "bird-plinth": "unknown", extra: "bird" } });
  assert.equal(result.wall, "ivory");
  assert.deepEqual(result.sculptures, { plinth: "vase", "bird-plinth": "bird", "vase-plinth": "vase" });
  result.sculptures.plinth = "bird";
  assert.equal(defaultAppearance.sculptures.plinth, "ring");
});

test("themes replace every style, preserve sculptures and recognize customized styles", () => {
  const draft = normalizeAppearance({ ...defaultAppearance, sculptures: { plinth: "bird" } });
  const white = applyTheme(draft, "white");
  assert.deepEqual(white.sculptures, draft.sculptures);
  assert.equal(white.floor, "stone");
  assert.equal(matchingTheme(white), "white");
  assert.equal(matchingTheme({ ...white, wall: "charcoal" }), null);
  assert.equal(matchingTheme({ ...white, sculptures: defaultAppearance.sculptures }), "white");
  white.sculptures.plinth = "vase";
  assert.equal(draft.sculptures.plinth, "bird");
});

test("appearance persistence recovers safely and never changes visitor settings", () => {
  const visitor = JSON.stringify({ museumName: "내 공간", nickname: "관람객", characterId: "character-robot" });
  const data = new Map([[settingsStorageKey, visitor]]);
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
  assert.deepEqual(readAppearance(storage), defaultAppearance);
  data.set(appearanceStorageKey, "broken JSON");
  assert.deepEqual(readAppearance(storage), defaultAppearance);
  const classic = applyTheme(defaultAppearance, "classic");
  assert.equal(writeAppearance(storage, classic), true);
  assert.deepEqual(readAppearance(storage), classic);
  assert.equal(data.get(settingsStorageKey), visitor);
  const denied = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("quota"); } };
  assert.deepEqual(readAppearance(denied), defaultAppearance);
  assert.equal(writeAppearance(denied, classic), false);
});
