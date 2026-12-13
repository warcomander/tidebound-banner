// Abilities that combine: Shieldwall positioning, Undertow into shallows,
// Ember Arc on a chokepoint, Rally tempo, Tide Mend sustain.
import { manhattan, inBoard, terrainAt } from './grid-and-terrain.js';
import { unitAt } from './pathfinding-and-ranges.js';

export function abilityTargets(g, unit, ability) {
  const alive = g.units.filter((u) => !u.dead);
  if (ability === 'mend') return alive.filter((u) => u.side === 'player' && manhattan(unit, u) <= 2);
  if (ability === 'undertow') return alive.filter((u) => u.side === 'enemy' && manhattan(unit, u) >= 1 && manhattan(unit, u) <= 2);
  if (ability === 'rally') return alive.filter((u) => u.side === 'player' && u !== unit && manhattan(unit, u) <= 2);
  return [];
}

// Ember Arc splash: the target tile plus its four neighbours (a cross).
export function emberCross(x, y) {
  return [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
    .filter(([tx, ty]) => inBoard(tx, ty))
    .map(([tx, ty]) => ({ x: tx, y: ty }));
}
export function emberVictims(g, x, y) {
  return emberCross(x, y).map((t) => unitAt(g.units, t.x, t.y)).filter((u) => u && u.side === 'enemy');
}

// Undertow destination: one tile toward the Reefcaller if that lands the
// foe in shallows/deep edge, otherwise one tile away. Null if blocked.
export function undertowDestination(g, caster, foe) {
  const dx = Math.sign(foe.x - caster.x), dy = Math.sign(foe.y - caster.y);
  const toward = { x: foe.x - dx, y: foe.y - dy };
  const away = { x: foe.x + dx, y: foe.y + dy };
  const free = (t) => inBoard(t.x, t.y) && terrainAt(g.map, t.x, t.y) !== 'D' && !unitAt(g.units, t.x, t.y);
  const wet = (t) => terrainAt(g.map, t.x, t.y) === '~';
  if (free(toward) && wet(toward)) return toward;
  if (free(away) && wet(away)) return away;
  if (free(away)) return away;
  if (free(toward)) return toward;
  return null;
}

export function shieldwallAllies(g) {
  const warden = g.units.find((u) => !u.dead && u.cls === 'warden');
  if (!warden) return [];
  return g.units.filter((u) => !u.dead && u.side === 'player' && u !== warden && manhattan(warden, u) === 1);
}
