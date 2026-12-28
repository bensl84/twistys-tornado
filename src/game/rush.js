// Use the local calendar so retries in the same town have the same layout all day.
function rushDay(date = new Date()) {
  return date.getFullYear()*10000 + (date.getMonth()+1)*100 + date.getDate();
}
function beginRush(G, day) {
  G.rush = { day, bonus:false, target: [12,16,20][day%3] };
  G.levelLimit = 60;
  // Start at F1 so a player can immediately sweep up street furniture.
  G.power = Math.max(1.55, G.stageDef.thresholds()[0]);
  G.tier = 2;
}
const COMBO_WINDOW = 3;
function scorePickup(G, o) {
  if (G.lastInputTick < 0 || G.timedOut || G.won) return;
  G.comboCount = G.levelT < G.comboUntil ? G.comboCount+1 : 1;
  G.comboUntil = G.levelT + COMBO_WINDOW;
  G.bestChain = Math.max(G.bestChain, G.comboCount);
  G.multiplier = Math.min(5, 1 + Math.floor(G.comboCount / 5));
  G.points += 10 * o.type.tier * G.multiplier;
  G.hits++;
  triggerPower(G,o);
  if (!G.rush) return;
  if (!G.rush.bonus && G.hits >= G.rush.target) {
    G.rush.bonus = true;
    G.levelLimit += 8;
    G.emit('rushBonus', {});
  }
  // A combo gust pulls at most three extra nearby objects through normal physics.
  if (G.comboCount % 5 || !G.finger.down) return;
  const radius = G.funnelR()*4;
  const nearby = G.nearby(G.pos.x,G.pos.z,radius,[]);
  let pulled = 0;
  for (const other of nearby) {
    if (other.state !== 0 || other.size > G.power) continue;
    const d = Math.hypot(other.x-G.pos.x,other.z-G.pos.z);
    if (d > radius) continue;
    if(G.burst && G.burst.targets.length<3) G.burst.targets.push(other);
    beginAbsorb(G,other,d);
    if (++pulled === 3) break;
  }
}
