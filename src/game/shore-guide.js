// Only the invitation expires on a timer. The way back and the reward
// follow the player's first crossing, even for a late or interrupted drag.
function createShoreGuide(learned, remember, announce) {
  let game, rewardUntil, caught, lastCue;
  function reset() {
    game=null;
    rewardUntil=0;
    caught=0;
    lastCue=0;
    announce('');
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
    if (learned) return '';
    if (g.wet) {
      const back='Pull down and hold to flood the beach';
      if (lastCue<2) { lastCue=2; announce('Waterspout! '+back); }
      return '↓ '+back;
    }
    if (g.levelT>18 || lastCue===2) return '';
    if (!lastCue) { lastCue=1; announce('Drag into the waves'); }
    return '↑ Drag into the waves';
  }
  return {hint,reset};
}

function nextGoal(book,page) {
  const goals=Discoveries.goals(book,page);
  const next=goals.find(goal=>!goal.done);
  if(next)return next.label+' · '+next.progress+'/'+next.target;
  const items=Discoveries.pages(book)[page].items;
  const missing=items.find(item=>!item.found);
  return missing?'Find the '+missing.name.toLowerCase():'★ Collection complete';
}
