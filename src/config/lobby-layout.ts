import type { SpaceDefinition } from './museum-space.ts';
export const lobbySpace: SpaceDefinition = {
  id: 'lobby', entranceOnly: false,
  layout: { halfWidth: 7, length: 10, height: 3.25, wallThickness: .24, doorwayHalfWidth: 1.6, playerRadius: .32, courtyardEnd: 2, spawn: {x:2.8,z:.2}, speed:3.2 },
  obstacles: [{id:"elevator-body",x:3.8,z:1.65,width:2.2,depth:.35,height:2.6,kind:"partition"}],
};
export const lobbyDoors = [
  {slot:1, position:{x:-6.8,z:-5}, rotation:Math.PI/2, approach:{x:-5.3,z:-5}},
  {slot:2, position:{x:0,z:-9.8}, rotation:0, approach:{x:0,z:-8.1}},
  {slot:3, position:{x:6.8,z:-5}, rotation:-Math.PI/2, approach:{x:5.3,z:-5}},
];
export const elevatorApproach = {x:3.8,z:.6};
// Reserved for the exterior integration; distinct from elevator arrivals.
export const buildingEntrance = {x:-3.8,z:.6};
