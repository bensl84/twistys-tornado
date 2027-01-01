// Keep the direction on the playfield, away from the steering target. Once
// a player has brought a wave ashore, leave the next goal to the regular HUD.
function shoreHint(game) {
  if(game.won || game.timedOut || game.superSized || game.levelT>18) return '';
  if(game.flood>0 && game.waveNumber===1) {
    const count=game.waveCaught;
    return count ? 'Wave swept up '+count+'!' : 'Flood! Sweep the sand';
  }
  if(game.waveNumber) return '';
  if(game.wet) return game.soak>=.18?'↓ Drag back to flood the beach':'Waterspout!';
  return '↑ Drag into the waves';
}

function nextGoal(book,page) {
  const goals=Discoveries.goals(book,page);
  const next=goals.find(goal=>!goal.done);
  if(next)return next.label+' · '+next.progress+'/'+next.target;
  const items=Discoveries.pages(book)[page].items;
  const missing=items.find(item=>!item.found);
  return missing?'Find the '+missing.name.toLowerCase():'★ Collection complete';
}
