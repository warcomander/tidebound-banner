// The battle state machine: activations in interleaved order, movement
// along real paths, forecast-confirmed attacks, enemy intent telegraphs,
// boons between crossings, victory/defeat, and the rising tide.
import { MAPS, BOONS } from './campaign-maps.js';
import { makeUnit, resetUnitIds, CLASSES } from './unit-classes.js';
import { tileCenter, terrainAt, manhattan } from './grid-and-terrain.js';
import { reachableTiles, pathTo, isStraightRun, canStrike, threatTiles, unitAt } from './pathfinding-and-ranges.js';
import { forecast, missReason } from './combat-forecast.js';
import { abilityTargets, emberVictims, undertowDestination } from './abilities-and-combos.js';
import { planEnemyActivation, intentLabel } from './enemy-ai-and-intent.js';
import { buildQueue } from './turn-order-queue.js';
import { burst, splash, embers, bellSparkle, floatText, showBanner, addShake } from './particles-and-juice.js';
import { sfx } from './audio-synth.js';
import { saveProgress } from './save-progress.js';

export const G = {
  screen: 'title', // title | battle | boon | victory | defeat
  mapIndex: 0, map: null, units: [], round: 1, queue: [], qi: 0,
  phase: 'move', // move | action | intent | anim | enemy-anim
  activeId: null, reach: null, threat: null, movedPath: null, startPos: null,
  forecast: null, ability: null, hover: { x: 1, y: 4 }, cursor: { x: 1, y: 4 },
  intent: null, intents: [], timer: 0, anim: null, log: [], buttons: [],
  boons: { archerMove: 0, shield: 0, burn: 0, charge: 0, mend: 0, feast: false },
  boonChoices: [], seizeRounds: 0, tideLevel: 0, summoned: false, reinforced: false,
  stats: { rounds: 0, kos: 0, shots: 0, hits: 0, mapsWon: 0 },
  rngState: 1234567, time: 0, shotMode: null, message: '',
};

export function rng() {
  G.rngState = (G.rngState + 0x6d2b79f5) >>> 0;
  let t = G.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const activeUnit = () => G.units.find((u) => u.id === G.activeId && !u.dead) || null;
export const enemiesLeft = () => G.units.filter((u) => !u.dead && u.side === 'enemy').length;
export const playersAlive = () => G.units.filter((u) => !u.dead && u.side === 'player');

export function logLine(text, color = '#d9ecf2') {
  G.log.push({ text, color });
  if (G.log.length > 40) G.log.shift();
}
function syncPixel(u) { const c = tileCenter(u.x, u.y); u.px = c.x; u.py = c.y; }

export function startCampaign(seed = 1234567) {
  G.rngState = seed >>> 0;
  G.boons = { archerMove: 0, shield: 0, burn: 0, charge: 0, mend: 0, feast: false };
  G.stats = { rounds: 0, kos: 0, shots: 0, hits: 0, mapsWon: 0 };
  startMap(0);
}

export function startMap(index) {
  resetUnitIds();
  G.mapIndex = index;
  const src = MAPS[index];
  G.map = { ...src, rows: src.rows.map((r) => r.split('')) };
  G.units = [];
  for (const [cls, x, y] of src.players) {
    const u = makeUnit(cls, x, y);
    if (cls === 'archer') u.move += G.boons.archerMove;
    if (G.boons.feast) { u.maxHp += 6; u.hp += 6; }
    syncPixel(u); G.units.push(u);
  }
  for (const [cls, x, y] of src.enemies) {
    const u = makeUnit(cls, x, y);
    syncPixel(u); G.units.push(u);
  }
  G.round = 1; G.seizeRounds = 0; G.tideLevel = 0;
  G.summoned = false; G.reinforced = false;
  G.forecast = null; G.ability = null; G.intent = null; G.intents = [];
  G.screen = 'battle';
  G.log = [];
  logLine(src.title + ' — ' + src.objective, '#f2c14e');
  logLine(src.hint, '#9fc4d8');
  G.queue = buildQueue(G.units);
  G.qi = 0;
  showBanner(src.title, src.objective, '#f2c14e');
  beginActivation();
}

function movePointsFor(u) {
  let mp = u.move + (u.rallyBonus || 0);
  if (u.hexed) mp = Math.max(1, mp - 2);
  return mp;
}

export function beginActivation() {
  if (G.screen !== 'battle') return;
  // Skip the dead; wrap into a new round when the queue is spent.
  while (G.qi < G.queue.length) {
    const u = G.units.find((x) => x.id === G.queue[G.qi]);
    if (u && !u.dead) break;
    G.qi++;
  }
  if (G.qi >= G.queue.length) { endRound(); return; }
  const u = G.units.find((x) => x.id === G.queue[G.qi]);
  G.activeId = u.id;
  G.forecast = null; G.ability = null; G.movedPath = null;
  G.startPos = { x: u.x, y: u.y };
  G.cursor = { x: u.x, y: u.y };
  if (u.side === 'player') {
    G.phase = 'move';
    G.reach = reachableTiles(G.map, G.units, u, movePointsFor(u));
    G.threat = threatTiles(G.map, G.units, u, movePointsFor(u));
    G.message = 'Your move — ' + u.short + (u.hexed ? ' (hexed: −2 move)' : '');
    u.hexed = false;
  } else {
    const plan = planEnemyActivation(G, u);
    G.intent = { unitId: u.id, plan, label: intentLabel(u, plan) };
    G.intents = [G.intent];
    G.phase = 'intent';
    G.timer = G.shotMode ? 9999 : 0.85;
    G.message = 'Rustbound phase — ' + u.short + ' ' + G.intent.label;
  }
}

function endActivation() {
  G.qi++;
  G.intent = null; G.intents = [];
  if (checkMapEnd()) return;
  beginActivation();
}

function endRound() {
  G.stats.rounds++;
  // Burn, shrine healing, seize, reinforcements, rising tide.
  for (const u of G.units) {
    if (u.dead) continue;
    if (u.burn > 0) {
      const dmg = 2 + G.boons.burn;
      u.hp -= dmg; u.burn--;
      const c = tileCenter(u.x, u.y);
      floatText(c.x, c.y - 34, 'Burn −' + dmg, '#ffb03e', 19);
      embers(c.x, c.y - 10);
      logLine(u.short + ' burns for ' + dmg + '.', '#ffb03e');
      if (u.hp <= 0) killUnit(u, null);
    }
    if (!u.dead && terrainAt(G.map, u.x, u.y) === 'S' && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + 4);
      const c = tileCenter(u.x, u.y);
      floatText(c.x, c.y - 34, '+4 shrine', '#aee6a0', 18);
      bellSparkle(c.x, c.y - 16);
    }
    u.rallyBonus = 0;
  }
  if (G.map.kind === 'seize') {
    const warden = G.units.find((u) => u.cls === 'warden' && !u.dead);
    if (warden && terrainAt(G.map, warden.x, warden.y) === 'S') {
      G.seizeRounds++;
      logLine('The Ninth Bell tolls — shrine held ' + G.seizeRounds + '/1 round.', '#f2c14e');
      sfx.bell();
      if (G.seizeRounds >= 1) { winMap('The shrine is seized. The bell answers the tide.'); return; }
    } else G.seizeRounds = 0;
  }
  if (G.map.reinforcements && !G.reinforced && G.round + 1 >= G.map.reinforcements.round) {
    G.reinforced = true;
    for (const [cls, x, y] of G.map.reinforcements.units) {
      if (!unitAt(G.units, x, y)) {
        const u = makeUnit(cls, x, y); syncPixel(u); G.units.push(u);
        splash(u.px, u.py);
      }
    }
    showBanner('Raiders land!', 'Rustbound reinforcements from the water', '#e08a4f');
    logLine('Rustbound reinforcements land from the water!', '#e08a4f');
    sfx.splash();
  }
  if (G.map.risingTide && G.round % 3 === 0 && G.tideLevel < 2) {
    G.tideLevel++;
    const rowsToDrown = G.tideLevel === 1 ? [0, 8] : [1, 7];
    for (const y of rowsToDrown) {
      for (let x = 0; x < 12; x++) if (G.map.rows[y][x] === '~') G.map.rows[y][x] = 'D';
      for (const u of G.units) {
        if (!u.dead && u.y === y && terrainAt(G.map, u.x, u.y) === 'D') {
          u.hp -= 5;
          const c = tileCenter(u.x, u.y);
          floatText(c.x, c.y - 34, 'Tide −5', '#7fd4c1', 20);
          splash(c.x, c.y);
          if (u.hp <= 0) killUnit(u, null);
        }
      }
    }
    showBanner('The tide rises!', 'The shallows drown — move inland', '#7fd4c1');
    logLine('The tide rises and drowns the shallows rows.', '#7fd4c1');
    sfx.splash();
  }
  if (checkMapEnd()) return;
  G.round++;
  G.queue = buildQueue(G.units);
  G.qi = 0;
  logLine('— Round ' + G.round + ' —', '#9fc4d8');
  beginActivation();
}

function killUnit(u, by) {
  if (u.dead) return;
  u.dead = true; u.hp = 0;
  const c = tileCenter(u.x, u.y);
  burst(c.x, c.y - 14, u.side === 'player' ? '#f2c14e' : '#e08a4f', 26, 110);
  floatText(c.x, c.y - 44, 'KO!', '#ffd23e', 28);
  logLine(u.name + ' is down' + (by ? ' — ' + by.short + ' lands it.' : '.'), u.side === 'player' ? '#ff9a8a' : '#aee6a0');
  if (u.side === 'player') G.stats.kos++;
  sfx.ko();
  addShake(3);
  if (u.boss) logLine('The Magistrate sinks beneath his own tide.', '#7fd4c1');
}

export function checkMapEnd() {
  if (G.screen !== 'battle') return true;
  const captain = G.units.find((u) => u.captain);
  if ((captain && captain.dead) || playersAlive().length === 0) {
    G.screen = 'defeat';
    showBanner('The banner falls', captain && captain.dead ? 'The Warden is down.' : 'No banner unit stands.', '#ff9a8a');
    sfx.defeat();
    return true;
  }
  const boss = G.units.find((u) => u.boss);
  if (G.map.kind === 'boss' && boss && boss.dead) { winMap('The Drowned Magistrate is defeated.'); return true; }
  if (enemiesLeft() === 0) { winMap('The crossing is clear.'); return true; }
  return false;
}

function winMap(reason) {
  G.stats.mapsWon++;
  logLine(reason, '#aee6a0');
  if (G.mapIndex >= MAPS.length - 1) {
    G.screen = 'victory';
    const stars = G.stats.kos === 0 ? 3 : G.stats.kos <= 2 ? 2 : 1;
    G.stars = stars;
    showBanner('Campaign complete!', reason, '#f2c14e');
    sfx.victory(); sfx.bell();
    saveProgress({ won: true, stars, rounds: G.stats.rounds, kos: G.stats.kos });
  } else {
    G.screen = 'boon';
    const pool = BOONS.filter((b) => !(b.id === 'tide-feast' && G.boons.feast));
    G.boonChoices = [pool[(G.mapIndex * 2) % pool.length], pool[(G.mapIndex * 2 + 2) % pool.length], pool[(G.mapIndex * 2 + 4) % pool.length]];
    showBanner('Crossing held!', 'Choose a boon before the next crossing', '#aee6a0');
    sfx.victory();
    saveProgress({ map: G.mapIndex + 1 });
  }
}

export function pickBoon(index) {
  const boon = G.boonChoices[index];
  if (!boon) return;
  boon.apply(G);
  logLine('Boon: ' + boon.name, '#f2c14e');
  startMap(G.mapIndex + 1);
}

// ---- player actions -------------------------------------------------------
export function playerMoveTo(x, y) {
  const u = activeUnit();
  if (!u || u.side !== 'player' || G.phase !== 'move' || G.anim) return false;
  const path = pathTo(G.reach, x, y);
  if (!path || path.length < 2) return false;
  G.movedPath = path;
  animateAlongPath(u, path, () => {
    G.phase = 'action';
    G.message = u.short + ' — strike, use an ability, or Wait (Space). Undo returns.';
    if (terrainAt(G.map, u.x, u.y) === '~') splash(u.px, u.py);
  });
  sfx.move();
  return true;
}

export function undoMove() {
  const u = activeUnit();
  if (!u || G.phase !== 'action' || !G.movedPath || G.anim) return false;
  u.x = G.startPos.x; u.y = G.startPos.y; syncPixel(u);
  G.movedPath = null; G.forecast = null; G.ability = null;
  G.phase = 'move';
  G.reach = reachableTiles(G.map, G.units, u, movePointsFor(u));
  G.threat = threatTiles(G.map, G.units, u, movePointsFor(u));
  G.message = 'Your move — ' + u.short;
  sfx.select();
  return true;
}

export function chargeReady(u) {
  return u.cls === 'lancer' && G.movedPath && G.movedPath.length - 1 >= 3 && isStraightRun(G.movedPath);
}

export function previewAttack(defender) {
  const u = activeUnit();
  if (!u || !defender || defender.side !== 'enemy') return false;
  if (!canStrike(G.map, u, defender)) return false;
  G.forecast = { kind: 'attack', targetId: defender.id, data: forecast(G.map, G.units, u, defender, { charge: chargeReady(u), boons: G.boons }) };
  sfx.select();
  return true;
}

export function confirmForecast() {
  const u = activeUnit();
  if (!u || !G.forecast) return false;
  const target = G.units.find((x) => x.id === G.forecast.targetId);
  const kind = G.forecast.kind;
  G.forecast = null;
  if (!target || target.dead) return false;
  if (kind === 'attack') resolveAttack(u, target, { charge: chargeReady(u) });
  else if (kind === 'ember') resolveEmber(u, target.x, target.y);
  else if (kind === 'undertow') resolveUndertow(u, target);
  else if (kind === 'mend') resolveMend(u, target);
  G.ability = null;
  if (!checkMapEnd()) endActivation();
  return true;
}

export function waitAction() {
  const u = activeUnit();
  if (!u || u.side !== 'player' || G.anim) return false;
  logLine(u.short + ' waits, banner planted.', '#9fc4d8');
  G.forecast = null; G.ability = null;
  endActivation();
  return true;
}

export function useAbility(ability) {
  const u = activeUnit();
  if (!u || u.side !== 'player' || G.anim) return false;
  if (ability === 'rally') {
    if (u.rallyUsed) { logLine('Rally is spent for this map.', '#ff9a8a'); return false; }
    u.rallyUsed = true;
    const allies = abilityTargets(G, u, 'rally');
    for (const a of allies) { a.rallyBonus = (a.rallyBonus || 0) + 1; bellSparkle(a.px, a.py - 18); }
    logLine('Rally! ' + allies.length + ' allies gain +1 move this round.', '#f2c14e');
    floatText(u.px, u.py - 46, 'RALLY!', '#f2c14e', 26);
    sfx.rally();
    endActivation();
    return true;
  }
  G.ability = G.ability === ability ? null : ability;
  G.forecast = null;
  G.message = ability === 'mend' ? 'Tide Mend — click an ally in green range.'
    : ability === 'undertow' ? 'Undertow — click a foe within 2 tiles.'
    : 'Ember Arc — click a tile at range 2–3; the purple cross burns.';
  sfx.select();
  return true;
}

export function abilityClick(x, y) {
  const u = activeUnit();
  if (!u || !G.ability) return false;
  const target = unitAt(G.units, x, y);
  if (G.ability === 'mend' && target && target.side === 'player' && manhattan(u, target) <= 2) {
    G.forecast = { kind: 'mend', targetId: target.id, data: { dmg: -(8 + G.boons.mend), hit: 100, crit: 0, ko: false, counter: null, mods: ['Tide Mend'] } };
    return true;
  }
  if (G.ability === 'undertow' && target && target.side === 'enemy' && manhattan(u, target) <= 2 && manhattan(u, target) >= 1) {
    const dest = undertowDestination(G, u, target);
    if (!dest) { logLine('Undertow finds no purchase — the foe is hemmed in.', '#ff9a8a'); return true; }
    G.forecast = { kind: 'undertow', targetId: target.id, dest, data: { dmg: 3, hit: 100, crit: 0, ko: false, counter: null, mods: [terrainAt(G.map, dest.x, dest.y) === '~' ? 'Dragged into shallows (−2 DEF)' : 'Dragged 1 tile'] } };
    return true;
  }
  if (G.ability === 'ember') {
    const d = manhattan(u, { x, y });
    if (d >= 2 && d <= 3) {
      const victims = emberVictims(G, x, y);
      G.forecast = {
        kind: 'ember', targetId: victims[0] ? victims[0].id : null, tile: { x, y },
        data: { dmg: 5, hit: 90, crit: 0, ko: victims.some((v) => v.hp <= 5), counter: null, mods: ['Cross splash · ' + victims.length + ' in the cross', 'Burn ' + (2 + G.boons.burn) + '/round ×2'] },
      };
      if (!victims.length) { logLine('Ember Arc would burn only water — pick a tile with foes in the cross.', '#ff9a8a'); G.forecast = null; }
      return true;
    }
  }
  return false;
}

// ---- resolution -----------------------------------------------------------
export function resolveAttack(att, def, opts = {}) {
  const f = forecast(G.map, G.units, att, def, { charge: !!opts.charge, boons: G.boons });
  att.lunge = 1; att.lungeDx = Math.sign(def.x - att.x); att.lungeDy = Math.sign(def.y - att.y);
  if (att.side === 'player') G.stats.shots++;
  const ranged = manhattan(att, def) >= 2;
  if (ranged) sfx.bow(); else sfx.clang();
  const roll = rng() * 100;
  const dc = tileCenter(def.x, def.y);
  if (roll > f.hit) {
    const reason = missReason(G.map, att, def);
    floatText(dc.x, dc.y - 40, 'MISS', '#cfe8f2', 24);
    logLine(att.short + ' misses ' + def.short + ' — ' + reason + '.', '#cfe8f2');
    sfx.miss();
  } else {
    if (att.side === 'player') G.stats.hits++;
    const crit = rng() * 100 < f.crit;
    const dmg = crit ? Math.round(f.dmg * 1.5) : f.dmg;
    def.hp -= dmg; def.flash = 1;
    floatText(dc.x, dc.y - 40, (crit ? 'CRIT ' : '') + '−' + dmg, crit ? '#ffd23e' : '#ffffff', crit ? 30 : 24);
    burst(dc.x, dc.y - 16, crit ? '#ffd23e' : '#e8f4f8', crit ? 22 : 12, 100);
    logLine(att.short + ' hits ' + def.short + ' for ' + dmg + (crit ? ' (critical!)' : '') + '.', att.side === 'player' ? '#aee6a0' : '#ff9a8a');
    if (crit) { sfx.crit(); addShake(4); } else sfx.thud();
    if (att.cls === 'hexer' && !def.dead) { def.hexed = true; logLine(def.short + ' is hexed: −2 move next activation.', '#c49ae0'); }
    if ((att.cls === 'brute' || att.boss) && def.hp > 0) {
      for (const other of G.units) {
        if (!other.dead && other !== def && other.side === def.side && manhattan(other, def) === 1) {
          other.hp -= 4; other.flash = 1;
          const oc = tileCenter(other.x, other.y);
          floatText(oc.x, oc.y - 36, 'Splash −4', '#e08a4f', 18);
          if (other.hp <= 0) killUnit(other, att);
        }
      }
      logLine(att.boss ? 'The tide wave splashes everyone beside ' + def.short + '.' : 'The slam splashes everyone beside ' + def.short + '.', '#e08a4f');
      addShake(3);
    }
    if (def.hp <= 0) killUnit(def, att);
    else maybeSummon(def);
  }
  // Counterattack.
  if (!def.dead && f.counter && !att.dead) {
    const ac = tileCenter(att.x, att.y);
    if (rng() * 100 <= f.counter.hit) {
      att.hp -= f.counter.dmg; att.flash = 1;
      floatText(ac.x, ac.y - 40, 'Counter −' + f.counter.dmg, '#ffb03e', 20);
      logLine(def.short + ' counters ' + att.short + ' for ' + f.counter.dmg + '.', '#ffb03e');
      sfx.clang();
      if (att.hp <= 0) killUnit(att, def);
    } else {
      floatText(ac.x, ac.y - 40, 'Counter miss', '#cfe8f2', 17);
      logLine(def.short + '\'s counter misses — ' + missReason(G.map, def, att) + '.', '#cfe8f2');
    }
  }
}

function maybeSummon(u) {
  if (!u.boss || G.summoned || u.hp > u.maxHp / 2) return;
  G.summoned = true;
  showBanner('The deep answers!', 'The Magistrate calls two Raiders', '#7fd4c1');
  logLine('At half health, the Magistrate summons two Raiders from the deep!', '#7fd4c1');
  for (const [x, y] of [[11, 3], [11, 5], [10, 3], [10, 5]]) {
    if (G.units.filter((z) => z.summoned).length >= 2) break;
    if (!unitAt(G.units, x, y) && terrainAt(G.map, x, y) !== 'D') {
      const r = makeUnit('raider', x, y); r.summoned = true; syncPixel(r); G.units.push(r);
      splash(r.px, r.py);
    }
  }
  sfx.splash();
}

function resolveEmber(caster, x, y) {
  const victims = emberVictims(G, x, y);
  caster.lunge = 1; caster.lungeDx = Math.sign(x - caster.x); caster.lungeDy = Math.sign(y - caster.y);
  sfx.ember();
  for (const v of victims) {
    const c = tileCenter(v.x, v.y);
    embers(c.x, c.y - 12);
    if (rng() * 100 <= 90) {
      v.hp -= 5; v.burn = 2; v.flash = 1;
      floatText(c.x, c.y - 40, '−5 Burn', '#ffb03e', 22);
      logLine('Ember Arc burns ' + v.short + ' for 5 (Burn ' + (2 + G.boons.burn) + '/round).', '#ffb03e');
      if (v.hp <= 0) killUnit(v, caster); else maybeSummon(v);
    } else {
      floatText(c.x, c.y - 40, 'MISS', '#cfe8f2', 20);
      logLine('Ember Arc misses ' + v.short + ' — sparks hiss out in the spray.', '#cfe8f2');
    }
  }
  addShake(2);
}

function resolveUndertow(caster, foe) {
  const dest = undertowDestination(G, caster, foe);
  caster.lunge = 1; caster.lungeDx = Math.sign(foe.x - caster.x); caster.lungeDy = Math.sign(foe.y - caster.y);
  sfx.splash();
  if (dest) {
    foe.x = dest.x; foe.y = dest.y; syncPixel(foe);
    const c = tileCenter(foe.x, foe.y);
    splash(c.x, c.y);
    foe.hp -= 3; foe.flash = 1;
    floatText(c.x, c.y - 40, 'Undertow −3', '#7fd4c1', 21);
    logLine('Undertow drags ' + foe.short + (terrainAt(G.map, foe.x, foe.y) === '~' ? ' into the shallows (−2 DEF, slow going).' : ' across the stones.'), '#7fd4c1');
    if (foe.hp <= 0) killUnit(foe, caster); else maybeSummon(foe);
  }
}

function resolveMend(caster, ally) {
  const amount = 8 + G.boons.mend;
  ally.hp = Math.min(ally.maxHp, ally.hp + amount);
  const c = tileCenter(ally.x, ally.y);
  floatText(c.x, c.y - 40, '+' + amount + ' HP', '#aee6a0', 24);
  bellSparkle(c.x, c.y - 18);
  logLine('Tide Mend restores ' + ally.short + ' for ' + amount + ' HP.', '#aee6a0');
  sfx.mend();
}

// ---- animation + enemy execution ------------------------------------------
function animateAlongPath(u, path, onDone) {
  G.anim = { unit: u, waypoints: path.slice(1).map((p) => tileCenter(p.x, p.y)), tiles: path.slice(1), onDone };
  G.phase = 'anim';
}

function executeEnemyPlan() {
  const u = activeUnit();
  const plan = G.intent ? G.intent.plan : { kind: 'wait' };
  G.intent = null; G.intents = [];
  if (!u) { endActivation(); return; }
  const finish = () => {
    if (plan.kind === 'attack') {
      const target = G.units.find((x) => x.id === plan.targetId && !x.dead);
      if (target && canStrike(G.map, u, target)) resolveAttack(u, target, {});
      else logLine(u.short + ' finds no target in reach.', '#9fc4d8');
    } else if (plan.kind === 'advance') {
      logLine(u.short + ' advances through the shallows mist.', '#9fc4d8');
    } else {
      logLine(u.short + ' waits, watching the banner.', '#9fc4d8');
    }
    G.timer = 0.45; G.phase = 'enemy-done';
  };
  if (plan.path && plan.path.length > 1) animateAlongPath(u, plan.path, finish);
  else finish();
}

export function updateBattle(dt) {
  G.time += dt;
  for (const u of G.units) {
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 4);
  }
  if (G.anim) {
    const a = G.anim;
    const wp = a.waypoints[0];
    if (!wp) { G.anim = null; a.onDone && a.onDone(); return; }
    const dx = wp.x - a.unit.px, dy = wp.y - a.unit.py;
    const dist = Math.hypot(dx, dy);
    const step = 430 * dt;
    if (dist <= step) {
      a.unit.px = wp.x; a.unit.py = wp.y;
      const tile = a.tiles.shift();
      a.unit.x = tile.x; a.unit.y = tile.y;
      a.waypoints.shift();
      sfx.step();
      if (!a.waypoints.length) { G.anim = null; a.onDone && a.onDone(); }
    } else {
      a.unit.px += (dx / dist) * step;
      a.unit.py += (dy / dist) * step;
    }
    return;
  }
  if (G.screen !== 'battle') return;
  if (G.phase === 'intent') {
    G.timer -= dt;
    if (G.timer <= 0) executeEnemyPlan();
  } else if (G.phase === 'enemy-done') {
    G.timer -= dt;
    if (G.timer <= 0) endActivation();
  }
}

export { CLASSES };
