// The sculpted shapes, as recipes that give plain arrays. Runs on the page (coarse) and in build.worker.js (fine).
import { rng } from '../shared/rng.js';
import { backHeight, backR } from '../shared/back.js';
import { netArrays, smin, smax } from './nets.js';
import { vnoise, fbm3 } from './noisecore.js';
const len = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function grow(seed, kind) { // stack of round heads that sprout smaller heads, flat underneath
  const r = rng(seed), S = [];
  const put = (x, y, z, R, d) => { S.push([x, y, z, R]); if (d <= 0) return; const n = d === 2 ? 6 : 6;
    for (let i = 0; i < n; i++) { const a = r() * 6.283, up = r.range(-0.15, 1), c = Math.sqrt(1 - Math.min(1, up * up)), q = R * r.range(0.42, 0.62), k = R * 0.86; put(x + Math.cos(a) * c * k, y + up * k, z + Math.sin(a) * c * k, q, d - 1); } };
  if (kind === 'tower') { let y = 0.1, R = 0.56, x = 0, z = 0; for (let i = 0; i < 4; i++) { put(x, y, z, R, i > 0 ? 2 : 1); y += R * 0.72; x += r.range(-0.2, 0.24); z += r.range(-0.18, 0.18); R *= r.range(0.74, 0.86); } const a0 = r() * 6; for (let i = 0; i < 8; i++) { const a = a0 + i * 0.79, q = r.range(0.5, 0.95), hi = r.range(0, 1) ** 2 * 0.75; put(Math.cos(a) * q * (1 - hi * 0.4), 0.05 + hi, Math.sin(a) * q * 0.8, r.range(0.26, 0.4), 1); } }
  else if (kind === 'heap') { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + r(), q = i ? r.range(0.35, 0.8) : 0; put(Math.cos(a) * q, 0.15 + (1 - q) * r.range(0.1, 0.45), Math.sin(a) * q * 0.7, r.range(0.3, 0.5), 1); } }
  else if (kind === 'long') { for (let i = 0; i < 7; i++) { const u = (i / 6 - 0.5) * 2; put(u * 1.0, 0.12 + (1 - u * u) * r.range(0.05, 0.3), r.range(-0.16, 0.16), 0.2 + (1 - u * u) * r.range(0.1, 0.24), 1); } }
  else if (kind === 'puff') { for (let i = 0; i < 3; i++) put(r.range(-0.35, 0.35), r.range(0.1, 0.35), r.range(-0.3, 0.3), r.range(0.3, 0.45), 1); }
  return S;
}
export const KINDS = [['tower', 11], ['tower', 29], ['tower', 47], ['heap', 5], ['heap', 18], ['long', 9], ['long', 31], ['puff', 3]];
function cloud(k, res) {
  const [kind, seed] = KINDS[k], S = grow(seed, kind), top = Math.max(...S.map(s => s[1] + s[3])) + 0.1, wx = Math.max(...S.map(s => Math.abs(s[0]) + s[3])) + 0.1, wz = Math.max(...S.map(s => Math.abs(s[2]) + s[3])) + 0.1;
  const sdf = (x, y, z) => { let d = 9; for (const s of S) { const a = x - s[0], b = y - s[1], c = z - s[2], q2 = a * a + b * b + c * c, lim = d + 0.14 + s[3]; if (lim > 0 && q2 < lim * lim) d = smin(d, Math.sqrt(q2) - s[3], 0.035 + s[3] * 0.1); }
    if (d > 0.3 || d < -0.5) return smax(d, -0.12 - y, 0.18); // far from the skin the fine noise cannot matter
    d += fbm3(x * 3.1 + seed, y * 3.1, z * 3.1, 2) * 0.07; return smax(d, -0.12 - y + fbm3(x * 2 + 9, 0, z * 2 + seed, 2) * 0.1, 0.18); };
  return netArrays(sdf, [-wx, -0.35, -wz], [wx, top, wz], res);
}
function towerSDF(seed) { // unit tower: y 0..1, about 0.12 thick
  const r = rng(seed), cols = [[0, 0, r.range(0.07, 0.115), 1, r() * 9, r.range(-0.05, 0.05), r.range(-0.05, 0.05)]];
  const n = r.int(1, 3); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r.range(0.09, 0.15); cols.push([Math.cos(a) * d, Math.sin(a) * d, r.range(0.045, 0.08), r.range(0.42, 0.86), r() * 9, r.range(-0.03, 0.03), r.range(-0.03, 0.03)]); }
  const bulge = r.range(0.05, 0.3), f = r.range(7, 11);
  return (x, y, z) => { let d = 9;
    for (const [cx, cz, R, H, ph, lx, lz] of cols) { const t = y / H, ax = x - cx - Math.sin(t * 2.6 + ph) * 0.022 - lx * t * t, az = z - cz - Math.cos(t * 2.2 + ph) * 0.02 - lz * t * t;
      const w = t * f * H + vnoise(ax * 6 + ph, az * 6) * 0.35, led = (w - Math.floor(w)); // strata: undercut below, shelf on top
      let q = R * (1.34 - 0.62 * t - 0.25 * smooth(0.86, 1.0, t) + bulge * Math.exp(-(((t - 0.82) / 0.16) ** 2))) + 0.011 * (smooth(0, 0.75, led) - smooth(0.85, 1, led));
      const h = len(ax, az) - q, top = (y - H + 0.02 * Math.min(1, len(ax, az) / R)) * 0.9; d = smin(d, smax(h, top, 0.085), 0.03); }
    if (d > 0.09 || d < -0.12) return d * 0.9; const a = fbm3(x * 26 + seed, y * 5, z * 26, 2) * 0.030, b = fbm3(x * 60, y * 26 + seed, z * 60, 2) * 0.012; return (d + a + b) * 0.9; };
}
function archGeo(res) { // spans x from -0.5 to 0.5 (leg centres), opening below
  const sdf = (x, y, z) => { const lean = 0.05 * Math.sin(y * 5 + 1), k = (x + 0.02) / 0.5; const top = 0.74 + 0.10 * (1 - k * k) + 0.05 * Math.sin(x * 5);
    // legs
    const legL = len(x + 0.52 - lean, z * 0.95) - (0.13 + 0.05 * Math.max(0, 0.5 - y)), legR = len(x - 0.54 + lean * 0.7, z) - (0.115 + 0.06 * Math.max(0, 0.45 - y) + 0.02 * Math.sin(y * 17));
    const span = Math.max(len((y - top) * 1.15, z * 0.9) - (0.085 + 0.05 * k * k + 0.012 * Math.sin(x * 23)), Math.abs(x) - 0.56);
    let d = smin(smin(smax(legL, y - 0.98, 0.06), smax(legR, y - 0.9, 0.06), 0.05), span, 0.13);
    return (d + fbm3(x * 9, y * 9 + 3, z * 9, 3) * 0.05 + 0.010 * Math.sin(y * 62 + vnoise(x * 5, z * 5) * 3)) * 0.85; };
  return netArrays(sdf, [-0.78, 0, -0.26], [0.78, 1.06, 0.26], res, { floor: true, ao: [0.02, 0.05, 0.12] });
}
function bodyGeo(res) { // real size in metres, same proportions as the hero
  const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return len(px - dx * h, py - dy * h, pz - dz * h) - (ra + (rb - ra) * h); };
  const N = [[0, -5, -26, 11], [0, -3, -40, 8], [0, 3, -52, 6.2], [0, 9, -63, 5.2], [0, 11, -72, 5]], T = [[0, -6, 26, 12], [0, -5, 42, 7.5], [0, -3, 58, 5], [0, -1, 74, 3.2], [0, 0, 90, 1.6]];
  const sdf = (x, y, z) => { const ax = Math.abs(x); let d = (len(x / 20.5, (y + 8) / 10, z / 34) - 1) * 10; const top = y - backHeight(x, z); d = smax(d, top * 0.8, 3); const hill = smax(top * 0.75, (backR(x, z) - 1.0) * 17, 4); d = smin(d, smax(hill, -10 - y, 3), 4);
    for (const L of [N, T]) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; d = smin(d, cap(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]), 4); }
    d = smin(d, cap(x, y, z, 0, 11, -72, 0, 8, -86, 5.4, 3.2), 3); d = smin(d, cap(ax, y, z, 3, 14, -70, 5.5, 22, -62, 1.5, 0.35), 1); d = smin(d, cap(ax, y, z, 4, 12, -69, 10, 12.5, -64, 1.3, 0.3), 1.5);
    for (const [lx, lz] of [[13, -16], [12, 20]]) d = smin(d, cap(ax, y, z, lx, -11, lz, lx + 1, -17, lz + 17, 5, 2.2), 4); d = smin(d, cap(ax, y, z, 11, -6, -14, 21, -3, -12, 7, 4), 4);
    d = smin(d, smax(len(x * 0.42, z - 92) - 4.6, Math.abs(y) - 0.9, 1), 1.5); return d + fbm3(x * 0.13, y * 0.13, z * 0.13, 2) * 1.6; };
  return netArrays(sdf, [-26, -24, -92], [26, 26, 99], res, { ao: [1.5, 4, 9] });
}

const AO = [0.012, 0.03, 0.07];
export const make = { cloud, arch: archGeo, body: bodyGeo, tower: (i, res) => netArrays(towerSDF(31 + i * 17), [-0.34, 0, -0.34], [0.34, 1.06, 0.34], res, { floor: true, ao: res < 26 ? [0.02, 0.05, 0.09] : AO }) };
