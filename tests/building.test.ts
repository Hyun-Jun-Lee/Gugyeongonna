import { test } from "node:test";
import assert from "node:assert/strict";
import { readAppearance, writeAppearance, defaultAppearance, appearanceStorageKey } from "../src/config/museum-appearance.ts";
import { readSettings, writeSettings, settingsStorageKey } from "../src/config/museum-settings.ts";
import { floors, galleries, roomsForFloor } from "../src/data/museum-building.ts";
const memory = () => { const data = new Map<string,string>(); return { data, getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);} }; };
test("building has distinct occupied galleries and three stable slots on each floor",()=>{
 assert.equal(floors.length,2); assert.equal(galleries.length,5);
 assert.equal(new Set(galleries.map(g=>g.id)).size,5);
 for(const floor of floors) assert.equal(roomsForFloor(floor.number).length,3);
 assert.equal(roomsForFloor(2)[2].gallery,undefined);
});
test("room appearances isolate storage and only 101 inherits legacy",()=>{
 const s=memory(); s.data.set(appearanceStorageKey,JSON.stringify({...defaultAppearance,wall:"charcoal"}));
 assert.equal(readAppearance(s,"101").wall,"charcoal");
 assert.equal(readAppearance(s,"102").wall,"sage");
 writeAppearance(s,{...defaultAppearance,wall:"ivory"},"101");
 assert.equal(readAppearance(s,"101").wall,"ivory");
 assert.equal(readAppearance(s,"102").wall,"sage");
 assert.equal(JSON.parse(s.data.get(appearanceStorageKey)!).wall,"charcoal");
});
test("visitor preferences stay global and gallery names cannot leak into other galleries",()=>{
 const s=memory(); s.data.set(settingsStorageKey,JSON.stringify({museumName:"이전 전시관",nickname:"산책",characterId:"character-robot"}));
 assert.equal(readSettings(s,"101").museumName,"이전 전시관");
 assert.equal(readSettings(s,"102","다른 관").museumName,"다른 관");
 writeSettings(s,{museumName:"내 새로운 관",nickname:"손님",characterId:"character-robot"},"101");
 assert.equal(readSettings(s,"101").museumName,"내 새로운 관");
 assert.equal(readSettings(s,"102","다른 관").nickname,"손님");
 writeSettings(s,{museumName:"덮어쓰기",nickname:"방문자",characterId:"character-robot"},"102");
 assert.equal(readSettings(s,"102","다른 관").museumName,"다른 관");
 assert.equal(readSettings(s,"101").museumName,"내 새로운 관");
});

test("scoped persistence survives malformed storage and reports denied writes",()=>{
 const s=memory(); s.data.set("gugyeongonna:gallery:101:appearance:v1","bad json");
 assert.deepEqual(readAppearance(s,"101"),defaultAppearance);
 const denied={getItem:()=>{throw new Error("blocked");},setItem:()=>{throw new Error("quota");}};
 assert.equal(readSettings(denied,"102","다른 관").museumName,"다른 관");
 assert.equal(writeSettings(denied,{museumName:"이름",nickname:"손님",characterId:"character-robot"},"101"),false);
 assert.equal(writeAppearance(denied,defaultAppearance,"101"),false);
});
test("visitor-only saves never overwrite the owned gallery title",()=>{
 const s=memory();
 writeSettings(s,{museumName:"내 관",nickname:"손님",characterId:"character-robot"},"101");
 writeSettings(s,{museumName:"로비",nickname:"새 방문자",characterId:"character-knight"},"");
 assert.equal(readSettings(s,"101").museumName,"내 관");
 assert.equal(readSettings(s,"101").nickname,"새 방문자");
});
