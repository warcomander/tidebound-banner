// Five banner classes with far-apart silhouettes, four Rustbound kinds,
// and the Drowned Magistrate. Every name, stat and ability is original.
export const CLASSES = {
  warden: {
    name: 'Breakwater Warden', short: 'Warden', icon: 'W', side: 'player', captain: true,
    hp: 34, move: 4, rangeMin: 1, rangeMax: 1, atk: 10, def: 4, spd: 5,
    cloak: '#1f6f8b', trim: '#f2c14e', skin: '#e8b98a',
    ability: 'Shieldwall: adjacent allies take −3 damage. Rally (1/map): allies in 2 gain +1 move.',
    abilities: ['rally'],
  },
  lancer: {
    name: 'Gullwing Lancer', short: 'Lancer', icon: 'L', side: 'player',
    hp: 24, move: 6, rangeMin: 1, rangeMax: 2, atk: 9, def: 2, spd: 9,
    cloak: '#2e8b6e', trim: '#f2c14e', skin: '#c98a5e',
    ability: 'Charge: move 3+ tiles in a straight line, then strike for +4 damage.',
    abilities: [],
  },
  archer: {
    name: 'Reed Archer', short: 'Archer', icon: 'A', side: 'player',
    hp: 20, move: 5, rangeMin: 2, rangeMax: 3, atk: 9, def: 1, spd: 8,
    cloak: '#7a9a3d', trim: '#f2c14e', skin: '#e8b98a',
    ability: 'High ground: from High Rock, +1 range and +15% hit. Cannot shoot adjacent.',
    abilities: [],
  },
  reefcaller: {
    name: 'Reefcaller', short: 'Reefcaller', icon: 'R', side: 'player',
    hp: 21, move: 5, rangeMin: 1, rangeMax: 2, atk: 5, def: 2, spd: 7,
    cloak: '#3d6fb8', trim: '#aee6f5', skin: '#8a5a3b',
    ability: 'Tide Mend: heal an ally 8 HP. Undertow: push/pull a foe 1 tile — into the shallows.',
    abilities: ['mend', 'undertow'],
  },
  slinger: {
    name: 'Ember Slinger', short: 'Slinger', icon: 'E', side: 'player',
    hp: 20, move: 5, rangeMin: 2, rangeMax: 3, atk: 7, def: 1, spd: 6,
    cloak: '#b85c2e', trim: '#ffd23e', skin: '#c98a5e',
    ability: 'Ember Arc: cross-shaped splash (5 tiles) + Burn 2/round for 2 rounds.',
    abilities: ['ember'],
  },
  raider: {
    name: 'Rust Raider', short: 'Raider', icon: 'r', side: 'enemy',
    hp: 17, move: 5, rangeMin: 1, rangeMax: 1, atk: 7, def: 2, spd: 7,
    cloak: '#8b3a2e', trim: '#d97b4f', skin: '#b98a6e',
    ability: 'A rusted axe and no patience.', abilities: [],
  },
  crossbow: {
    name: 'Rust Crossbow', short: 'Crossbow', icon: 'x', side: 'enemy',
    hp: 15, move: 4, rangeMin: 2, rangeMax: 3, atk: 6, def: 1, spd: 6,
    cloak: '#6e3a4a', trim: '#d97b4f', skin: '#b98a6e',
    ability: 'Shoots from the reeds. Reed cover still protects you.', abilities: [],
  },
  brute: {
    name: 'Rust Brute', short: 'Brute', icon: 'B', side: 'enemy',
    hp: 30, move: 3, rangeMin: 1, rangeMax: 1, atk: 10, def: 3, spd: 3,
    cloak: '#5e2e26', trim: '#e08a4f', skin: '#a87a5e',
    ability: 'Slam: its blow also splashes every unit beside the target.', abilities: [],
  },
  hexer: {
    name: 'Rust Hexer', short: 'Hexer', icon: 'h', side: 'enemy',
    hp: 16, move: 5, rangeMin: 1, rangeMax: 2, atk: 5, def: 1, spd: 8,
    cloak: '#4a2e5e', trim: '#c49ae0', skin: '#b98a6e',
    ability: 'Salt Hex: a hit also cuts the target\'s next move by 2.', abilities: [],
  },
  magistrate: {
    name: 'The Drowned Magistrate', short: 'Magistrate', icon: 'M', side: 'enemy', boss: true,
    hp: 38, move: 4, rangeMin: 1, rangeMax: 3, atk: 8, def: 3, spd: 6,
    cloak: '#26343e', trim: '#7fd4c1', skin: '#9fc4b8',
    ability: 'Tide Wave strikes a line. At half health it calls two Raiders from the deep.',
    abilities: [],
  },
};

export const ABILITIES = {
  rally: { name: 'Rally', icon: '⚑', hint: 'Allies within 2: +1 move this round (1/map)' },
  mend: { name: 'Tide Mend', icon: '✚', hint: 'Heal an ally in range 2 for 8 HP' },
  undertow: { name: 'Undertow', icon: '≋', hint: 'Push/pull a foe 1 tile toward/away from you' },
  ember: { name: 'Ember Arc', icon: '✦', hint: 'Cross splash at range 2–3 + Burn' },
};

let nextId = 1;
export function makeUnit(cls, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side: c.side, name: c.name, short: c.short, icon: c.icon,
    x, y, hp: c.hp, maxHp: c.hp, move: c.move, rangeMin: c.rangeMin, rangeMax: c.rangeMax,
    atk: c.atk, def: c.def, spd: c.spd, captain: !!c.captain, boss: !!c.boss,
    dead: false, burn: 0, hexed: false, rallyUsed: false, summoned: false,
    px: 0, py: 0, flash: 0, lunge: 0, lungeDx: 0, lungeDy: 0, bobSeed: Math.random() * 6.28,
  };
}
export function resetUnitIds() { nextId = 1; }
