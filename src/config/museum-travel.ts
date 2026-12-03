import { lobbyDoors, lobbySpace } from './lobby-layout.ts';
import type { Position } from './movement.ts';
import { exteriorLayout } from './exterior-layout.ts';
export type MuseumLocation = { kind:'exterior'; floor:1 } | { kind:'lobby'; floor:number } | {kind:'gallery';floor:number;galleryId:string};
export type TravelDestination = { location:MuseumLocation; position:Position };
export function galleryDestination(galleryId:string, floor:number):TravelDestination {
  return {location:{kind:'gallery',floor,galleryId},position:{x:0,z:-1.2}};
}
export function lobbyDestination(floor:number, slot?:number):TravelDestination {
  return {location:{kind:'lobby',floor},position:{...(lobbyDoors.find(door=>door.slot===slot)?.approach ?? lobbySpace.layout.spawn)}};
}
export function exteriorDestination():TravelDestination {
  return {location:{kind:'exterior',floor:1},position:{...exteriorLayout.returnPoint}};
}
