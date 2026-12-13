// HUD: interleaved turn-order strip, objective, unit card, forecast panel,
// ability buttons, terrain legend, action log, and end screens.
// Nothing here covers the grid.
import { CLASSES, ABILITIES } from './unit-classes.js';
import { terrainLabel } from './grid-and-terrain.js';
import { upcomingOrder } from './turn-order-queue.js';
import { activeUnit, enemiesLeft } from './battle-engine.js';
import { isMuted } from './audio-synth.js';

const PANEL_X = 800, PANEL_W = 464;

function panel(ctx, x, y, w, h, fill = 'rgba(10,26,38,0.90)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size = 15, color = '#e8f4f8', weight = 600, align = 'left') {
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
export function button(ctx, g, id, x, y, w, h, label, opts = {}) {
  const disabled = !!opts.disabled;
  ctx.fillStyle = disabled ? 'rgba(70,84,96,0.75)' : opts.active ? '#b8912f' : opts.danger ? '#8b3a2e' : '#1f6f8b';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(160,175,185,0.4)' : 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 6, opts.size || 16, disabled ? '#9fb2bd' : '#ffffff', 800, 'center');
  if (!disabled) g.buttons.push({ id, x, y, w, h });
}

export function drawTurnStrip(ctx, g) {
  panel(ctx, 12, 8, 776, 54, 'rgba(10,26,38,0.88)');
  text(ctx, 'TURN ORDER', 24, 30, 13, '#f2c14e', 800);
  text(ctx, 'speed decides,', 24, 48, 11.5, '#9fc4d8', 600);
  text(ctx, 'factions interleaved', 24, 60, 11.5, '#9fc4d8', 600);
  const order = upcomingOrder(g.units, g.queue, g.qi, 9);
  order.forEach((u, i) => {
    const x = 196 + i * 64, y = 29;
    const active = i === 0;
    ctx.fillStyle = u.side === 'player' ? '#1f6f8b' : '#8b3a2e';
    ctx.beginPath(); ctx.arc(x, y, active ? 23 : 19, 0, 6.29); ctx.fill();
    ctx.strokeStyle = active ? '#ffffff' : u.side === 'player' ? '#f2c14e' : '#e08a4f';
    ctx.lineWidth = active ? 3.4 : 2; ctx.stroke();
    text(ctx, u.icon, x, y + 6, active ? 19 : 16, '#ffffff', 800, 'center');
    text(ctx, u.short.slice(0, 8), x, 59, 10, active ? '#ffffff' : '#cfe8f2', active ? 800 : 600, 'center');
    if (i < order.length - 1) text(ctx, '›', x + 32, y + 5, 17, '#9fc4d8', 800, 'center');
    // mini HP
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 16, y + 16, 32, 4.5);
    ctx.fillStyle = u.side === 'player' ? '#7ed957' : '#e05a3c';
    ctx.fillRect(x - 16, y + 16, 32 * Math.max(0, u.hp / u.maxHp), 4.5);
  });
}

export function drawSidePanel(ctx, g) {
  g.buttons = [];
  panel(ctx, PANEL_X, 8, PANEL_W, 638);
  text(ctx, '⚑ TIDEBOUND BANNER', PANEL_X + 18, 40, 25, '#f2c14e', 800);
  text(ctx, g.map.title, PANEL_X + 18, 64, 16, '#d9ecf2', 700);
  // Objective row.
  ctx.fillStyle = 'rgba(242,193,78,0.16)';
  ctx.beginPath(); ctx.roundRect(PANEL_X + 14, 74, PANEL_W - 28, 40, 9); ctx.fill();
  text(ctx, '🎯 ' + g.map.objective + ' — ' + enemiesLeft() + ' left', PANEL_X + 24, 92, 16.5, '#ffe9b0', 800);
  text(ctx, 'Round ' + g.round + (g.map.risingTide ? ' · tide rises every 3 rounds' : '') + (g.map.kind === 'seize' ? ' · or hold shrine 1 round' : ''), PANEL_X + 24, 109, 12.5, '#cfe8f2', 600);
  text(ctx, g.message || '', PANEL_X + 18, 136, 15.5, '#ffffff', 800);

  const u = activeUnit();
  let y = 148;
  if (u) y = drawUnitCard(ctx, g, u, y);
  if (g.forecast && u) y = drawForecast(ctx, g, u, y + 8);
  else y = drawActionButtons(ctx, g, u, y + 8);
  drawLegend(ctx, g, 560);
}

function drawUnitCard(ctx, g, u, y) {
  const c = CLASSES[u.cls];
  ctx.fillStyle = u.side === 'player' ? 'rgba(31,111,139,0.5)' : 'rgba(139,58,46,0.5)';
  ctx.beginPath(); ctx.roundRect(PANEL_X + 14, y, PANEL_W - 28, 104, 10); ctx.fill();
  ctx.fillStyle = c.cloak;
  ctx.beginPath(); ctx.arc(PANEL_X + 48, y + 38, 25, 0, 6.29); ctx.fill();
  ctx.strokeStyle = c.trim; ctx.lineWidth = 2.6; ctx.stroke();
  text(ctx, u.icon, PANEL_X + 48, y + 46, 24, '#ffffff', 800, 'center');
  text(ctx, u.name + (u.captain ? ' ★ captain' : ''), PANEL_X + 84, y + 30, 18.5, '#ffffff', 800);
  text(ctx, 'HP ' + u.hp + '/' + u.maxHp + '   Move ' + u.move + '   Range ' + u.rangeMin + '–' + u.rangeMax
    + '   ATK ' + u.atk + '   DEF ' + u.def + '   SPD ' + u.spd, PANEL_X + 84, y + 52, 14.5, '#d9ecf2', 700);
  // HP bar
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(PANEL_X + 84, y + 60, 330, 11, 5); ctx.fill();
  ctx.fillStyle = u.side === 'player' ? '#7ed957' : '#e05a3c';
  ctx.beginPath(); ctx.roundRect(PANEL_X + 84, y + 60, 330 * Math.max(0, u.hp / u.maxHp), 11, 5); ctx.fill();
  wrapText(ctx, c.ability, PANEL_X + 18, y + 92, PANEL_W - 36, 13.5, '#ffe9b0', 600);
  return y + 104;
}

function drawForecast(ctx, g, u, y) {
  const f = g.forecast;
  const target = g.units.find((x) => x.id === f.targetId);
  const d = f.data;
  const h = 168 + Math.max(1, (d.mods || []).length) * 20;
  ctx.fillStyle = 'rgba(90,20,16,0.55)';
  ctx.beginPath(); ctx.roundRect(PANEL_X + 14, y, PANEL_W - 28, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,138,94,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  const title = f.kind === 'mend' ? '✚ TIDE MEND' : f.kind === 'ember' ? '✦ EMBER ARC — FORECAST'
    : f.kind === 'undertow' ? '≋ UNDERTOW — FORECAST' : '⚔ FORECAST — preview before you commit';
  text(ctx, title, PANEL_X + 24, y + 28, 16, '#ffd9c9', 800);
  if (target) {
    text(ctx, u.short + '  →  ' + target.short + '  (HP ' + target.hp + '/' + target.maxHp + ')', PANEL_X + 24, y + 56, 17, '#ffffff', 800);
  }
  if (f.kind === 'mend') {
    text(ctx, 'Heals ' + (-d.dmg) + ' HP · 100% · no counter', PANEL_X + 24, y + 86, 19, '#aee6a0', 800);
  } else {
    text(ctx, 'Damage ' + d.dmg + (d.ko ? '  —  KO!' : '') + '    Hit ' + d.hit + '%' + (d.crit ? '    Crit ' + d.crit + '%' : ''),
      PANEL_X + 24, y + 86, 20, d.ko ? '#ffd23e' : '#ffffff', 800);
    if (d.counter) {
      text(ctx, 'Counter: ' + d.counter.dmg + ' dmg · ' + d.counter.hit + '% hit' + (d.counter.ko ? ' — lethal!' : ''),
        PANEL_X + 24, y + 112, 16, '#ffb03e', 800);
    } else if (f.kind === 'attack') {
      text(ctx, 'No counter — out of their range.', PANEL_X + 24, y + 112, 15.5, '#aee6a0', 700);
    }
  }
  let my = y + 136;
  for (const mod of d.mods || []) {
    text(ctx, '• ' + mod, PANEL_X + 24, my, 14.5, '#ffe9b0', 700);
    my += 20;
  }
  button(ctx, g, 'confirm', PANEL_X + 24, y + h - 48, 200, 38, f.kind === 'mend' ? '✚ Mend!' : '⚔ Strike!', { danger: f.kind !== 'mend' });
  button(ctx, g, 'cancel-forecast', PANEL_X + 238, y + h - 48, 200, 38, 'Cancel (Esc)');
  return y + h;
}

function drawActionButtons(ctx, g, u, y) {
  if (!u || u.side !== 'player' || g.screen !== 'battle') {
    if (u && u.side === 'enemy') {
      panel(ctx, PANEL_X + 14, y, PANEL_W - 28, 74, 'rgba(90,20,16,0.5)');
      text(ctx, '⚠ Enemy intent is telegraphed on the board:', PANEL_X + 24, y + 30, 15, '#ffd9c9', 800);
      text(ctx, 'dashed line = who they will hit. Plan around it.', PANEL_X + 24, y + 54, 14, '#ffe9b0', 600);
    }
    return y + 82;
  }
  const abilities = CLASSES[u.cls].abilities;
  let by = y;
  if (abilities.length) {
    text(ctx, 'ABILITIES', PANEL_X + 18, by + 16, 13, '#f2c14e', 800);
    by += 24;
    abilities.forEach((ab, i) => {
      const def = ABILITIES[ab];
      const spent = ab === 'rally' && u.rallyUsed;
      button(ctx, g, 'ability:' + ab, PANEL_X + 14 + i * 222, by, 214, 42,
        def.icon + ' ' + def.name + (spent ? ' (spent)' : ''), { active: g.ability === ab, disabled: spent, size: 16 });
    });
    by += 50;
    const hint = g.ability ? ABILITIES[g.ability].hint : abilities.map((a) => ABILITIES[a].hint).join('  ·  ');
    wrapText(ctx, hint, PANEL_X + 18, by + 14, PANEL_W - 36, 13, '#cfe8f2', 600);
    by += 40;
  }
  button(ctx, g, 'wait', PANEL_X + 14, by, 214, 42, '⚑ Wait (Space)');
  button(ctx, g, 'undo', PANEL_X + 236, by, 214, 42, '↩ Undo move', { disabled: g.phase !== 'action' });
  by += 52;
  text(ctx, g.phase === 'move' ? 'Click blue tile to move · red foe = forecast' : 'Click a red foe for forecast, or Wait',
    PANEL_X + 18, by + 14, 13.5, '#9fc4d8', 600);
  return by + 26;
}

function drawLegend(ctx, g, y) {
  text(ctx, 'RANGES & TERRAIN', PANEL_X + 18, y, 12.5, '#f2c14e', 800);
  ctx.fillStyle = 'rgba(46,140,255,0.75)'; ctx.fillRect(PANEL_X + 168, y - 11, 15, 15);
  text(ctx, '= move', PANEL_X + 188, y + 1, 11.5, '#d9ecf2', 600);
  ctx.fillStyle = 'rgba(224,70,50,0.75)'; ctx.fillRect(PANEL_X + 252, y - 11, 15, 15);
  text(ctx, '= strike', PANEL_X + 272, y + 1, 11.5, '#d9ecf2', 600);
  ctx.fillStyle = 'rgba(168,85,247,0.75)'; ctx.fillRect(PANEL_X + 336, y - 11, 15, 15);
  text(ctx, '= Ember', PANEL_X + 356, y + 1, 11.5, '#d9ecf2', 600);
  const items = [
    ['#4d94a8', 'Shallows: cost 3, −2 DEF'],
    ['#5e7a35', 'Reeds: ranged −25% hit'],
    ['#8d8578', 'High ▲: +15%, archer +1 rng'],
    ['#f2c14e', 'Shrine heal 4 · Gate +2 DEF'],
  ];
  items.forEach(([color, label], i) => {
    const x = PANEL_X + 18 + (i % 2) * 228;
    const yy = y + 14 + Math.floor(i / 2) * 22;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, yy - 11, 15, 15, 3); ctx.fill();
    text(ctx, label, x + 21, yy + 1, 11.5, '#d9ecf2', 600);
  });
  const hoverLabel = terrainLabel(g.map, g.hover.x, g.hover.y);
  text(ctx, '▸ ' + hoverLabel, PANEL_X + 18, y + 66, 12.5, '#ffe9b0', 700);
  text(ctx, 'Mouse / WASD+Enter · Tab next · F forecast · M ' + (isMuted() ? 'unmute' : 'mute') + ' · R restart map',
    PANEL_X + 18, y + 84, 12, '#9fc4d8', 600);
}

export function drawLog(ctx, g) {
  panel(ctx, 12, 652, 776, 60, 'rgba(10,26,38,0.88)');
  const lines = g.log.slice(-3);
  lines.forEach((line, i) => {
    text(ctx, line.text, 24, 674 + i * 17, 13.5, line.color, 600);
  });
  text(ctx, 'LOG', 742, 674, 11, '#9fc4d8', 800, 'right');
}

function wrapText(ctx, str, x, y, maxWidth, size, color, weight) {
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, weight);
      line = word; yy += size + 4;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color, weight);
  return yy;
}

// ---- full-screen states ----------------------------------------------------
export function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(8,20,32,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '⚑ TIDEBOUND BANNER', 640, 196, 58, '#f2c14e', 800, 'center');
  text(ctx, 'Turn-based tactics on a tidal causeway', 640, 238, 24, '#d9ecf2', 700, 'center');
  const lines = [
    'Five banner units hold three crossings against the Rustbound Court.',
    'Interleaved turn order · blue move / red strike ranges · damage forecast',
    'before every blow · enemy intent telegraphed · terrain that changes the plan.',
    'Rout, seize the Ninth Bell shrine, then face the Drowned Magistrate',
    'as the tide rises and drowns the map beneath you.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 292 + i * 30, 18, '#e8f4f8', 600, 'center'));
  g.buttons = [];
  button(ctx, g, 'start', 490, 478, 300, 58, '⚔ Begin the campaign', { size: 20 });
  text(ctx, 'Click blue to move · click a red foe to preview damage · Space = Wait · M = mute', 640, 578, 15, '#9fc4d8', 600, 'center');
  text(ctx, 'Keyboard + mouse · fully offline · original art & sound, synthesized live', 640, 606, 14, '#9fc4d8', 600, 'center');
}

export function drawBoonChoice(ctx, g) {
  ctx.fillStyle = 'rgba(8,20,32,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '⚑ Crossing held!', 640, 170, 46, '#aee6a0', 800, 'center');
  text(ctx, 'Choose one boon before the next crossing', 640, 212, 21, '#d9ecf2', 700, 'center');
  g.buttons = [];
  g.boonChoices.forEach((boon, i) => {
    const x = 190 + i * 310, y = 268;
    panel(ctx, x, y, 280, 210, 'rgba(16,42,58,0.95)');
    text(ctx, '✦', x + 140, y + 58, 40, '#f2c14e', 800, 'center');
    text(ctx, boon.name, x + 140, y + 104, 25, '#ffffff', 800, 'center');
    wrapTextCentered(ctx, boon.text, x + 140, y + 140, 240, 16, '#d9ecf2');
    button(ctx, g, 'boon:' + i, x + 40, y + 158, 200, 40, 'Take boon');
  });
  text(ctx, 'The banner heals and marches on — map ' + (g.mapIndex + 2) + ' of 3 awaits.', 640, 540, 16, '#9fc4d8', 600, 'center');
}

function wrapTextCentered(ctx, str, cx, y, maxWidth, size, color) {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, cx, yy, size, color, 600, 'center');
      line = word; yy += size + 5;
    } else line = test;
  }
  if (line) text(ctx, line, cx, yy, size, color, 600, 'center');
}

export function drawVictory(ctx, g) {
  ctx.fillStyle = 'rgba(8,24,30,0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 120, 600, 430, 'rgba(12,36,44,0.94)');
  text(ctx, '🏆 CAMPAIGN COMPLETE', 640, 192, 40, '#f2c14e', 800, 'center');
  text(ctx, 'The Magistrate sinks. The causeway holds.', 640, 230, 19, '#d9ecf2', 700, 'center');
  const stars = g.stars || 1;
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 292, 54, '#ffd23e', 800, 'center');
  const acc = g.stats.shots ? Math.round((g.stats.hits / g.stats.shots) * 100) : 100;
  const rows = [
    ['Crossings held', '3 / 3'],
    ['Rounds fought', String(g.stats.rounds + g.round)],
    ['Banner units lost', String(g.stats.kos)],
    ['Strike accuracy', acc + '% (' + g.stats.hits + '/' + g.stats.shots + ')'],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 450, 346 + i * 34, 18, '#cfe8f2', 600);
    text(ctx, v, 830, 346 + i * 34, 18, '#ffffff', 800, 'right');
  });
  g.buttons = [];
  button(ctx, g, 'restart-campaign', 490, 492, 300, 46, '⚑ Play again', { size: 18 });
}

export function drawDefeat(ctx, g) {
  ctx.fillStyle = 'rgba(30,10,10,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 360, 170, 560, 340, 'rgba(44,16,14,0.94)');
  text(ctx, '⚑ The banner falls', 640, 248, 42, '#ff9a8a', 800, 'center');
  text(ctx, 'The tide takes the crossing — this time.', 640, 292, 19, '#ffd9c9', 700, 'center');
  text(ctx, 'Tip: read the dashed intent lines, keep fragile units', 640, 340, 16, '#e8f4f8', 600, 'center');
  text(ctx, 'beside the Warden, and preview every strike.', 640, 366, 16, '#e8f4f8', 600, 'center');
  g.buttons = [];
  button(ctx, g, 'retry-map', 430, 408, 200, 48, '↩ Retry map', { size: 18 });
  button(ctx, g, 'restart-campaign', 650, 408, 200, 48, 'Restart campaign', { size: 16 });
}
