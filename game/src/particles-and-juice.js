// Floating damage numbers, splash/ember/bell particles, screen shake.
export const juice = { particles: [], floats: [], shake: 0, banner: null };

export function burst(x, y, color, n = 14, speed = 90, gravity = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    juice.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0, ttl: 0.45 + Math.random() * 0.5, color, size: 2 + Math.random() * 3.5, gravity,
    });
  }
}
export function splash(x, y) { burst(x, y, '#aee6f5', 16, 80, 260); burst(x, y, '#3d8fa8', 10, 55, 260); }
export function embers(x, y) { burst(x, y, '#ffb03e', 18, 70, -60); burst(x, y, '#ff6a2e', 10, 45, -40); }
export function bellSparkle(x, y) { burst(x, y, '#f2c14e', 20, 60, -30); }

export function floatText(x, y, text, color = '#ffffff', size = 22) {
  juice.floats.push({ x, y, text, color, size, life: 0, ttl: 1.25 });
}
export function showBanner(text, sub = '', color = '#f2c14e') {
  juice.banner = { text, sub, color, life: 0, ttl: 1.6 };
}
export function addShake(amount) { juice.shake = Math.min(10, juice.shake + amount); }

export function updateJuice(dt) {
  for (const p of juice.particles) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
  }
  juice.particles = juice.particles.filter((p) => p.life < p.ttl);
  for (const f of juice.floats) { f.life += dt; f.y -= 34 * dt; }
  juice.floats = juice.floats.filter((f) => f.life < f.ttl);
  if (juice.banner) { juice.banner.life += dt; if (juice.banner.life > juice.banner.ttl) juice.banner = null; }
  juice.shake = Math.max(0, juice.shake - dt * 26);
}

export function drawJuice(ctx) {
  for (const p of juice.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of juice.floats) {
    const a = Math.max(0, 1 - f.life / f.ttl);
    ctx.globalAlpha = a;
    ctx.font = '800 ' + f.size + 'px system-ui, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,18,24,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (juice.banner) {
    const b = juice.banner;
    const a = Math.min(1, b.life * 5, (b.ttl - b.life) * 3);
    ctx.globalAlpha = Math.max(0, a) * 0.92;
    ctx.fillStyle = 'rgba(10,22,32,0.88)';
    ctx.fillRect(0, 300, 1280, 92);
    ctx.fillStyle = b.color;
    ctx.font = '800 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, 640, 344);
    if (b.sub) {
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillStyle = '#d9ecf2';
      ctx.fillText(b.sub, 640, 374);
    }
    ctx.globalAlpha = 1;
  }
}
