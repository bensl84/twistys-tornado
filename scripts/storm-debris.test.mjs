import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('town destruction stages beams, pulses on chain pickups and respects motion settings',()=>{
  const motion={matches:false};
  const context=vm.createContext({console,matchMedia:()=>motion,mulberry32:()=>()=>.42});
  for(const file of ['vendor/three.r158.min.js','game/08-debris.js']){
    vm.runInContext(readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),context);
  }
  const scene=new context.THREE.Scene(), fx=context.createStormDebris(context.THREE,scene);
  const mesh=scene.getObjectByName('Storm debris');
  const G={stage:'town',tier:5,tick:1,pos:{x:0,z:0},funnelR:()=>4,comboCount:2,
    objs:[{type:{id:'house',size:12,colors:[0xffffff]},size:12,colorIndex:0,scale:1,ry:0,startX:7,startZ:3}]};
  const pull={kind:'pull',tier:5,id:0}, absorb={...pull,kind:'absorb'};
  fx.onEvent(pull,G); fx.update(G,.01);
  const first=mesh.count;
  assert.ok(first>0);
  fx.update(G,.19);
  assert.ok(mesh.count>first);
  fx.reset();
  fx.onEvent(absorb,G); fx.update(G,.01);
  assert.equal(mesh.count,0);
  G.comboCount=3;
  fx.onEvent(absorb,G); fx.update(G,.01);
  assert.ok(mesh.visible);
  for(let i=0;i<100;i++) fx.onEvent(pull,G);
  fx.update(G,.2);
  assert.equal(mesh.count,160);
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  motion.matches=true;
  fx.update(G,.01);
  assert.equal(mesh.visible,false);
  motion.matches=false;
  fx.update(G,.01);
  assert.equal(mesh.count,0);
});
