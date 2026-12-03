import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Artwork } from "../src/types/artwork.ts";
import { commitArtwork, resolveMedia, validateMediaFile, validMediaPath, mediaPlaceholder } from "../src/lib/supabase/media.ts";
import { loadGallery, parseDirectory } from "../src/lib/supabase/museum.ts";

const folder = "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/33333333-3333-4333-8333-333333333333";
const artwork: Artwork = { id: "a", slotId: "left_01", title: "A", artist: "", year: "", description: "", medium: "이미지", kind: "image",
  width: 100, height: 100, originalSrc: mediaPlaceholder, previewSrc: mediaPlaceholder, storagePath: `${folder}/original.png`, previewPath: `${folder}/preview.jpg` };

test("media selection rejects unsupported, empty and oversize uploads", () => {
  assert.equal(validateMediaFile({ type: "image/png", size: 10 * 1024 * 1024 }).kind, "image");
  assert.equal(validateMediaFile({ type: "video/mp4", size: 50 * 1024 * 1024 }).kind, "video");
  for (const file of [{ type: "image/svg+xml", size: 100 }, { type: "image/png", size: 0 }, { type: "image/png", size: 10 * 1024 * 1024 + 1 }, { type: "video/webm", size: 50 * 1024 * 1024 + 1 }]) assert.throws(() => validateMediaFile(file));
  assert.ok(validMediaPath(artwork.storagePath));
  assert.equal(validMediaPath(`${folder}/../original.png`), false);
});

test("private file URLs are short-lived and do not replace persisted paths", async () => {
  let expires = 0;
  const client = { storage: { from: () => ({ createSignedUrls: async (paths: string[], seconds: number) => {
    expires = seconds; return { data: paths.map(path => ({ path, signedUrl: `https://example.test/${path}?token=temporary` })), error: null };
  } }) } } as unknown as SupabaseClient;
  const [resolved] = await resolveMedia(client, [artwork]);
  assert.equal(expires, 300);
  assert.equal(artwork.originalSrc, mediaPlaceholder);
  assert.equal(resolved.storagePath, artwork.storagePath);
  assert.match(resolved.originalSrc, /token=temporary/);
  const denied = { storage: { from: () => ({ createSignedUrls: async () => ({ data: [{ path: artwork.storagePath, signedUrl: "" }], error: null }) }) } } as unknown as SupabaseClient;
  const [missing] = await resolveMedia(denied, [artwork]);
  assert.equal(missing.mediaUnavailable, true);
  assert.equal(missing.previewSrc, mediaPlaceholder);
});

test("delete detaches slot before cleaning files, cleanup failure reports saved state", async () => {
  const calls: string[] = [];
  const client = {
    rpc: async (_name: string, args: Record<string, unknown>) => { calls.push("save"); assert.equal(args.p_artwork, null); return { data: { artworks: [], removedPaths: [artwork.storagePath] }, error: null }; },
    storage: { from: () => ({ remove: async () => { calls.push("remove"); return { error: new Error("offline") }; } }) },
  } as unknown as SupabaseClient;
  const result = await commitArtwork(client, "gallery", "left_01", null);
  assert.deepEqual(calls, ["save", "remove"]);
  assert.deepEqual(result.artworks, []);
  assert.equal(result.cleanupFailed, true);
});

test("rejected publication never removes previously published media", async () => {
  let removed = false;
  const client = { rpc: async () => ({ data: null, error: new Error("denied") }), storage: { from: () => ({ remove: async () => { removed = true; } }) } } as unknown as SupabaseClient;
  await assert.rejects(commitArtwork(client, "gallery", "left_01", artwork));
  assert.equal(removed, false);
});

test("missing Storage files remain repairable while denied content still blocks entry", async () => {
  const summary = parseDirectory([{ id: "gallery", owner_id: "owner", owner_name: "Owner", name: "Gallery", floor: 1, slot: 1, number: "101", guest_policy: "all" }])[0];
  let denied = false;
  const client = {
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { artworks: [artwork] }, error: denied ? new Error("access_denied") : null }) }) }) }),
    storage: { from: () => ({ createSignedUrls: async () => ({ data: null, error: new Error("file_missing") }) }) },
  } as unknown as SupabaseClient;
  const loaded = await loadGallery(client, summary);
  assert.equal(loaded.artworks[0].mediaUnavailable, true);
  assert.equal(loaded.artworks[0].previewSrc, mediaPlaceholder);
  denied = true;
  await assert.rejects(loadGallery(client, summary), /access_denied/);
});
