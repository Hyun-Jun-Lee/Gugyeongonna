import {test} from 'node:test';
import assert from 'node:assert/strict';
import {movePlayer} from '../src/config/movement.ts';
import {layout} from '../src/config/museum-layout.ts';
test('enters the doorway from the courtyard',()=>{let p={x:0,z:2};for(let i=0;i<180;i++)p=movePlayer(p,0,-1,1/60);assert.ok(p.z < -5);});
test('front wall blocks entry away from doorway',()=>{let p={x:3,z:2};for(let i=0;i<180;i++)p=movePlayer(p,0,-1,1/60);assert.ok(p.z>=.5);});
test('side walls and end wall contain the character',()=>{let p={x:0,z:-5};for(let i=0;i<1000;i++)p=movePlayer(p,1,-1,1/60);assert.ok(p.x<=3.5);assert.ok(p.z>=-23.5);});
test('diagonal speed equals straight movement',()=>{const p={x:0,z:-5};const a=movePlayer(p,0,-1,.02),b=movePlayer(p,1,-1,.02);assert.ok(Math.abs(Math.hypot(a.x,a.z+5)-Math.hypot(b.x,b.z+5))<1e-8);});
test('large frame gaps cannot tunnel through entrance wall',()=>{const p=movePlayer({x:3,z:1},0,-1,5);assert.ok(p.z>=.5);});
test('bench stops a visitor and leaves both side aisles passable',()=>{
  let p={x:layout.bench.x,z:layout.bench.z+3};
  for(let i=0;i<120;i++)p=movePlayer(p,0,-1,1/60);
  assert.ok(p.z >= layout.bench.z + layout.bench.depth / 2 + layout.playerRadius);
  for(const x of [-2,2]) {
    let side={x,z:-11};
    for(let i=0;i<120;i++)side=movePlayer(side,0,-1,1/60);
    assert.ok(side.z < -15);
  }
});
