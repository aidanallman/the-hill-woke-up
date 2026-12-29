// The players. Each one looks at window.__game and answers with a stick, -1 to 1.
const clamp = (x, l = 1) => Math.max(-l, Math.min(l, x));
export const across = n => { const s = Math.min(1, Math.abs(n)); return Math.sign(n) * (s < 0.01 ? 0 : 0.045 + 0.955 * (1 - Math.pow(1 - s, 1 / 1.2))); };
export const hand = n => { const s = Math.abs(n); let x = s; for (let i = 0; i < 12; i++) x -= (0.62 * x + 0.38 * x ** 3 - s) / (0.62 + 1.14 * x * x); return Math.sign(n) * (s < 0.01 ? 0 : 0.045 + 0.955 * Math.min(1, x)); };
export const rel = (f, p) => { const dx = p.x - f.x, dz = p.z - f.z, s = Math.sin(f.heading), c = Math.cos(f.heading); return { a: dx * s - dz * c, l: dx * c + dz * s, y: p.y - f.y }; };
const seek = (g, T, k) => { const e = Math.atan2(T.l, Math.max(20, T.a)); return [clamp(e * k), clamp((T.y - 3) / Math.max(30, T.a) * 2)]; };
export const nearest = (g, far) => { let b = null; for (const p of g.people) { if (p.state === 'fall' || p.state === 'away') continue; const r = rel(g.flight, p); if (r.a < 12 || r.a > far || Math.abs(r.l) > r.a * 0.9 + 14) continue; if (!b || r.a < b.a) b = r; } return b; };
const dodge = (g, far, room) => { let b = null; for (const d of g.dangers) { if (d.x === undefined || d.hit) continue; const r = rel(g.flight, d); if (r.a < 0 || r.a > far) continue; const want = d.r + (d.type === 'tower' ? 27 : 13) + room; if (d.type === 'arch') { if (!b || r.a < b.a) b = { a: r.a, x: clamp(r.l / 60, 0.6), y: r.a < 260 ? -0.45 : 0 }; } else if (Math.abs(r.l) < want && (!b || r.a < b.a)) b = { a: r.a, x: (r.l > 0 ? -1 : 1) * clamp((want - Math.abs(r.l)) / 22 + 0.25, 1), y: 0 }; } return b; };
export const BRAINS = {
  tries(g, m) { (m.q ||= []).push(g); const old = m.q.length > 2 ? m.q.shift() : m.q[0]; const T = nearest(old, 240), D = dodge(old, 130, 2); let x = 0, y = 0; if (T) [x, y] = seek(old, T, 1.7); if (m.r() < 0.25) m.off = m.r.range(-0.22, 0.22); x += m.off || 0; if (D) x = D.x * 0.8, y = D.y; if (old.alarm > 1) x *= 0.45; return { x: clamp(x, 0.62), y: clamp(y, 0.6) }; },
  // a careful beginner: slow and smooth from side to side, only roughly toward people, sees danger and does little about it
  gentle(g, m) { m.t = (m.t || 0) + 0.25; const T = nearest(g, 200); let x = Math.sin(m.t * 0.6 + (m.ph ??= m.r() * 6)) * 0.26; if (T) x += clamp(T.l / 60) * 0.3; m.x = (m.x || 0) + (x - (m.x || 0)) * 0.3; return { x: clamp(m.x, 0.5), y: 0 }; },
  // tries thirty lines through the next seven seconds and takes the one with most friends and least stone
  skilled(g, m) {
    const f = g.flight, L = 110, slip = Math.tan(clamp(f.heading, 0.7)), flat = p => ({ a: f.z - p.z, l: p.x - f.x, y: p.y - f.y }); let best = 0, top = -1e9; const D = g.dangers.filter(d => d.x !== undefined && !d.hit).map(d => ({ d, ...flat(d) })).filter(q => q.a > -10 && q.a < 330), P = g.people.filter(p => /float/.test(p.state)).map(flat).filter(q => q.a > 15 && q.a < 330);
    for (let o = -96; o <= 96; o += 6) { let v = -Math.abs(o) * 0.006 - Math.abs(o - (m.o || 0)) * 0.006; for (const q of D) { if (q.d.type === 'arch') { if (Math.abs(q.l - o) > q.d.r - 40 && Math.abs(q.l - o) < q.d.r + 60) v -= 4; continue; } const reach = Math.min(1, q.a / (Math.abs(o) * 2 + 40)), w = q.d.r + (q.d.type === 'tower' ? 34 : 22); if (Math.abs(q.l - o * reach) < w) v -= 5 * (1 - Math.abs(q.l - o * reach) / w * 0.4); } for (const q of P) { const reach = Math.min(1, q.a / (Math.abs(o) * 2 + 40)), e = Math.abs(q.l - o * reach); if (e < 24) v += 1.1 * (1 - e / 60) * (1 - q.a / 700); } if (v > top) { top = v; best = o; } } m.o = best;
    let y = 0; const near = P.filter(q => Math.abs(q.l - best) < 30).sort((a, b) => a.a - b.a)[0], arch = D.find(q => q.d.type === 'arch' && q.a < 250); if (near) y = clamp((near.y - 3) / Math.max(30, near.a) * 2.4, 0.7); if (arch) y = f.y > (arch.d.under || 262) - 30 ? -0.6 : Math.min(y, 0);
    let x = (best - slip * 60) / 62 - f.roll * 0.35; const hurry = D.some(q => q.d.type !== 'arch' && q.a < 130 && Math.abs(q.l) < q.d.r + 26); return { x: clamp(x, hurry ? 0.8 : g.alarm > 0.9 ? 0.3 : 0.5), y };
  },
  thrash(g, m) { m.n = (m.n ?? 0) - 1; if (m.n <= 0) { m.n = 3; m.s = -(m.s || 1); } return { x: m.s, y: 0 }; },
  rest() { return { x: 0, y: 0 }; },
};
