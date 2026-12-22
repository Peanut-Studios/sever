// Everything tunable. Sizes are area / 100, so a 100x100 block is size 100.
export const ARENA = { w: 1280, h: 720 };
export const CORE = { x: 640, y: 360, r: 15 };

export const RULES = {
  hp: 100,
  cuts: 5,          // per wave
  kill: 80,         // pieces smaller than this shatter
  dmg: 0.036,       // hp lost per size that reaches you
  creep: 9,         // px/s toward you
  hurry: 0.035,     // creep grows by this share every second of a wave
  aimTime: 0.05,    // how fast time runs while you aim
  heartR: 13,       // how close a line must pass to cut a heart
  spare: 3,         // hp healed per cut you did not need
  enter: 0.8,       // seconds the slabs slide in, before time runs
  settle: 0.7,      // pause after the last cut, before what is left comes for you
  bounces: 5,
};

// n = sides, size = area / 100, k = count. plates = armored edges, hearts = hearts inside.
export const KINDS = {
  slab: { name: 'Slab' },
  shard: { name: 'Shard', fast: 1.9, slim: 0.34 },
  heart: { name: 'Hearted', hearts: 1 },
  plated: { name: 'Plated', plates: 2 },
  mirror: { name: 'Mirror', mirror: true, still: true },
  boss: { name: 'Monolith', slow: 0.55 },
};

export const WAVES = [
  { say: 'Drag a line. Let go to cut.', g: [{ kind: 'slab', n: 4, size: 300, k: 2 }] },
  { say: 'A piece under 80 shatters.', g: [{ kind: 'slab', n: 5, size: 340, k: 3 }] },
  { say: 'Shards come fast.', g: [{ kind: 'slab', n: 6, size: 390, k: 3 }, { kind: 'shard', n: 4, size: 200, k: 3 }] },
  { say: 'Cut a heart and the whole slab dies.', g: [{ kind: 'heart', n: 6, size: 820, k: 3 }, { kind: 'slab', n: 4, size: 300, k: 3 }] },
  { say: '', g: [{ kind: 'slab', n: 5, size: 440, k: 4 }, { kind: 'heart', n: 5, size: 640, k: 2 }, { kind: 'shard', n: 4, size: 210, k: 3 }] },
  { say: 'The Wall. Three hearts, one steel face.', boss: 'THE WALL', g: [{ kind: 'boss', n: 4, size: 2900, k: 1, hearts: 3, plates: 1, slim: 0.42 }, { kind: 'slab', n: 3, size: 320, k: 6 }] },
  { say: 'Steel stops your blade. Come at it from behind.', g: [{ kind: 'plated', n: 5, size: 500, k: 4 }, { kind: 'slab', n: 4, size: 360, k: 4 }] },
  { say: 'Mirrors turn your blade.', g: [{ kind: 'mirror', n: 4, size: 170, k: 2 }, { kind: 'heart', n: 6, size: 760, k: 3 }, { kind: 'slab', n: 5, size: 480, k: 5 }] },
  { say: 'Many.', g: [{ kind: 'slab', n: 3, size: 270, k: 15 }] },
  { say: '', g: [{ kind: 'plated', n: 6, size: 640, k: 4 }, { kind: 'heart', n: 5, size: 760, k: 2 }, { kind: 'shard', n: 4, size: 270, k: 6 }] },
  { say: '', g: [{ kind: 'mirror', n: 3, size: 170, k: 3 }, { kind: 'plated', n: 5, size: 600, k: 4 }, { kind: 'slab', n: 6, size: 620, k: 4 }] },
  { say: 'The Monolith. Five hearts.', boss: 'THE MONOLITH', g: [{ kind: 'boss', n: 8, size: 3400, k: 1, hearts: 5, plates: 3 }, { kind: 'shard', n: 4, size: 310, k: 8 }] },
];
export const LAST = WAVES.length;

// Upgrades: pick one of three after every wave.
export const UPS = {
  sixth: { name: 'Another cut', max: 1, text: 'One more cut every wave.' },
  brittle: { name: 'Brittle', max: 3, text: 'Pieces shatter 20 sizes sooner.' },
  bleed: { name: 'Bleed', max: 3, text: 'Red edges bleed. Open pieces keep shrinking.' },
  echo: { name: 'Echo', max: 1, text: 'A second after each cut, it lands again crosswise.' },
  twin: { name: 'Twin edge', max: 1, text: 'A second blade runs beside the first.' },
  rebound: { name: 'Rebound', max: 1, text: 'The blade bounces off the edge of the screen once more.' },
  shrapnel: { name: 'Shrapnel', max: 2, text: 'A shattered piece chips 12 off the three nearest.' },
  refund: { name: 'Clean work', max: 1, text: 'Shatter six or more with one cut and get the cut back.' },
  shove: { name: 'Shove', max: 2, text: 'Cuts throw the pieces further away from you.' },
  hide: { name: 'Thick hide', max: 3, text: 'Everything that hits you hurts a quarter less.' },
  mend: { name: 'Mend', max: 99, text: 'Get 30 health back now.' },
};
