// A page records each kind of completed pickup once. Only challenges need repeat counts.
const Discoveries = (() => {
  const worlds = [{ name: 'Farm city', icon: '🌪️' },
    ...TUNING.THEME_ORDER.map(key => TUNING.THEMES[key]), TUNING.THEME_MIX];
  const beach = worlds.length;
  worlds.push(BEACH_INFO);
  const space = worlds.length;
  const catalog = worlds.map((world, i) => {
    if(i===beach) return BEACH_TYPES;
    const theme = themeForLoop(i);
    return TYPES.filter(type => !type.theme || type.theme === theme || theme === 'all');
  });
  catalog.push([...SPACE_TYPES, ...GALAXY_TYPES, ...UNIVERSE_TYPES]);
  worlds.push({ name: 'Space', icon: '🌌' });
  const labels = {
    beachball:['Beach ball','🏐'], pail:['Sand bucket','🪣'], float:['Swim ring','🛟'],
    surfboard:['Surfboard','🏄'], parasol:['Beach umbrella','⛱️'], jetski:['Jet ski','🌊'],
    kiosk:['Beach kiosk','🍦'], palm:['Palm tree','🌴'], lifeguard:['Guard tower','🛟'],
    catamaran:['Catamaran','⛵'],hotel:['Beach hotel','🏨'],yacht:['Yacht','🛥️'],
    wheel:['Ferris wheel','🎡'],cruise:['Cruise ship','🛳️'],
    leaf:['Leaf','🍂'],
    paper:['Paper','📄'],
    trash:['Scrap','🗑️'],
    chair:['Chair','🪑'],
    can:['Can','🥫'],
    mailbox:['Mailbox','📫'],
    fence:['Fence','🪵'],
    table:['Table','🪑'],
    dumpster:['Dumpster','🗑️'],
    tramp:['Trampoline','🤸'],
    shed:['Shed','🏚️'],
    car:['Car','🚗'],
    boat:['Boat','⛵'],
    rv:['Camper','🚐'],
    pine:['Pine tree','🌲'],
    bus:['Bus','🚌'],
    tree:['Tree','🌳'],
    house:['House','🏠'],
    bighouse:['Big house','🏡'],
    barn:['Barn','🛖'],
    silo:['Silo','🏭'],
    church:['Church','⛪'],
    elevator:['Grain elevator','🏗️'],
    chick:['Chick','🐥'],
    puppy:['Puppy','🐶'],
    sheep:['Sheep','🐑'],
    pig:['Pig','🐷'],
    cow:['Cow','🐄'],
    horse:['Horse','🐴'],
    elephant:['Elephant','🐘'],
    giraffe:['Giraffe','🦒'],
    dinoegg:['Dino egg','🥚'],
    babydino:['Baby dino','🦕'],
    raptor:['Raptor','🦖'],
    stego:['Stegosaurus','🦕'],
    trex:['T. rex','🦖'],
    bronto:['Brontosaurus','🦕'],
    gumdrop:['Gumdrop','🍬'],
    lollipop:['Lollipop','🍭'],
    cupcake:['Cupcake','🧁'],
    donut:['Donut','🍩'],
    candycane:['Candy cane','🍭'],
    gingerhouse:['Gingerbread house','🏠'],
    snowball:['Snowball','❄️'],
    penguin:['Penguin','🐧'],
    snowman:['Snowman','☃️'],
    igloo:['Igloo','🧊'],
    icecastle:['Ice castle','🏰'],
    helmet:['Helmet','🪖'],
    knight:['Knight','⚔️'],
    catapult:['Catapult','🏹'],
    dragon:['Dragon','🐉'],
    castle:['Castle','🏰'],
    rock_s:['Small asteroid','🪨'],
    rock_m:['Asteroid','🪨'],
    rock_l:['Big asteroid','☄️'],
    satellite:['Satellite','🛰️'],
    rocket:['Rocket','🚀'],
    comet:['Comet','☄️'],
    station:['Space station','🛸'],
    pluto:['Pluto','🪐'],
    moon:['Moon','🌙'],
    mercury:['Mercury','🪐'],
    mars:['Mars','🔴'],
    bigmoon:['Big moon','🌕'],
    venus:['Venus','🪐'],
    earth:['Earth','🌎'],
    icemoon:['Ice moon','🧊'],
    neptune:['Neptune','🔵'],
    gasdwarf:['Gas dwarf','🪐'],
    uranus:['Uranus','🪐'],
    saturn:['Saturn','🪐'],
    jupiter:['Jupiter','🪐'],
    giant:['Giant planet','🪐'],
    dwarfstar:['Dwarf star','⭐'],
    sun:['Sun','☀️'],
    tower: ['Water tower', '🗼'],
  };
  const skyNames = [
    'Rogue planet', 'Ice world', 'Brown dwarf', 'Wisp', 'Red dwarf', 'White dwarf',
    'Yellow star', 'Orange star', 'Blue star', 'Orange giant', 'Red giant', 'Star cluster',
    'Nebula', 'Supergiant', 'Pulsar', 'Large star cluster', 'Blue supergiant', 'Giant nebula',
    'Supernova', 'Small black hole', 'Globular cluster', 'Hypergiant', 'Galactic core',
    'Cosmic speck', 'Dwarf galaxy', 'Irregular galaxy', 'Lenticular galaxy', 'Small spiral',
    'Ring galaxy', 'Barred spiral', 'Galactic bulge', 'Spiral galaxy', 'Elliptical galaxy',
    'Large irregular', 'Galaxy pair', 'Large spiral', 'Giant elliptical', 'Quasar', 'Galaxy group',
    'Bright quasar', 'Giant spiral', 'Galaxy cluster', 'Galaxy wall', 'Supercluster', 'Great attractor', 'Black hole',
  ];
  [...GALAXY_TYPES, ...UNIVERSE_TYPES].forEach(({ id }, index) => {
    labels[id] = [skyNames[index], id.startsWith('g_') ? '✨' : '🌌'];
  });
  const quests = [
    [['leaf', 4, 'Sweep up 4 leaves'], ['chair', 2, 'Lift 2 chairs'], ['car', 1, 'Catch a car']],
    [['chick', 4, 'Find 4 chicks'], ['cow', 2, 'Scoop up 2 cows'], ['giraffe', 1, 'Catch a giraffe']],
    [['dinoegg', 4, 'Gather 4 dino eggs'], ['raptor', 2, 'Catch 2 raptors'], ['trex', 1, 'Find a T. rex']],
    [['gumdrop', 4, 'Gather 4 gumdrops'], ['cupcake', 2, 'Eat 2 cupcakes'], ['gingerhouse', 1, 'Find a gingerbread house']],
    [['snowball', 4, 'Catch 4 snowballs'], ['snowman', 2, 'Pick up 2 snowmen'], ['icecastle', 1, 'Lift an ice castle']],
    [['helmet', 4, 'Find 4 helmets'], ['catapult', 2, 'Lift 2 catapults'], ['dragon', 1, 'Catch a dragon']],
    [['penguin', 1, 'Find a penguin'], ['lollipop', 2, 'Gather 2 lollipops'], ['bronto', 1, 'Catch a brontosaurus']],
    [['parasol', 3, 'Lift 3 beach umbrellas'], ['jetski', 2, 'Catch 2 jet skis'], ['wheel', 1, 'Spin off the Ferris wheel']],
    [['rock_s', 4, 'Gather 4 small asteroids'], ['g_reddwarf', 2, 'Catch 2 red dwarfs'], ['u_spiral', 1, 'Swallow a spiral galaxy']],
  ];
  const limits = catalog.map((types, i) => new Map(types.map(({ id }) =>
    [id, quests[i].find(([key]) => key === id)?.[1] || 1])));

  // Save by stable object ID. Cap each counter, including untrusted values from older saves.
  function create(raw) {
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch { raw = null; }
    }
    // The final page in 1.2 was Space. Insert an empty Beach page before it.
    if(Array.isArray(raw) && raw.length===space) raw=[...raw.slice(0,beach),{},raw[beach]];
    return limits.map((limit, i) => {
      const saved = {};
      for (const [id, max] of limit) {
        const value = raw?.[i]?.[id];
        if (Number.isSafeInteger(value) && value > 0) saved[id] = Math.min(max, value);
      }
      return saved;
    });
  }
  function collect(state, i, id) {
    const limit = limits[i]?.get(id);
    if (!limit) return false;
    const count = state[i][id] || 0;
    if (count >= limit) return false;
    state[i][id] = count + 1;
    return true;
  }
  function goals(state, i) {
    return quests[i].map(([id, target, label]) => {
      const progress = state[i][id] || 0;
      return { id, label, progress, target, done: progress === target };
    });
  }
  function pages(state) {
    return worlds.map(({ name, icon }, i) => ({
      name, icon, challenges: goals(state, i),
      items: catalog[i].map(({ id }) => ({
        id, name: labels[id][0], icon: labels[id][1], found: !!state[i][id],
      })),
    }));
  }
  return { create, collect, pages, goals, beach, space, worlds, itemName: id => labels[id][0] };
})();
