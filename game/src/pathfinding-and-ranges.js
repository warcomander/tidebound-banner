// Dijkstra movement over terrain costs, path preview, and range diamonds.
import { COLS, ROWS, inBoard, key, manhattan, moveCost } from './grid-and-terrain.js';

export const unitAt = (units, x, y) => units.find((u) => !u.dead && u.x === x && u.y === y) || null;

// Every tile `unit` can reach this activation: Map key -> {x,y,cost,prev}
export function reachableTiles(map, units, unit, movePoints) {
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  const best = new Map([[key(unit.x, unit.y), start]]);
  const frontier = [start];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const step = moveCost(map, x, y, unit);
      if (step >= 99) continue;
      const occupant = unitAt(units, x, y);
      if (occupant && occupant.side !== unit.side) continue; // cannot pass through foes
      const cost = cur.cost + step;
      if (cost > movePoints) continue;
      const k = key(x, y);
      if (!best.has(k) || best.get(k).cost > cost) {
        const node = { x, y, cost, prev: cur };
        best.set(k, node);
        frontier.push(node);
      }
    }
  }
  // Can pass through allies, but cannot stop on anyone.
  for (const [k, node] of [...best]) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

export function pathTo(reachable, x, y) {
  let node = reachable.get(key(x, y));
  if (!node) return null;
  const path = [];
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.prev; }
  return path;
}

export function isStraightRun(path) {
  if (!path || path.length < 4) return false;
  const dx = Math.sign(path[1].x - path[0].x), dy = Math.sign(path[1].y - path[0].y);
  return path.every((p, i) => i === 0 || (p.x - path[i - 1].x === dx && p.y - path[i - 1].y === dy));
}

// Tiles a unit could strike from (x,y), honouring min/max range and high ground.
export function strikeTiles(map, unit, x, y) {
  const max = unit.rangeMax + (unit.cls === 'archer' && map.rows[y][x] === 'H' ? 1 : 0);
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (d >= unit.rangeMin && d <= max) tiles.push({ x: tx, y: ty });
  }
  return tiles;
}

export function canStrike(map, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const d = Math.abs(defender.x - fromX) + Math.abs(defender.y - fromY);
  const max = attacker.rangeMax + (attacker.cls === 'archer' && map.rows[fromY][fromX] === 'H' ? 1 : 0);
  return d >= attacker.rangeMin && d <= max;
}

// Move-and-strike threat area: union of strike diamonds over reachable tiles.
export function threatTiles(map, units, unit, movePoints) {
  const reach = reachableTiles(map, units, unit, movePoints);
  const set = new Map();
  for (const node of reach.values()) {
    for (const t of strikeTiles(map, unit, node.x, node.y)) set.set(key(t.x, t.y), t);
  }
  return set;
}

export { manhattan };
