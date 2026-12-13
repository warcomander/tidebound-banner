// The forecast panel's maths: damage, hit, crit, counter, KO, and every
// terrain/ability modifier spelled out — a move previews its damage.
import { manhattan, terrainAt, defenseBonus } from './grid-and-terrain.js';

export function shieldwallBonus(units, defender, boons) {
  if (defender.side !== 'player' || defender.cls === 'warden') return 0;
  const warden = units.find((u) => !u.dead && u.cls === 'warden');
  if (warden && manhattan(warden, defender) === 1) return 3 + (boons ? boons.shield : 0);
  return 0;
}

export function flankBonus(units, attacker, defender) {
  if (manhattan(attacker, defender) !== 1) return 0;
  const ox = defender.x + (defender.x - attacker.x);
  const oy = defender.y + (defender.y - attacker.y);
  return units.some((u) => !u.dead && u.side === attacker.side && u !== attacker && u.x === ox && u.y === oy) ? 2 : 0;
}

// opts: {charge:boolean, boons, fromX, fromY}
export function forecast(map, units, attacker, defender, opts = {}) {
  const mods = [];
  let hit = 85;
  const dist = manhattan(attacker, defender);
  const attTerrain = terrainAt(map, opts.fromX ?? attacker.x, opts.fromY ?? attacker.y);
  const defTerrain = terrainAt(map, defender.x, defender.y);
  if (attTerrain === 'H') { hit += 15; mods.push('High ground +15%'); }
  if (defTerrain === 'R' && dist >= 2) { hit -= 25; mods.push('Reed cover −25%'); }
  if (defTerrain === '~') mods.push('Shallows −2 DEF');
  if (defTerrain === 'G') mods.push('Gate stones +2 DEF');
  let dmg = attacker.atk - defender.def - defenseBonus(map, defender);
  const shield = shieldwallBonus(units, defender, opts.boons);
  if (shield) { dmg -= shield; mods.push('Shieldwall −' + shield); }
  const flank = flankBonus(units, attacker, defender);
  if (flank) { dmg += flank; mods.push('Flank +' + flank); }
  if (opts.charge) {
    const bonus = 4 + (opts.boons ? opts.boons.charge : 0);
    dmg += bonus; mods.push('Charge +' + bonus);
  }
  dmg = Math.max(1, dmg);
  hit = Math.max(30, Math.min(100, hit));
  const crit = 10;
  const ko = dmg >= defender.hp;
  // Counter: defender strikes back if the attacker stands in its range.
  let counter = null;
  if (!ko && dist >= defender.rangeMin && dist <= defender.rangeMax) {
    let cdmg = Math.max(1, defender.atk - attacker.def - defenseBonus(map, attacker)
      - shieldwallBonus(units, attacker, opts.boons));
    let chit = 85;
    if (defTerrain === 'H') chit += 15;
    if (terrainAt(map, attacker.x, attacker.y) === 'R' && dist >= 2) chit -= 25;
    counter = { dmg: cdmg, hit: Math.max(30, Math.min(100, chit)), ko: cdmg >= attacker.hp };
  }
  return { dmg, hit, crit, ko, counter, mods, dist };
}

export function missReason(map, attacker, defender) {
  const dist = manhattan(attacker, defender);
  if (terrainAt(map, defender.x, defender.y) === 'R' && dist >= 2) return 'reed cover (−25%)';
  if (terrainAt(map, defender.x, defender.y) === 'H') return 'the high rock';
  return 'the target slipped aside';
}
