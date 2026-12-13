// Range overlays that never hide the board: translucent blue move tiles,
// red strike/threat, purple Ember cross, green mend, dashed intent lines.
import { TILE, BOARD_X, BOARD_Y, tileCenter, key } from './grid-and-terrain.js';
import { strikeTiles, pathTo, unitAt } from './pathfinding-and-ranges.js';
import { emberCross, abilityTargets, shieldwallAllies } from './abilities-and-combos.js';
import { activeUnit } from './battle-engine.js';

function tileFill(ctx, x, y, fill, stroke) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  ctx.fillStyle = fill;
  ctx.fillRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3);
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
  }
}

export function drawOverlays(ctx, g) {
  if (g.screen !== 'battle') return;
  const u = activeUnit();
  // Shieldwall aura around the Warden + protected allies.
  const warden = g.units.find((x) => !x.dead && x.cls === 'warden');
  if (warden) {
    ctx.strokeStyle = 'rgba(242,193,78,0.55)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(warden.px, warden.py + 8, 74, 52, 0, 0, 6.29);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const ally of shieldwallAllies(g)) {
      ctx.fillStyle = '#b8912f';
      ctx.beginPath(); ctx.arc(ally.px + 25, ally.py - 30, 11, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('−3', ally.px + 25, ally.py - 26.5);
    }
  }
  if (u && u.side === 'player' && (g.phase === 'move' || g.phase === 'action')) {
    if (g.phase === 'move' && g.reach) {
      // Threat (move+strike) in pale red first, move tiles blue over it,
      // strike-from-here diamond in strong red.
      if (g.threat) {
        for (const t of g.threat.values()) {
          if (!g.reach.has(key(t.x, t.y))) tileFill(ctx, t.x, t.y, 'rgba(230,60,40,0.40)', 'rgba(255,120,95,0.65)');
        }
      }
      for (const node of g.reach.values()) {
        if (node.x === u.x && node.y === u.y) continue;
        tileFill(ctx, node.x, node.y, 'rgba(20,120,255,0.66)', 'rgba(210,240,255,1)');
        const mc = tileCenter(node.x, node.y);
        ctx.fillStyle = 'rgba(235,248,255,0.95)';
        ctx.beginPath(); ctx.arc(mc.x, mc.y + 18, 4.2, 0, 6.29); ctx.fill();
      }
      for (const t of strikeTiles(g.map, u, u.x, u.y)) {
        const target = unitAt(g.units, t.x, t.y);
        if (target && target.side === 'enemy') {
          tileFill(ctx, t.x, t.y, 'rgba(224,50,40,0.34)', 'rgba(255,90,70,0.98)');
          // Crosshair on strikeable foes.
          const c = tileCenter(t.x, t.y);
          ctx.strokeStyle = 'rgba(255,120,100,0.95)'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(c.x, c.y - 8, 17, 0, 6.29); ctx.stroke();
        } else if (!g.reach.has(key(t.x, t.y))) {
          tileFill(ctx, t.x, t.y, 'rgba(224,70,50,0.30)', 'rgba(255,110,90,0.7)');
        }
      }
      // Path preview to the hovered/cursor tile.
      const dest = g.hover;
      const path = g.reach.has(key(dest.x, dest.y)) ? pathTo(g.reach, dest.x, dest.y) : null;
      if (path && path.length > 1) {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 3.4; ctx.setLineDash([7, 5]);
        ctx.beginPath();
        path.forEach((p, i) => {
          const c = tileCenter(p.x, p.y);
          if (i === 0) ctx.moveTo(c.x, c.y + 14); else ctx.lineTo(c.x, c.y + 14);
        });
        ctx.stroke(); ctx.setLineDash([]);
        const end = tileCenter(dest.x, dest.y);
        const cost = g.reach.get(key(dest.x, dest.y)).cost;
        ctx.fillStyle = 'rgba(8,22,34,0.88)';
        ctx.beginPath(); ctx.roundRect(end.x - 26, end.y + 16, 52, 19, 6); ctx.fill();
        ctx.fillStyle = '#aee6f5';
        ctx.font = '800 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('move ' + cost, end.x, end.y + 30);
      }
    }
    if (g.phase === 'action') {
      for (const t of strikeTiles(g.map, u, u.x, u.y)) {
        const target = unitAt(g.units, t.x, t.y);
        tileFill(ctx, t.x, t.y,
          target && target.side === 'enemy' ? 'rgba(224,50,40,0.38)' : 'rgba(224,70,50,0.26)',
          target && target.side === 'enemy' ? 'rgba(255,90,70,0.98)' : 'rgba(255,110,90,0.65)');
      }
    }
    // Ability targeting overlays.
    if (g.ability === 'ember') {
      const hover = g.forecast && g.forecast.tile ? g.forecast.tile : g.hover;
      for (const t of emberCross(hover.x, hover.y)) {
        tileFill(ctx, t.x, t.y, 'rgba(168,85,247,0.46)', 'rgba(216,180,254,0.98)');
      }
      const c = tileCenter(hover.x, hover.y);
      ctx.fillStyle = '#e9d5ff';
      ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('✦ EMBER ARC ✦', c.x, c.y - 44);
    } else if (g.ability === 'mend' || g.ability === 'undertow') {
      const color = g.ability === 'mend' ? ['rgba(74,222,128,0.40)', 'rgba(134,239,172,0.98)']
        : ['rgba(45,212,191,0.40)', 'rgba(94,234,212,0.98)'];
      for (const t of abilityTargets(g, u, g.ability)) tileFill(ctx, t.x, t.y, color[0], color[1]);
    }
  }
  // Cursor frame.
  const cc = tileCenter(g.cursor.x, g.cursor.y);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.6;
  const s = TILE / 2 - 3, L = 13;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(cc.x + sx * s, cc.y + sy * s - sy * L);
    ctx.lineTo(cc.x + sx * s, cc.y + sy * s);
    ctx.lineTo(cc.x + sx * s - sx * L, cc.y + sy * s);
    ctx.stroke();
  }
}

// Enemy intent telegraphs: icon + dashed line to the planned target.
export function drawIntents(ctx, g) {
  const intents = g.intents && g.intents.length ? g.intents : (g.intent ? [g.intent] : []);
  for (const intent of intents) {
    const unit = g.units.find((x) => x.id === intent.unitId && !x.dead);
    if (!unit) continue;
    const plan = intent.plan;
    const icon = unit.cls === 'crossbow' ? '➶' : unit.cls === 'hexer' ? '✦' : unit.cls === 'brute' ? '✸' : unit.boss ? '≋' : '⚔';
    // Intent badge above the enemy.
    ctx.fillStyle = 'rgba(90,20,16,0.92)';
    ctx.beginPath(); ctx.arc(unit.px + 26, unit.py - 46, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ff8a5e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd9c9';
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(icon, unit.px + 26, unit.py - 41);
    if (plan && plan.targetId) {
      const target = g.units.find((x) => x.id === plan.targetId && !x.dead);
      if (target) {
        ctx.strokeStyle = 'rgba(255,110,80,0.92)';
        ctx.lineWidth = 2.8; ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(unit.px, unit.py - 18);
        const mx = (unit.px + target.px) / 2, my = Math.min(unit.py, target.py) - 58;
        ctx.quadraticCurveTo(mx, my, target.px, target.py - 20);
        ctx.stroke(); ctx.setLineDash([]);
        // Arrowhead + target ring.
        ctx.fillStyle = '#ff6e50';
        ctx.beginPath();
        ctx.moveTo(target.px, target.py - 34); ctx.lineTo(target.px - 7, target.py - 48);
        ctx.lineTo(target.px + 7, target.py - 48); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,110,80,0.9)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(target.px, target.py + 22, 27, 9, 0, 0, 6.29); ctx.stroke();
        // Label midway.
        ctx.font = '800 13px system-ui, sans-serif';
        const label = unit.short + ' ' + intent.label + ' ' + target.short;
        const w = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(60,16,12,0.9)';
        ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 12, w, 22, 7); ctx.fill();
        ctx.fillStyle = '#ffd9c9';
        ctx.fillText(label, mx, my + 3);
      }
    }
  }
}
