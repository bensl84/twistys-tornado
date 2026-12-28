function createSkins(readStore, writeStore) {
  const key = 'twisty-skins-v1';
  const buildings = new Set('shed house bighouse barn silo church elevator gingerhouse igloo icecastle castle tower kiosk hotel lifeguard'.split(' '));
  const planets = new Set([...SOLAR_ORBITS.map(body => body.id), 'pluto', 'gasdwarf', 'giant', 'g_rogue', 'g_iceworld']);
  const worlds = [null, ...TUNING.THEME_ORDER, 'all'];
  let saved;
  try { saved = JSON.parse(readStore(key, '{}')); } catch { /* damaged save */ }
  const count = (value, max) => Number.isSafeInteger(value) && value > 0 ? Math.min(value, max) : 0;
  // Each unlocked destination proves completion of the preceding campaign.
  const prior = count(Number(readStore('twisty-loop-v1', '0')), worlds.length);
  const state = {
    buildings: count(saved?.buildings, 100), planets: count(saved?.planets, 100),
    combo: count(saved?.combo, 25),
    wins: worlds.filter((theme, i) => i < prior || (Array.isArray(saved?.wins) && saved.wins.includes(theme))),
    selected: 'Classic'
  };
  const choices = [
    ['Classic', '🌪️', '#b2e9de', 'Original colors', () => 1, 1],
    ['Fire', '🔥', '#ff5400', 'Buildings', () => state.buildings, 100],
    ['Electric', '⚡', '#00caff', 'Best combo', () => state.combo, 25],
    ['Ice', '❄️', '#d9ffff', 'Finish Snow Town', () => Number(state.wins.includes('snow')), 1],
    ['Gold', '🏆', '#ffca12', 'Towns finished', () => state.wins.length, worlds.length],
    ['Galaxy', '🌌', '#bf26ff', 'Planets', () => state.planets, 100]
  ];
  const list = () => choices.map(([name, icon, color, goal, progress, total]) => ({
    name, icon, color, goal, value: progress(), total, unlocked: progress() === total
  }));
  if (list().some(item => item.name === saved?.selected && item.unlocked)) state.selected = saved.selected;
  const earned = new Set(list().filter(item => item.unlocked).map(item => item.name));
  const save = () => {
    writeStore(key, JSON.stringify(state));
    const unlocked = list().filter(item => item.unlocked && !earned.has(item.name));
    for (const item of unlocked) earned.add(item.name);
    return unlocked.map(item => item.name);
  };
  function pickup(G, o, combo) {
    const best = Math.max(state.combo, count(combo, 25));
    const building = buildings.has(o.type.id) && state.buildings < 100;
    const planet = planets.has(o.type.id) && state.planets < 100;
    if (!building && !planet && best === state.combo) return;
    state.combo = best;
    if (building) state.buildings++;
    if (planet) state.planets++;
    return save();
  }
  function completed(theme) {
    if (!worlds.includes(theme) || state.wins.includes(theme)) return;
    state.wins.push(theme);
    return save();
  }
  let current, renderer, open;
  function apply(G, R) {
    G.skin = state.selected;
    current = G;
    renderer = R;
    if (state.selected === 'Classic') return R.setColor(G.colorId);
    const tint = parseInt(list().find(item => item.name === state.selected).color.slice(1), 16);
    const base = TUNING.COLORS[G.colorId];
    // Keep the tapped start color as a quarter of the final shade.
    const channel = shift => Math.round((3 * ((tint >> shift) & 255) + ((base >> shift) & 255)) / 4);
    const id = 'skin-' + state.selected + '-' + G.colorId;
    TUNING.COLORS[id] = channel(16) << 16 | channel(8) << 8 | channel(0);
    R.setColor(id);
  }
  function select(name) {
    if (!list().some(item => item.name === name && item.unlocked)) return false;
    state.selected = name;
    save();
    if (renderer) apply(current, renderer);
    if (open) updateLabel();
    return true;
  }
  function updateLabel() {
    const item = list().find(entry => entry.name === state.selected);
    open.textContent = item.icon + ' ' + (item.name === 'Classic' ? 'Skins' : item.name) + ' ›';
    open.setAttribute('aria-label', 'Tornado skins, ' + item.name + ' selected');
  }
  function browse() {
    const dialog = document.createElement('dialog');
    dialog.id = 'skin-picker';
    dialog.setAttribute('aria-labelledby', 'skin-heading');
    dialog.innerHTML = '<header><strong id="skin-heading">Tornado skins</strong><button type="button" class="book-link">Done</button></header>' +
      '<p>Chain 5 pickups to use a power in town. Rush keeps the same combo gust for every skin.</p><section></section>';
    dialog.querySelector('button').onclick = () => dialog.close();
    for (const item of list()) {
      const card = document.createElement('button');
      card.type = 'button';
      card.disabled = !item.unlocked;
      card.style.setProperty('--accent', item.color);
      card.setAttribute('aria-pressed', String(state.selected === item.name));
      const detail = item.unlocked ?
        (state.selected === item.name ? '✓ ' : '') + (POWER_NAMES[item.name] || 'Original colors') :
        item.goal + (item.total > 1 ? ' · ' + item.value + '/' + item.total : '');
      card.innerHTML = '<span aria-hidden="true">' + item.icon + '</span>' + item.name + '<small>' + detail + '</small>';
      if (!item.unlocked) {
        const bar = document.createElement('progress');
        bar.max = item.total;
        bar.value = item.value;
        bar.setAttribute('aria-label', item.goal);
        card.append(bar);
      }
      card.onclick = () => { if (select(item.name)) dialog.close(); };
      dialog.querySelector('section').append(card);
    }
    dialog.addEventListener('touchmove', event => event.stopPropagation());
    dialog.onclose = () => { dialog.remove(); open.focus(); };
    document.body.append(dialog);
    dialog.showModal();
  }
  if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = `
      #skins-open { padding:6px 10px; white-space:nowrap; }
      #skin-picker { width:min(430px,88vw); max-height:80vh; max-height:80dvh; padding:0 14px 14px;
        overflow:auto; touch-action:pan-y; border:1px solid #86bcb9; border-radius:24px; background:#092234; color:#fff8e7; }
      #skin-picker::backdrop { background:#03121dcc; }
      #skin-picker header { display:flex; align-items:center; justify-content:space-between; position:sticky;
        top:0; padding:10px 0; background:#092234; font-size:21px; z-index:1; }
      #skin-picker p { margin:0 0 12px; font:15px/1.35 system-ui; color:#cde7ee; }
      #skin-picker section { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
      #skin-picker section button { display:grid; justify-items:center; align-content:center; gap:5px;
        border:2px solid #ffffff24; background:radial-gradient(ellipse at top,#ffffff19,transparent),#123246;
        border-radius:18px; padding:10px 3px; color:#fff8e7; font:bold 17px system-ui; cursor:pointer; }
      #skin-picker section button:disabled { opacity:1; cursor:default; }
      #skin-picker section button[aria-pressed=true] { border-color:var(--accent); background:#20505b; }
      #skin-picker button:focus-visible { outline:3px solid #ffd447; outline-offset:2px; }
      #skin-picker span { font-size:30px; text-shadow:0 0 14px var(--accent); }
      #skin-picker small { font:600 13px system-ui; color:#dbf6ff; }
      #skin-picker progress { width:82%; height:7px; accent-color:var(--accent); }`;
    document.head.append(style);
    open = document.createElement('button');
    open.id = 'skins-open';
    open.type = 'button';
    open.className = 'book-link';
    open.setAttribute('aria-haspopup', 'dialog');
    open.onclick = browse;
    updateLabel();
    document.getElementById('start-tools').append(open);
  }
  return { apply, pickup, completed, select, list };
}
