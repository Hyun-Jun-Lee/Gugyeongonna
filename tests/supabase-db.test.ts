import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const owner = "10000000-0000-4000-8000-000000000001";
const member = "10000000-0000-4000-8000-000000000002";
const guest = "10000000-0000-4000-8000-000000000003";
const otherGuest = "10000000-0000-4000-8000-000000000004";
const appearance = { wall: "sage", floor: "light-wood", frame: "wood", furniture: "natural", lighting: "warm",
  sculptures: { plinth: "ring", "bird-plinth": "bird", "vase-plinth": "vase" } };
const artworks = [{ id: "01", slotId: "left_01", title: "Sample", artist: "Museum", year: "2026", description: "A sample", medium: "Digital",
  originalSrc: "/assets/artworks/01.svg", previewSrc: "/assets/artworks/01-preview.svg", width: 1600, height: 1000 }];

test("Supabase migration enforces ownership, allocation, guest gates and protected content in PostgreSQL", async t => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    // Only the Supabase Auth environment is simulated. The migration, RLS, grants and bcrypt are real Postgres.
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key,is_anonymous boolean not null default false);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated;
    `);
    await db.query("insert into auth.users(id,is_anonymous) values ($1,false),($2,false),($3,true),($4,true)", [owner,member,guest,otherGuest]);
    await db.exec(await readFile(new URL("../supabase/migrations/202612030001_museum_accounts.sql", import.meta.url), "utf8"));
    async function as<T>(id: string | null, run: () => Promise<T>, role = "authenticated") {
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id ?? ""]);
      await db.exec(`set role ${role}`);
      try { return await run(); } finally { await db.exec("reset role"); }
    }
    async function create(id: string, name = "My gallery") {
      return as(id, async () => (await db.query<{id:string}>("select public.create_gallery($1,$2,$3::jsonb,$4::jsonb) as id", [name,"Owner",JSON.stringify(appearance),JSON.stringify(artworks)])).rows[0].id);
    }
    async function enter(id: string, gallery: string, password: string | null = null) {
      return as(id, async () => (await db.query<{result:{allowed:boolean;reason?:string}}>("select public.enter_gallery($1,$2) as result",[gallery,password])).rows[0].result);
    }
    async function content(id: string | null, gallery: string, role = "authenticated") {
      return as(id, () => db.query<{title:string;description:string;appearance:typeof appearance;artworks:typeof artworks}>("select * from public.gallery_contents where gallery_id=$1",[gallery]),role);
    }
    const gallery = await create(owner);

    await t.test("one permanent owner gets one stable room; anonymous users cannot create", async () => {
      assert.equal(await create(owner,"Ignored on retry"),gallery);
      await assert.rejects(create(guest),/login_required/);
      await assert.rejects(as(null,()=>db.query("select public.create_gallery($1,$2,$3::jsonb,$4::jsonb)",["X","X",JSON.stringify(appearance),"[]"]),"anon"),/permission denied/);
      const directory = await as(null,()=>db.query<{number:string}>("select number from public.galleries"),"anon");
      assert.deepEqual(directory.rows,[{number:"101"}]);
    });

    await t.test("allocation uses three slots per floor and reuses a vacant slot without renumbering", async () => {
      const memberGallery = await create(member);
      const ids = ["10000000-0000-4000-8000-000000000005","10000000-0000-4000-8000-000000000006","10000000-0000-4000-8000-000000000007"];
      for (const id of ids) await db.query("insert into auth.users(id) values($1)",[id]);
      const third = await create(ids[0]);
      const fourth = await create(ids[1]);
      assert.deepEqual((await db.query<{number:string}>("select number from public.galleries order by floor,slot")).rows.map(r=>r.number),["101","102","103","201"]);
      await db.query("delete from auth.users where id=$1",[member]);
      const replacement = await create(ids[2]);
      assert.equal((await db.query<{number:string}>("select number from public.galleries where id=$1",[replacement])).rows[0].number,"102");
      assert.equal((await db.query<{number:string}>("select number from public.galleries where id=$1",[fourth])).rows[0].number,"201");
      assert.notEqual(third,memberGallery);
      await db.query("insert into auth.users(id) values($1)",[member]);
    });

    await t.test("public directory never exposes protected content or credential tables", async () => {
      await assert.rejects(content(null,gallery,"anon"),/permission denied/);
      await assert.rejects(as(owner,()=>db.query("select * from museum_private.gallery_access")),/permission denied/);
      await assert.rejects(as(guest,()=>db.query("select * from museum_private.guest_grants")),/permission denied/);
      await assert.rejects(as(owner,()=>db.query("update public.galleries set owner_id=$1 where id=$2",[member,gallery])),/permission denied/);
      await assert.rejects(as(owner,()=>db.query("delete from public.gallery_contents where gallery_id=$1",[gallery])),/permission denied/);
      assert.equal((await content(guest,gallery)).rows.length,1);
    });

    await t.test("only owner can save shared content and guest policy", async () => {
      const args=[gallery,"Saved gallery","Saved title","Shared description",JSON.stringify(appearance),JSON.stringify(artworks)];
      await assert.rejects(as(member,()=>db.query("select public.update_gallery($1,$2,$3,$4,$5::jsonb,$6::jsonb)",args)),/owner_required/);
      await as(owner,()=>db.query("select public.update_gallery($1,$2,$3,$4,$5::jsonb,$6::jsonb)",args));
      assert.equal((await content(member,gallery)).rows[0].title,"Saved title");
      await assert.rejects(as(guest,()=>db.query("select public.set_gallery_access($1,'all')",[gallery])),/owner_required/);
      const invalid={...appearance,wall:null};
      await assert.rejects(as(owner,()=>db.query("select public.update_gallery($1,$2,$3,$4,$5::jsonb,$6::jsonb)",[...args.slice(0,4),JSON.stringify(invalid),JSON.stringify(artworks)])),/invalid_appearance/);
      const unsafe=[{...artworks[0],originalSrc:"javascript:alert(1)"}];
      await assert.rejects(as(owner,()=>db.query("select public.update_gallery($1,$2,$3,$4,$5::jsonb,$6::jsonb)",[...args.slice(0,5),JSON.stringify(unsafe)])),/invalid_artwork_url/);
      assert.equal((await content(member,gallery)).rows[0].title,"Saved title");
    });

    await t.test("partial renaming preserves the latest saved appearance and other omitted content", async () => {
      const nextAppearance={...appearance,wall:"charcoal"};
      await as(owner,()=>db.query("select public.update_gallery($1,null,null,null,$2::jsonb,null)",[gallery,JSON.stringify(nextAppearance)]));
      await as(owner,()=>db.query("select public.update_gallery($1,$2,null,null,null,null)",[gallery,"Renamed gallery"]));
      const saved=(await content(member,gallery)).rows[0];
      assert.deepEqual(saved.appearance,nextAppearance);
      assert.deepEqual(saved.artworks,artworks);
      assert.equal(saved.title,"Saved title");
      assert.equal(saved.description,"Shared description");
      assert.equal((await as(member,()=>db.query<{name:string}>("select name from public.galleries where id=$1",[gallery]))).rows[0].name,"Renamed gallery");
      await assert.rejects(as(member,()=>db.query("select public.update_gallery($1,$2,null,null,null,null)",[gallery,"Not mine"])),/owner_required/);
    });

    await t.test("members-only rejects guest sessions but admits owner and registered members", async () => {
      await as(owner,()=>db.query("select public.set_gallery_access($1,'members')",[gallery]));
      assert.deepEqual(await enter(guest,gallery),{allowed:false,reason:"login_required"});
      assert.equal((await content(guest,gallery)).rows.length,0);
      assert.equal((await content(owner,gallery)).rows.length,1);
      assert.equal((await content(member,gallery)).rows.length,1);
    });

    await t.test("password is hashed, password checks grant only the requesting session and rate-limit failures", async () => {
      await assert.rejects(as(owner,()=>db.query("select public.set_gallery_access($1,'password','short')",[gallery])),/invalid_password/);
      await as(owner,()=>db.query("select public.set_gallery_access($1,'password','safe-pass-123')",[gallery]));
      const hash=(await db.query<{password_hash:string}>("select password_hash from museum_private.gallery_access where gallery_id=$1",[gallery])).rows[0].password_hash;
      assert.notEqual(hash,"safe-pass-123");assert.match(hash,/^\$2/);
      assert.deepEqual(await enter(guest,gallery),{allowed:false,reason:"password_required"});
      assert.equal((await content(guest,gallery)).rows.length,0);
      for(let i=0;i<5;i++) assert.deepEqual(await enter(guest,gallery,"wrong-pass"),{allowed:false,reason:"incorrect_password"});
      assert.deepEqual(await enter(guest,gallery,"safe-pass-123"),{allowed:false,reason:"rate_limited"});
      await db.query("update museum_private.entry_attempts set window_started_at=now()-interval '16 minutes' where visitor_id=$1",[guest]);
      assert.deepEqual(await enter(guest,gallery,"safe-pass-123"),{allowed:true});
      assert.equal((await content(guest,gallery)).rows.length,1);
      assert.equal((await content(otherGuest,gallery)).rows.length,0);
      assert.equal((await content(member,gallery)).rows.length,1);
    });

    await t.test("expired grants and policy/password changes revoke access at the database boundary", async () => {
      await db.query("update museum_private.guest_grants set expires_at=now()-interval '1 second' where visitor_id=$1",[guest]);
      assert.equal((await content(guest,gallery)).rows.length,0);
      assert.deepEqual(await enter(guest,gallery,"safe-pass-123"),{allowed:true});
      await as(owner,()=>db.query("select public.set_gallery_access($1,'password','replacement-pass')",[gallery]));
      assert.equal((await content(guest,gallery)).rows.length,0);
      assert.deepEqual(await enter(guest,gallery,"safe-pass-123"),{allowed:false,reason:"incorrect_password"});
      assert.deepEqual(await enter(guest,gallery,"replacement-pass"),{allowed:true});
      await as(owner,()=>db.query("select public.set_gallery_access($1,'members')",[gallery]));
      assert.equal((await content(guest,gallery)).rows.length,0);
      await as(owner,()=>db.query("select public.set_gallery_access($1,'all')",[gallery]));
      assert.equal((await content(otherGuest,gallery)).rows.length,1);
    });
  } finally { await db.close(); }
});
