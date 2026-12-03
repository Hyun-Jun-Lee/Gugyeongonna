-- Run once in the Supabase SQL editor (as the project database owner).
-- This migration does not create Auth users, enable anonymous sign-ins, or publish media.
begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
do $$ begin
  if (select n.nspname from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname='pgcrypto') <> 'extensions' then
    raise exception 'pgcrypto must be installed in the extensions schema before applying this migration';
  end if;
end $$;

create schema if not exists museum_private;
revoke all on schema museum_private from public, anon, authenticated;

-- The directory is public. Protected content and credential material are separate.
create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  owner_name text not null check (char_length(owner_name) between 1 and 12),
  name text not null check (char_length(name) between 1 and 16),
  floor integer not null check (floor between 1 and 9999),
  slot integer not null check (slot between 1 and 3),
  number text generated always as ((floor * 100 + slot)::text) stored,
  guest_policy text not null default 'all' check (guest_policy in ('all','members','password')),
  unique(floor,slot)
);
create table public.gallery_contents (
  gallery_id uuid primary key references public.galleries(id) on delete cascade,
  title text not null,
  description text not null,
  appearance jsonb not null,
  artworks jsonb not null,
  updated_at timestamptz not null default now()
);
create table museum_private.gallery_access (
  gallery_id uuid primary key references public.galleries(id) on delete cascade,
  password_hash text,
  version bigint not null default 1
);
create table museum_private.guest_grants (
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  visitor_id uuid not null references auth.users(id) on delete cascade,
  version bigint not null,
  expires_at timestamptz not null,
  primary key(gallery_id,visitor_id)
);
create table museum_private.entry_attempts (
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  visitor_id uuid not null references auth.users(id) on delete cascade,
  failures integer not null default 0,
  window_started_at timestamptz not null default now(),
  primary key(gallery_id,visitor_id)
);
alter table public.galleries enable row level security;
alter table public.gallery_contents enable row level security;
alter table museum_private.gallery_access enable row level security;
alter table museum_private.guest_grants enable row level security;
alter table museum_private.entry_attempts enable row level security;
revoke all on public.galleries, public.gallery_contents from public, anon, authenticated;
revoke all on all tables in schema museum_private from public, anon, authenticated;
grant select on public.galleries to anon, authenticated;
grant select on public.gallery_contents to authenticated;
create policy gallery_directory on public.galleries for select to anon, authenticated using (true);

-- Read the authoritative Auth user record, not client-supplied metadata.
create function museum_private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from auth.users u where u.id=auth.uid() and not coalesce(u.is_anonymous,false));
$$;
create function museum_private.valid_text(value text, max_length integer) returns boolean
language sql immutable set search_path = '' as $$
  select value is not null and char_length(btrim(value)) between 1 and max_length
    and value !~ '[[:cntrl:]]';
$$;
create function museum_private.validate_content(p_appearance jsonb, p_artworks jsonb) returns void
language plpgsql set search_path = '' as $$
declare item jsonb; key text; slots text[] := '{}'; ids text[] := '{}';
begin
  if p_appearance is null or jsonb_typeof(p_appearance) <> 'object'
    or octet_length(p_appearance::text)>4096
    or not (p_appearance ?& array['wall','floor','frame','furniture','lighting','sculptures'])
    or p_appearance->>'wall' not in ('sage','ivory','charcoal')
    or p_appearance->>'floor' not in ('light-wood','dark-wood','stone')
    or p_appearance->>'frame' not in ('wood','dark','brass')
    or p_appearance->>'furniture' not in ('natural','light','dark')
    or p_appearance->>'lighting' not in ('warm','neutral','soft')
    or jsonb_typeof(p_appearance->'sculptures') <> 'object' then
    raise exception 'invalid_appearance' using errcode='22023';
  end if;
  foreach key in array array['wall','floor','frame','furniture','lighting'] loop
    if jsonb_typeof(p_appearance->key) <> 'string' then raise exception 'invalid_appearance' using errcode='22023'; end if;
  end loop;
  foreach key in array array['plinth','bird-plinth','vase-plinth'] loop
    if not coalesce(p_appearance->'sculptures'->>key in ('ring','bird','vase'),false) then
      raise exception 'invalid_appearance' using errcode='22023';
    end if;
  end loop;
  if p_artworks is null or jsonb_typeof(p_artworks)<>'array' then raise exception 'invalid_artworks' using errcode='22023'; end if;
  if jsonb_array_length(p_artworks)>10 or octet_length(p_artworks::text)>100000 then raise exception 'invalid_artworks' using errcode='22023'; end if;
  for item in select value from jsonb_array_elements(p_artworks) loop
    if jsonb_typeof(item)<>'object'
      or not museum_private.valid_text(item->>'id',80)
      or not museum_private.valid_text(item->>'title',120)
      or not coalesce(item->>'slotId' = any(array['left_01','left_02','left_03','left_04','left_05','right_01','right_02','right_03','right_04','right_05']),false)
      or item->>'slotId'=any(slots) or item->>'id'=any(ids) then raise exception 'invalid_artworks' using errcode='22023'; end if;
    foreach key in array array['artist','year','description','medium','originalSrc','previewSrc'] loop
      if not coalesce(jsonb_typeof(item->key)='string',false) or char_length(item->>key)>4000 then raise exception 'invalid_artworks' using errcode='22023'; end if;
    end loop;
    foreach key in array array['originalSrc','previewSrc'] loop
      -- No javascript:, data:, protocol-relative or credential-bearing URLs.
      if not (item->>key ~ '^/assets/artworks/[A-Za-z0-9._/-]+$' or item->>key ~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?/[[:graph:]]*$') then
        raise exception 'invalid_artwork_url' using errcode='22023';
      end if;
    end loop;
    foreach key in array array['width','height'] loop
      if not coalesce(jsonb_typeof(item->key)='number',false) then raise exception 'invalid_artworks' using errcode='22023'; end if;
      if (item->>key)::numeric<=0 or (item->>key)::numeric>100000 then raise exception 'invalid_artworks' using errcode='22023'; end if;
    end loop;
    slots:=array_append(slots,item->>'slotId'); ids:=array_append(ids,item->>'id');
  end loop;
end;
$$;

create function public.can_access_gallery(p_gallery_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.galleries g join museum_private.gallery_access a on a.gallery_id=g.id
    where g.id=p_gallery_id and (
      g.owner_id=auth.uid() or museum_private.is_member() or g.guest_policy='all'
      or (g.guest_policy='password' and exists (
        select 1 from museum_private.guest_grants s where s.gallery_id=g.id and s.visitor_id=auth.uid()
          and s.version=a.version and s.expires_at>now()
      ))
    )
  );
$$;
create policy gallery_content_read on public.gallery_contents for select to authenticated
  using (public.can_access_gallery(gallery_id));

create function public.create_gallery(p_name text,p_owner_name text,p_appearance jsonb,p_artworks jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid; ordinal integer;
begin
  if not museum_private.is_member() then raise exception 'login_required' using errcode='42501'; end if;
  -- Same lock serializes all room allocations, including retrying the same owner's request.
  perform pg_catalog.pg_advisory_xact_lock(824921);
  select id into result from public.galleries where owner_id=auth.uid();
  if result is not null then return result; end if;
  if not museum_private.valid_text(p_name,16) or not museum_private.valid_text(p_owner_name,12) then raise exception 'invalid_name' using errcode='22023'; end if;
  perform museum_private.validate_content(p_appearance,p_artworks);
  select n into ordinal from generate_series(1,(select coalesce(max((floor-1)*3+slot),0)+1 from public.galleries)) n
    where not exists (select 1 from public.galleries g where (g.floor-1)*3+g.slot=n) order by n limit 1;
  insert into public.galleries(owner_id,owner_name,name,floor,slot)
    values(auth.uid(),btrim(p_owner_name),btrim(p_name),(ordinal-1)/3+1,(ordinal-1)%3+1) returning id into result;
  insert into public.gallery_contents(gallery_id,title,description,appearance,artworks)
    values(result,btrim(p_name),'나의 작은 전시관에 오신 것을 환영합니다.',p_appearance,p_artworks);
  insert into museum_private.gallery_access(gallery_id) values(result);
  return result;
end;
$$;

create function public.update_gallery(p_gallery_id uuid,p_name text,p_title text,p_description text,p_appearance jsonb,p_artworks jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare current_name text; current_content public.gallery_contents;
begin
  select name into current_name from public.galleries where id=p_gallery_id and owner_id=auth.uid() for update;
  if not found or not museum_private.is_member() then raise exception 'owner_required' using errcode='42501'; end if;
  select * into strict current_content from public.gallery_contents where gallery_id=p_gallery_id for update;
  -- Read omitted fields after locking so a rename cannot overwrite another saved edit.
  p_name:=coalesce(p_name,current_name);
  p_title:=coalesce(p_title,current_content.title);
  p_description:=coalesce(p_description,current_content.description);
  p_appearance:=coalesce(p_appearance,current_content.appearance);
  p_artworks:=coalesce(p_artworks,current_content.artworks);
  if not museum_private.valid_text(p_name,16) or not museum_private.valid_text(p_title,120)
    or p_description is null or char_length(p_description)>2000 then raise exception 'invalid_content' using errcode='22023'; end if;
  perform museum_private.validate_content(p_appearance,p_artworks);
  update public.galleries set name=btrim(p_name) where id=p_gallery_id;
  update public.gallery_contents set title=btrim(p_title),description=p_description,appearance=p_appearance,artworks=p_artworks,updated_at=now() where gallery_id=p_gallery_id;
end;
$$;

create function public.set_gallery_access(p_gallery_id uuid,p_policy text,p_password text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare current_hash text; next_hash text;
begin
  perform 1 from public.galleries where id=p_gallery_id and owner_id=auth.uid() for update;
  if not found or not museum_private.is_member() then raise exception 'owner_required' using errcode='42501'; end if;
  if p_policy is null or p_policy not in ('all','members','password') then raise exception 'invalid_policy' using errcode='22023'; end if;
  select password_hash into current_hash from museum_private.gallery_access where gallery_id=p_gallery_id;
  if p_policy='password' then
    if p_password is null then
      if current_hash is null then raise exception 'password_required' using errcode='22023'; end if;
      next_hash:=current_hash;
    else
      -- bcrypt truncates past 72 bytes: reject rather than silently accepting equivalent passwords.
      if char_length(p_password)<8 or octet_length(p_password)>72 then raise exception 'invalid_password' using errcode='22023'; end if;
      next_hash:=extensions.crypt(p_password,extensions.gen_salt('bf',10));
    end if;
  end if;
  update public.galleries set guest_policy=p_policy where id=p_gallery_id;
  update museum_private.gallery_access set password_hash=next_hash,version=version+1 where gallery_id=p_gallery_id;
  delete from museum_private.guest_grants where gallery_id=p_gallery_id;
  delete from museum_private.entry_attempts where gallery_id=p_gallery_id;
end;
$$;

create function public.enter_gallery(p_gallery_id uuid,p_password text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare policy text; access_row museum_private.gallery_access; attempts museum_private.entry_attempts;
begin
  if auth.uid() is null then return jsonb_build_object('allowed',false,'reason','login_required'); end if;
  -- Serializes against policy changes so a password checked against the old version cannot grant new access.
  select guest_policy into policy from public.galleries where id=p_gallery_id for share;
  if not found then return jsonb_build_object('allowed',false,'reason','not_found'); end if;
  if public.can_access_gallery(p_gallery_id) then return jsonb_build_object('allowed',true); end if;
  if policy='members' then return jsonb_build_object('allowed',false,'reason','login_required'); end if;
  if p_password is null or p_password='' then return jsonb_build_object('allowed',false,'reason','password_required'); end if;
  select * into access_row from museum_private.gallery_access where gallery_id=p_gallery_id;
  insert into museum_private.entry_attempts(gallery_id,visitor_id) values(p_gallery_id,auth.uid()) on conflict do nothing;
  select * into attempts from museum_private.entry_attempts where gallery_id=p_gallery_id and visitor_id=auth.uid() for update;
  if attempts.window_started_at<=now()-interval '15 minutes' then
    update museum_private.entry_attempts set failures=0,window_started_at=now() where gallery_id=p_gallery_id and visitor_id=auth.uid();
    attempts.failures:=0;
  end if;
  if attempts.failures>=5 then return jsonb_build_object('allowed',false,'reason','rate_limited'); end if;
  if octet_length(p_password)>72 or extensions.crypt(p_password,access_row.password_hash) is distinct from access_row.password_hash then
    update museum_private.entry_attempts set failures=failures+1 where gallery_id=p_gallery_id and visitor_id=auth.uid();
    -- Return an error value; raising would roll back this rate-limit counter.
    return jsonb_build_object('allowed',false,'reason','incorrect_password');
  end if;
  insert into museum_private.guest_grants(gallery_id,visitor_id,version,expires_at)
    values(p_gallery_id,auth.uid(),access_row.version,now()+interval '1 hour')
    on conflict(gallery_id,visitor_id) do update set version=excluded.version,expires_at=excluded.expires_at;
  delete from museum_private.entry_attempts where gallery_id=p_gallery_id and visitor_id=auth.uid();
  return jsonb_build_object('allowed',true);
end;
$$;

revoke all on all functions in schema museum_private from public,anon,authenticated;
revoke all on function public.can_access_gallery(uuid), public.create_gallery(text,text,jsonb,jsonb),
  public.update_gallery(uuid,text,text,text,jsonb,jsonb), public.set_gallery_access(uuid,text,text),
  public.enter_gallery(uuid,text) from public,anon,authenticated;
grant execute on function public.can_access_gallery(uuid), public.create_gallery(text,text,jsonb,jsonb),
  public.update_gallery(uuid,text,text,text,jsonb,jsonb), public.set_gallery_access(uuid,text,text),
  public.enter_gallery(uuid,text) to authenticated;

notify pgrst,'reload schema';
commit;
