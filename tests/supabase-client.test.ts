import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parseDirectory, parseGallery, directoryFloors, saveGallery } from "../src/lib/supabase/museum.ts";

const room = parseDirectory([{ id: "gallery", owner_id: "owner", owner_name: "Owner", name: "Gallery", floor: 2, slot: 1, number: "201", guest_policy: "password" }])[0];
const art = { id: "a", slotId: "left_01", title: "Art", artist: "Artist", year: "2026", description: "", medium: "Digital", previewSrc: "/assets/artworks/01.svg", originalSrc: "https://example.com/a.png", width: 100, height: 100 };

test("cloud directory retains lobby one and rejects invalid access policy", () => {
  assert.deepEqual(directoryFloors([room]).map(floor => floor.number), [1, 2]);
  assert.throws(() => parseDirectory([{ floor: 1, slot: 1, guest_policy: "invalid" }]));
});

test("cloud collection accepts empty slots but rejects duplicate slots and unsafe images", () => {
  assert.equal(parseGallery(room, { artworks: [] }).artworks.length, 0);
  assert.equal(parseGallery(room, { artworks: [art] }).artworks.length, 1);
  assert.throws(() => parseGallery(room, { artworks: [art, art] }));
  assert.throws(() => parseGallery(room, { artworks: [{ ...art, originalSrc: "javascript:alert(1)" }] }));
  assert.throws(() => parseGallery(room, { artworks: [{ ...art, width: 0 }] }));
});

test("renaming sends only changed fields so other devices' content survives", async () => {
  let args: unknown;
  const client = { rpc: async (_name: string, payload: unknown) => { args = payload; return { error: null }; } } as unknown as SupabaseClient;
  await saveGallery(client, parseGallery(room, { artworks: [art] }), { name: "Renamed" });
  assert.deepEqual(args, { p_gallery_id: room.id, p_name: "Renamed", p_title: null, p_description: null, p_appearance: null, p_artworks: null });
});
