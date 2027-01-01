// Only the invitation expires on a timer. The way back and the reward
// follow the player's first crossing, even for a late or interrupted drag.
function createShoreGuide(learned, remember, announce) {
  let game, rewardUntil, caught, lastCue;
  let hits, lastTime, lastMove, searching, reminded, showing;
  function reset() {
    game=null;
    rewardUntil=0;
    caught=0;
    lastCue=0;
    hits=lastTime=searching=0;
    lastMove=-Infinity;
    reminded=showing=false;
    announce('');
  }
  // Count active steering, never a parked finger. A short lift can be
  // part of a sweep or the start of the steady hold that gets us home.
  function returnHint(g) {
    if (g.rush || g.theme!=='beach') return '';
    const dt=Math.min(.25,g.levelT-lastTime);
    lastTime=g.levelT;
    const pickup=hits!==g.hits || g.absorbing.length;
    hits=g.hits;
    const holding=g.finger.down && g.finger.shoreAt;
    const moving=g.finger.down && g.lastInputTick>=0 && (g.tick-g.lastInputTick)*DT<.35;
    if (moving || holding) lastMove=g.levelT;
    // A catch on the way home is not landfall. Only sustain a cue
    // already on screen, and only while the return hold is armed.
    if (!g.wet || (pickup && !(showing && holding)) || g.levelT-lastMove>2) {
      searching=0;
      showing=false;
      return '';
    }
    if (!reminded && moving && !holding) {
      searching+=dt;
      if (searching>=8.5) {
        reminded=showing=true;
        announce('Lift your finger, then hold near the bottom center until you reach sand.');
      }
    }
    return showing ? '↓ Lift, then hold at bottom center until you reach sand' : '';
  }
  function hint(g) {
    if (g!==game) { reset(); game=g; }
    if (g.won || g.timedOut || g.superSized || g.levelLimit-g.levelT<=TUNING.SUPER_SIZE_AT_S) return '';
    if (!learned && g.waveNumber) {
      learned=true;
      remember();
      rewardUntil=g.levelT+2.5;
      announce('Flood! Your wave sweeps up small objects on the sand.');
    }
    if (g.levelT<rewardUntil) {
      if (g.waveNumber===1) caught=g.waveCaught;
      return caught ? 'Wave swept up '+caught+'!' : 'Flood! Sweep the sand';
    }
    if (learned) return returnHint(g);
    if (g.wet) {
      const back='Pull down and hold to flood the beach';
      if (lastCue<2) { lastCue=2; announce('Waterspout! '+back); }
      return '↓ '+back;
    }
    if (g.levelT>18 || lastCue===2) return '';
    if (!lastCue) { lastCue=1; announce('Drag into the waves'); }
    return '↑ Drag into the waves';
  }
  return {hint,reset, get rewarding() { return !!game && game.levelT<rewardUntil; }};
}

function nextGoal(book,page) {
  const goals=Discoveries.goals(book,page);
  const next=goals.find(goal=>!goal.done);
  if(next)return next.label+' · '+next.progress+'/'+next.target;
  const items=Discoveries.pages(book)[page].items;
  const missing=items.find(item=>!item.found);
  return missing?'Find the '+missing.name.toLowerCase():'★ Collection complete';
}
