"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase/browser";
import { loadDirectory, loadGallery, saveGallery, type GallerySummary, type GuestPolicy, type EntryResult } from "@/lib/supabase/museum";
import type { MuseumGallery } from "@/types/museum";
import type { Appearance } from "@/config/museum-appearance";
import { defaultAppearance } from "@/config/museum-appearance";
import { artworks } from "@/data/artworks";
import { commitArtwork, publishArtwork, resolveMedia, type ArtworkMetadata } from "@/lib/supabase/media";
import type { Artwork } from "@/types/artwork";

export function useCloudMuseum() {
  const [client] = useState(getSupabaseClient);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!client);
  const [directory, setDirectory] = useState<GallerySummary[]>([]);
  const [contents, setContents] = useState<Record<string, MuseumGallery>>({});
  const [loading, setLoading] = useState(!!client);
  const [error, setError] = useState("");
  const epoch = useRef(0);
  const request = useRef(0);
  const mounted = useRef(true);
  const identity = useRef("");

  const refresh = useCallback(async () => {
    if (!client) return;
    const token = ++request.current;
    setLoading(true);
    try {
      const rows = await loadDirectory(client);
      if (mounted.current && token === request.current) { setDirectory(rows); setError(""); }
    } catch {
      if (mounted.current && token === request.current) setError("전시관 목록에 연결하지 못했어요. 잠시 후 다시 불러와 주세요.");
    } finally { if (mounted.current && token === request.current) setLoading(false); }
  }, [client]);

  useEffect(() => {
    mounted.current = true;
    if (!client) return () => { mounted.current = false; };
    let cancelled = false;
    let authEventSeen = false;
    function update(next: User | null) {
      if (cancelled) return;
      const key = next ? `${next.id}:${!!next.is_anonymous}` : "";
      if (identity.current !== key) { epoch.current++; identity.current = key; setContents({}); }
      setUser(next); setAuthReady(true);
    }
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => { authEventSeen = true; update(session?.user ?? null); });
    void client.auth.getSession().then(({ data }) => { if (!authEventSeen) update(data.session?.user ?? null); }).catch(() => { if (!cancelled) setAuthReady(true); });
    void refresh();
    return () => { cancelled = true; mounted.current = false; request.current++; epoch.current++; listener.subscription.unsubscribe(); };
  }, [client, refresh]);

  async function enter(summary: GallerySummary, password = ""): Promise<EntryResult> {
    if (!client) return { allowed: false };
    let visitor = user;
    if (!visitor) {
      const { data, error: authError } = await client.auth.signInAnonymously();
      if (authError || !data.user) return { allowed: false, reason: "guest_disabled" };
      visitor = data.user;
      // The auth event owns clearing the old user's cache. Establish it before awaiting content.
      const key = `${visitor.id}:${!!visitor.is_anonymous}`;
      if (identity.current !== key) { epoch.current++; identity.current = key; setContents({}); }
      setUser(visitor);
    }
    const token = epoch.current;
    const { data, error: denied } = await client.rpc("enter_gallery", { p_gallery_id: summary.id, p_password: password || null });
    if (denied || !data?.allowed) return { allowed: false, reason: data?.reason };
    try {
      const gallery = await loadGallery(client, summary);
      if (!mounted.current || token !== epoch.current) return { allowed: false };
      setContents(previous => ({ ...previous, [gallery.id]: gallery }));
      return { allowed: true };
    } catch { return { allowed: false }; }
  }

  async function update(gallery: MuseumGallery, changes: { name?: string; appearance?: Appearance }) {
    if (!client || !user || user.is_anonymous || user.id !== gallery.ownerId) return false;
    const token = epoch.current;
    try {
      await saveGallery(client, gallery, changes);
      if (!mounted.current || token !== epoch.current) return false;
      setContents(previous => ({ ...previous, [gallery.id]: { ...gallery, ...changes } }));
      if (changes.name) setDirectory(previous => previous.map(row => row.id === gallery.id ? { ...row, name: changes.name! } : row));
      return true;
    } catch { return false; }
  }

  async function create(name: string, ownerName: string) {
    if (!client || !user || user.is_anonymous) throw new Error("login_required");
    const { data, error: failure } = await client.rpc("create_gallery", {
      p_name: name, p_owner_name: ownerName, p_appearance: defaultAppearance, p_artworks: artworks,
    });
    if (failure) throw failure;
    await refresh();
    return String(data);
  }

  async function setAccess(id: string, policy: GuestPolicy, password?: string) {
    if (!client) return false;
    const { error: failure } = await client.rpc("set_gallery_access", { p_gallery_id: id, p_policy: policy, p_password: password || null });
    if (failure) return false;
    await refresh();
    return true;
  }

  async function signOut() {
    if (!client) return;
    const { error: failure } = await client.auth.signOut();
    if (failure) throw failure;
    setContents({});
  }

  async function saveArtwork(gallery: MuseumGallery, slotId: string, file: File | null, metadata?: ArtworkMetadata) {
    if (!client || !user || user.is_anonymous || user.id !== gallery.ownerId) throw new Error("소유자 계정으로 로그인해 주세요.");
    const token = epoch.current;
    const result = file && metadata
      ? await publishArtwork(client, user.id, gallery.id, slotId, file, metadata)
      : await commitArtwork(client, gallery.id, slotId, null);
    if (!mounted.current || token !== epoch.current) throw new Error("계정이 변경되었습니다. 다시 로그인해 주세요.");
    let next: Artwork[];
    let previewFailed = false;
    try { next = await resolveMedia(client, result.artworks); previewFailed = next.some(art => art.mediaUnavailable); }
    catch { next = result.artworks.map(art => art.storagePath ? { ...art, mediaUnavailable: true } : art); previewFailed = true; }
    if (!mounted.current || token !== epoch.current) throw new Error("계정이 변경되었습니다. 다시 로그인해 주세요.");
    setContents(previous => ({ ...previous, [gallery.id]: { ...(previous[gallery.id] ?? gallery), artworks: next } }));
    return previewFailed ? "작품은 저장했지만 미리보기를 불러오지 못했어요. 전시관에 다시 입장해 주세요."
      : result.cleanupFailed ? "작품은 저장했지만 이전 파일 정리에 실패했어요. 저장소에 사용하지 않는 파일이 남아 있을 수 있습니다." : "";
  }

  const refreshArtworkUrls = useCallback(async (id: string) => {
    if (!client) return;
    const token = epoch.current;
    let current: MuseumGallery | undefined;
    // Contents is read by closure; caller refreshes its timer when the gallery changes.
    current = contents[id];
    if (!current?.artworks.some(art => art.storagePath)) return;
    try {
      const next = await resolveMedia(client, current.artworks);
      if (mounted.current && token === epoch.current) setContents(previous => previous[id] === current ? { ...previous, [id]: { ...current!, artworks: next } } : previous);
    } catch { /* Expired/denied media cannot get a new URL; re-entry performs the full gate again. */ }
  }, [client, contents]);

  return { client, enabled: !!client, user, authReady, directory, contents, loading, error, refresh, enter, update, create, setAccess, signOut, saveArtwork, refreshArtworkUrls };
}
