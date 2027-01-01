// The book records the destination. Pick a real, liftable step on the way
// there. A nearby car takes precedence over another growth pickup.
function farmTarget(g, goal, current, nearby) {
  if (!goal || g.stage!=='town' || g.theme || g.rush || g.tier<2 || g.lastInputTick<0 ||
      g.superSized || g.timedOut || g.won || g.levelLimit-g.levelT<=TUNING.SUPER_SIZE_AT_S) return null;
  if (g.absorbing.some(o=>o.type.id===goal.id || o.size>=g.power*TUNING.DUST_FRAC)) return null;
  const range = Math.min(80,Math.max(30,g.camDist*1.4));
  let best = null, cost = Infinity;
  g.nearby(g.pos.x,g.pos.z,range,nearby);
  for (const o of nearby) {
    if (o.state!==0 || o.size>g.power || o===g.goalRef) continue;
    // After F1 leaves still count in the book, but they're often dust.
    // Show how to grow instead of aiming the player at another tiny leaf.
    const quest = goal.id!=='leaf' && o.type.id===goal.id;
    if (!quest && o.size<g.power*TUNING.DUST_FRAC) continue;
    const d = Math.hypot(o.x-g.pos.x,o.z-g.pos.z);
    if (d>range) continue;
    // Keep the current target through small camera and direction changes.
    const weight = (quest ? 0 : range) + (o===current ? d*.55 : d);
    if (weight<cost) { best=o; cost=weight; }
  }
  return best;
}

function createFarmGuide(THREE) {
  const hint=document.getElementById('farm-guide'), marker=document.getElementById('farm-marker');
  const needle=document.getElementById('farm-bearing'), live=document.getElementById('farm-status');
  const point=new THREE.Vector3(), nearby=[], announced=new Set();
  const directions=['up','up and right','right','down and right','down','down and left','left','up and left'];
  let goal, target, since, nextScan;
  function hide() {
    if (!hint.hidden) hint.hidden=true;
    if (!marker.hidden) marker.hidden=true;
    if (live.textContent) live.textContent='';
  }
  function reset() {
    hide();
    goal=target=null;
    since=nextScan=0;
    announced.clear();
    live.textContent='';
  }
  function track(quest) {
    const previous=goal;
    goal=quest && (quest.id==='leaf' || quest.id==='chair' || quest.id==='car') ? quest : null;
    if (goal?.id!==previous?.id) {
      target=null;
      nextScan=0;
      hide();
    }
    return !!goal;
  }
  function grew(g) { since=g.levelT; nextScan=0; }
  function update(g,renderer,readout) {
    if (!goal) return;
    const count=goal.progress+'/'+goal.target;
    const leaves=goal.id==='leaf';
    const label=(leaves ? 'Leaves ' : goal.id==='car' ? 'Car ' : 'Chairs ')+count;
    if (g.superSized || g.won || g.levelLimit-g.levelT<=TUNING.SUPER_SIZE_AT_S ||
        g.absorbing.some(o=>o.type.id===goal.id)) {
      target=null;
      readout('hud-quest',label);
      hide();
      return;
    }
    if (g.levelT>=nextScan || target?.state) {
      target=farmTarget(g,goal,target,nearby);
      nextScan=g.levelT+.25;
    }
    const ready=!leaves && target?.type.id===goal.id;
    const progress=leaves ? label : label+' · Grow first';
    readout('hud-quest',ready || (leaves && g.tier===1) ? goal.label+' · '+count : progress);
    // Give successful steering space. Show a growth step only after a lull.
    if (!target || (!ready && g.levelT-since<1)) { hide(); return; }
    const name=Discoveries.itemName(target.type.id);
    const dx=target.x-g.pos.x, dz=target.z-g.pos.z;
    const angle=Math.atan2(dx,-dz*Math.sin(g.camPitch));
    const direction=directions[(Math.round(angle*4/Math.PI)+8)%8];
    const instruction='Drag '+direction+' toward the '+name.toLowerCase()+(ready ? '' : ' to grow');
    readout('farm-action',ready ? 'DRAG TOWARD' : 'DRAG TO GROW');
    readout('farm-name',name);
    if (hint.getAttribute('aria-label')!==instruction) hint.setAttribute('aria-label',instruction);
    const phase=ready ? goal.id : 'grow';
    if (!announced.has(phase)) { announced.add(phase); live.textContent=instruction; }
    hint.hidden=false;
    needle.style.transform='rotate('+angle.toFixed(3)+'rad)';
    const {camera,width,height}=renderer;
    point.set(target.x,target.size*.35,target.z).project(camera);
    const x=(point.x+1)*width/2, y=(1-point.y)*height/2;
    marker.hidden=!(Math.abs(point.z)<1 && x>24 && x<width-24 && y>24 && y<height-99 &&
      (x>254 || y>206));
    if (!marker.hidden) marker.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
  }
  return {reset,track,grew,hide,update};
}
