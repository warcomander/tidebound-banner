// Interleaved turn order: speed decides, banner and Rustbound alternate
// in one queue, so a fast lancer can act twice before a slow brute moves.
export function buildQueue(units) {
  return units
    .filter((u) => !u.dead)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1))
    .map((u) => u.id);
}

// The next `count` activations after the current one, wrapping into a
// freshly-sorted next round — what the turn-order strip displays.
export function upcomingOrder(units, queue, qi, count = 9) {
  if (!queue.length) return [];
  const byId = new Map(units.map((u) => [u.id, u]));
  const out = [];
  let q = queue.slice(qi).filter((id) => byId.get(id) && !byId.get(id).dead);
  while (out.length < count) {
    for (const id of q) { if (out.length < count) out.push(byId.get(id)); }
    if (out.length >= count) break;
    q = buildQueue(units);
    if (!q.length) break;
  }
  return out;
}
