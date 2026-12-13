// Rustbound AI: score every reachable strike (effective damage + KO +
// captain + fragile target − counter risk − cover), telegraph the intent
// before it resolves, and always finish the phase (fallback: advance/wait).
import { manhattan, terrainAt } from './grid-and-terrain.js';
import { reachableTiles, pathTo, canStrike } from './pathfinding-and-ranges.js';
import { forecast } from './combat-forecast.js';

export function planEnemyActivation(g, unit) {
  const players = g.units.filter((u) => !u.dead && u.side === 'player');
  if (!players.length) return { kind: 'wait' };
  const reach = reachableTiles(g.map, g.units, unit, unit.move);
  let best = null;
  for (const node of reach.values()) {
    for (const target of players) {
      if (!canStrike(g.map, unit, target, node.x, node.y)) continue;
      const ghost = { ...unit, x: node.x, y: node.y };
      const f = forecast(g.map, g.units, ghost, target, { boons: g.boons });
      let score = f.dmg * (f.hit / 100) * 3;
      if (f.ko) score += 40;
      if (target.captain) score += 14;
      if (target.hp <= 10) score += 10;
      if (target.cls === 'archer' || target.cls === 'slinger') score += 4;
      if (f.counter) score -= f.counter.dmg * (f.counter.hit / 100) * 1.6;
      if (terrainAt(g.map, node.x, node.y) === '~') score -= 5;
      if (terrainAt(g.map, node.x, node.y) === 'H') score += 3;
      if (unit.cls === 'hexer' && !target.hexed) score += 6;
      if (unit.cls === 'brute') {
        const splash = players.filter((p) => p !== target && manhattan(p, target) === 1).length;
        score += splash * 7;
      }
      if (!best || score > best.score) {
        best = { kind: 'attack', score, dest: { x: node.x, y: node.y }, targetId: target.id, forecast: f };
      }
    }
  }
  if (best) {
    best.path = pathTo(reach, best.dest.x, best.dest.y);
    return best;
  }
  // No strike reachable: advance toward the nearest banner unit, preferring cover/high ground.
  let advance = null;
  for (const node of reach.values()) {
    const nearest = Math.min(...players.map((p) => Math.abs(p.x - node.x) + Math.abs(p.y - node.y)));
    let score = -nearest * 4 - node.cost * 0.2;
    const t = terrainAt(g.map, node.x, node.y);
    if (t === 'R' || t === 'H' || t === 'G') score += 3;
    if (t === '~') score -= 6;
    if (!advance || score > advance.score) advance = { kind: 'advance', score, dest: { x: node.x, y: node.y } };
  }
  if (advance && (advance.dest.x !== unit.x || advance.dest.y !== unit.y)) {
    advance.path = pathTo(reach, advance.dest.x, advance.dest.y);
    advance.targetId = players.slice().sort((a, b) => manhattan(unit, a) - manhattan(unit, b))[0].id;
    return advance;
  }
  return { kind: 'wait' };
}

export function intentLabel(unit, plan) {
  if (!plan || plan.kind === 'wait') return 'waits';
  if (plan.kind === 'advance') return 'advances';
  if (unit.cls === 'crossbow') return 'shoots';
  if (unit.cls === 'hexer') return 'hexes';
  if (unit.cls === 'brute') return 'slams';
  if (unit.boss) return 'tide wave';
  return 'strikes';
}
