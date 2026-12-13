// Procedural unit silhouettes: tower shield, long lance, tall bow, wave
// staff, ember sling — against rust horns, crossbow, brute bulk, hex hood.
import { CLASSES } from './unit-classes.js';

export function drawUnit(ctx, g, u) {
  if (u.dead) return;
  const c = CLASSES[u.cls];
  const bob = Math.sin(g.time * 2.4 + u.bobSeed) * 1.6;
  const lunge = u.lunge > 0 ? Math.sin(u.lunge * Math.PI) * 13 : 0;
  const x = u.px + u.lungeDx * lunge;
  const y = u.py + u.lungeDy * lunge + bob;
  const bossScale = u.boss ? 1.22 : u.cls === 'brute' ? 1.14 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(bossScale, bossScale);
  // Shadow + faction ring.
  ctx.fillStyle = 'rgba(10,20,26,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 24, 21, 6.5, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? 'rgba(242,193,78,0.95)' : 'rgba(224,90,60,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(0, 24, 22, 7, 0, 0, 6.29); ctx.stroke();
  if (g.activeId === u.id && g.screen === 'battle') {
    const pulse = 0.65 + Math.sin(g.time * 5) * 0.3;
    ctx.strokeStyle = 'rgba(255,255,255,' + pulse + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 24, 26, 8.5, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-7, -52 + Math.sin(g.time * 5) * 2.5); ctx.lineTo(7, -52 + Math.sin(g.time * 5) * 2.5);
    ctx.lineTo(0, -42 + Math.sin(g.time * 5) * 2.5); ctx.closePath(); ctx.fill();
  }
  const flash = u.flash > 0;
  const cloak = flash ? '#ffffff' : c.cloak;
  const trim = flash ? '#ffffff' : c.trim;
  // Cloak body.
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-13, 23); ctx.quadraticCurveTo(-15, -6, -8, -18);
  ctx.lineTo(8, -18); ctx.quadraticCurveTo(15, -6, 13, 23);
  ctx.quadraticCurveTo(0, 27, -13, 23); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(2, -18); ctx.lineTo(8, -18); ctx.quadraticCurveTo(15, -6, 13, 23);
  ctx.quadraticCurveTo(7, 25, 2, 24); ctx.closePath(); ctx.fill();
  // Belt + trim sash.
  ctx.fillStyle = trim;
  ctx.fillRect(-11, 6, 22, 4);
  // Head.
  ctx.fillStyle = flash ? '#ffffff' : c.skin;
  ctx.beginPath(); ctx.arc(0, -25, 8.6, 0, 6.29); ctx.fill();
  drawClassGear(ctx, u, c, cloak, trim, flash, g.time);
  ctx.restore();
  drawHpBar(ctx, u, x, y - 44 * bossScale);
}

function drawClassGear(ctx, u, c, cloak, trim, flash, time) {
  ctx.lineCap = 'round';
  if (u.cls === 'warden') {
    // Tower shield front and centre, banner pole behind.
    ctx.strokeStyle = '#6e4a2e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-13, 22); ctx.lineTo(-16, -42); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.moveTo(-16, -42); ctx.lineTo(-2, -37); ctx.lineTo(-16, -31); ctx.closePath(); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#2e7d99';
    ctx.beginPath();
    ctx.moveTo(2, -22); ctx.lineTo(20, -22); ctx.lineTo(20, 8);
    ctx.quadraticCurveTo(20, 20, 11, 25); ctx.quadraticCurveTo(2, 20, 2, 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(11, -4, 5.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9d6dd';
    ctx.fillRect(-8, -34, 16, 6); // helm band
  } else if (u.cls === 'lancer') {
    // Long lance diagonal + gullwing cloak sweep.
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(24, -34); ctx.stroke();
    ctx.fillStyle = '#e8f4f8';
    ctx.beginPath(); ctx.moveTo(24, -34); ctx.lineTo(31, -44); ctx.lineTo(27, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(-26, -8, -24, 10);
    ctx.quadraticCurveTo(-15, 2, -9, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8f4f8';
    ctx.beginPath(); ctx.moveTo(-7, -31); ctx.quadraticCurveTo(0, -40, 8, -31);
    ctx.quadraticCurveTo(0, -35, -7, -31); ctx.fill();
  } else if (u.cls === 'archer') {
    // Tall bow arc + quiver.
    ctx.strokeStyle = '#6e4a2e'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(13, -8, 24, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,248,250,0.9)'; ctx.lineWidth = 1.4;
    const bx = 13 + Math.cos(1.25) * 24, by = -8 + Math.sin(1.25) * 24;
    const tx = 13 + Math.cos(-1.25) * 24, ty = -8 + Math.sin(-1.25) * 24;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#5e7a35';
    ctx.save(); ctx.translate(-13, -12); ctx.rotate(0.5); ctx.fillRect(-3.5, -10, 7, 20); ctx.restore();
    ctx.strokeStyle = '#e8f4f8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-17, -22); ctx.lineTo(-14, -13); ctx.moveTo(-13, -24); ctx.lineTo(-11, -14); ctx.stroke();
    ctx.fillStyle = '#7a9a3d';
    ctx.beginPath(); ctx.arc(0, -27, 9.4, Math.PI, 6.29); ctx.fill(); // hood
  } else if (u.cls === 'reefcaller') {
    // Wave staff with a glowing tide orb.
    ctx.strokeStyle = '#4a6a8a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(15, 22); ctx.lineTo(18, -34); ctx.stroke();
    const glow = 0.6 + Math.sin(time * 3.4) * 0.3;
    ctx.fillStyle = 'rgba(127,212,193,' + glow + ')';
    ctx.beginPath(); ctx.arc(18, -40, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#dff8f2';
    ctx.beginPath(); ctx.arc(18, -40, 4.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#aee6f5'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -4, 10, 0.3, 2.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 4, 12, 0.3, 2.6); ctx.stroke();
  } else if (u.cls === 'slinger') {
    // Sling whirling an ember overhead.
    const a = time * 5.2;
    const ex = 12 + Math.cos(a) * 15, ey = -30 + Math.sin(a) * 8;
    ctx.strokeStyle = '#6e4a2e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(9, -16); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#ffb03e';
    ctx.beginPath(); ctx.arc(ex, ey, 5.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff6a2e';
    ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a5a35';
    ctx.beginPath(); ctx.arc(-13, 10, 6, 0, 6.29); ctx.fill(); // ember pouch
  } else if (u.cls === 'raider') {
    ctx.strokeStyle = '#5e4632'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(11, 8); ctx.lineTo(20, -18); ctx.stroke();
    ctx.fillStyle = '#b8c4ca';
    ctx.beginPath(); ctx.moveTo(20, -24); ctx.quadraticCurveTo(31, -16, 27, -4);
    ctx.quadraticCurveTo(21, -10, 18, -12); ctx.closePath(); ctx.fill();
    drawHorns(ctx, trim);
  } else if (u.cls === 'crossbow') {
    ctx.strokeStyle = '#5e4632'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(24, -10); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, -22); ctx.lineTo(20, 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,248,250,0.85)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(20, -22); ctx.lineTo(6, -9); ctx.lineTo(20, 2); ctx.stroke();
    ctx.fillStyle = '#8b3a2e';
    ctx.beginPath(); ctx.arc(0, -27, 9.4, Math.PI, 6.29); ctx.fill();
  } else if (u.cls === 'brute') {
    ctx.fillStyle = cloak;
    ctx.beginPath(); ctx.ellipse(-16, -8, 8, 13, 0.3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, -8, 8, 13, -0.3, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5e4632'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(16, 2); ctx.lineTo(26, -26); ctx.stroke();
    ctx.fillStyle = '#8d8578';
    ctx.beginPath(); ctx.arc(27, -30, 9, 0, 6.29); ctx.fill();
    drawHorns(ctx, trim);
  } else if (u.cls === 'hexer') {
    ctx.fillStyle = cloak;
    ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(0, -44); ctx.lineTo(10, -20);
    ctx.quadraticCurveTo(0, -27, -10, -20); ctx.fill();
    ctx.strokeStyle = '#4a2e5e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(17, -26); ctx.stroke();
    ctx.fillStyle = '#c49ae0';
    ctx.beginPath(); ctx.arc(17, -31, 5.6, 0, 6.29); ctx.fill();
  } else if (u.boss) {
    // Drowned Magistrate: tide crown, ledger, wave mantle.
    ctx.fillStyle = '#7fd4c1';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6 - 3, -32); ctx.lineTo(i * 6, -46 - (2 - Math.abs(i)) * 3); ctx.lineTo(i * 6 + 3, -32);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#7fd4c1'; ctx.lineWidth = 2.6;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath(); ctx.arc(0, -2 + r * 8, 12 - r * 2, 0.25, 2.9); ctx.stroke();
    }
    ctx.fillStyle = '#d8c49a';
    ctx.save(); ctx.translate(16, 2); ctx.rotate(-0.25); ctx.fillRect(-7, -9, 14, 18); ctx.restore();
    ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(11, -2); ctx.lineTo(21, -5); ctx.moveTo(11, 3); ctx.lineTo(21, 0); ctx.stroke();
  }
  if (u.burn > 0) {
    ctx.fillStyle = '#ffb03e';
    ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('♨', -16, -30);
  }
  if (u.hexed) {
    ctx.fillStyle = '#c49ae0';
    ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✦', 16, -32);
  }
}

function drawHorns(ctx, trim) {
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.moveTo(-8, -30); ctx.quadraticCurveTo(-17, -38, -15, -27);
  ctx.quadraticCurveTo(-11, -29, -8, -26); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, -30); ctx.quadraticCurveTo(17, -38, 15, -27);
  ctx.quadraticCurveTo(11, -29, 8, -26); ctx.closePath(); ctx.fill();
}

function drawHpBar(ctx, u, x, y) {
  const w = u.boss ? 56 : 44;
  ctx.fillStyle = 'rgba(8,18,26,0.82)';
  ctx.beginPath(); ctx.roundRect(x - w / 2 - 2, y - 2, w + 4, 13, 4); ctx.fill();
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(x - w / 2, y, w, 9);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = u.side === 'player' ? (frac > 0.35 ? '#7ed957' : '#ffb03e') : (frac > 0.35 ? '#e05a3c' : '#ff8a5e');
  ctx.fillRect(x - w / 2, y, w * frac, 9);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(u.hp + '', x, y + 8.6);
  // Class chip.
  ctx.fillStyle = u.side === 'player' ? '#1f6f8b' : '#8b3a2e';
  ctx.beginPath(); ctx.arc(x - w / 2 - 8, y + 4.5, 8.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#f2c14e' : '#e08a4f'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillText(u.icon, x - w / 2 - 8, y + 8.4);
}
