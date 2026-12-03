import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const owner = "10000000-0000-4000-8000-000000000001";
const member = "10000000-0000-4000-8000-000000000002";
const guest = "10000000-0000-4000-8000-000000000003";
const appearance = { wall: "sage", floor: "light-wood", frame: "wood", furniture: "natural", lighting: "warm",
  sculptures: { plinth: "ring", "bird-plinth": "bird", "vase-plinth": "vase" } };
const placeholder = "/assets/artworks/media-placeholder.svg";
type Saved = { artworks: Record<string, unknown>[]; removedPaths: string[] };

test("media migration enforces Storage and publication access in PostgreSQL", async t => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    // Auth identity and Storage metadata are fixtures; RLS, triggers and RPCs execute in real PostgreSQL.
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key,is_anonymous boolean not null default false);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated;
      create schema storage;
      create table storage.buckets(id text primary key,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated;
      grant select,insert,update,delete on storage.objects to anon,authenticated;
      -- Simulate a broad policy left by another feature: museum fences must still apply.
      create policy existing_broad on storage.objects for all to anon,authenticated using(true) with check(true);
      insert into storage.buckets(id,public) values ('museum-media',true),('other',false);
    `);
    await db.query("insert into auth.users(id,is_anonymous) values($1,false),($2,false),($3,true)", [owner, member, guest]);
    await db.exec(await readFile(new URL("../supabase/migrations/202612030001_museum_accounts.sql", import.meta.url), "utf8"));
    await db.exec(await readFile(new URL("../supabase/migrations/202612030002_museum_media.sql", import.meta.url), "utf8"));
    async function as<T>(id: string | null, run: () => Promise<T>, role = "authenticated") {
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id ?? ""]);
      await db.exec(`set role ${role}`);
      try { return await run(); } finally { await db.exec("reset role"); }
    }
    const create = (id: string) => as(id, async () => (await db.query<{ id: string }>("select public.create_gallery('Gallery','Owner',$1::jsonb,'[]'::jsonb) as id", [JSON.stringify(appearance)])).rows[0].id);
    const gallery = await create(owner), otherGallery = await create(member);
    let sequence = 0;
    function media(slot = "left_01", kind = "image", extension = "jpg", userId = owner, galleryId = gallery) {
      const directory = `${userId}/${galleryId}/20000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
      return { id: `media-${sequence}`, slotId: slot, title: "Uploaded", artist: "Owner", year: "2026", description: "", medium: kind,
        originalSrc: placeholder, previewSrc: placeholder, width: 800, height: 600, kind,
        storagePath: `${directory}/original.${extension}`, previewPath: `${directory}/preview.jpg` };
    }
    async function upload(art: ReturnType<typeof media>, id = owner, mime = "image/jpeg", size = 1024) {
      return as(id, async () => {
        await db.query("insert into storage.objects(bucket_id,name,metadata) values('museum-media',$1,$2::jsonb)", [art.storagePath, JSON.stringify({ mimetype: mime, size })]);
        await db.query("insert into storage.objects(bucket_id,name,metadata) values('museum-media',$1,$2::jsonb)", [art.previewPath, JSON.stringify({ mimetype: "image/jpeg", size: 512 })]);
      });
    }
    const save = (art: ReturnType<typeof media> | null, slot = art?.slotId ?? "left_01", id = owner, galleryId = gallery) => as(id, async () =>
      (await db.query<{ result: Saved }>("select public.save_gallery_artwork($1,$2,$3::jsonb) as result", [galleryId, slot, art ? JSON.stringify(art) : null])).rows[0].result);
    const visible = (id: string | null, path: string, role = "authenticated") => as(id, () => db.query("select name from storage.objects where bucket_id='museum-media' and name=$1", [path]), role);
    const remove = (id: string, path: string) => as(id, () => db.query("delete from storage.objects where bucket_id='museum-media' and name=$1 returning name", [path]));
    const image = media();

    await t.test("bucket stays private and only an owner can upload to the owned path", async () => {
      const bucket = (await db.query<{ public: boolean; file_size_limit: number; allowed_mime_types: string[] }>("select * from storage.buckets where id='museum-media'")).rows[0];
      assert.equal(bucket.public, false); assert.equal(Number(bucket.file_size_limit), 52428800);
      assert.deepEqual(bucket.allowed_mime_types, ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]);
      await assert.rejects(upload(image, guest), /row-level security/);
      await assert.rejects(upload(image, member), /row-level security/);
      await assert.rejects(upload(media("left_01", "image", "jpg", owner, otherGallery)), /row-level security/);
      await upload(image);
      assert.equal((await visible(owner, image.storagePath)).rows.length, 1);
      assert.equal((await visible(member, image.storagePath)).rows.length, 0);
      assert.equal((await visible(guest, image.storagePath)).rows.length, 0);
      assert.equal((await visible(null, image.storagePath, "anon")).rows.length, 0);
      await assert.rejects(as(owner, () => db.query("insert into storage.objects(bucket_id,name) values('museum-media',$1)", [`${owner}/${gallery}/../../secret`])), /row-level security/);
    });

    await t.test("publication is owner-only and cannot reference other galleries or missing files", async () => {
      await assert.rejects(save(image, image.slotId, member), /owner_required/);
      await assert.rejects(save(media()), /media_not_uploaded/);
      const other = media("left_01", "image", "jpg", member, otherGallery);
      await upload(other, member);
      await assert.rejects(save(other), /invalid_media_path/);
      await assert.rejects(as(owner, () => db.query("select public.update_gallery($1,null,null,null,null,$2::jsonb)", [gallery, JSON.stringify([other])])), /invalid_media_path/);
      const result = await save(image);
      assert.equal(result.artworks.length, 1); assert.deepEqual(result.removedPaths, []);
      assert.equal((await visible(member, image.storagePath)).rows.length, 1);
      assert.equal((await visible(guest, image.storagePath)).rows.length, 1);
      assert.equal((await visible(null, image.storagePath, "anon")).rows.length, 0);
    });

    await t.test("file reads follow guest password admission, expiry and revocation", async () => {
      await as(owner, () => db.query("select public.set_gallery_access($1,'password','media-pass-123')", [gallery]));
      assert.equal((await visible(guest, image.previewPath)).rows.length, 0);
      assert.equal((await visible(member, image.storagePath)).rows.length, 1);
      await as(guest, () => db.query("select public.enter_gallery($1,'media-pass-123')", [gallery]));
      assert.equal((await visible(guest, image.storagePath)).rows.length, 1);
      await db.query("update museum_private.guest_grants set expires_at=now()-interval '1 second' where visitor_id=$1", [guest]);
      assert.equal((await visible(guest, image.storagePath)).rows.length, 0);
      await as(guest, () => db.query("select public.enter_gallery($1,'media-pass-123')", [gallery]));
      await as(owner, () => db.query("select public.set_gallery_access($1,'members')", [gallery]));
      assert.equal((await visible(guest, image.storagePath)).rows.length, 0);
    });

    await t.test("stored MIME, per-type size and preview metadata are validated before publication", async () => {
      for (const [kind, extension, mime, size] of [
        ["image", "jpg", "image/jpeg", 10485761], ["video", "mp4", "video/mp4", 52428801],
        ["image", "jpg", "video/mp4", 1024], ["video", "mp4", "image/jpeg", 1024], ["image", "png", "image/jpeg", 1024],
      ] as const) {
        const art = media("left_02", kind, extension); await upload(art, owner, mime, size);
        await assert.rejects(save(art), /invalid_media_type_or_size/);
      }
      const art = media("left_02"); await upload(art);
      await db.query("update storage.objects set metadata=$1::jsonb where name=$2", [JSON.stringify({ mimetype: "video/mp4", size: 500 }), art.previewPath]);
      await assert.rejects(save(art), /invalid_preview/);
      await assert.rejects(save({ ...image, previewPath: image.storagePath }), /invalid_media_path/);
      await assert.rejects(save({ ...image, originalSrc: "https://example.com/expired-signed-url" }), /invalid_media_path/);
      await assert.rejects(save({ ...image, kind: "audio" }), /invalid_media_path/);
    });

    await t.test("slot updates preserve other edits and replaced objects can be removed only after detach", async () => {
      const video = media("right_01", "video", "webm"); await upload(video, owner, "video/webm", 52428800);
      const saved = await save(video); assert.equal(saved.artworks.length, 2);
      assert.equal((await remove(owner, image.storagePath)).rows.length, 0);
      assert.equal((await remove(member, image.storagePath)).rows.length, 0);
      const change = await as(owner, () => db.query("update storage.objects set metadata='{}'::jsonb where name=$1 returning name", [image.storagePath]));
      assert.equal(change.rows.length, 0);
      const replacement = media(); await upload(replacement);
      const replaced = await save(replacement);
      assert.equal(replaced.artworks.length, 2);
      assert.ok(replaced.artworks.some(art => art.storagePath === video.storagePath));
      assert.deepEqual(new Set(replaced.removedPaths), new Set([image.storagePath, image.previewPath]));
      assert.equal((await visible(member, image.storagePath)).rows.length, 0);
      assert.equal((await remove(owner, image.storagePath)).rows.length, 1);
      const deleted = await save(null);
      assert.equal(deleted.artworks.length, 1);
      assert.deepEqual(new Set(deleted.removedPaths), new Set([replacement.storagePath, replacement.previewPath]));
      assert.equal((await remove(owner, replacement.previewPath)).rows.length, 1);
    });

    await t.test("an existing unrelated bucket policy is unaffected by museum fences", async () => {
      await as(null, () => db.query("insert into storage.objects(bucket_id,name,metadata) values('other','unrelated','{}')"), "anon");
      const rows = await as(null, () => db.query("select name from storage.objects where bucket_id='other'"), "anon");
      assert.equal(rows.rows.length, 1);
    });
  } finally { await db.close(); }
});
