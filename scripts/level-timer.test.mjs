// Level clock rules: presets, super size at SUPER_SIZE_AT_S seconds left, the goal flies in at 0, the clock stops at the win.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const game=vm.runInNewContext(source+'\nTornadoGame;',{console});
const T=game.TUNING,DT=1/60;
const run=(G,seconds)=>{const n=Math.round(seconds/DT);for(let i=0;i<n;i++)game.stepGame(G);};

test('the start-screen settings budget less than 15 minutes including transitions and the finale',()=>{
  assert.deepEqual(Object.keys(T.LEVEL_TIMERS),['quick','normal','long']);
  assert.equal(T.LEVEL_TIMER_DEFAULT,'normal');
  assert.equal(T.LEVEL_TIMERS.long.town,240);assert.equal(T.LEVEL_TIMERS.long.space,180);
  for(const [mode,t] of Object.entries(T.LEVEL_TIMERS)){
    assert.equal(game.createGame(1,'town',null,mode).levelLimit,t.town);
    for(const stage of ['solar','galaxy','universe'])assert.equal(game.createGame(1,stage,null,mode).levelLimit,t.space);
    const seconds = t.town + 3 * t.space + 4 * T.LEVEL_FINISH_GRACE_S +
      3 * T.LEVEL_CELEBRATION_S + T.LAST_LEVEL_CELEBRATION_S +
      T.FINALE_ZOOM_S + T.FINALE_DARK_S + T.FINALE_FLASH_S;
    assert.ok(seconds < 15 * 60, `${mode} budgets ${seconds} seconds`);
  }
  assert.equal(game.createGame(1,'town',null,'nonsense').timerMode,'normal');
  assert.equal(game.createGame(1,'town',null,'constructor').timerMode,'normal');
  assert.equal(game.createGame(1,'town').levelLimit,T.LEVEL_TIMERS.normal.town);
});

for(const [stage,mustTimeOut] of [['town',true],['solar',false]]){
  test(`${stage}: at 10 s left the player becomes the biggest size, and the level always ends by the limit`,()=>{
    const G=game.createGame(3,stage,null,'quick'),limit=G.levelLimit;
    run(G,limit-T.SUPER_SIZE_AT_S-0.5);
    assert.equal(G.superSized,false);assert.ok(G.power<G.goalSize,'still smaller than the goal');
    run(G,0.6);
    assert.equal(G.superSized,true);assert.ok(G.events.some(e=>e.kind==='supersize'));
    run(G,T.SUPER_GROW_S+0.1);
    assert.ok(Math.abs(G.power-G.goalSize*1.05)<1e-6,`power ${G.power}`);assert.equal(G.tier,6);
    run(G,T.SUPER_SIZE_AT_S+T.TIMEOUT_PULL_S);
    assert.equal(G.won,true);assert.equal(G.goalRef.state,2);
    assert.ok(G.levelWinT>=limit-T.SUPER_SIZE_AT_S&&G.levelWinT<=limit+T.TIMEOUT_PULL_S+0.1,`won at ${G.levelWinT}`);
    const win=G.events.find(e=>e.kind==='win');assert.equal(win.timedOut,G.timedOut);
    // An idle player in town is far from the water tower, so the clock runs out and the tower flies in.
    if(mustTimeOut){assert.equal(G.timedOut,true);assert.ok(G.levelWinT>=limit);}
    const frozen=G.levelT;run(G,2);assert.equal(G.levelT,frozen,'the clock stops at the win');
  });
}

test('a level won before the clock runs out never super-sizes or times out',()=>{
  const G=game.createGame(1,'town',null,'normal');run(G,5);
  G.power=G.goalSize*1.05;game.checkTierUps(G);game.finishAbsorb(G,G.goalRef);
  assert.equal(G.won,true);assert.equal(G.timedOut,false);assert.equal(G.superSized,false);
  run(G,G.levelLimit);
  assert.equal(G.superSized,false);assert.equal(G.timedOut,false);assert.ok(Math.abs(G.levelWinT-5)<1e-6);
});

test('super size never shrinks a player who is already bigger, and the goal pull is idempotent',()=>{
  const G=game.createGame(2,'town',null,'quick');G.power=G.goalSize*2;
  game.startSuperSize(G);assert.equal(G.superT,0);assert.equal(G.power,G.goalSize*2);
  game.timeUp(G);const s=G.goalRef.state;game.timeUp(G);assert.equal(G.goalRef.state,s);
  assert.equal(G.absorbing.filter(o=>o===G.goalRef).length,1);
});

test('the goal bobs at its normal highlight size through the whole countdown (never an unbounded scale)',()=>{
  const G=game.createGame(3,'town',null,'quick');
  run(G,G.levelLimit-T.SUPER_SIZE_AT_S+0.1);
  assert.equal(G.superSized,true);assert.ok(G.highlighted.includes(G.goalRef));
  for(let s=0;s<T.SUPER_SIZE_AT_S-0.5;s+=0.5){
    run(G,0.5);
    if(G.goalRef.state!==0)break;
    assert.ok(G.goalRef.highlightT>0&&G.goalRef.highlightT<=T.HIGHLIGHT_S,`highlightT ${G.goalRef.highlightT} at ${G.levelT.toFixed(1)} s`);
  }
});

test('the last black hole swallows the player on Long',()=>{
  const reach=(mode)=>{
    const G=game.createGame(2,'universe',null,mode),g=G.goalRef,seen=[];G.listeners.push(e=>seen.push(e));
    G.power=G.goalSize*1.05;game.checkTierUps(G);G.pos.x=g.x+g.foot*0.5;G.pos.z=g.z;
    run(G,T.SWALLOW_S+T.SPIRAL_S_BIG+0.5);
    return {G,g,seen,win:seen.find(e=>e.kind==='win')};
  };
  const normal=reach('normal');
  assert.ok(normal.win,'normal: the level is won');assert.equal(normal.g.state,2,'normal: the black hole is swallowed');
  assert.ok(!normal.win.swallowed);assert.equal(normal.G.swallowed,false);
  const long=reach('long');
  assert.ok(long.win,'the run still ends');assert.equal(long.win.swallowed,true);assert.equal(long.G.swallowed,true);
  assert.equal(long.g.state,0,'the black hole is still there');
  assert.ok(Math.hypot(long.G.pos.x-long.g.x,long.G.pos.z-long.g.z)<1e-6,'pulled right into the middle');
  assert.ok(long.seen.some(e=>e.kind==='swallow'));
  const G=game.createGame(2,'galaxy',null,'long'),g=G.goalRef;G.power=G.goalSize*1.05;game.checkTierUps(G);G.pos.x=g.x;G.pos.z=g.z;
  run(G,T.SPIRAL_S_BIG+0.5);assert.equal(g.state,2);assert.equal(G.swallowed,false);
});

test('on Long, when the clock runs out on the last level, the black hole pulls you in',()=>{
  const G=game.createGame(2,'universe',null,'long'),seen=[];G.listeners.push(e=>seen.push(e));
  G.levelT=G.levelLimit-0.05;run(G,0.1);
  assert.equal(G.timedOut,true);assert.ok(G.swallowT>0,'swallow started');
  run(G,T.SWALLOW_S+0.2);
  const win=seen.find(e=>e.kind==='win');assert.ok(win&&win.swallowed&&win.timedOut);
  assert.ok(G.levelWinT<=G.levelLimit+T.SWALLOW_S+0.1);
});

test('Farm growth is earned while steering, never from idle time or an empty yard',()=>{
  const idle=game.createGame(59332,'town','teal','normal',null);
  run(idle,60);
  assert.deepEqual([idle.power,idle.hits,idle.tier,idle.farmSearch,idle.farmScraps],[T.START_POWER,0,1,0,0]);
  const empty=game.createGame(59332,'town','teal','normal',null);
  empty.nearby=(x,z,r,out)=>{out.length=0;return out;};
  empty.finger={down:true,x:empty.pos.x+120,z:empty.pos.z};
  empty.lastInputTick=0;
  run(empty,5);
  assert.ok(empty.farmGust);
  assert.deepEqual([empty.power,empty.tier,empty.hits],[T.START_POWER,1,0]);
  empty.finger.down=false;
  const item=empty.objs.find(o=>o.starterPickup);
  empty.nearby=(x,z,r,out)=>{out.length=0;item.x=x+3;item.z=z;out.push(item);return out;};
  run(empty,1);
  assert.equal(item.state,0,'lifted finger disables the wider pull');
  for(const theme of ['animals','all','beach']){
    const other=game.createGame(59332,'town','blue','normal',theme);
    other.finger={down:true,x:other.pos.x+70,z:other.pos.z};
    other.lastInputTick=0;
    run(other,4);
    assert.deepEqual([other.farmScraps,other.farmSearch,other.farmGust],[0,0,false]);
  }
});

test('a casual Farm sweep visibly grows from scraps and reaches F1 before clock help',()=>{
  for(const [width,height] of [[360,640],[1024,768]]){
    const g=game.createGame(59332,'town','teal','normal',null);
    const powers=[];
    g.listeners.push(e=>{if(e.kind==='absorb')powers.push(g.power);});
    for(let i=1;i<=30*60&&g.tier===1;i++){
      const t=i/60,cam={...g.camPos,pitch:g.camPitch,fov:T.FOV+g.fovPunch,aspect:width/height};
      game.screenToGround(cam,width*(.5+.38*Math.sin(2.3*t)),height*(.51+.36*Math.sin(1.64*t+.9)),width,height,g.finger);
      g.lastInputTick=g.tick;g.finger.down=true;
      game.stepGame(g);
    }
    assert.equal(g.tier,2);
    assert.ok(g.hits>=5 && !g.superSized && !g.timedOut);
    assert.ok(powers[0]>T.START_POWER && powers[0]<T.TIER_THRESHOLDS[0]);
    assert.ok(g.power>=T.TIER_THRESHOLDS[0]);
  }
});

test('a sustained F1 sweep can reach one growing pickup, never dust or a car',()=>{
  function yard(theme=null) {
    const g=game.createGame(31693,'town','teal','normal',theme);
    g.power=1.15;g.tier=2;g.lastInputTick=0;
    g.finger={down:true,x:g.pos.x+200,z:g.pos.z};
    const objects=['leaf','chair','chair','car'].map(id=>{
      const o=g.objs.find(o=>o.type.id===id && !o.used);
      o.used=true;return o;
    });
    g.nearby=(x,z,range,out)=>{
      out.length=0;
      for(const [i,o] of objects.entries()){
        if(!o.state){o.x=x;o.z=z+(i===0?3:4.75);}
        out.push(o);
      }
      return out;
    };
    return {g,objects};
  }
  const {g,objects}=yard();
  run(g,1.5);
  assert.equal(g.hits,0);
  assert.ok(g.farmSweep>1.25);
  g.finger.down=false;
  run(g,1);
  assert.equal(g.farmSweep,0);
  assert.equal(g.power,1.15);
  assert.ok(objects.every(o=>!o.state));
  g.finger.down=true;
  run(g,2.9);
  assert.equal(g.hits,1);
  assert.ok(g.power>1.15);
  assert.equal(objects.filter(o=>o.state===2 && o.type.id==='chair').length,1);
  assert.equal(objects[0].state,0);
  assert.equal(objects[3].state,0);
  const idle=yard(),still=yard(),other=yard('animals'),rush=yard();
  idle.g.lastInputTick=-1;
  still.g.finger.x=still.g.pos.x;
  game.beginRush(rush.g,20270101);
  for(const row of [idle,still,other,rush]) {
    run(row.g,5);
    assert.equal(row.g.farmSweep,0);
    assert.equal(row.g.hits,0);
    assert.ok(row.objects.every(o=>!o.state));
  }
});

test('Farm guidance keeps a reachable target until a liftable car takes priority',()=>{
  const select=vm.runInNewContext(readFileSync(new URL('../src/game/farm-guide.js',import.meta.url),'utf8')+'\nfarmTarget;', {TUNING:T});
  const g=game.createGame(19271,'town','teal','normal',null);
  const o=(id,size,d)=>({type:{id},size,x:g.pos.x+d,z:g.pos.z,state:0});
  const leaf=o('leaf',.4,2),chair=o('chair',1,9),other=o('chair',1.05,10);
  const car=o('car',4.25,26),big=o('car',4.8,6),table=o('table',2.7,8);
  g.nearby=(x,z,r,out)=>out.push(leaf,chair,other,car,big,table);
  const pick=target=>select(g,{id:'car'},target,[]);
  g.lastInputTick=1;
  assert.equal(pick(),null);
  g.tier=2;g.power=1.15;
  assert.equal(pick(),chair);
  // A leaf counts for the collection even when it no longer grows the funnel.
  assert.equal(select(g,{id:'leaf'},null,[]),chair);
  assert.equal(pick(other),other);
  other.state=1;
  assert.equal(pick(other),chair);
  g.tier=3;g.power=3;
  assert.equal(pick(chair),table);
  g.power=4.25;
  assert.equal(pick(table),car);
  g.absorbing.push(car);car.state=1;
  assert.equal(pick(car),null);
  g.absorbing.length=0;car.state=2;
  assert.equal(pick(car),table);
  table.z+=150;
  assert.equal(pick(table),null);
  g.power=5;
  assert.equal(pick(),big);
  g.levelT=80;
  assert.equal(pick(big),null);
  g.levelT=20;
  for(const changed of [{rush:{}},{theme:'animals'},{theme:'beach'},{stage:'solar'},{superSized:true},{lastInputTick:-1}])
    assert.equal(select({...g,...changed},{id:'car'},big,[]),null);
});
