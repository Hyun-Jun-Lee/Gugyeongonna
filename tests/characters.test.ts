import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { characters, defaultCharacter, validCharacter } from "../src/data/characters.ts";

test("all 20 selectable characters have previews, textures and idle/walk animations", () => {
  assert.equal(characters.length, 20);
  assert.equal(new Set(characters.map(c => c.id)).size, 20);
  for (const { id } of characters) {
    const path = `public/assets/characters/${id}`;
    assert.ok(existsSync(`${path}.png`));
    const buffer = readFileSync(`${path}.glb`);
    const data = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString());
    for (const name of ["idle", "walk"]) assert.ok(data.animations.some((a: { name: string }) => a.name === name), `${id}: ${name}`);
    for (const image of data.images ?? []) if (image.uri) assert.ok(existsSync(`public/assets/characters/${image.uri}`));
  }
});
test("saved selection accepts catalog IDs and safely falls back for missing or unknown values", () => {
  assert.equal(validCharacter("character-zombie"), "character-zombie");
  assert.equal(validCharacter(null), defaultCharacter);
  assert.equal(validCharacter("../unknown"), defaultCharacter);
});
