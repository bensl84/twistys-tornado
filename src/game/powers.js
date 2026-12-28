// Town abilities use the same eligibility, collection and scoring path as a
// normal pull. No effect can finish a level, buy time or multiply a bonus.
const POWER_NAMES = {Fire:'Fire trail',Electric:'Chain lightning',Ice:'Freeze & shatter',Gold:'Gold +50',Galaxy:'Gravity well'};
const POWER_SECONDS = 1.5;
function triggerPower(G,o) {
  if(G.stage!=='town' || !POWER_NAMES[G.skin] || G.comboCount%5 || o.assisted ||
      G.levelT<G.nextPower || G.superSized || G.timedOut || G.won) return;
  const burst=G.burst={kind:G.skin, start:G.levelT, targets:[], path:[], lastMark:-1, remaining:3};
  G.nextPower=G.levelT+4;
  if(G.rush) return; // Rush always keeps the original shared three-object gust.
  if(G.skin==='Gold') { G.points+=50; G.gold+=50; }
  if(G.skin==='Electric' || G.skin==='Ice') {
    const radius=G.funnelR()*(G.skin==='Ice'?4.8:5.8);
    const candidates=G.nearby(G.pos.x,G.pos.z,radius,[]);
    const distance=o=>Math.hypot(o.x-G.pos.x,o.z-G.pos.z);
    candidates.sort((a,b)=>distance(a)-distance(b));
    for(const target of candidates) {
      if(distance(target)>radius) break;
      if(assist(G,target,burst,G.skin) && G.skin==='Ice') target.frozen=.42;
      if(!burst.remaining) break;
    }
  }
}
function assist(G,o,effect,kind) {
  if(!effect.remaining || o.state || o.size>G.power || o===G.goalRef || G.rush || G.won || G.timedOut) return false;
  o.assisted=kind;
  effect.remaining--;
  if(effect.targets) effect.targets.push(o);
  beginAbsorb(G,o,Math.hypot(o.x-G.pos.x,o.z-G.pos.z));
  return true;
}
function stepPowers(G) {
  if(G.stage!=='town') return;
  if(G.won || G.timedOut) { G.burst=null; G.sisters=null; return; }
  const fr=G.funnelR(), burst=G.burst;
  if(burst) {
    const age=G.levelT-burst.start;
    if(age>=POWER_SECONDS) G.burst=null;
    else if(burst.kind==='Fire') {
      // At most ten moving embers, each fading after half a second.
      const path=burst.path;
      while(path.length && age-path[0].at>.54) path.shift();
      if(age-burst.lastMark>=.06) {
        path.push({x:G.pos.x,z:G.pos.z,at:age});
        burst.lastMark=age;
      }
      if(!G.rush && burst.remaining) {
        for(const p of path) {
          const r=fr*2.85;
          for(const o of G.nearby(p.x,p.z,r,G.powerNear)) {
            if(Math.hypot(o.x-p.x,o.z-p.z)<r) assist(G,o,burst,'Fire');
            if(!burst.remaining) break;
          }
          if(!burst.remaining) break;
        }
      }
    } else if(!G.rush && burst.kind==='Galaxy' && burst.remaining) {
      const radius=fr*(2+4*Math.sin(Math.PI*age/POWER_SECONDS));
      for(const o of G.nearby(G.pos.x,G.pos.z,radius,G.powerNear)) {
        if(Math.hypot(o.x-G.pos.x,o.z-G.pos.z)<radius) assist(G,o,burst,'Galaxy');
        if(!burst.remaining) break;
      }
    }
  }
  // One split per F5, including a short outward and inward spiral. The
  // funnels use the same coordinates for drawing and pickup collisions.
  if(G.tier>=6 && !G.split && G.lastInputTick>=0) {
    G.split=true;
    G.sisters={start:G.levelT,remaining:9,eyes:[{},{},{}]};
  }
  const orbit=G.sisters;
  if(!orbit) return;
  const t=G.levelT-orbit.start;
  if(t>=4.5) {G.sisters=null;return;}
  const spread=clamp(Math.min(t/.55,(4.5-t)/.85),0,1);
  orbit.scale=spread*(2-spread);
  const r=fr*3.55*orbit.scale;
  for(let i=0;i<3;i++) {
    const a=i*TAU/3+t*2.15, eye=orbit.eyes[i];
    eye.x=G.pos.x+Math.cos(a)*r;
    eye.z=G.pos.z+Math.sin(a)*r;
    if(G.rush || !orbit.remaining || spread<.65) continue;
    const reach=fr*.83;
    for(const o of G.nearby(eye.x,eye.z,reach,G.powerNear)) {
      if(Math.hypot(o.x-eye.x,o.z-eye.z)<reach) assist(G,o,orbit,'F5');
      if(!orbit.remaining) break;
    }
  }
}
