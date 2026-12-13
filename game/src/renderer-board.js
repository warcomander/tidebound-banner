// The dusk causeway board: wet sand, teal tide, stone, reeds, high rock,
// shrine bell and bridge planks — all procedural canvas, readable at a glance.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, tileHash } from './grid-and-terrain.js';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#2b3a55');
  sky.addColorStop(0.45, '#7a5a6e');
  sky.addColorStop(0.72, '#c97e5a');
  sky.addColorStop(1, '#274b5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Low sun + glitter path on the water margins.
  const sun = ctx.createRadialGradient(1080, 120, 8, 1080, 120, 190);
  sun.addColorStop(0, 'rgba(255,214,140,0.95)');
  sun.addColorStop(0.25, 'rgba(255,170,90,0.45)');
  sun.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(820, 0, 460, 380);
  ctx.fillStyle = '#ffe3a8';
  ctx.beginPath(); ctx.arc(1080, 120, 34, 0, 6.29); ctx.fill();
  // Distant headlands.
  ctx.fillStyle = 'rgba(38,52,72,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, 150); ctx.lineTo(180, 96); ctx.lineTo(360, 150); ctx.lineTo(0, 210); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1280, 190); ctx.lineTo(1090, 130); ctx.lineTo(920, 190); ctx.lineTo(1280, 260); ctx.closePath(); ctx.fill();
  // Sea shimmer below the board.
  ctx.fillStyle = 'rgba(23,74,94,0.85)';
  ctx.fillRect(0, 646, 1280, 74);
  ctx.strokeStyle = 'rgba(174,230,245,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 656 + (i % 4) * 16;
    const x = ((i * 173 + time * 22) % 1320) - 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34, y); ctx.stroke();
  }
}

const TILE_COLORS = {
  '.': ['#c9b18c', '#bfa87f'],
  'B': ['#9a6b45', '#8a5f3d'],
  'H': ['#8d8578', '#7d7568'],
  'R': ['#a8a06b', '#9a925e'],
  '~': ['#4d94a8', '#43869c'],
  'D': ['#1d5a74', '#18506a'],
  'S': ['#d8c49a', '#cbb586'],
  'G': ['#a89a84', '#998a72'],
};

export function drawBoard(ctx, g) {
  // Board frame + drop shadow.
  ctx.fillStyle = 'rgba(8,20,30,0.55)';
  rounded(ctx, BOARD_X - 8, BOARD_Y - 6, COLS * TILE + 16, ROWS * TILE + 18, 14); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    drawTile(ctx, g, x, y);
  }
  // Grid lines, soft so overlays and units stay the loudest thing.
  ctx.strokeStyle = 'rgba(30,40,50,0.28)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath(); ctx.moveTo(BOARD_X + x * TILE, BOARD_Y); ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE); ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath(); ctx.moveTo(BOARD_X, BOARD_Y + y * TILE); ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(242,193,78,0.5)';
  ctx.lineWidth = 2;
  rounded(ctx, BOARD_X - 2, BOARD_Y - 2, COLS * TILE + 4, ROWS * TILE + 4, 8); ctx.stroke();
}

function drawTile(ctx, g, x, y) {
  const t = g.map.rows[y][x];
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const [c1, c2] = TILE_COLORS[t] || TILE_COLORS['.'];
  ctx.fillStyle = (x + y) % 2 ? c1 : c2;
  ctx.fillRect(px, py, TILE, TILE);
  const h1 = tileHash(x, y, 1), h2 = tileHash(x, y, 2), h3 = tileHash(x, y, 3);
  if (t === 'D' || t === '~') {
    // Animated wavelets.
    ctx.strokeStyle = t === 'D' ? 'rgba(127,212,193,0.5)' : 'rgba(220,245,250,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + Math.sin(g.time * 1.6 + h1 * 6 + i) * 2.5;
      const wx = px + 8 + ((h2 * 20 + i * 13) % 26);
      ctx.beginPath();
      ctx.arc(wx, wy, 7, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx + 22, wy + 3, 6, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    if (t === '~') { // sand showing through the shallows
      ctx.fillStyle = 'rgba(216,196,154,0.5)';
      ctx.beginPath(); ctx.ellipse(px + 16 + h3 * 30, py + 44, 13, 5, 0, 0, 6.29); ctx.fill();
    }
    return;
  }
  // Stone / sand speckle.
  ctx.fillStyle = 'rgba(70,58,40,0.18)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(px + 8 + tileHash(x, y, 10 + i) * 48, py + 8 + tileHash(x, y, 20 + i) * 48, 1.6 + tileHash(x, y, 30 + i) * 2, 0, 6.29);
    ctx.fill();
  }
  if (t === 'B') {
    ctx.fillStyle = 'rgba(60,38,22,0.55)';
    for (let i = 1; i < 4; i++) ctx.fillRect(px, py + i * 16 - 1, TILE, 2.5);
    ctx.fillStyle = '#6e4a2e';
    ctx.fillRect(px + 3, py + 3, 5, 5); ctx.fillRect(px + TILE - 8, py + 3, 5, 5);
    ctx.fillRect(px + 3, py + TILE - 8, 5, 5); ctx.fillRect(px + TILE - 8, py + TILE - 8, 5, 5);
  }
  if (t === 'H') {
    ctx.fillStyle = '#6e675c';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 52); ctx.lineTo(px + 22, py + 20); ctx.lineTo(px + 38, py + 12);
    ctx.lineTo(px + 54, py + 30); ctx.lineTo(px + 56, py + 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a9284';
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 20); ctx.lineTo(px + 38, py + 12); ctx.lineTo(px + 46, py + 26);
    ctx.lineTo(px + 30, py + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('▲', px + 32, py + 60);
  }
  if (t === 'R') {
    ctx.strokeStyle = '#5e7a35';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 9; i++) {
      const bx = px + 7 + tileHash(x, y, 40 + i) * 50;
      const sway = Math.sin(g.time * 1.3 + bx * 0.08) * 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, py + 58);
      ctx.quadraticCurveTo(bx + sway, py + 34, bx + sway * 1.7, py + 12 + tileHash(x, y, 50 + i) * 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5a35';
    for (let i = 0; i < 3; i++) {
      const bx = px + 14 + tileHash(x, y, 60 + i) * 36;
      ctx.fillRect(bx - 2, py + 12 + i * 5, 4.5, 11);
    }
  }
  if (t === 'S') {
    ctx.strokeStyle = '#b8912f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px + 32, py + 34, 21, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(184,145,47,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px + 32, py + 34, 27, 0, 6.29); ctx.stroke();
    // The bell itself.
    ctx.fillStyle = '#8a6a35';
    ctx.fillRect(px + 17, py + 8, 30, 5);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(px + 24, py + 30); ctx.quadraticCurveTo(px + 25, py + 14, px + 32, py + 13);
    ctx.quadraticCurveTo(px + 39, py + 14, px + 40, py + 30);
    ctx.lineTo(px + 43, py + 34); ctx.lineTo(px + 21, py + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8912f';
    ctx.beginPath(); ctx.arc(px + 32, py + 38, 3.4, 0, 6.29); ctx.fill();
  }
  if (t === 'G') {
    ctx.fillStyle = '#7d7260';
    ctx.fillRect(px + 6, py + 14, 12, 38);
    ctx.fillRect(px + TILE - 18, py + 14, 12, 38);
    ctx.fillStyle = '#94876e';
    ctx.fillRect(px + 4, py + 8, 16, 8);
    ctx.fillRect(px + TILE - 20, py + 8, 16, 8);
  }
  if (t === '.') {
    // Causeway flagstones.
    ctx.strokeStyle = 'rgba(90,74,50,0.3)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + 4 + h1 * 10, py + 32); ctx.lineTo(px + TILE - 4 - h2 * 10, py + 30 + h3 * 6);
    ctx.stroke();
  }
}
