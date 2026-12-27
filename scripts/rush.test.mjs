import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const game=vm.runInNewContext(html.match(/<script>\s*([\s\S]*?)<\/script>/)[1]+'\nTornadoGame;',{console});
function round(){
  const G=game.createGame(42);
  game.beginRush(G,20261227);
  return G;
}
test('Rush has a hard end without supersizing, tower win or campaign advancement',()=>{
  const G=round();
  game.finishAbsorb(G,G.goalRef);
  assert.equal(G.points,0);
  assert.equal(G.won,false);
  game.stepGame(G,59);
  assert.equal(G.superSized,false);
  game.stepGame(G,2);
  assert.equal(G.timedOut,true);
  assert.equal(G.levelT,60);
  assert.equal(G.won,false);
});
test('combo scoring caps at 5×, resets at three seconds and earns exactly one daily bonus',()=>{
  const G=round();
  G.lastInputTick=0;
  const leaves=G.objs.filter(o=>o.type.id==='leaf');
  for (const o of leaves.slice(0,25)) game.finishAbsorb(G,o);
  assert.equal(G.bestChain,25);
  assert.equal(G.multiplier,5);
  assert.equal(G.points,790);
  assert.equal(G.levelLimit,68);
  game.finishAbsorb(G,leaves[0]);
  assert.equal(G.hits,25);
  game.stepGame(G,3);
  assert.equal(G.comboCount,0);
  game.finishAbsorb(G,leaves[25]);
  assert.equal(G.comboCount,1);
  assert.equal(G.bestChain,25);
  assert.equal(G.levelLimit,68);
  assert.equal(game.rushDay(new Date(2026,11,27)),20261227);
});
test('each fifth Rush pickup sends at most three eligible neighbors into normal absorption',()=>{
  const G=round();
  G.lastInputTick=0;
  G.finger.down=true;
  const leaves=G.objs.filter(o=>o.type.id==='leaf');
  const group=leaves.slice(5,11);
  for(const o of group){o.x=G.pos.x+1;o.z=G.pos.z;}
  G.nearby=()=>[G.goalRef,...group];
  for(const o of leaves.slice(0,5))game.finishAbsorb(G,o);
  assert.equal(G.absorbing.length,3);
  assert.equal(G.goalRef.state,0);
  assert.equal(G.hits,5);
});
