import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const game=vm.runInNewContext(html.match(/<script>\s*([\s\S]*?)<\/script>/)[1]+'\nTornadoGame;',{console});
const coast=()=>game.createGame(42,'town','blue','normal','beach');
const run=(g,n)=>{for(let i=0;i<n;i++) game.stepGame(g);};
const skills=['Fire','Electric','Ice','Gold','Galaxy'];
function fixture(skin,rush=false) {
  const g=coast();
  if(rush)game.beginRush(g,20261228);
  g.skin=skin;
  g.lastInputTick=0;
  g.power=1.55;
  g.tier=2;
  const balls=g.objs.filter(o=>o.type.id==='beachball');
  const group=balls.slice(5,17);
  const big=g.objs.find(o=>o.type.id==='hotel');
  // Isolate the annulus outside normal contact and inside ability range.
  const near=[g.goalRef,big,...group];
  for(const o of near) {o.x=g.pos.x+2.25; o.z=g.pos.z;}
  g.nearby=(x,z,r,out)=>{out.length=0;out.push(...near);return out;};
  const hit=(start,n)=>{for(const o of balls.slice(start,start+n)) game.finishAbsorb(g,o);};
  return {g,hit,big,group};
}

test('water has hysteresis, a finite flood and at most eight eligible land sweeps per crossing',()=>{
  const {g,group,big}=fixture('Classic');
  g.pos.z=19.4;
  run(g,24);
  assert.equal(g.water,1);
  g.pos.z=20.1;
  run(g,2);
  assert.equal(g.wet,true);
  g.pos.z=24;
  run(g,40);
  assert.equal(g.wet,false);
  assert.ok(g.flood>0);
  assert.equal(group.filter(o=>o.assisted).length,8);
  assert.equal(big.state,0);
  run(g,150);
  assert.equal(g.flood,0);assert.equal(g.waveRadius,0);
  g.pos.z=19;run(g,2);g.pos.z=24;run(g,2);
  assert.equal(g.flood,0,'tiny bounces must not refill a flood');
  g.pos.z=19;run(g,20);g.pos.z=24;run(g,20);
  assert.ok(g.flood>0);
});

for(const skin of skills) test(skin+' uses bounded eligible pulls or a flat bonus and cannot chain itself',()=>{
  const {g,hit,group,big}=fixture(skin);
  hit(0,4);assert.equal(g.burst,null);
  hit(4,1);
  assert.equal(g.burst.kind,skin);
  const first=g.burst;
  assert.equal(g.points,skin==='Gold'?110:60);
  run(g,22);
  const targets=group.filter(o=>o.assisted===skin);
  assert.equal(targets.length,skin==='Gold'?0:3);
  assert.equal(g.goalRef.state,0);
  assert.equal(big.state,0);
  if(skin==='Ice') assert.ok(targets.every(o=>o.frozen>0 && !o.absorbT));
  hit(20,5);
  assert.equal(g.burst,first);
  assert.equal(g.gold,skin==='Gold'?50:0);
  run(g,220);
  assert.equal(g.burst,null);
  if(skin==='Ice')assert.equal(g.events.filter(e=>e.kind==='thaw').length,3);
  assert.ok(targets.every(o=>o.state===2));
  assert.equal(g.hits,10+targets.length);
  game.stepGame(g,4);
  hit(30,4);
  const helper=g.objs.filter(o=>o.type.id==='beachball')[35];
  helper.assisted='F5';game.finishAbsorb(g,helper);
  assert.equal(g.burst,null);
});

test('every skin keeps Classic Rush points, pulls, timer and multiplier for identical inputs',()=>{
  function replay(skin) {
    const {g,hit}=fixture(skin,true);
    g.finger.down=true; g.finger.x=g.pos.x; g.finger.z=g.pos.z;
    hit(0,5); run(g,110); hit(24,18);run(g,80);
    const score=[g.points,g.hits,g.bestChain,g.multiplier,g.levelLimit,g.gold,g.power];
    game.stepGame(g,80);
    assert.equal(g.timedOut,true);assert.equal(g.levelT,68);
    return score;
  }
  const baseline=replay('Classic');
  assert.equal(baseline[3],5);
  assert.equal(baseline[5],0);
  for(const skin of skills)assert.deepEqual(replay(skin),baseline);
});

test('F5 orbits collect outside the core then permanently rejoin, without extra Rush pickups',()=>{
  for(const rush of [false,true]) {
    const {g,group}=fixture('Classic',rush);
    g.power=24;game.checkTierUps(g);
    const x=g.pos.x+3.55*g.funnelR()*Math.cos(2.15*.6);
    const z=g.pos.z+3.55*g.funnelR()*Math.sin(2.15*.6);
    for(const o of [...group,g.goalRef]){o.x=x;o.z=z;}
    g.nearby=(x,z,r,out)=>{out.length=0;out.push(g.goalRef,...group);return out;};
    run(g,45);
    assert.equal(g.sisters.eyes.length,3);
    assert.equal(group.filter(o=>o.assisted==='F5').length,rush?0:9);
    assert.equal(g.goalRef.state,0);
    run(g,300);
    assert.equal(g.sisters,null);
    assert.equal(g.hits,rush?0:9);
  }
});

test('Beach clock and original four stages still complete on all timers',()=>{
  for(const mode of ['quick','normal','long']) {
    let stage='town';
    for(const goal of ['cruise','sun','g_core','u_everything']) {
      const g=game.createGame(9,stage,'blue',mode,'beach');
      assert.equal(g.goalId,goal);
      assert.equal(g.levelLimit,game.TUNING.LEVEL_TIMERS[mode][stage==='town'?'town':'space']);
      game.stepGame(g,g.levelLimit+5);
      assert.equal(g.won,true); assert.equal(g.timedOut,true);
      stage=g.stageDef.next;
    }
    assert.equal(stage,'town');
  }
});

test('the marina keeps the pier and cruise ship channel clear on different layouts',()=>{
  for(const seed of [1,2,3,4,5,20270101]){
    const g=game.createGame(seed,'town','blue','normal','beach');
    const fleet=g.objs.filter(o=>o.type.id==='yacht'||o.type.id==='catamaran');
    assert.ok(fleet.length>75);
    assert.ok(g.wheel && g.wheel.z<0);
    assert.equal(g.goalRef.type.id,'cruise');
    for(const o of fleet){
      assert.ok(Math.abs(o.x+12)>12 || o.z < -40);
      assert.ok(Math.hypot(o.x-g.goalRef.x,o.z-g.goalRef.z)>17);
      assert.ok(o.x<=1 || o.x>=23 || o.z>=-14 || o.z<=-54);
    }
  }
});
