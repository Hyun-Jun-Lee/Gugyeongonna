import type { SupabaseClient } from "@supabase/supabase-js";
import type { Artwork } from "../../types/artwork.ts";

export const mediaBucket = "museum-media";
export const mediaPlaceholder = "/assets/artworks/media-placeholder.svg";
const formats: Record<string, { kind: "image" | "video"; extension: string }> = {
  "image/jpeg": { kind: "image", extension: "jpg" }, "image/png": { kind: "image", extension: "png" },
  "image/webp": { kind: "image", extension: "webp" }, "video/mp4": { kind: "video", extension: "mp4" },
  "video/webm": { kind: "video", extension: "webm" },
};
export type ArtworkMetadata = { title: string; artist: string; year: string; description: string };

export function validateMediaFile(file: Pick<File, "type" | "size">) {
  const format = formats[file.type];
  if (!format) throw new Error("JPG·PNG·WebP 이미지 또는 MP4·WebM 동영상을 선택해 주세요.");
  const limit = (format.kind === "image" ? 10 : 50) * 1024 * 1024;
  if (!file.size || file.size > limit) throw new Error(format.kind === "image" ? "이미지는 10MB 이하로 선택해 주세요." : "동영상은 50MB 이하로 선택해 주세요.");
  return format;
}

export function validMediaPath(path: unknown): path is string {
  return typeof path === "string" && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/(original\.(jpg|jpeg|png|webp|mp4|webm)|preview\.jpg)$/.test(path);
}

// URLs are temporary and never written back into the collection JSON.
export async function resolveMedia(client: SupabaseClient, artworks: Artwork[]): Promise<Artwork[]> {
  const paths = [...new Set(artworks.flatMap(art => art.storagePath ? [art.storagePath, art.previewPath!] : []))];
  if (!paths.length) return artworks;
  if (!paths.every(validMediaPath)) throw new Error("invalid_media_path");
  const { data, error } = await client.storage.from(mediaBucket).createSignedUrls(paths, 300);
  if (error || !data) throw new Error("작품 파일 접근 권한을 확인하지 못했어요. 전시관에 다시 입장해 주세요.");
  const urls = new Map(data.map(item => [item.path, item.signedUrl]));
  return artworks.map(art => {
    if (!art.storagePath) return art;
    const originalSrc = urls.get(art.storagePath), previewSrc = urls.get(art.previewPath!);
    if (!originalSrc || !previewSrc) return { ...art, originalSrc: mediaPlaceholder, previewSrc: mediaPlaceholder, mediaUnavailable: true };
    return { ...art, originalSrc, previewSrc, mediaUnavailable: false };
  });
}

export async function prepareMedia(file: File): Promise<{ preview: Blob; width: number; height: number }> {
  const { kind } = validateMediaFile(file);
  const url = URL.createObjectURL(file);
  const element = kind === "video" ? document.createElement("video") : new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => finish(new Error("파일을 읽는 데 시간이 오래 걸립니다. 다른 파일로 시도해 주세요.")), 30000);
      const finish = (error?: Error) => { window.clearTimeout(timeout); element.onload = null; element.onerror = null; if (element instanceof HTMLVideoElement) element.onloadeddata = null; error ? reject(error) : resolve(); };
      element.onerror = () => finish(new Error("이 브라우저에서 파일을 읽을 수 없어요. 이미지 형식이나 동영상 코덱을 확인해 주세요."));
      if (element instanceof HTMLVideoElement) { element.preload = "auto"; element.muted = true; element.playsInline = true; element.onloadeddata = () => finish(); }
      else element.onload = () => finish();
      element.src = url;
    });
    const width = element instanceof HTMLVideoElement ? element.videoWidth : element.naturalWidth;
    const height = element instanceof HTMLVideoElement ? element.videoHeight : element.naturalHeight;
    if (!width || !height || width * height > 40000000) throw new Error("해상도가 너무 크거나 올바르지 않아요. 4천만 화소 이하의 파일을 사용해 주세요.");
    const scale = Math.min(1, 1024 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("미리보기 이미지를 만들 수 없어요.");
    ctx.fillStyle = "#eeeae1"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(element, 0, 0, canvas.width, canvas.height);
    const preview = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("미리보기 생성에 실패했어요.")), "image/jpeg", .85));
    return { preview, width, height };
  } finally {
    if (element instanceof HTMLVideoElement) { element.pause(); element.removeAttribute("src"); element.load(); }
    URL.revokeObjectURL(url);
  }
}

export async function publishArtwork(client: SupabaseClient, ownerId: string, galleryId: string, slotId: string, file: File, metadata: ArtworkMetadata) {
  const { kind, extension } = validateMediaFile(file);
  if (!metadata.title.trim() || metadata.title.length > 120 || metadata.description.length > 2000 || metadata.artist.length > 120 || metadata.year.length > 40) throw new Error("제목과 작품 설명의 길이를 확인해 주세요.");
  const prepared = await prepareMedia(file);
  const folder = `${ownerId}/${galleryId}/${crypto.randomUUID()}`;
  const storagePath = `${folder}/original.${extension}`, previewPath = `${folder}/preview.jpg`;
  const storage = client.storage.from(mediaBucket);
  try {
    const original = await storage.upload(storagePath, file, { contentType: file.type, upsert: false });
    if (original.error) throw new Error("파일 업로드에 실패했어요. 네트워크와 Storage 설정을 확인한 뒤 다시 저장해 주세요.");
    const preview = await storage.upload(previewPath, prepared.preview, { contentType: "image/jpeg", upsert: false });
    if (preview.error) throw new Error("미리보기 업로드에 실패했어요. 다시 저장해 주세요.");
    const artwork: Artwork = { ...metadata, title: metadata.title.trim(), id: crypto.randomUUID(), slotId, kind, storagePath, previewPath,
      originalSrc: mediaPlaceholder, previewSrc: mediaPlaceholder, width: prepared.width, height: prepared.height, medium: kind === "video" ? "동영상" : "이미지" };
    const result = await commitArtwork(client, galleryId, slotId, artwork);
    return result;
  } catch (error) {
    // DELETE policy protects published references even when a save response was lost.
    await storage.remove([storagePath, previewPath]).catch(() => undefined);
    throw error;
  }
}

export async function commitArtwork(client: SupabaseClient, galleryId: string, slotId: string, artwork: Artwork | null) {
  const { data, error } = await client.rpc("save_gallery_artwork", { p_gallery_id: galleryId, p_slot_id: slotId, p_artwork: artwork });
  if (error || !data || !Array.isArray(data.artworks)) throw new Error("작품을 저장하지 못했어요. Storage 설정 SQL 적용 여부와 연결 상태를 확인해 주세요.");
  let cleanupFailed = false;
  if (Array.isArray(data.removedPaths) && data.removedPaths.length) {
    try { const result = await client.storage.from(mediaBucket).remove(data.removedPaths); cleanupFailed = !!result.error; }
    catch { cleanupFailed = true; }
  }
  return { artworks: data.artworks as Artwork[], cleanupFailed };
}
