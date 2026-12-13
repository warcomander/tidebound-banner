// Wintest: forecast maths, terrain modifiers, ranges, AI intent, and a
// full greedy auto-played campaign (3 maps, boons, victory) in Node.
import { G, startCampaign, startMap, activeUnit, playerMoveTo, previewAttack, confirmForecast, waitAction, useAbility, abilityClick, pickBoon, updateBattle, enemiesLeft } from '../game/src/battle-engine.js';
import { forecast } from '../game/src/combat-forecast.js';
import { reachableTiles, canStrike } from '../game/src/pathfinding-and-ranges.js';
import { planEnemyActivation } from '../game/src/enemy-ai-and-intent.js';
import { MAPS } from '../game/src/campaign-maps.js';

let checks = 0, failures = 0;
function ok(cond, label) {
  checks++;
  if (!cond) { failures++; console.log('FAIL:', label); }
}
function tickUntil(pred, max = 4000) {
  for (let i = 0; i < max; i++) {
    if (pred()) return true;
    updateBattle(0.1);
  }
  return pred();
}

// --- maps & terrain ---------------------------------------------------------
ok(MAPS.length === 3, 'three campaign maps');
for (const m of MAPS) {
  ok(m.rows.length === 9 && m.rows.every((r) => r.length === 12), m.id + ' is 12x9');
  ok(m.players.length === 5, m.id + ' has 5 banner units');
  ok(m.enemies.length >= 6, m.id + ' has an enemy force');
}

// --- forecast maths ----------------------------------------------------------
startCampaign(42);
const warden = G.units.find((u) => u.cls === 'warden');
const archer = G.units.find((u) => u.cls === 'archer');
const raider = G.units.find((u) => u.cls === 'raider');
const crossbow = G.units.find((u) => u.cls === 'crossbow');
// Reed cover: ranged shot at a foe in reeds loses 25% hit.
archer.x = 0; archer.y = 0;
const reedTile = { x: 3, y: 0 };
G.map.rows[0][3] = 'R';
raider.x = reedTile.x; raider.y = reedTile.y;
let f = forecast(G.map, G.units, archer, raider, { boons: G.boons });
ok(f.mods.some((m) => m.includes('Reed cover')), 'forecast names reed cover');
ok(f.hit === 60, 'reed cover hit = 85-25=60, got ' + f.hit);
// High ground bonus.
G.map.rows[0][0] = 'H';
f = forecast(G.map, G.units, archer, raider, { boons: G.boons });
ok(f.hit === 75 && f.mods.some((m) => m.includes('High ground')), 'high ground +15%');
// Shieldwall: ally beside warden takes 3 less.
warden.x = 5; warden.y = 5; archer.x = 5; archer.y = 4;
raider.x = 5; raider.y = 3;
const withShield = forecast(G.map, G.units, raider, archer, { boons: G.boons });
warden.x = 0; warden.y = 8;
const noShield = forecast(G.map, G.units, raider, archer, { boons: G.boons });
ok(noShield.dmg - withShield.dmg === 3, 'shieldwall blocks exactly 3');
ok(withShield.mods.some((m) => m.includes('Shieldwall')), 'forecast names shieldwall');
// KO + counter preview.
raider.hp = 3; warden.x = 5; warden.y = 4; raider.x = 5; raider.y = 3;
f = forecast(G.map, G.units, warden, raider, { boons: G.boons });
ok(f.ko === true && f.counter === null, 'lethal forecast shows KO and no counter');
raider.hp = raider.maxHp;
f = forecast(G.map, G.units, warden, raider, { boons: G.boons });
ok(f.counter && f.counter.dmg >= 1, 'non-lethal melee forecast shows counter');
// Archer cannot shoot adjacent, can at range 2-3, +1 from high rock.
archer.x = 2; archer.y = 2; G.map.rows[2][2] = '.';
raider.x = 3; raider.y = 2;
ok(!canStrike(G.map, archer, raider), 'archer cannot shoot adjacent');
raider.x = 5; raider.y = 2;
ok(canStrike(G.map, archer, raider), 'archer shoots at range 3');
raider.x = 6; raider.y = 2;
ok(!canStrike(G.map, archer, raider), 'archer cannot reach range 4 on flat');
G.map.rows[2][2] = 'H';
ok(canStrike(G.map, archer, raider), 'archer reaches range 4 from high rock');
// Movement respects terrain cost + deep water.
startMap(0);
const lancer = G.units.find((u) => u.cls === 'lancer');
const reach = reachableTiles(G.map, G.units, lancer, lancer.move);
ok(reach.size > 15, 'lancer reach is a real diamond, got ' + reach.size);
for (const node of reach.values()) ok(G.map.rows[node.y][node.x] !== 'D', 'no deep-water move tile');
// Enemy AI produces a plan with intent.
const brute = G.units.find((u) => u.cls === 'brute');
const plan = planEnemyActivation(G, brute);
ok(['attack', 'advance', 'wait'].includes(plan.kind), 'AI plan kind valid: ' + plan.kind);

// --- greedy auto-played campaign ---------------------------------------------
function greedyPlayerTurn() {
  const u = activeUnit();
  if (!u || u.side !== 'player') return;
  // Abilities first when obviously good.
  if (u.cls === 'reefcaller') {
    const hurt = G.units.find((a) => !a.dead && a.side === 'player' && a.hp <= a.maxHp - 8
      && Math.abs(a.x - u.x) + Math.abs(a.y - u.y) <= 2);
    if (hurt) { useAbility('mend'); if (abilityClick(hurt.x, hurt.y)) { confirmForecast(); return; } }
  }
  if (u.cls === 'slinger') {
    for (const e of G.units.filter((x) => !x.dead && x.side === 'enemy')) {
      const d = Math.abs(e.x - u.x) + Math.abs(e.y - u.y);
      if (d >= 2 && d <= 3) {
        const cross = G.units.filter((x) => !x.dead && x.side === 'enemy'
          && Math.abs(x.x - e.x) + Math.abs(x.y - e.y) <= 1).length;
        if (cross >= 2) { useAbility('ember'); if (abilityClick(e.x, e.y) && G.forecast) { confirmForecast(); return; } G.ability = null; }
      }
    }
  }
  const tryAttack = () => {
    const targets = G.units.filter((x) => !x.dead && x.side === 'enemy' && canStrike(G.map, u, x))
      .sort((a, b) => a.hp - b.hp);
    if (targets.length && previewAttack(targets[0])) { confirmForecast(); return true; }
    return false;
  };
  if (tryAttack()) return;
  // Move toward the nearest foe (or the shrine/boss objective), then attack.
  const foes = G.units.filter((x) => !x.dead && x.side === 'enemy');
  if (!foes.length) { waitAction(); return; }
  let goal = foes.slice().sort((a, b) =>
    (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) - (Math.abs(b.x - u.x) + Math.abs(b.y - u.y)))[0];
  if (G.map.kind === 'seize' && u.captain && G.round >= 3) goal = { x: 6, y: 4 };
  let best = null;
  const warden = G.units.find((x) => x.cls === 'warden' && !x.dead);
  for (const node of G.reach.values()) {
    const d = Math.abs(goal.x - node.x) + Math.abs(goal.y - node.y);
    const canHit = foes.some((e) => canStrike(G.map, { ...u, x: node.x, y: node.y }, e, node.x, node.y));
    const adjacentFoes = foes.filter((e) => Math.abs(e.x - node.x) + Math.abs(e.y - node.y) === 1).length;
    const terrain = G.map.rows[node.y][node.x];
    let score = (canHit ? -100 : 0) + d * 2;
    if (u.rangeMin >= 2) score += adjacentFoes * 30; // fragile ranged units keep distance
    else score += Math.max(0, adjacentFoes - 1) * 14; // melee avoids being surrounded
    if (terrain === '~') score += 9;
    if (terrain === 'R' || terrain === 'H' || terrain === 'G' || terrain === 'S') score -= 6;
    if (warden && u !== warden && Math.abs(warden.x - node.x) + Math.abs(warden.y - node.y) === 1) score -= 8; // shieldwall
    if (!best || score < best.score) best = { node, score };
  }
  if (best && (best.node.x !== u.x || best.node.y !== u.y)) {
    playerMoveTo(best.node.x, best.node.y);
    tickUntil(() => G.phase === 'action' || G.screen !== 'battle');
    if (G.screen === 'battle' && tryAttack()) return;
    if (G.screen === 'battle') waitAction();
  } else {
    waitAction();
  }
}

let campaignWins = 0;
for (const seed of [7, 99, 2026]) {
  startCampaign(seed);
  let guard = 0, retries = 0;
  while (G.screen !== 'victory' && guard++ < 30000) {
    if (G.screen === 'boon') { pickBoon(guard % 3); continue; }
    if (G.screen === 'defeat') {
      retries++;
      if (retries > 3) break;
      startMap(G.mapIndex);
      continue;
    }
    const u = activeUnit();
    if (u && u.side === 'player' && G.phase === 'move' && !G.anim) greedyPlayerTurn();
    else updateBattle(0.1);
  }
  console.log('seed', seed, 'screen', G.screen, 'map', G.mapIndex + 1, 'round', G.round,
    'enemies left', enemiesLeft(), 'kos', G.stats.kos, 'retries', retries, 'guard', guard);
  if (G.screen === 'victory') campaignWins++;
  ok(G.screen === 'victory' || retries > 0, 'campaign terminates (victory or honest defeat) seed ' + seed);
}
ok(campaignWins >= 1, 'greedy auto-player wins the full campaign at least once, got ' + campaignWins);

console.log(checks + ' checks, ' + failures + ' failures');
if (failures) process.exit(1);
