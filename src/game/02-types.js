// =====================================================================================================
// OBJECT TYPES — the absorb ladder. size = characteristic dimension in meters (what "power" is compared to).
// =====================================================================================================
const TYPES = [
  { id: 'leaf',    tier: 1, size: 0.42, foot: 0.22, blocks: false, colors: [0xe8a63a, 0xd4562a, 0xe6c84a, 0xf0b040, 0xc9762a, 0xf2e07a] },
  { id: 'paper',   tier: 1, size: 0.42, foot: 0.25, blocks: false, colors: [0xf4f1e6, 0xe8e2cf, 0xf7f7f7] },
  { id: 'trash',   tier: 1, size: 0.62, foot: 0.3, blocks: false, colors: [0x2b2b2e, 0x3a3f44, 0x1f2a33] },
  { id: 'chair',   tier: 2, size: 1.0,  foot: 0.45, blocks: false, colors: [0xd6452b, 0x2f74c0, 0xe0b23a, 0x3f9a5a] },
  { id: 'can',     tier: 2, size: 1.25, foot: 0.4, blocks: false, colors: [0x2f6f4f, 0x3b5f8a, 0x555b60, 0x7a6f2f] },
  { id: 'mailbox', tier: 2, size: 1.5,  foot: 0.3, blocks: false, colors: [0x2b2b2b, 0xb8b8b8, 0x9a2c2c] },
  { id: 'fence',   tier: 3, size: 2.4,  foot: 1.1, blocks: false, colors: [0xe9e4d6, 0x9c7a55] },
  { id: 'table',   tier: 3, size: 2.7,  foot: 1.0, blocks: false, colors: [0xa8794a, 0xc4925a, 0x8a6a48] },
  { id: 'dumpster',tier: 3, size: 3.2,  foot: 1.3, blocks: false, colors: [0x2f6f4f, 0x2b4f8a, 0x6b6f72] },
  { id: 'tramp',   tier: 3, size: 3.4,  foot: 1.7, blocks: false, colors: [0x2f74c0, 0x3f9a5a] },
  { id: 'shed',    tier: 3, size: 3.6,  foot: 1.9, blocks: true,  colors: [0x8a6a48, 0x9a9a92, 0x6e5a40] },
  { id: 'car',     tier: 3, size: 4.6,  foot: 2.2, blocks: true,  colors: [0xc93a2f, 0xe6e6e6, 0x2b4f8a, 0x2a2a2a, 0xd8b83a, 0x6f8f9f] },
  { id: 'boat',    tier: 4, size: 6.5,  foot: 3.0, blocks: true,  colors: [0xf2f2f2, 0xdfe8ee] },
  { id: 'rv',      tier: 4, size: 9.0,  foot: 4.2, blocks: true,  colors: [0xf0efe8, 0xe8dcc8] },
  { id: 'pine',    tier: 4, size: 8.5,  foot: 1.4, blocks: true,  colors: [0x2f6b3a, 0x3a7a44, 0x2a5f34] },
  { id: 'bus',     tier: 4, size: 11.0, foot: 4.8, blocks: true,  colors: [0xf2b81f, 0xe8a91a] },
  { id: 'tree',    tier: 4, size: 9.5, foot: 1.6, blocks: true,  colors: [0x4f8a3a, 0x6a9a3e, 0x8a9a32, 0xb0863a] },
  { id: 'house',   tier: 5, size: 12.5, foot: 6.0, blocks: true,  colors: [0xf1ede2, 0xdde6ea, 0xe9d8c0, 0xcfd9c4, 0xe4dcd0] },
  { id: 'bighouse',tier: 5, size: 14.5, foot: 6.5, blocks: true,  colors: [0xe8e3d6, 0xd3dde2, 0xead9c6, 0xd8e0c9] },
  { id: 'barn',    tier: 5, size: 16.5, foot: 8.0, blocks: true,  colors: [0xa33a2a, 0x8f3324, 0xb04a36] },
  { id: 'silo',    tier: 5, size: 18.5, foot: 3.6, blocks: true,  colors: [0xd8dde2, 0xc9ccd0] },
  { id: 'church',  tier: 5, size: 20.5, foot: 8.0, blocks: true,  colors: [0xf5f2ea] },
  { id: 'elevator',tier: 5, size: 21.8, foot: 6.0, blocks: true,  colors: [0xc9c4b8, 0xbdb6a8] },
  // ---- discovery-world things (only generated in their theme's town) ----
  { id: 'chick',      tier: 1, size: 0.45, foot: 0.2,  blocks: false, colors: [0xffd84a, 0xffe27a], theme: 'animals' },
  { id: 'puppy',      tier: 2, size: 1.1,  foot: 0.45, blocks: false, colors: [0xc8925a, 0xf2e6d0, 0x6e4a2a], theme: 'animals' },
  { id: 'sheep',      tier: 2, size: 1.4,  foot: 0.6,  blocks: false, colors: [0xf6f4ee, 0xe6e2da], theme: 'animals' },
  { id: 'pig',        tier: 3, size: 2.5,  foot: 1.1,  blocks: false, colors: [0xf5a8b8, 0xf2b8c4], theme: 'animals' },
  { id: 'cow',        tier: 3, size: 3.2,  foot: 1.4,  blocks: false, colors: [0xf8f8f4, 0x8a5a3a], theme: 'animals' },
  { id: 'horse',      tier: 3, size: 3.6,  foot: 1.5,  blocks: false, colors: [0x8a5a34, 0x3a2a1e, 0xe8dcc8], theme: 'animals' },
  { id: 'elephant',   tier: 4, size: 7.5,  foot: 3.2,  blocks: true,  colors: [0x9aa0a6, 0x8c9096], theme: 'animals' },
  { id: 'giraffe',    tier: 4, size: 10,   foot: 2.0,  blocks: true,  colors: [0xe8b04a, 0xf0c060], theme: 'animals' },
  { id: 'dinoegg',    tier: 1, size: 0.55, foot: 0.2,  blocks: false, colors: [0xf4ecd8, 0xd8f0d0, 0xe8e0f8], theme: 'dinos' },
  { id: 'babydino',   tier: 2, size: 1.3,  foot: 0.55, blocks: false, colors: [0x6ac06a, 0x5ab0c8, 0xe8a040], theme: 'dinos' },
  { id: 'raptor',     tier: 3, size: 3.5,  foot: 1.3,  blocks: false, colors: [0x6a8a3a, 0xa87a3a], theme: 'dinos' },
  { id: 'stego',      tier: 4, size: 8,    foot: 3.2,  blocks: true,  colors: [0x5a9a5a, 0x8aa84a], theme: 'dinos' },
  { id: 'trex',       tier: 5, size: 14,   foot: 5.0,  blocks: true,  colors: [0x4a7a3a, 0x7a6a4a], theme: 'dinos' },
  { id: 'bronto',     tier: 5, size: 20,   foot: 6.5,  blocks: true,  colors: [0x6a8aa8, 0x7a9a6a], theme: 'dinos' },
  { id: 'gumdrop',    tier: 1, size: 0.45, foot: 0.2,  blocks: false, colors: [0xff5f8a, 0x5fd0ff, 0xffd447, 0x9dff7a, 0xc07aff], theme: 'candy' },
  { id: 'lollipop',   tier: 2, size: 1.3,  foot: 0.35, blocks: false, colors: [0xff4f7a, 0x4fb0ff, 0xffb84f, 0xb86aff], theme: 'candy' },
  { id: 'cupcake',    tier: 3, size: 2.6,  foot: 1.1,  blocks: false, colors: [0xfff4f8, 0xffc8e0, 0xd8f0ff], theme: 'candy' },
  { id: 'donut',      tier: 3, size: 3.8,  foot: 1.9,  blocks: false, colors: [0xff8ac0, 0x8a5a3a, 0xfff0f4], theme: 'candy' },
  { id: 'candycane',  tier: 4, size: 8,    foot: 1.4,  blocks: true,  colors: [0xffffff], theme: 'candy' },
  { id: 'gingerhouse',tier: 5, size: 14,   foot: 6.0,  blocks: true,  colors: [0xb8793a, 0xa86a30], theme: 'candy' },
  { id: 'snowball',   tier: 1, size: 0.5,  foot: 0.22, blocks: false, colors: [0xf8fbff], theme: 'snow' },
  { id: 'penguin',    tier: 2, size: 1.2,  foot: 0.45, blocks: false, colors: [0x1e2228], theme: 'snow' },
  { id: 'snowman',    tier: 3, size: 2.8,  foot: 0.9,  blocks: false, colors: [0xf8fbff], theme: 'snow' },
  { id: 'igloo',      tier: 4, size: 7.5,  foot: 3.3,  blocks: true,  colors: [0xeaf4fb, 0xdcecf6], theme: 'snow' },
  { id: 'icecastle',  tier: 5, size: 17,   foot: 7.0,  blocks: true,  colors: [0xcfe8f6, 0xbfe0f4], theme: 'snow' },
  { id: 'helmet',     tier: 1, size: 0.5,  foot: 0.2,  blocks: false, colors: [0xb8c0c8, 0xd8c070], theme: 'castle' },
  { id: 'knight',     tier: 2, size: 1.6,  foot: 0.45, blocks: false, colors: [0xc0c8d0, 0xa8b0b8], theme: 'castle' },
  { id: 'catapult',   tier: 3, size: 3.8,  foot: 1.6,  blocks: false, colors: [0x8a6a48, 0x7a5a3a], theme: 'castle' },
  { id: 'dragon',     tier: 4, size: 11,   foot: 3.6,  blocks: true,  colors: [0x3aa05a, 0xc0403a, 0x7a4ac0], theme: 'castle' },
  { id: 'castle',     tier: 5, size: 19,   foot: 8.0,  blocks: true,  colors: [0xb8b4ac, 0xc8c2b8], theme: 'castle' },
  { id: 'tower',   tier: 6, size: 24.0, foot: 6.0, blocks: true,  colors: [0xcfd8de] },
];
// Space stage ladder. Diameters are compressed game units, not physical measurements.
// Legacy non-planet IDs (gasdwarf/giant/dwarfstar etc.) retain pacing values but render as debris aggregates.
const SPACE_TYPES = [
  { id: 'rock_s',   tier: 1, size: 10,  foot: 5,   blocks: false, colors: [0x8a8078, 0x6f6660, 0x9c8f80] },
  { id: 'rock_m',   tier: 1, size: 18,  foot: 9,   blocks: false, colors: [0x8a8078, 0x7a6a5a, 0x6b6b70] },
  { id: 'satellite',tier: 1, size: 14,  foot: 7,   blocks: false, colors: [0xd8dde2, 0xc0c8d0] },
  { id: 'rocket',   tier: 1, size: 22,  foot: 6,   blocks: false, colors: [0xf2f2f2, 0xe8e0d0] },
  { id: 'rock_l',   tier: 1, size: 30,  foot: 15,  blocks: false, colors: [0x7a7068, 0x5f5850, 0x8c7f70] },
  { id: 'comet',    tier: 1, size: 34,  foot: 12,  blocks: false, colors: [0xbfe8ff, 0xd8f4ff] },
  { id: 'station',  tier: 1, size: 45,  foot: 22,  blocks: false, colors: [0xe0e4e8, 0xcfd6dc] },
  { id: 'pluto',    tier: 1, size: 50,  foot: 25,  blocks: true,  colors: [0xc9b8a8, 0xb8a494] },
  { id: 'moon',     tier: 2, size: 60,  foot: 30,  blocks: true,  colors: [0xb8b8b8, 0xa8a8a8, 0xc4c0b8] },
  { id: 'mercury',  tier: 2, size: 75,  foot: 37,  blocks: true,  colors: [0x9a948c] },
  { id: 'mars',     tier: 2, size: 90,  foot: 45,  blocks: true,  colors: [0xd0603a] },
  { id: 'bigmoon',  tier: 2, size: 90,  foot: 45,  blocks: true,  colors: [0xd9c9a0, 0xe0d8c8, 0xb0a890] },
  { id: 'venus',    tier: 3, size: 125, foot: 62,  blocks: true,  colors: [0xe6c87a] },
  { id: 'earth',    tier: 3, size: 130, foot: 65,  blocks: true,  colors: [0x3a7bd5] },
  { id: 'icemoon',  tier: 3, size: 160, foot: 80,  blocks: true,  colors: [0xcfe6f0, 0xa8d0e0, 0xe8f4f8] },
  { id: 'neptune',  tier: 4, size: 210, foot: 105, blocks: true,  colors: [0x3b5bdb] },
  { id: 'gasdwarf', tier: 4, size: 240, foot: 120, blocks: true,  colors: [0x6fc3b0, 0x8fb8d8, 0xb59ad6] },
  { id: 'uranus',   tier: 4, size: 220, foot: 110, blocks: true,  colors: [0x7fd3e6] },
  { id: 'saturn',   tier: 5, size: 330, foot: 165, blocks: true,  colors: [0xe3c98a] },
  { id: 'jupiter',  tier: 5, size: 430, foot: 215, blocks: true,  colors: [0xd9a066] },
  { id: 'giant',    tier: 5, size: 380, foot: 190, blocks: true,  colors: [0x9b6bd6, 0xd66b9b, 0x6b8fd6] },
  { id: 'dwarfstar',tier: 5, size: 560, foot: 280, blocks: true,  colors: [0xff7a3a, 0xff9a4a, 0xff5a5a], glow: true },
  { id: 'sun',      tier: 6, size: 900, foot: 450, blocks: true,  colors: [0xffd94a], glow: true },
];
// Galaxy ladder: stars, clouds and clusters. Same numbers as the solar ladder so it plays at the same pace.
const GALAXY_TYPES = [
  { id: 'g_rogue',       tier: 1, size: 10,  foot: 5,   blocks: false, colors: [0x5a7bd0, 0x7a6fb8, 0x4f8fb8] },
  { id: 'g_iceworld',    tier: 1, size: 14,  foot: 7,   blocks: false, colors: [0xcfe6f0, 0xe8f4f8] },
  { id: 'g_browndwarf',  tier: 1, size: 18,  foot: 9,   blocks: false, colors: [0x8a3a2a, 0x6a2a1a, 0x9a4a2a] },
  { id: 'g_wisp',        tier: 1, size: 22,  foot: 8,   blocks: false, colors: [0xb59ad6, 0x9ad6c8, 0xd69ab8] },
  { id: 'g_reddwarf',    tier: 1, size: 30,  foot: 15,  blocks: false, colors: [0xff6a4a, 0xff8a5a], glow: true },
  { id: 'g_whitedwarf',  tier: 1, size: 34,  foot: 14,  blocks: false, colors: [0xf4f8ff, 0xdfe8ff], glow: true },
  { id: 'g_yellowstar',  tier: 1, size: 45,  foot: 22,  blocks: false, colors: [0xffd94a, 0xffe07a], glow: true },
  { id: 'g_orangestar',  tier: 1, size: 50,  foot: 25,  blocks: true,  colors: [0xffa040, 0xff9a3a], glow: true },
  { id: 'g_bluestar',    tier: 2, size: 60,  foot: 30,  blocks: true,  colors: [0x8ab8ff, 0xa0c8ff], glow: true },
  { id: 'g_orangegiant', tier: 2, size: 75,  foot: 37,  blocks: true,  colors: [0xff9a4a], glow: true },
  { id: 'g_redgiant',    tier: 2, size: 90,  foot: 45,  blocks: true,  colors: [0xff5a3a, 0xff6a3a], glow: true },
  { id: 'g_cluster',     tier: 2, size: 90,  foot: 45,  blocks: false, colors: [0xfff0c0, 0xcfe0ff], glow: true },
  { id: 'g_nebula',      tier: 3, size: 125, foot: 62,  blocks: false, colors: [0xd66b9b, 0x6bd6c8, 0x9b6bd6, 0x6b8fd6] },
  { id: 'g_supergiant',  tier: 3, size: 130, foot: 65,  blocks: true,  colors: [0xffc070, 0xffd090], glow: true },
  { id: 'g_pulsar',      tier: 3, size: 160, foot: 80,  blocks: true,  colors: [0xbfe8ff], glow: true },
  { id: 'g_bigcluster',  tier: 4, size: 210, foot: 105, blocks: false, colors: [0xfff4d6, 0xe0ecff], glow: true },
  { id: 'g_bluesuper',   tier: 4, size: 220, foot: 110, blocks: true,  colors: [0x9ac8ff, 0xbcdcff], glow: true },
  { id: 'g_bignebula',   tier: 4, size: 240, foot: 120, blocks: false, colors: [0xd66b9b, 0x6bd6c8, 0x9b6bd6] },
  { id: 'g_supernova',   tier: 5, size: 330, foot: 165, blocks: false, colors: [0xffffff, 0xfff0a0], glow: true },
  { id: 'g_minihole',    tier: 5, size: 380, foot: 190, blocks: true,  colors: [0xff9a4a, 0x9ac8ff, 0xd66b9b], glow: true },
  { id: 'g_globular',    tier: 5, size: 430, foot: 215, blocks: false, colors: [0xfff4d6], glow: true },
  { id: 'g_hypergiant',  tier: 5, size: 560, foot: 280, blocks: true,  colors: [0xff7a3a, 0xff5a5a], glow: true },
  { id: 'g_core',        tier: 6, size: 900, foot: 450, blocks: true,  colors: [0xffe6a8], glow: true },
];
// Universe ladder: galaxies, clusters, and finally everything.
const UNIVERSE_TYPES = [
  { id: 'u_speck',       tier: 1, size: 10,  foot: 5,   blocks: false, colors: [0xcfd8ff, 0xffe0c0, 0xd0ffe0] },
  { id: 'u_dwarf',       tier: 1, size: 18,  foot: 9,   blocks: false, colors: [0xdfe4ff, 0xffe8d0] },
  { id: 'u_irregular',   tier: 1, size: 14,  foot: 7,   blocks: false, colors: [0xb8c8ff, 0xffd8b8, 0xc8ffd8] },
  { id: 'u_lenticular',  tier: 1, size: 22,  foot: 11,  blocks: false, colors: [0xffe6c0, 0xf0e0ff] },
  { id: 'u_smallspiral', tier: 1, size: 30,  foot: 15,  blocks: false, colors: [0xbfd0ff, 0xd8c8ff, 0xffd0e0] },
  { id: 'u_ringgal',     tier: 1, size: 34,  foot: 17,  blocks: false, colors: [0x9ad6ff, 0xffb890] },
  { id: 'u_barred',      tier: 1, size: 45,  foot: 22,  blocks: false, colors: [0xffe0b0, 0xd0d8ff] },
  { id: 'u_bulge',       tier: 1, size: 50,  foot: 25,  blocks: true,  colors: [0xfff0d0, 0xffe8f0] },
  { id: 'u_spiral',      tier: 2, size: 60,  foot: 30,  blocks: true, colors: [0xbfd0ff, 0xffd8c0, 0xd0f0ff] },
  { id: 'u_elliptical',  tier: 2, size: 75,  foot: 37,  blocks: true,  colors: [0xffe8c8, 0xf8f0e0] },
  { id: 'u_bigirregular',tier: 2, size: 90,  foot: 45,  blocks: true, colors: [0xb8c8ff, 0xffb8d8] },
  { id: 'u_pair',        tier: 2, size: 90,  foot: 45,  blocks: false, colors: [0xd8e0ff, 0xffe0d0] },
  { id: 'u_bigspiral',   tier: 3, size: 125, foot: 62,  blocks: true, colors: [0xc0d0ff, 0xffd0c0, 0xd0e8ff] },
  { id: 'u_giantell',    tier: 3, size: 130, foot: 65,  blocks: true,  colors: [0xfff0d8, 0xf0e8ff] },
  { id: 'u_quasar',      tier: 3, size: 160, foot: 80,  blocks: true,  colors: [0xbfe8ff, 0xffffff], glow: true },
  { id: 'u_group',       tier: 4, size: 210, foot: 105, blocks: false, colors: [0xd8e0ff, 0xffe8d8] },
  { id: 'u_bigquasar',   tier: 4, size: 220, foot: 110, blocks: true,  colors: [0xd0f0ff, 0xffffff], glow: true },
  { id: 'u_giantspiral', tier: 4, size: 240, foot: 120, blocks: true, colors: [0xc8d8ff, 0xffd8c8] },
  { id: 'u_cluster',     tier: 5, size: 330, foot: 165, blocks: false, colors: [0xe0e8ff, 0xfff0e0] },
  { id: 'u_wall',        tier: 5, size: 380, foot: 190, blocks: false, colors: [0xd0d8ff, 0xf0e0ff] },
  { id: 'u_supercluster',tier: 5, size: 430, foot: 215, blocks: false, colors: [0xe8f0ff, 0xfff4e8] },
  { id: 'u_attractor',   tier: 5, size: 560, foot: 280, blocks: true,  colors: [0xffffff, 0xfff4d6], glow: true },
  { id: 'u_everything',  tier: 6, size: 900, foot: 720, blocks: true,  colors: [0xfff4d6], glow: true }, // the big black hole: foot = its drawn core
];
const TYPE_BY_ID = {};
// Astronomical identities and order; radii, sizes and periods are compressed for play.
const SOLAR_ORBITS = [
  { id: 'mercury', name: 'Mercury', radius: 620, phase: 3.0, speed: 0.010, color: '#aaa39a' },
  { id: 'venus', name: 'Venus', radius: 820, phase: 0.4, speed: 0.008, color: '#e9d19c' },
  { id: 'earth', name: 'Earth', radius: 1120, phase: 1.40, speed: 0.006, color: '#69baff' },
  { id: 'mars', name: 'Mars', radius: 1370, phase: 2.0, speed: 0.0048, color: '#e69872' },
  { id: 'jupiter', name: 'Jupiter', radius: 1810, phase: -0.65, speed: 0.003, color: '#edc4a0' },
  { id: 'saturn', name: 'Saturn', radius: 2200, phase: 0.20, speed: 0.0022, color: '#ead8ac' },
  { id: 'uranus', name: 'Uranus', radius: 2580, phase: 2.60, speed: 0.0016, color: '#a9e5e8' },
  { id: 'neptune', name: 'Neptune', radius: 2910, phase: -2.0, speed: 0.0012, color: '#6589ef' },
];
TYPES.forEach((t, i) => { t.index = i; TYPE_BY_ID[t.id] = t; });
const SPACE_TYPE_BY_ID = {};
SPACE_TYPES.forEach((t, i) => { t.index = i; SPACE_TYPE_BY_ID[t.id] = t; });
const GALAXY_TYPE_BY_ID = {};
GALAXY_TYPES.forEach((t, i) => { t.index = i; GALAXY_TYPE_BY_ID[t.id] = t; });
const UNIVERSE_TYPE_BY_ID = {};
UNIVERSE_TYPES.forEach((t, i) => { t.index = i; UNIVERSE_TYPE_BY_ID[t.id] = t; });
// The run: town -> solar system -> galaxy -> universe -> (through the black hole) -> a new town. form: what the player is.
const STAGES = {
  town:     { types: TYPES, byId: TYPE_BY_ID, goal: 'tower', thresholds: () => TUNING.TIER_THRESHOLDS, startPower: () => TUNING.START_POWER, startPos: () => TUNING.START_POS, generate: (seed, theme) => generateWorld(seed, theme), next: 'solar', form: 'tornado', env: 'town', speedMult: () => 1, growthMult: null, last: false },
  solar:    { types: SPACE_TYPES, byId: SPACE_TYPE_BY_ID, goal: 'sun', thresholds: () => TUNING.SPACE_THRESHOLDS, startPower: () => TUNING.SPACE_START_POWER, startPos: () => [0, 0], generate: seed => generateSpace(seed), next: 'galaxy', form: 'blackhole', env: 'solar', speedMult: () => TUNING.SPACE_SPEED_MULT, growthMult: () => TUNING.SPACE_GROWTH_MULT, last: false },
  galaxy:   { types: GALAXY_TYPES, byId: GALAXY_TYPE_BY_ID, goal: 'g_core', thresholds: () => TUNING.GALAXY_THRESHOLDS, startPower: () => TUNING.GALAXY_START_POWER, startPos: () => [0, 0], generate: seed => generateField(seed * 7 + 3, GALAXY_TYPE_BY_ID, TUNING.GALAXY_SCATTER, TUNING.GALAXY_RADIUS, TUNING.GALAXY_START_KIT, TUNING.GALAXY_LANDMARKS.concat([['g_core', TUNING.GALAXY_CORE_POS[0], TUNING.GALAXY_CORE_POS[1]]])), next: 'universe', form: 'blackhole', env: 'galaxy', speedMult: () => TUNING.SPACE_SPEED_MULT, growthMult: () => TUNING.SPACE_GROWTH_MULT, last: false },
  universe: { types: UNIVERSE_TYPES, byId: UNIVERSE_TYPE_BY_ID, goal: 'u_everything', thresholds: () => TUNING.UNIVERSE_THRESHOLDS, startPower: () => TUNING.UNIVERSE_START_POWER, startPos: () => [0, 0], generate: seed => generateField(seed * 11 + 5, UNIVERSE_TYPE_BY_ID, TUNING.UNIVERSE_SCATTER, TUNING.UNIVERSE_RADIUS, TUNING.UNIVERSE_START_KIT, TUNING.UNIVERSE_LANDMARKS.concat([['u_everything', TUNING.EVERYTHING_POS[0], TUNING.EVERYTHING_POS[1]]])), next: 'town', form: 'blackhole', env: 'universe', speedMult: () => TUNING.SPACE_SPEED_MULT, growthMult: () => TUNING.SPACE_GROWTH_MULT, last: true },
};


// Beach is a bonus town, separate from the original campaign and Gold requirements.
const BEACH_INFO = { name: 'Beach City', icon: '🏖️' };
const BEACH_TYPES = [
  ['beachball',1,.46,.23], ['pail',1,.55,.24], ['float',1,.78,.39],
  ['surfboard',2,1.12,.53], ['parasol',2,1.68,.64], ['jetski',3,2.35,1],
  ['kiosk',3,3.35,1.45], ['palm',3,4.65,1], ['lifeguard',3,5.9,1.8],
  ['catamaran',4,7.8,3], ['hotel',4,10.4,4], ['yacht',5,13.2,5.8],
  ['wheel',5,17.5,7.6], ['cruise',6,24,10]
].map(([id,tier,size,foot],index) => ({
  id,tier,size,foot,index,blocks:false,
  colors: [0xff4555,0x1676ec,0xffb313,0x13bba5,0xfc5b9b]
}));
const BEACH = {...STAGES.town, types: BEACH_TYPES, goal: 'cruise',
  byId: Object.fromEntries(BEACH_TYPES.map(t => [t.id,t])),
  generate: seed => generateWorld(seed,'beach')};
