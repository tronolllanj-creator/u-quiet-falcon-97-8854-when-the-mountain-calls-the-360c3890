export const COLS = 60;
export const ROWS = 36;
export const CELL = 16;
export const MAP_X = 20;
export const MAP_Y = 48;
export const PANEL_X = 1000;
export const PANEL_W = 260;
export const SIGHT = 8;
export const SIGHT_CHANGED = 5;

export const REGION_NAMES = [
  'Trailhead',
  'Pinewood',
  'Wolf Den',
  'Old Shrine',
  'Chasm Crossing',
  'Ember Cave',
  'Dark Hollow',
  'Beast Lair',
  'The Summit'
];

export const QUESTS = {
  relic: {
    name: 'Recover the Sunstone Relic',
    targetRegion: 9,
    clue: 'The Sunstone sleeps on the Summit (region 9). The chasm below takes the unroped - bring a rope.'
  },
  curse: {
    name: 'Break the Mountain Curse',
    targetRegion: 4,
    clue: 'The curse breaks at the Old Shrine (region 4). Bring the Moon Charm from the crossing (region 5).'
  },
  beast: {
    name: 'Drive Out the Grey Beast',
    targetRegion: 8,
    clue: 'The Grey Beast dens in the Beast Lair (region 8). The Dark Hollow (region 7) swallows the torchless - bring a torch.'
  }
};

export const ENEMY_DEFS = {
  wolf: {
    hp: 3,
    dmg: 1,
    glyph: 'w',
    color: '#e06c75',
    name: 'cave-wolf'
  },
  bat: {
    hp: 1,
    dmg: 1,
    glyph: 'b',
    color: '#c678dd',
    name: 'cave-bat'
  },
  bear: {
    hp: 7,
    dmg: 2,
    glyph: 'B',
    color: '#d19a66',
    name: 'cave-bear'
  },
  beast: {
    hp: 8,
    dmg: 2,
    glyph: 'B',
    color: '#e8a33d',
    name: 'The Grey Beast'
  }
};

export const GEAR_DEFS = {
  rope: {
    glyph: 'r',
    label: 'Rope',
    opens: 'cross the chasm'
  },
  torch: {
    glyph: 't',
    label: 'Torch',
    opens: 'enter the Dark Hollow'
  },
  charm: {
    glyph: 'c',
    label: 'Moon Charm',
    opens: 'break the curse'
  }
};

export const PALETTE = {
  bg: '#0d1117',
  panel: '#111826',
  panelLine: '#2a3550',
  text: '#e8e0cc',
  dim: '#8a94a6',
  gold: '#ffd23f',
  hp: '#7ee787',
  hpLow: '#e06c75',
  banner: '#ffb454'
};

export const TERRAIN = {
  wall: {
    glyph: '#',
    color: '#8b5e3c'
  },
  floor: {
    glyph: '.',
    color: '#6b7280'
  },
  scree: {
    glyph: ',',
    color: '#5a6472'
  },
  chasm: {
    glyph: '~',
    color: '#4a90d9'
  },
  rubble: {
    glyph: 'x',
    color: '#9a7b4f'
  },
  pillar: {
    glyph: '^',
    color: '#7a6a55'
  },
  tree: {
    glyph: 'T',
    color: '#3f7a4a'
  },
  rock: {
    glyph: '^',
    color: '#7a6a55'
  },
  shrine: {
    glyph: 'n',
    color: '#98c379'
  },
  relic: {
    glyph: 'D',
    color: '#ffd23f'
  },
  waystone: {
    glyph: '?',
    color: '#7dd3fc'
  },
  ration: {
    glyph: '%',
    color: '#f0a35e'
  }
};

export const LINES = {
  intro: 'The mountain calls. One adventurer, one pass, one quest.',
  needRope: 'The chasm takes the unroped. You need a Rope.',
  needTorch: 'Too dark to enter. You need a Torch.',
  needCharm: 'The shrine is cold. You need the Moon Charm.',
  passChanged: 'THE PASS HAS CHANGED BEHIND YOU - rubble blocks the old trail, and something stirs in the dark.',
  lureThrown: 'You toss a ration. The beast turns toward the smell.',
  waitHidden: 'You hold still in the shadow. The scent fades.',
  healed: 'You eat a ration. +4 HP.',
  attackMiss: 'Your axe misses - the beast bites back!',
  relicTaken: 'You lift the Sunstone. It is warm as a coal. Now get down the mountain.',
  curseBroken: 'The Moon Charm flares. The curse breaks like ice in spring.',
  beastDriven: 'The Grey Beast is driven out. The pass breathes again.',
  victory: 'You carried the quest down the mountain. The trailhead is behind you; the tale is yours.',
  death: 'The mountain keeps you.'
};
