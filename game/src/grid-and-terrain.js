// The 12x9 tidal grid and every terrain kind that changes a plan:
// cover, high ground, shallows, deep water, shrine, bridge chokepoints.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;
export const BOARD_X = 16;
export const BOARD_Y = 70;

export const TERRAIN = {
  '.': { name: 'Causeway', cost: 1, blurb: 'Firm stone. No modifier.' },
  'B': { name: 'Bridge', cost: 1, blurb: 'Narrow planks. A chokepoint worth holding.' },
  'H': { name: 'High Rock', cost: 2, blurb: '+15% hit; archers gain +1 range from here.' },
  'R': { name: 'Reed Cover', cost: 1, blurb: 'Ranged attacks against this tile: −25% hit.' },
  '~': { name: 'Shallows', cost: 3, blurb: 'Slow going, and −2 DEF while standing in it.' },
  'D': { name: 'Deep Water', cost: 99, blurb: 'Impassable — only the Reefcaller skims one tile.' },
  'S': { name: 'Shrine', cost: 1, blurb: 'Heals 4 HP each round. Seize objective on map 2.' },
  'G': { name: 'Gate Stones', cost: 1, blurb: '+2 DEF. Hold the gate, hold the crossing.' },
};

export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const key = (x, y) => x + ',' + y;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const tileCenter = (x, y) => ({ x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 });

// Deterministic per-tile hash so stone/water texture never flickers.
export function tileHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

export function terrainAt(map, x, y) {
  if (!inBoard(x, y)) return 'D';
  return map.rows[y][x] || '.';
}
export function moveCost(map, x, y, unit) {
  const t = terrainAt(map, x, y);
  if (t === 'D') return unit && unit.cls === 'reefcaller' ? 3 : 99;
  return TERRAIN[t].cost;
}
export function defenseBonus(map, unit) {
  const t = terrainAt(map, unit.x, unit.y);
  if (t === 'G') return 2;
  if (t === '~') return -2;
  return 0;
}
export function terrainLabel(map, x, y) {
  const t = TERRAIN[terrainAt(map, x, y)];
  return t ? t.name + ' — ' + t.blurb : '';
}
