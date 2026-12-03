import { layout, obstacles, type Obstacle } from './museum-layout.ts';
export type SpaceDefinition = { id: string; layout: typeof layout; obstacles: Obstacle[]; entranceOnly: boolean; walkBounds?: {minX:number;maxX:number;minZ:number;maxZ:number}; cameraBounds?: {minX:number;maxX:number;minY:number;maxY:number;minZ:number;maxZ:number} };
export const gallerySpace: SpaceDefinition = { id: 'gallery', layout, obstacles, entranceOnly: true };

export type InteractionTarget = { id:string; label:string; actionLabel:string; approach:{x:number;z:number}; disabled?:boolean };
