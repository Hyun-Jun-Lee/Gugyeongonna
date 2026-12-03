export type Artwork = {
  id: string;
  slotId: string;
  title: string;
  artist: string;
  year: string;
  description: string;
  medium: string;
  originalSrc: string;
  previewSrc: string;
  width: number;
  height: number;
  kind?: "image" | "video";
  storagePath?: string;
  previewPath?: string;
  mediaUnavailable?: boolean;
};
