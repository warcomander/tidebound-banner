// Mouse + keyboard: click tiles/foes/buttons, WASD/arrows cursor, Enter
// select, Esc cancel, Space Wait, Tab cycle, F forecast, M mute, R restart.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS, inBoard } from './grid-and-terrain.js';
import { unitAt } from './pathfinding-and-ranges.js';
import {
  G, activeUnit, playerMoveTo, undoMove, previewAttack, confirmForecast,
  waitAction, useAbility, abilityClick, pickBoon, startCampaign, startMap,
} from './battle-engine.js';
import { toggleMute, sfx } from './audio-synth.js';

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  return inBoard(x, y) ? { x, y } : null;
}

export function handleButton(id) {
  if (id === 'start' || id === 'restart-campaign') { startCampaign((Math.random() * 1e9) >>> 0); sfx.rally(); return true; }
  if (id === 'retry-map') { startMap(G.mapIndex); return true; }
  if (id.startsWith('boon:')) { pickBoon(Number(id.slice(5))); sfx.bell(); return true; }
  if (id === 'confirm') return confirmForecast();
  if (id === 'cancel-forecast') { G.forecast = null; sfx.select(); return true; }
  if (id === 'wait') return waitAction();
  if (id === 'undo') return undoMove();
  if (id.startsWith('ability:')) return useAbility(id.slice(8));
  return false;
}

export function clickTile(x, y) {
  if (G.screen !== 'battle' || G.anim) return;
  const u = activeUnit();
  if (!u || u.side !== 'player') return;
  G.cursor = { x, y };
  if (G.forecast) {
    const target = G.units.find((t) => t.id === G.forecast.targetId);
    if (target && target.x === x && target.y === y) { confirmForecast(); return; }
    G.forecast = null;
  }
  if (G.ability) { if (abilityClick(x, y)) return; G.ability = null; }
  const clicked = unitAt(G.units, x, y);
  if (clicked && clicked.side === 'enemy' && previewAttack(clicked)) return;
  if (G.phase === 'move') playerMoveTo(x, y);
}

export function attachInput(canvas) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    const tile = tileFromPixel(p.x, p.y);
    if (tile) { G.hover = tile; }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    for (const b of G.buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        handleButton(b.id);
        return;
      }
    }
    const tile = tileFromPixel(p.x, p.y);
    if (tile) clickTile(tile.x, tile.y);
  });
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (k === 'm') { toggleMute(); return; }
    if (G.screen === 'title' && (k === 'enter' || k === ' ')) { handleButton('start'); return; }
    if (G.screen === 'boon' && ['1', '2', '3'].includes(k)) { pickBoon(Number(k) - 1); return; }
    if (G.screen === 'victory' && k === 'enter') { handleButton('restart-campaign'); return; }
    if (G.screen === 'defeat' && k === 'enter') { handleButton('retry-map'); return; }
    if (G.screen !== 'battle') return;
    const move = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k];
    if (move) {
      G.cursor = {
        x: Math.max(0, Math.min(COLS - 1, G.cursor.x + move[0])),
        y: Math.max(0, Math.min(ROWS - 1, G.cursor.y + move[1])),
      };
      G.hover = { ...G.cursor };
      event.preventDefault();
      return;
    }
    if (k === 'enter') { clickTile(G.cursor.x, G.cursor.y); return; }
    if (k === 'escape') { G.forecast = null; G.ability = null; return; }
    if (k === ' ') { event.preventDefault(); waitAction(); return; }
    if (k === 'e') { waitAction(); return; }
    if (k === 'r') { startMap(G.mapIndex); return; }
    if (k === 'tab') {
      event.preventDefault();
      const u = activeUnit();
      if (u) { G.cursor = { x: u.x, y: u.y }; G.hover = { ...G.cursor }; }
      return;
    }
    if (k === 'f') {
      const u = activeUnit();
      if (u && u.side === 'player') {
        const foe = G.units.find((t) => !t.dead && t.side === 'enemy' && previewAttack(t));
        if (!foe) sfx.miss();
      }
    }
  });
}
