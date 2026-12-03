import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeAppearance, type Appearance } from "../../config/museum-appearance.ts";
import type { Artwork } from "../../types/artwork.ts";
import type { MuseumFloor, MuseumGallery } from "../../types/museum.ts";
import { resolveMedia, validMediaPath } from "./media.ts";

export type GuestPolicy = "all" | "members" | "password";
export type GallerySummary = Omit<MuseumGallery, "artworks" | "appearance" | "title" | "description"> & { guestPolicy: GuestPolicy };
export type EntryResult = { allowed: boolean; reason?: string };

export function parseDirectory(rows: Record<string, unknown>[]): GallerySummary[] {
  return rows.map(row => {
    if (typeof row.id !== "string" || typeof row.owner_id !== "string" ||
      !Number.isInteger(row.floor) || Number(row.floor) < 1 || ![1, 2, 3].includes(Number(row.slot)) ||
      !["all", "members", "password"].includes(String(row.guest_policy))) throw new Error("invalid_directory");
    return { id: row.id, ownerId: row.owner_id, ownerName: String(row.owner_name), name: String(row.name),
      floor: Number(row.floor), slot: Number(row.slot), number: String(row.number), guestPolicy: row.guest_policy as GuestPolicy };
  });
}

export function directoryFloors(rooms: GallerySummary[]): MuseumFloor[] {
  const numbers = [...new Set([1, ...rooms.map(room => room.floor)])].sort((a, b) => a - b);
  return numbers.map(number => ({ number, title: `${number}층 전시관`, description: `${number}01–${number}03관 · 함께 나누는 작은 세계` }));
}

function validImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.startsWith("/assets/artworks/") && !value.includes("..")) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

export function parseGallery(summary: GallerySummary, row: Record<string, unknown>): MuseumGallery {
  if (!Array.isArray(row.artworks) || row.artworks.length > 10) throw new Error("invalid_collection");
  const artworks = row.artworks as Artwork[];
  const slots = new Set<string>();
  for (const artwork of artworks) {
    if (!artwork || typeof artwork !== "object") throw new Error("invalid_collection");
    if (artwork.kind !== undefined && artwork.kind !== "image" && artwork.kind !== "video") throw new Error("invalid_media_kind");
    if ((artwork.storagePath || artwork.previewPath) && (!validMediaPath(artwork.storagePath) || !validMediaPath(artwork.previewPath))) throw new Error("invalid_media_path");
    if (!artwork || typeof artwork !== "object" || !/^(left|right)_0[1-5]$/.test(artwork.slotId) || slots.has(artwork.slotId) ||
      !["id", "title", "artist", "year", "description", "medium"].every(key => typeof artwork[key as keyof Artwork] === "string") ||
      !validImageUrl(artwork.previewSrc) || !validImageUrl(artwork.originalSrc) ||
      !Number.isFinite(artwork.width) || artwork.width <= 0 || !Number.isFinite(artwork.height) || artwork.height <= 0) throw new Error("invalid_collection");
    slots.add(artwork.slotId);
  }
  return { ...summary, title: String(row.title ?? ""), description: String(row.description ?? ""),
    appearance: normalizeAppearance(row.appearance), artworks };
}

export async function loadDirectory(client: SupabaseClient) {
  const { data, error } = await client.from("galleries").select("id,owner_id,owner_name,name,floor,slot,number,guest_policy").order("floor").order("slot");
  if (error) throw error;
  return parseDirectory(data ?? []);
}

export async function loadGallery(client: SupabaseClient, summary: GallerySummary) {
  const { data, error } = await client.from("gallery_contents").select("title,description,appearance,artworks").eq("gallery_id", summary.id).single();
  if (error) throw error;
  const gallery = parseGallery(summary, data);
  try { return { ...gallery, artworks: await resolveMedia(client, gallery.artworks) }; }
  catch {
    // Content RLS already authorized this visit. Broken files must not lock owners out of repair.
    return { ...gallery, artworks: gallery.artworks.map(art => art.storagePath ? { ...art, mediaUnavailable: true } : art) };
  }
}

export async function saveGallery(client: SupabaseClient, gallery: MuseumGallery, changes: { name?: string; appearance?: Appearance }) {
  const { error } = await client.rpc("update_gallery", {
    p_gallery_id: gallery.id, p_name: changes.name ?? null, p_title: null,
    p_description: null, p_appearance: changes.appearance ?? null, p_artworks: null,
  });
  if (error) throw error;
}

export function entryMessage(reason?: string) {
  switch (reason) {
    case "password_required": return "이 전시관은 게스트 입장 암호가 필요해요.";
    case "incorrect_password": return "암호가 맞지 않아요. 다시 확인해 주세요.";
    case "login_required": return "이 전시관은 로그인한 방문자만 입장할 수 있어요.";
    case "rate_limited": return "암호 확인 횟수를 초과했어요. 잠시 후 다시 시도해 주세요.";
    case "guest_disabled": return "현재 게스트 연결을 준비 중이에요. 로그인해서 입장해 주세요.";
    default: return "전시관에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}
