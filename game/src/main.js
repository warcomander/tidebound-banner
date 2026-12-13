// Tidebound Banner — boot, render loop, and deterministic screenshot
// states (?shot=cover|intent|combo|victory&seed=N) built through the same
// engine code paths a player uses. No network, no libraries, canvas 2D.
import { G, startCampaign, startMap, beginActivation, previewAttack, logLine } from './battle-engine.js';
import { drawBackdrop, drawBoard } from './renderer-board.js';
import { drawUnit } from './renderer-units.js';
import { drawOverlays, drawIntents } from './renderer-overlays.js';
import { drawTurnStrip, drawSidePanel, drawLog, drawTitle, drawBoonChoice, drawVictory, drawDefeat } from './hud-and-panels.js';
import { attachInput } from './input-mouse-keyboard.js';
import { updateBattle } from './battle-engine.js';
import { updateJuice, drawJuice, juice } from './particles-and-juice.js';
import { tileCenter } from './grid-and-terrain.js';
import { reachableTiles, threatTiles } from './pathfinding-and-ranges.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;

function place(cls, x, y, hp) {
  const u = G.units.find((z) => z.cls === cls && !z.placed);
  u.placed = true;
  u.x = x; u.y = y;
  const c = tileCenter(x, y);
  u.px = c.x; u.py = c.y;
  if (hp) u.hp = hp;
  return u;
}
function clearPlaced() { for (const u of G.units) u.placed = false; }
function setActive(unit) {
  const rest = G.units.filter((u) => !u.dead && u !== unit)
    .sort((a, b) => b.spd - a.spd || a.id - b.id);
  // Interleave the strip so banner/Rustbound visibly alternate.
  const players = rest.filter((u) => u.side === 'player');
  const enemies = rest.filter((u) => u.side === 'enemy');
  const queue = [unit];
  while (players.length || enemies.length) {
    if (unit.side === 'player') { if (enemies.length) queue.push(enemies.shift()); if (players.length) queue.push(players.shift()); }
    else { if (players.length) queue.push(players.shift()); if (enemies.length) queue.push(enemies.shift()); }
  }
  G.queue = queue.map((u) => u.id);
  G.qi = 0;
  beginActivation();
}

function shotCover() {
  startMap(0); clearPlaced();
  const warden = place('warden', 4, 4, 27);
  place('lancer', 6, 4); place('archer', 2, 5); place('reefcaller', 3, 5, 17); place('slinger', 2, 3);
  const raider = place('raider', 5, 4, 14);
  place('raider', 8, 3); place('crossbow', 9, 2); place('hexer', 8, 5);
  place('raider', 7, 4, 18); place('brute', 9, 4, 26);
  G.round = 2;
  setActive(warden);
  G.hover = { x: 2, y: 4 }; G.cursor = { x: 5, y: 4 };
  previewAttack(raider);
  logLine('Lancer charges the bridge — Raider down to 14 HP.', '#aee6a0');
  logLine('Crossbow shot missed the Archer — reed cover (−25%).', '#cfe8f2');
}

function shotIntent() {
  startMap(1); clearPlaced();
  const warden = place('warden', 4, 4, 24);
  place('lancer', 5, 3); const archer = place('archer', 4, 1);
  place('reefcaller', 4, 5); place('slinger', 3, 6, 15);
  place('raider', 8, 4, 16); const crossbow = place('crossbow', 8, 1);
  place('crossbow', 9, 6); const brute = place('brute', 7, 4, 29);
  place('hexer', 8, 3); place('raider', 8, 5); place('raider', 9, 4);
  G.round = 3;
  setActive(crossbow);
  G.phase = 'intent'; G.timer = 9999;
  G.message = 'Rustbound phase — read the dashed intent lines!';
  G.intents = [
    { unitId: crossbow.id, label: 'shoots', plan: { kind: 'attack', targetId: archer.id } },
    { unitId: brute.id, label: 'slams', plan: { kind: 'attack', targetId: warden.id } },
  ];
  G.intent = G.intents[0];
  logLine('Archer on High Rock: +1 range, +15% hit.', '#ffe9b0');
  logLine('Crossbow shot missed — reed cover (−25%).', '#cfe8f2');
  logLine('Intent telegraphed: Crossbow → Archer, Brute → Warden.', '#ffd9c9');
}

function shotCombo() {
  startMap(1); clearPlaced();
  const warden = place('warden', 5, 4, 26);
  place('archer', 5, 3); place('lancer', 4, 3, 19);
  const reefcaller = place('reefcaller', 4, 6);
  const slinger = place('slinger', 4, 4);
  const brute = place('brute', 7, 4, 24);
  const r1 = place('raider', 7, 3, 12); r1.burn = 2;
  place('raider', 7, 5, 15); place('crossbow', 9, 2);
  const hexer = place('hexer', 6, 6, 11);
  place('crossbow', 10, 6); place('raider', 9, 4);
  G.round = 4;
  setActive(slinger);
  G.phase = 'action';
  G.ability = 'ember';
  G.hover = { x: 7, y: 4 }; G.cursor = { x: 7, y: 4 };
  G.forecast = {
    kind: 'ember', targetId: brute.id, tile: { x: 7, y: 4 },
    data: { dmg: 5, hit: 90, crit: 0, ko: false, counter: null, mods: ['Cross splash · 3 in the cross', 'Burn 2/round ×2', 'Shieldwall guards Archer (−3)'] },
  };
  logLine('Undertow dragged the Hexer into the shallows (−2 DEF).', '#7fd4c1');
  logLine('Shieldwall: Archer beside the Warden takes −3 damage.', '#f2c14e');
  logLine('Ember Arc primed on the bridge chokepoint — 3 in the cross.', '#ffb03e');
  void reefcaller; void hexer; void warden;
}

function shotVictory() {
  startMap(2); clearPlaced();
  place('warden', 5, 4, 22); place('lancer', 6, 3, 16); place('archer', 4, 2);
  place('reefcaller', 6, 4, 15); place('slinger', 4, 5, 13);
  const boss = place('magistrate', 10, 4, 1);
  boss.dead = true; boss.hp = 0;
  for (const u of G.units) if (u.side === 'enemy') { u.dead = true; u.hp = 0; }
  G.round = 7;
  G.stats = { rounds: 14, kos: 0, shots: 31, hits: 26, mapsWon: 3 };
  G.stars = 3;
  G.screen = 'victory';
  G.queue = []; G.qi = 0; G.activeId = null;
  logLine('The Drowned Magistrate is defeated.', '#7fd4c1');
  logLine('Campaign complete — the causeway holds.', '#f2c14e');
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) >>> 0;
const shot = params.get('shot');
if (shot) {
  G.shotMode = shot;
  G.rngState = seed || 7;
  if (shot === 'cover') shotCover();
  else if (shot === 'intent') shotIntent();
  else if (shot === 'combo') shotCombo();
  else if (shot === 'victory') shotVictory();
  else { startCampaign(seed); G.screen = 'title'; }
  juice.banner = null;
} else {
  startCampaign((Math.random() * 1e9) >>> 0);
  G.screen = 'title';
  juice.banner = null;
}
attachInput(canvas);
window.__tidebound = G;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shotMode) updateBattle(dt);
  else G.time += dt;
  updateJuice(dt);
  ctx.save();
  if (juice.shake > 0) {
    ctx.translate((Math.random() - 0.5) * juice.shake, (Math.random() - 0.5) * juice.shake);
  }
  drawBackdrop(ctx, G.time);
  drawBoard(ctx, G);
  drawOverlays(ctx, G);
  const sorted = G.units.filter((u) => !u.dead).sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, G, u);
  drawIntents(ctx, G);
  drawJuice(ctx);
  ctx.restore();
  if (G.screen === 'title') drawTitle(ctx, G);
  else if (G.screen === 'boon') { drawTurnStrip(ctx, G); drawSidePanel(ctx, G); drawLog(ctx, G); drawBoonChoice(ctx, G); }
  else if (G.screen === 'victory') { drawTurnStrip(ctx, G); drawSidePanel(ctx, G); drawLog(ctx, G); drawVictory(ctx, G); }
  else if (G.screen === 'defeat') { drawTurnStrip(ctx, G); drawSidePanel(ctx, G); drawLog(ctx, G); drawDefeat(ctx, G); }
  else { drawTurnStrip(ctx, G); drawSidePanel(ctx, G); drawLog(ctx, G); }
  const status = document.getElementById('status');
  if (status) status.textContent = G.message || G.map.title;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { reachableTiles, threatTiles };
