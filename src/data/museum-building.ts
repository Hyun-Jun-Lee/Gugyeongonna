import type { MuseumFloor, MuseumGallery } from "../types/museum.ts";
import { artworks } from "./artworks.ts";
import { defaultAppearance, applyTheme } from "../config/museum-appearance.ts";
export const demoOwnerId = "demo-owner";
export const demoUserId = demoOwnerId;
export const floors: MuseumFloor[] = [
  { number: 1, title: "숲과 사물", description: "101–103관 · 세 사람의 작은 수집" },
  { number: 2, title: "빛과 기억", description: "201–203관 · 천천히 머무는 풍경" },
];
const descriptions = [
  ["101", "숲길 박물관", "나", "숲에서 가져온 작은 기록들", "열 점의 그림과 함께하는 조용한 산책", "natural"],
  ["102", "오후의 수집", "서윤", "사물에 머무는 오후", "빛이 지나간 자리에 남은 작은 사물들을 만납니다.", "white"],
  ["103", "초록의 방", "도윤", "계절을 모으는 방", "식물과 풍경에 담긴 계절의 흔적을 따라 걸어보세요.", "natural"],
  ["201", "빛의 기록", "하린", "빛이 머무는 시간", "밝음과 그늘 사이의 순간을 모은 샘플 전시입니다.", "white"],
  ["202", "밤의 서재", "이안", "조용한 밤의 수집", "깊은 색과 따뜻한 물건들이 함께하는 작은 서재입니다.", "classic"],
] as const;
export const galleries: MuseumGallery[] = descriptions.map(([id,name,ownerName,title,description,theme],index)=>({
  id,number:id,floor:Math.floor(Number(id)/100),slot:Number(id)%100,
  ownerId:index===0?demoOwnerId:`demo-owner-${id}`,ownerName,name,title,description,
  // The demo reuses the sample collection, with stable room-specific artwork identities.
  artworks:artworks.map(art=>({...art,id:id==="101"?art.id:`${id}-${art.id}`})),
  appearance:applyTheme(defaultAppearance,theme),
}));
export const getGallery = (id: string) => galleries.find(gallery=>gallery.id===id);
export const galleriesOnFloor = (floor: number) => galleries.filter(gallery=>gallery.floor===floor);
export const roomsForFloor = (floor: number) => [1,2,3].map(slot=>({
  number:String(floor*100+slot),slot,gallery:galleries.find(gallery=>gallery.floor===floor&&gallery.slot===slot),
}));
