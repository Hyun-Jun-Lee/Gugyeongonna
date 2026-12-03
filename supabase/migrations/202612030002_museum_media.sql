-- Apply once after 202612030001_museum_accounts.sql. No files are deleted by this migration.
begin;

do $$ begin
  if not exists (select 1 from storage.buckets where id='museum-media') then
    raise exception 'Create the private museum-media bucket before applying this migration';
  end if;
end $$;
update storage.buckets set public=false,file_size_limit=52428800,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','video/mp4','video/webm']
  where id='museum-media';

create function public.owns_museum_media(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select museum_private.is_member() and p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}/(original\.(jpg|jpeg|png|webp|mp4|webm)|preview\.jpg)$'
    and exists(select 1 from public.galleries g where g.id::text=split_part(p_path,'/',2)
      and g.owner_id=auth.uid() and g.owner_id::text=split_part(p_path,'/',1));
$$;

create function public.is_published_museum_media(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.gallery_contents c, jsonb_array_elements(c.artworks) item
    where c.gallery_id::text=split_part(p_path,'/',2)
      and (item->>'storagePath'=p_path or item->>'previewPath'=p_path));
$$;

create function public.can_read_museum_media(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.owns_museum_media(p_path) or exists(select 1 from public.galleries g
    where g.id::text=split_part(p_path,'/',2) and public.can_access_gallery(g.id)
      and public.is_published_museum_media(p_path));
$$;

revoke all on function public.owns_museum_media(text),public.is_published_museum_media(text),public.can_read_museum_media(text) from public,anon,authenticated;
grant execute on function public.owns_museum_media(text),public.is_published_museum_media(text),public.can_read_museum_media(text) to authenticated;

create policy museum_media_read on storage.objects for select to authenticated
  using (bucket_id='museum-media' and public.can_read_museum_media(name));
create policy museum_media_insert on storage.objects for insert to authenticated
  with check (bucket_id='museum-media' and public.owns_museum_media(name));
create policy museum_media_delete on storage.objects for delete to authenticated
  using (bucket_id='museum-media' and public.owns_museum_media(name) and not public.is_published_museum_media(name));
-- Restrictive fences also protect this bucket if a pre-existing broad permissive policy exists.
-- Other buckets retain their existing policy behavior. Files are immutable: replace with a new UUID path.
create policy museum_media_read_fence on storage.objects as restrictive for select to authenticated
  using (bucket_id<>'museum-media' or public.can_read_museum_media(name));
create policy museum_media_insert_fence on storage.objects as restrictive for insert to authenticated
  with check (bucket_id<>'museum-media' or public.owns_museum_media(name));
create policy museum_media_delete_fence on storage.objects as restrictive for delete to authenticated
  using (bucket_id<>'museum-media' or (public.owns_museum_media(name) and not public.is_published_museum_media(name)));
create policy museum_media_update_fence on storage.objects as restrictive for update to authenticated
  using (bucket_id<>'museum-media') with check (bucket_id<>'museum-media');
create policy museum_media_unauthenticated_fence on storage.objects as restrictive for all to anon
  using (bucket_id<>'museum-media') with check (bucket_id<>'museum-media');

create function museum_private.validate_gallery_media() returns trigger
language plpgsql security definer set search_path='' as $$
declare item jsonb; path text; preview text; prefix text; object_metadata jsonb; mime text; kind text; size numeric;
begin
  perform museum_private.validate_content(new.appearance,new.artworks);
  select owner_id::text||'/'||id::text||'/' into strict prefix from public.galleries where id=new.gallery_id;
  for item in select value from jsonb_array_elements(new.artworks) loop
    if item ? 'storagePath' or item ? 'previewPath' or item->>'kind'='video' then
      path:=item->>'storagePath'; preview:=item->>'previewPath'; kind:=item->>'kind';
      if not coalesce(kind in ('image','video'),false)
        or not coalesce(path like prefix||'%',false)
        or not coalesce(path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}/original\.(jpg|jpeg|png|webp|mp4|webm)$',false)
        or preview is distinct from substring(path from '^(.*/)[^/]+$')||'preview.jpg'
        or item->>'originalSrc' is distinct from '/assets/artworks/media-placeholder.svg'
        or item->>'previewSrc' is distinct from '/assets/artworks/media-placeholder.svg' then
        raise exception 'invalid_media_path' using errcode='22023';
      end if;
      select metadata into object_metadata from storage.objects where bucket_id='museum-media' and name=path;
      if not found then raise exception 'media_not_uploaded' using errcode='22023'; end if;
      mime:=object_metadata->>'mimetype';
      if not coalesce(object_metadata->>'size' ~ '^[0-9]+$',false) then raise exception 'invalid_media_size' using errcode='22023'; end if;
      size:=(object_metadata->>'size')::numeric;
      if size<=0 or (kind='image' and (size>10485760 or mime not in ('image/jpeg','image/png','image/webp')))
        or (kind='video' and (size>52428800 or mime not in ('video/mp4','video/webm'))) or mime is null
        or not ((mime='image/jpeg' and path ~ '\.(jpg|jpeg)$') or (mime='image/png' and path ~ '\.png$')
          or (mime='image/webp' and path ~ '\.webp$') or (mime='video/mp4' and path ~ '\.mp4$') or (mime='video/webm' and path ~ '\.webm$')) then
        raise exception 'invalid_media_type_or_size' using errcode='22023';
      end if;
      select metadata into object_metadata from storage.objects where bucket_id='museum-media' and name=preview;
      if not found then raise exception 'preview_not_uploaded' using errcode='22023'; end if;
      if object_metadata->>'mimetype' is distinct from 'image/jpeg'
        or not coalesce(object_metadata->>'size' ~ '^[0-9]+$',false) then raise exception 'invalid_preview' using errcode='22023'; end if;
      if (object_metadata->>'size')::numeric not between 1 and 10485760 then raise exception 'invalid_preview' using errcode='22023'; end if;
    elsif item ? 'kind' and item->>'kind' is distinct from 'image' then
      raise exception 'invalid_media_kind' using errcode='22023';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function museum_private.validate_gallery_media() from public,anon,authenticated;
create trigger validate_gallery_media before insert or update of artworks on public.gallery_contents
  for each row execute function museum_private.validate_gallery_media();

create function public.save_gallery_artwork(p_gallery_id uuid,p_slot_id text,p_artwork jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare previous jsonb; next_artworks jsonb; old_artwork jsonb; removed jsonb;
begin
  perform 1 from public.galleries where id=p_gallery_id and owner_id=auth.uid() for update;
  if not found or not museum_private.is_member() then raise exception 'owner_required' using errcode='42501'; end if;
  if not coalesce(p_slot_id ~ '^(left|right)_0[1-5]$',false) then raise exception 'invalid_slot' using errcode='22023'; end if;
  if p_artwork is not null and (jsonb_typeof(p_artwork)<>'object' or p_artwork->>'slotId' is distinct from p_slot_id) then
    raise exception 'invalid_artwork' using errcode='22023';
  end if;
  select artworks into strict previous from public.gallery_contents where gallery_id=p_gallery_id for update;
  select value into old_artwork from jsonb_array_elements(previous) where value->>'slotId'=p_slot_id;
  select coalesce(jsonb_agg(value),'[]'::jsonb) into next_artworks from jsonb_array_elements(previous) where value->>'slotId'<>p_slot_id;
  if p_artwork is not null then next_artworks:=next_artworks||jsonb_build_array(p_artwork); end if;
  update public.gallery_contents set artworks=next_artworks,updated_at=now() where gallery_id=p_gallery_id;
  select coalesce(jsonb_agg(distinct path),'[]'::jsonb) into removed
    from (values(old_artwork->>'storagePath'),(old_artwork->>'previewPath')) paths(path)
    where path is not null and not public.is_published_museum_media(path);
  return jsonb_build_object('artworks',next_artworks,'removedPaths',removed);
end;
$$;
revoke all on function public.save_gallery_artwork(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.save_gallery_artwork(uuid,text,jsonb) to authenticated;

notify pgrst,'reload schema';
commit;
