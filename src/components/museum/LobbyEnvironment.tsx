"use client";
import { Vector3 } from 'three';
import type { Group } from 'three';
import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { lobbyDoors, elevatorApproach } from '@/config/lobby-layout';
import type { InteractionTarget } from '@/config/museum-space';
function Box({position,size,color}:{position:[number,number,number];size:[number,number,number];color:string}) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.9}/></mesh>;
}
function DoorLeaf({open,vacant}:{open:boolean;vacant:boolean}) {
  const leaf=useRef<Group>(null);
  useFrame((_,delta)=>{if(leaf.current) leaf.current.rotation.y += ((open?-1.35:0)-leaf.current.rotation.y)*Math.min(1,delta*15);});
  return <group ref={leaf} position={[-.95,0,-.04]}><Box position={[.95,1.2,0]} size={[1.9,2.4,.14]} color={vacant?'#a9ad9e':'#8b987b'}/><Box position={[1.6,1.03,.1]} size={[.07,.3,.08]} color="#d8c28d"/></group>;
}
export function LobbyEnvironment({scene,targets,openingId,labelElements}:{openingId?:string|null;scene:RefObject<Group|null>;targets:InteractionTarget[];labelElements:RefObject<Map<string,HTMLButtonElement>>}) {
  const projected = useRef(new Vector3());
  useFrame(({camera,size}) => {
    for (const target of targets) {
      const element = labelElements.current.get(target.id);
      if (!element) continue;
      const door = lobbyDoors.find(item => target.id === `gallery-${item.slot}`);
      projected.current.set(door?.position.x ?? elevatorApproach.x, door ? 3.2 : 3.05, door?.position.z ?? 1.65).project(camera);
      element.style.left = `${(projected.current.x + 1) * size.width / 2}px`;
      element.style.top = `${(1 - projected.current.y) * size.height / 2}px`;
      element.style.visibility = Math.abs(projected.current.z) <= 1 ? "visible" : "hidden";
    }
  });
  return <>
    <color attach="background" args={['#eeede7']}/>
    <hemisphereLight args={['#fff8e8','#7d8870',1.8]}/>
    <directionalLight position={[-5,16,9]} intensity={2.4} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-normalBias={.035}/>
    <group ref={scene}>
      <Box position={[0,-.26,-4]} size={[14.4,.48,12.4]} color="#51594b"/>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,0,-4]} receiveShadow userData={{ground:true}}><planeGeometry args={[14,12]}/><meshStandardMaterial color="#d9d6c5" roughness={1}/></mesh>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,.008,-4]} userData={{ground:true}}><planeGeometry args={[7.8,6]}/><meshStandardMaterial color="#bdc4af" roughness={1}/></mesh>
      {[-3.7,3.7].map(x=><mesh key={x} rotation={[-Math.PI/2,0,0]} position={[x,.012,-4]} userData={{ground:true}}><planeGeometry args={[.08,5.6]}/><meshStandardMaterial color="#6e7c60"/></mesh>)}
      {[-1,1].map(side=><Box key={side} position={[side*4.1,1.35,-10]} size={[5.7,2.7,.24]} color="#e5e2d7"/>)}
      <Box position={[-7,1.35,-8.1]} size={[.24,2.7,3.7]} color="#e5e2d7"/>
      <Box position={[-7,1.35,-1.4]} size={[.24,2.7,5]} color="#e5e2d7"/>
      <Box position={[7,.2,-4]} size={[.24,.4,12]} color="#a5ad97"/>
      {lobbyDoors.map(door=>{
        const target=targets.find(t=>t.id===`gallery-${door.slot}`)!;
        return <group key={door.slot} position={[door.position.x,0,door.position.z]} rotation={[0,door.rotation,0]} userData={{interactionId:target.id}}>
          <Box position={[-1.05,1.25,0]} size={[.22,2.5,.3]} color="#6c795f"/><Box position={[1.05,1.25,0]} size={[.22,2.5,.3]} color="#6c795f"/>
          <Box position={[0,2.55,0]} size={[2.32,.22,.3]} color="#6c795f"/>
          <DoorLeaf open={openingId===target.id} vacant={!!target.disabled}/>
        </group>;
      })}
      <group position={[elevatorApproach.x,0,1.65]} userData={{interactionId:'elevator'}}>
        <Box position={[0,1.3,0]} size={[2.2,2.6,.35]} color="#495640"/>
        <Box position={[0,1.3,-.2]} size={[1.85,2.3,.06]} color="#839078"/>
        <Box position={[0,1.3,-.24]} size={[.035,2.3,.02]} color="#495640"/>
      </group>
    </group>
  </>;
}
