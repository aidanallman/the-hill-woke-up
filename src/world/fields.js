// The valley as numbers: heights, fields, the painted map and the ground. No three.js in here, the shape worker loads it.
import { rng } from '../shared/rng.js';
import { vnoise, fbm } from './noisecore.js';
export const MAP = 1900, MZ = -330; // the painted field map, metres across, centred at (0, MZ)
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function footprint(x, z) { const rx = x > 0 ? 52 : 46, rz = z < 0 ? 62 : 52; return Math.hypot(x / rx, z / rz); }
let roadS = [];
// the road and the sun come from the page, where the curves live
export function setLand(road, sun) { roadS = road; const l = Math.hypot(sun.x, sun.z); SX = sun.x / l; SZ = sun.z / l; TAN = sun.y / l; }
export const streamX = z => 118 + 34 * Math.sin(z * 0.0105 + 0.4) + 18 * Math.sin(z * 0.023 + 2) + (z > 0 ? z * 0.25 : 0);
export function roadD(x, z) { if (z > 40 || z < -1150 || Math.abs(x) > 180) return 99; let m = 1e9; for (let i = 0; i < roadS.length; i += 1) { const q = roadS[i], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }
export function meadowHeight(x, z) {
  const r = Math.hypot(x, z), ax = x - 30 * Math.sin(z * 0.002), side = Math.abs(ax), e = footprint(x, z);
  const far = sm(500, 1500, -z), wall = sm(170, 640, side) * (76 + 74 * (0.5 + fbm(x * 0.0021 + 3, z * 0.0019, 3))) + sm(640, 1500, side) * (60 + 90 * (0.5 + fbm(x * 0.0013, z * 0.0011 + 5, 3)));
  let h = wall * (0.92 - 0.25 * far) + fbm(x * 0.0075, z * 0.0075, 3) * 15 * sm(75, 260, r) * sm(20, 120, side + r * 0.12);
  h += sm(700, 1900, -z) * (40 + 90 * (0.5 + vnoise(x * 0.0022, z * 0.0018))) * (0.35 + 0.65 * sm(60, 360, side)); h += sm(260, 900, z) * 85 * (0.5 + 0.5 * vnoise(x * 0.003, z * 0.003 + 4) + 0.3);
  h *= sm(94, 190, r); const sd = Math.abs(x - streamX(z)); h = h * (0.25 + 0.75 * sm(6, 60, sd)) - 2.3 * sm(8.5, 3, sd) * sm(0.96, 1.3, e);
  return h + 0.35 * vnoise(x * 0.05, z * 0.05) * sm(92, 130, r);
}
// how the ground moves when the hill leaves: bowl inside, torn lip outside
// is the low sun behind a hill here? walked once per vertex, the sun of this beat never moves
let SX = 0, SZ = 1, TAN = 0.2;
function sunlit(x, z) { let k = 1; const h = meadowHeight(x, z) + 1; for (let d = 14, i = 0; i < 15 && k > 0; i++, d *= 1.32) k = Math.min(k, 0.5 + (h + d * TAN - meadowHeight(x + SX * d, z + SZ * d)) / (3 + d * 0.05)); return Math.min(1, Math.max(0, k)); }
const ground3 = (x, z) => [...crater(x, z), sunlit(x, z)];
export function crater(x, z) { const e = footprint(x, z) + 0.05 * vnoise(x * 0.07, z * 0.07) + 0.03 * vnoise(x * 0.21, z * 0.21 + 5); const bowl = -(1 - sm(0.45, 1.0, e)) * (5.2 + 1.8 * vnoise(x * 0.09, z * 0.09)) - (1 - sm(0.88, 1.0, e)) * 1.2; const lip = sm(0.93, 1.03, e) * (1 - sm(1.06, 1.3, e)) * (1.7 + 1.5 * vnoise(x * 0.16 + 3, z * 0.16) + 0.8 * vnoise(x * 0.37, z * 0.37)); return [bowl + Math.max(0, lip), 1 - sm(1.0, 1.22, e + 0.12 * vnoise(x * 0.12 + 7, z * 0.12))]; }

export function sites() { // jittered cells, one field each
  const r = rng(41), S = 116, n = Math.ceil(MAP / S) + 2, L = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) L.push({ x: -MAP / 2 + (i - 0.5 + r.range(0.08, 0.92)) * S, z: MZ - MAP / 2 + (j - 0.5 + r.range(0.08, 0.92)) * S, t: r(), a: r() * 3.14, h: r() }); for (const s of L) { s.c = Math.cos(s.a); s.s = Math.sin(s.a); }
  return { L, n, S, near(x, z) { const ci = Math.floor((x + MAP / 2) / S + 0.5), cj = Math.floor((z - MZ + MAP / 2) / S + 0.5); let a = 1e9, b = 1e9, A = null, B = null; for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { if (i < 0 || j < 0 || i >= n || j >= n) continue; const s = L[j * n + i], d = Math.hypot((s.x - x) * 0.85, s.z - z); if (d < a) { b = a; B = A; a = d; A = s; } else if (d < b) { b = d; B = s; } } return { A, B, e: (b - a) * 0.5 }; } };
}
// ---- the far valley by the sea
let CZ = 0, G = 0; export function setHome(cz, g) { CZ = cz; G = g; return {}; }
// metres inland from the waterline: the bay curls round in front of the hollow, open water to the right
export function shore(u, w) {
  const right = 175 + 46 * Math.sin(w * 0.0062 + 0.6) + 22 * Math.sin(w * 0.017) - sm(300, 1500, w) * 60 - u;     // the long beach on the right
  const front = 205 + w + 40 * Math.sin(u * 0.008 + 1) - sm(-120, -700, u) * 260;                                   // the bay ahead
  const k = 90, h = Math.max(k - Math.abs(right - front), 0) / k; let d = Math.min(right, front) - h * h * k * 0.25;
  const cx = u - 330, cz = w + 330; d = Math.max(d, 74 - Math.hypot(cx, cz * 1.2) + 10 * vnoise(u * 0.03, w * 0.03)); return d;   // the lighthouse rock
}
export function homeHeight(x, z) {
  const u = x, w = z - CZ, d = shore(u, w), r = Math.hypot(u, w); if (d < 0) return Math.max(-9, d * 0.09);
  const rock = sm(120, 60, Math.hypot(u - 330, (w + 330) * 1.2));
  let h = sm(0, 46, d) * (G + 0.5) * 0.92 + sm(46, 90, d) * 0.5; const hill = sm(130, 620, d) * (95 + 80 * (0.5 + fbm(x * 0.0022, z * 0.0022, 3))); const ax = Math.min(d, 9999), valley = 0.22 + 0.78 * sm(120, 420, Math.abs(u + 60) * 0.8 + Math.max(0, w - 240) * 0.45);
  h += hill * valley + fbm(x * 0.008 + 9, z * 0.008, 3) * 12 * sm(110, 260, r) * sm(60, 160, d); h = G + (h - G) * sm(94, 200, r) ; if (d < 70) h = Math.min(h, sm(0, 46, d) * G + sm(40, 70, d) * 6);
  if (rock > 0) h = Math.max(h, rock * (24 + 7 * vnoise(x * 0.04, z * 0.04))); return h + 0.3 * vnoise(x * 0.06, z * 0.06) * sm(92, 130, r) * sm(5, 30, d) - hollow(u, w);
}
function hollow(u, w) { const e = footprint(u, w) + 0.05 * vnoise(u * 0.04, w * 0.04); return -sm(1.02, 1.36, e) * (1 - sm(1.42, 2.5, e)) * 5.2 * sm(10, 60, shore(u, w)); } // flat floor, a bank round it the shape of a sleeping hill
const homeGround = (rings, segs, r0) => groundArrays(0, CZ, rings, segs, r0, 2900, homeHeight, (x, z) => [shore(x, z - CZ), footprint(x, z - CZ)]);
const homeSea = (rings, segs) => groundArrays(120, CZ - 100, rings, segs, 9, 9000, () => 0, (x, z) => [shore(x, z - CZ)]);

const lin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4); });
const srgb = c => c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055, TO = new Float32Array(8193).map((_, i) => srgb(i / 4096)), to = c => TO[c * 4096 + 0.5 | 0];
const PAL = ['#8fb457', '#a3bf5e', '#7fa552', '#b9c569', '#cdbf72', '#93ad63', '#dcc983', '#86ab5f', '#9cb95a'].map(lin);
// colour, and in alpha 0 = water, 0.35 = road, 1 = field
function fieldMap(N, from = 0, till = N) { // rows from..to, so several hands can paint at once
  const F = sites(), px = new Uint8Array(N * (till - from) * 4), road = lin('#d9c39a'), wat = lin('#7fa3b8'), dk = lin('#5d8450'), wood = lin('#5f8a50');
  const c = { r: 0, g: 0, b: 0, copy(q) { this.r = q[0]; this.g = q[1]; this.b = q[2]; }, multiplyScalar(k) { this.r *= k; this.g *= k; this.b *= k; }, lerp(q, k) { this.r += (q[0] - this.r) * k; this.g += (q[1] - this.g) * k; this.b += (q[2] - this.b) * k; }, convertLinearToSRGB() { this.r = to(this.r); this.g = to(this.g); this.b = to(this.b); } };
  const rm = new Float32Array(N * N).fill(99); for (const q of roadS) { const pi = (q.x / MAP + 0.5) * N, pj = ((q.z - MZ) / MAP + 0.5) * N, R = 9 / MAP * N; for (let j = Math.floor(pj - R); j <= pj + R; j++) for (let i = Math.floor(pi - R); i <= pi + R; i++) if (i >= 0 && j >= 0 && i < N && j < N) { const d = Math.hypot(i - pi, j - pj) / N * MAP, o = j * N + i; if (d < rm[o]) rm[o] = d; } }
  for (let j = from, o = 0; j < till; j++) for (let i = 0; i < N; i++, o += 4) { const x = ((i + 0.5) / N - 0.5) * MAP, z = MZ + ((j + 0.5) / N - 0.5) * MAP, f = F.near(x, z), s = f.A || { t: 0, a: 0, h: 0, c: 1, s: 0 };
    c.copy(PAL[Math.floor(s.t * 8.99)]); const u = x * s.c + z * s.s; if (s.h > 0.35) { const st = Math.sin(u * (s.h > 0.7 ? 0.8 : 0.42)); c.multiplyScalar(1 + (st > 0 ? 0.045 : -0.05)); }
    c.multiplyScalar(1 + 0.10 * fbm(x * 0.03, z * 0.03, 3)); c.lerp(dk, (1 - sm(0, 9, f.e)) * 0.55); const rr = Math.hypot(x, z); c.lerp(PAL[0], (1 - sm(80, 150, rr)) * 0.8);
    const hh = Math.abs(x - 30 * Math.sin(z * 0.002)); c.lerp(wood, sm(330, 520, hh + 60 * vnoise(x * 0.01, z * 0.01)) * 0.55);
    let a = 1; const sd = Math.abs(x - streamX(z)); c.lerp(PAL[6], (1 - sm(7, 15, sd)) * 0.5); if (sd < 6) { c.lerp(wat, 1 - sm(3.6, 6, sd)); a = sm(3.4, 5.4, sd); } const rd = rm[j * N + i]; if (rd < 6) { c.lerp(road, 1 - sm(2.4, 5, rd)); const mid = 1 - sm(0, 0.9, rd); c.lerp(PAL[0], mid * 0.45); }
    c.convertLinearToSRGB(); px[o] = c.r * 255; px[o + 1] = c.g * 255; px[o + 2] = c.b * 255; px[o + 3] = a * 255; }
  return { px };
}
// where every hedge, wall, tree, house, mist patch and tuft goes, and the long shadows they paint on the ground
function planting(N, quality) {
  const r = rng(8), Q = { low: 0.4, mid: 0.58, high: 1 }[quality], F = sites(), sh = new Uint8Array(N * N).fill(255), mist = [];
  const cast = (x, z, w, h) => { const L = Math.min(75, h / TAN), n = Math.ceil(L / (MAP / N * 0.8)); for (let i = 0; i <= n; i++) { const t = i / n, X = ((x - SX * L * t) / MAP + 0.5) * N, Y = ((z - SZ * L * t - MZ) / MAP + 0.5) * N, R = Math.max(0.8, w * (t < 0.35 ? 0.35 + t * 1.8 : 1.0) * (1 - 0.35 * t) / MAP * N), v = 255 * (0.10 + 0.55 * t * t); for (let b = Math.floor(Y - R); b <= Y + R; b++) for (let a = Math.floor(X - R); a <= X + R; a++) if (a >= 0 && b >= 0 && a < N && b < N && Math.hypot(a - X, b - Y) <= R + 0.3) { const o = b * N + a; if (sh[o] > v) sh[o] = v; } } };
  // hedges and walls follow the field edges
  const hedge = [[], []], wall = [], tree = [[], []], far = [], ok = (x, z, m = 1.35) => footprint(x, z) > m && roadD(x, z) > 7 && Math.abs(x - streamX(z)) > 9 && !(x > 40 && x < 175 && z > 30 && z < 190) && !(x > 12 && x < 210 && z > -218 && z < -12); // the last box is where the title camera looks
  const step = quality === 'low' ? 5.6 : 3.6 / Math.sqrt(Q), seen = new Set(); for (let z0 = MZ - 620; z0 < 330; z0 += step) for (let x0 = -560; x0 < 560; x0 += step) { const f = F.near(x0, z0); if (f.e > 2.6 || !f.B) continue; const ang = Math.atan2(f.B.x - f.A.x, f.B.z - f.A.z), x = x0 + Math.sin(ang) * f.e, z = z0 + Math.cos(ang) * f.e, key = Math.round(x / step) + ',' + Math.round(z / step); if (seen.has(key) || !ok(x, z)) continue; seen.add(key);
    const k = ((f.A.h * 7 + f.B.h * 7) % 1), y = meadowHeight(x, z), d = Math.hypot(x, z); if (k < 0.24 && d < 420) wall.push([x, y - 0.1, z, 1.2, ang]); else if (k < 0.86) { if (d > (quality === 'low' ? 420 : 700) && r() < 0.5) continue; if (vnoise(x * 0.06, z * 0.06) > 0.62) continue; hedge[r() < 0.5 ? 0 : 1].push([x, y - 0.3, z, r.range(0.9, 1.15) * step / 3.6, ang + r.range(-0.12, 0.12), r.range(0.75, 1.25)]); if (r() < 0.06 * (0.4 + 1.6 * sm(-0.1, 0.4, vnoise(x * 0.012, z * 0.012)))) { const n = r() < 0.3 ? 3 : 1; for (let q = 0; q < n; q++) { const X = x + (q ? r.range(-7, 7) : 0), Z = z + (q ? r.range(-7, 7) : 0); if (ok(X, Z)) tree[r() < 0.5 ? 0 : 1].push([X, meadowHeight(X, Z) - 0.5, Z, r.range(1.1, 2.6), r() * 6, r.range(0.85, 1.15)]); } } } }
  for (let i = 0; i < 900 * Q; i++) { const x = r.range(-900, 900), z = r.range(-1200, 500), h = Math.abs(x - 30 * Math.sin(z * 0.002)); const w = vnoise(x * 0.008 + 5, z * 0.008); if (w < 0.12 - sm(250, 600, h) * 0.5 || h < 190 || !ok(x, z)) continue; far.push([x, meadowHeight(x, z) - 0.6, z, r.range(1.6, 3), r() * 6, r.range(0.85, 1.2)]); }
  for (let z = -900; z < 260; z += 21) { const x = streamX(z) + (r() < 0.5 ? -1 : 1) * r.range(9, 15); if (footprint(x, z) < 1.5 || (z > -225 && z < 195) || r() < 0.35) continue; tree[r() < 0.5 ? 0 : 1].push([x, meadowHeight(x, z) - 0.4, z, r.range(1.0, 1.9), r() * 6]); }
  for (const t of [...tree[0], ...tree[1], ...far]) cast(t[0], t[2], 2.9 * t[3], 6.5 * t[3]); for (const q of [...hedge[0], ...hedge[1]]) cast(q[0], q[2], 1.9, 2.2); for (const q of wall) cast(q[0], q[2], 1.2, 1.3);
  for (let z = -760; z < 240; z += quality === 'low' ? 64 : 34) { const x = streamX(z) + r.range(-16, 16); mist.push({ x, y: meadowHeight(x, z) + 4.5, z, s: r.range(9, 16), a: r.range(0.35, 0.6), v: r() * 9 }); if (z < -190 && r() < 0.65) { const X = r.range(-150, 90); mist.push({ x: X, y: meadowHeight(X, z) + 4, z, s: r.range(10, 19), a: r.range(0.25, 0.5), v: r() * 9 }); } }
  const hs = [[], []]; for (const [x, z, n] of [[-190, -210, 4], [215, -330, 3], [-150, -640, 7], [260, 60, 2]]) for (let i = 0; i < n; i++) { const X = x + r.range(-26, 26), Z = z + r.range(-24, 24); hs[i % 2].push([X, meadowHeight(X, Z) - 0.4, Z, r.range(0.95, 1.4), r() * 3]); }
  const n = { low: 1900, mid: 5200, high: 16000 }[quality], L = [];
  for (let i = 0; i < n * 2 && L.length < n; i++) { const a = r() * 6.283, q = 40 + r() ** 0.8 * (quality === 'high' ? 135 : 118), x = Math.sin(a) * q, z = Math.cos(a) * q; if (footprint(x, z) < 1.0 || roadD(x, z) < 4 || Math.abs(x - streamX(z)) < 6.5) continue; if (vnoise(x * 0.09, z * 0.09) < -0.25) continue; L.push([x, meadowHeight(x, z) - 0.05, z, r.range(0.6, 1.35), r() * 6]); }
  return { sh, hedge, wall, tree, far, mist, hs, grass: L };
}
const meadowGround = (rings, segs, r0) => groundArrays(0, 0, rings, segs, r0, 2700, meadowHeight, ground3);
export function groundArrays(cx, cz, rings, segs, r0, r1, height, extra) {
  const P = [], I = [], X = extra ? [] : null; const push = (x, z) => { P.push(x, height(cx + x, cz + z), z); if (X) X.push(...extra(cx + x, cz + z)); };
  push(0, 0); const lin = Math.floor(rings * 0.36); for (let r = 1; r <= rings; r++) { const q = r <= lin ? r0 * r : r0 * lin * Math.pow(r1 / (r0 * lin), (r - lin) / (rings - lin)); for (let s = 0; s < segs; s++) { const a = (s + (r % 2) * 0.5) / segs * Math.PI * 2; push(Math.sin(a) * q, Math.cos(a) * q); } }
  for (let s = 0; s < segs; s++) I.push(0, 1 + s, 1 + (s + 1) % segs);
  for (let r = 1; r < rings; r++) for (let s = 0; s < segs; s++) { const o = 1 + (r - 1) * segs, n = 1 + r * segs, s1 = (s + 1) % segs; if (r % 2) I.push(o + s, n + s, o + s1, o + s1, n + s, n + s1); else I.push(o + s, n + s, n + s1, o + s, n + s1, o + s1); }
  // slopes from the height itself, so shading is smooth whatever the mesh does
  const n = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const x = cx + P[i], z = cz + P[i + 2], e = Math.max(1, Math.hypot(P[i], P[i + 2]) * 0.012), dx = (height(x + e, z) - height(x - e, z)) / (2 * e), dz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = 1 / Math.hypot(dx, 1, dz); n[i] = -dx * l; n[i + 1] = l; n[i + 2] = -dz * l; }
  return { p: new Float32Array(P), n, ex: X ? new Float32Array(X) : null, i: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
export const land = { homeGround, homeSea, setHome, fieldMap, planting, meadowGround, setLand: (road, sun) => { setLand(road, sun); return {}; } };
