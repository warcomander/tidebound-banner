// Three crossings that end: rout, seize-or-rout, and a boss landing
// where the tide rises and the map itself shrinks under you.
// Terrain chars: . causeway  B bridge  H high rock  R reed cover
//                ~ shallows  D deep water  S shrine  G gate stones
export const MAPS = [
  {
    id: 'low-causeway',
    title: '1 · The Low Causeway',
    objective: 'Rout the Rustbound',
    kind: 'rout',
    hint: 'Blue = move, red = strike range. Click a foe to preview damage before you commit.',
    rows: [
      'DD~~..RR..~~',
      'D~..H..R.~.D',
      '~...~~...H.~',
      '..R.BBBB.R..',
      '....B..B..G.',
      '.H..BBBB..R.',
      '~...~~...~~.',
      'D~.R..H..~.D',
      'DD~~..RR..~~',
    ],
    players: [['warden', 1, 4], ['lancer', 1, 3], ['archer', 0, 5], ['reefcaller', 1, 5], ['slinger', 0, 3]],
    enemies: [['raider', 9, 3], ['raider', 10, 5], ['crossbow', 10, 2], ['hexer', 9, 6], ['raider', 8, 4], ['brute', 10, 4]],
  },
  {
    id: 'ninth-bell',
    title: '2 · Shrine of the Ninth Bell',
    objective: 'Seize the shrine — or rout them',
    kind: 'seize',
    hint: 'Hold the shrine with the Warden for a full round, or rout the court. Raiders land on round 4.',
    rows: [
      'DD~~.RRR.~~D',
      'D~..H...H.~D',
      '~..R.BBB.R.~',
      '..H..B.B..H.',
      '.R...BSB...R',
      '..H..B.B..H.',
      '~..R.BBB.R.~',
      'D~..H...H.~D',
      'DD~~.RRR.~~D',
    ],
    players: [['warden', 1, 4], ['lancer', 1, 3], ['archer', 0, 2], ['reefcaller', 1, 5], ['slinger', 0, 6]],
    enemies: [['raider', 9, 4], ['crossbow', 10, 2], ['crossbow', 10, 6], ['brute', 8, 4], ['hexer', 9, 3], ['raider', 9, 5], ['raider', 10, 4]],
    reinforcements: { round: 4, units: [['raider', 11, 1], ['raider', 11, 7]] },
  },
  {
    id: 'magistrates-landing',
    title: "3 · Magistrate's Landing",
    objective: 'Defeat the Drowned Magistrate',
    kind: 'boss',
    hint: 'The tide rises every 3 rounds and drowns the shallows rows. Keep moving inland.',
    rows: [
      'DD~~~~~~~~DD',
      'D~~..RR..~~D',
      '~..H....H..~',
      '..R.BBBB.R..',
      '.G..BSSB..G.',
      '..R.BBBB.R..',
      '~..H....H..~',
      'D~~..RR..~~D',
      'DD~~~~~~~~DD',
    ],
    players: [['warden', 1, 4], ['lancer', 1, 3], ['archer', 0, 5], ['reefcaller', 1, 5], ['slinger', 0, 3]],
    enemies: [['magistrate', 10, 4], ['brute', 9, 4], ['crossbow', 10, 2], ['hexer', 9, 6], ['raider', 8, 3], ['raider', 8, 5]],
    risingTide: true,
  },
];

export const BOONS = [
  { id: 'swift-reeds', name: 'Swift Reeds', text: 'Archer +1 move, forever.', apply: (g) => { g.boons.archerMove += 1; } },
  { id: 'iron-banner', name: 'Iron Banner', text: 'Shieldwall now blocks 4 damage.', apply: (g) => { g.boons.shield += 1; } },
  { id: 'hot-embers', name: 'Hot Embers', text: 'Ember Burn deals 3 per round.', apply: (g) => { g.boons.burn += 1; } },
  { id: 'tide-feast', name: 'Tide Feast', text: 'The whole banner heals 10 HP now.', apply: (g) => { g.boons.feast = true; } },
  { id: 'gull-feather', name: 'Gull Feather', text: 'Lancer Charge deals +6 instead of +4.', apply: (g) => { g.boons.charge += 2; } },
  { id: 'deep-mend', name: 'Deep Mend', text: 'Tide Mend heals 12 HP.', apply: (g) => { g.boons.mend += 4; } },
];
