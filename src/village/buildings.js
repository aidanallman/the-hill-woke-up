// Everything that stands still: houses, chapel, windmill tower, great tree, walls, stall, hay, patches.
import * as THREE from 'three';
import { noise, lerp, smooth, clamp, mix, TAU, wool } from './clay.js';
import { HOUSES, CHAPEL, MILL, TREE, STALL, WELL, POND, HAY, VEG, LAMPS, LINES, WALLS, FENCES, ground } from './plan.js';

export const PAL = { timber: '#6a4a33', timberHi: '#8a6544', stone: '#b3a690', stoneLo: '#857a6c', straw: '#d9ab58', strawLo: '#96692f', slate: ['#5f7482', '#6e8088', '#526674', '#7b8a86', '#66727f'], tile: ['#c4603f', '#b5523a', '#d2774c', '#a94a38'], moss: '#8b9a52', leaf: ['#6f9440', '#86a848', '#5a8240', '#9db553', '#4f7640'], glass: '#39505e' };

const crook = (seed, lean = 0.03, amp = 0.14) => { const lx = noise(seed, 1.5, 2.5) * lean * 2, lz = noise(seed, 7.5, 3.5) * lean * 2; return v => { const { x, y, z } = v, k = clamp(y * 0.5 + 0.3), n = (a) => noise(x * 0.32 + seed + a, y * 0.38, z * 0.32 - a) * amp * k; v.x += lx * y + n(0); v.z += lz * y + n(9); v.y += n(21) * 0.8; }; };

// ---------- roofs
function roofSurface(o) { // u along the ridge 0..1, q across -1..1 (0 is the ridge), returns point and normal
  const L = o.w + o.over * 2, reach = 1 + o.eave / (o.d / 2);
  const at = (u, q, out) => { const s = Math.abs(q) * reach, e = 2 * u - 1; out.x = e * L / 2; out.z = Math.sign(q) * s * o.d / 2; out.y = o.h + o.rise * (1 - s) + 0.16 * s * s * s - o.sag * (1 - e * e) * (1 - 0.55 * Math.min(1, s)) + noise(u * 3 + o.seed, q * 1.4, 0.5) * 0.09; return out; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const nrm = (u, q, out) => { const q1 = q >= 0 ? Math.max(q, 0.02) : Math.min(q, -0.02); at(u + 0.02, q1, a); at(u - 0.02, q1, b); a.sub(b); at(u, q1 + 0.01, b); at(u, q1 - 0.01, c); b.sub(c); out.crossVectors(b, a).normalize(); const w = smooth(0.1, 0, Math.abs(q)); out.z *= 1 - w; return out.normalize(); };
  return { at, nrm, L, reach };
}
function blanket(c, S, T, q0, nu, no, paint, { inset = 0, bumps = null, cells = false } = {}) { // a thick hugging sheet over the ridge
  const p = new THREE.Vector3(), n = new THREE.Vector3(), ni = 2, nv = no + ni + 1;
  c.surf(nu + 2, nv, (u, v, o) => {
    const ui = Math.round(u * (nu + 2)), vi = Math.round(v * nv), end = ui === 0 || ui === nu + 2, uu = clamp((ui - 1) / nu) * (1 - inset * 2) + inset;
    let q, t; if (vi <= no) { q = lerp(-q0, q0, vi / no); t = T; } else { q = lerp(q0, -q0, (vi - no - 1) / ni); t = -0.02; }
    if (end) t = T * 0.45;
    if (t === T) t += bumps ? bumps(uu, q) : 0;
    S.at(uu, q, p); S.nrm(uu, q, n); o[0] = p.x + n.x * t; o[1] = p.y + n.y * t; o[2] = p.z + n.z * t;
  }, paint, { cells });
}
function thatch(c, o) {
  const S = roofSurface(o), sd = o.seed * 13;
  const straw = (x, y, z) => { const s = Math.abs(z) / (o.d / 2 * S.reach), st = noise(x * 6.5 + sd, s * 2.2, z > 0 ? 3 : 8), tier = (s * 3.2) % 1; let k = 0.5 + st * 0.42 + (tier < 0.16 ? -0.3 : 0.08) - (s > 0.97 ? 0.35 : 0); k -= noise(x * 0.5, z * 0.6, sd) * 0.18; const col = mix(PAL.strawLo, PAL.straw, clamp(k)); const m = smooth(0.35, 0.8, noise(x * 0.7 + sd, z * 0.8, 4) + (z < 0 ? 0.1 : -0.12)); return mix(col, PAL.moss, m * 0.55); };
  blanket(c, S, o.T, 1, c.sg(22, 12), c.sg(24, 14), { f: straw, k: 0.1, grain: (x, y, z) => x + 20 }, { bumps: (u, q) => { const s = Math.abs(q), tier = (s * 3.2) % 1; return 0.1 * (tier - 0.5) + noise(u * 26 + sd, q * 5, 1) * 0.05 + (s > 0.93 ? noise(u * 40, 2, sd) * 0.07 : 0); } });
  // ridge cap, cut in scallops, pinned with hazel
  const R2 = { at: S.at, nrm: S.nrm }; blanket(c, R2, o.T + 0.1, 0.27, c.low ? 9 : c.sg(32, 14), c.low ? 4 : c.lean ? 6 : 8, { f: (x, y, z) => mix('#a67434', '#e2b663', clamp(0.55 + noise(x * 7, z * 3, sd) * 0.5)), grain: (x, y, z) => x + 40 }, { inset: 0.005, bumps: (u, q) => Math.abs(q) > 0.2 ? (Math.sin(u * TAU * 6) > 0 ? -0.02 : -0.1) : 0.03 });
  const p = new THREE.Vector3(), n = new THREE.Vector3(), P = (u, q) => { S.at(u, q, p); S.nrm(u, q, n); return [p.x + n.x * (o.T + 0.16), p.y + n.y * (o.T + 0.16), p.z + n.z * (o.T + 0.16)]; };
  if (c.detail > 0.7) for (const sgn of [1, -1]) for (let k = 0; k < 7; k++) { const u = 0.06 + k * 0.127; c.tube([P(u, sgn * 0.06), P(u + 0.11, sgn * 0.21)], 0.028, PAL.timber, { seg: 4, cap: false }); c.tube([P(u + 0.11, sgn * 0.06), P(u, sgn * 0.21)], 0.028, PAL.timber, { seg: 4, cap: false }); }
  return S;
}
function shingles(c, o, cols, { rowH = 0.42, tw = 0.52 } = {}) {
  const S = roofSurface(o), f = 1.12;
  if (c.low || o.plain) { const sl = Math.hypot(o.d / 2, o.rise) * S.reach, n = Math.round(sl / rowH), sd = o.seed; blanket(c, S, 0.2, 1, Math.min(10, Math.round(S.L / tw)), Math.round(n * 0.8) * 2, { f: (x, y, z) => { const r = Math.round(Math.abs(z) / (o.d / 2 * S.reach) * n), k = Math.round(x / tw + (r % 2) * 0.5); const h = noise(k * 7.3 + sd, r * 5.1, z > 0 ? 2 : 9); return h > 0.7 ? mix(cols[0], PAL.moss, 0.5) : cols[Math.abs(Math.floor(h * 40)) % cols.length]; }, k: 0.06 }, { cells: true }); return S; } rowH *= f; tw *= f;
  blanket(c, S, 0.1, 1, 8, 10, { c: mix(cols[0], '#2c2a2c', 0.45) });
  const slope = Math.hypot(o.d / 2, o.rise) * S.reach, rows = Math.round(slope / rowH), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), x = new THREE.Vector3(1, 0, 0), R = c.R;
  for (const sg of [1, -1]) for (let r = 0; r < rows; r++) {
    const q = sg * (1 - (r + 0.2) / rows), q2 = sg * (1 - (r + 1.3) / rows), cnt = Math.round(S.L / tw), off = r % 2 ? 0.5 : 0;
    for (let k = 0; k < cnt + (off ? -1 : 0); k++) {
      const u = (k + 0.5 + off) / cnt, slip = R() < 0.05 ? 0.25 : 0; S.at(u, q, a); S.at(u, Math.abs(q2) < 0.001 || q2 * sg < 0 ? sg * 0.005 : q2, b); S.nrm(u, q, n); t.subVectors(a, b); const L = t.length(); t.normalize();
      const w = (S.L / cnt) * (0.44 + R() * 0.05), col = R() < 0.12 ? mix(R.pick(cols), PAL.moss, 0.5) : R.pick(cols), tilt = 0.13 + R() * 0.05, yaw = (R() - 0.5) * 0.16 + (slip ? 0.25 : 0), th = 0.07;
      const P = [], N = [], V = (sx, l, h, nx) => { const sxw = sx * w, l2 = l * L + slip * l; P.push(a.x + x.x * sxw + t.x * (l2 - (1 - l) * 0) - yaw * 0 + (l > 0.5 ? yaw * 0.2 : 0), 0, 0); const i = P.length - 3, back = l > 0.5 ? 0.06 + slip : -L; P[i + 1] = a.y + t.y * back + n.y * h; P[i + 2] = a.z + t.z * back + n.z * h; N.push(nx + n.x, n.y + (l > 0.5 ? t.y * 0.35 : 0), n.z + (l > 0.5 ? t.z * 0.35 : 0)); };
      const rough = (R() - 0.5) * 0.05;
      V(-1, 0, 0.1, -0.2); V(1, 0, 0.1, 0.2); V(1, 1, 0.1 + tilt * 0.8 + rough, 0.25); V(-1, 1, 0.1 + tilt * 0.8 - rough, -0.25); V(1, 1, 0.1 + tilt * 0.8 - th + rough, 0.3); V(-1, 1, 0.1 + tilt * 0.8 - th - rough, -0.3);
      for (const i of [4, 5]) { N[i * 3] = t.x; N[i * 3 + 1] = t.y; N[i * 3 + 2] = t.z; }
      c.emit(P, N, sg > 0 ? [0, 3, 2, 0, 2, 1, 3, 5, 4, 3, 4, 2] : [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5], { c: col, j: 0.12 });
    }
  }
  const cap = Math.round(S.L / 0.6); for (let k = 0; k < cap; k++) { S.at((k + 0.5) / cap, 0, a); c.at([a.x, a.y + 0.1, 0, 0, (R() - 0.5) * 0.12, Math.PI / 2 + (R() - 0.5) * 0.1], () => c.lathe([[0, -0.33], [0.17, -0.32], [0.19, -0.28], [0.16, 0.3], [0, 0.32]], { c: mix(cols[k % cols.length], '#ffffff', 0.06) }, { seg: 6 }), 0); }
  return S;
}
// ---------- wall furniture. Local frame: +Z faces out of the wall, origin on the wall.
function windowAt(c, w, h, o = {}) {
  if (c.lean) { const k = c.skip; c.skip = 3; windowIn(c, w, h, o); c.skip = k; } else windowIn(c, w, h, o);
}
function windowIn(c, w, h, o) {
  const fr = o.frame || '#f4ead6'; c.box(w + 0.2, h + 0.2, 0.12, fr, { b: 0.03, cy: true });
  c.at([0, 0, 0.05], () => c.low ? c.surf(1, 1, (u, v, q) => { q[0] = (u - 0.5) * w; q[1] = (v - 0.5) * h; q[2] = 0.05; }, { c: PAL.glass, glow: 1, j: 0 }) : c.box(w, h, 0.06, { c: PAL.glass, glow: 1, j: 0 }, { b: 0.01, cy: true }));
  if (c.detail > 0.7) { c.at([0, 0, 0.09], () => { c.box(0.05, h, 0.05, fr, { b: 0.01, cy: true }); c.box(w, 0.05, 0.05, fr, { b: 0.01, cy: true }); }); }
  c.at([0, -h / 2 - 0.14, 0.12], () => c.box(w + 0.4, 0.1, 0.3, PAL.timberHi, { b: 0.03, cy: true }));
  if (o.shut) for (const s of [-1, 1]) c.at([s * (w / 2 + w * 0.3 + 0.06), 0, 0.1, 0, s * -0.18, (c.R() - 0.5) * 0.1], () => c.box(w * 0.5, h + 0.12, 0.07, { c: o.shut, j: 0.1 }, { b: 0.025, cy: true }));
  if (o.flowers) for (let k = 0; k < c.sg(12); k++) { const x = (c.R() - 0.5) * (w + 0.3), y = -h / 2 + c.R() * 0.16 - 0.02; c.leaf(x, y, 0.22 + c.R() * 0.14, c.R() - 0.5, 0.7, 1, 0.22, 0.2, k % 3 ? c.R.pick(['#e2574c', '#f2b33d', '#f3e7ee', '#d96a9a']) : '#5f8a3c', c.R() * 6); }
}
function doorAt(c, col, w = 0.95, h = 1.75) {
  if (c.low) { const k = c.skip; c.skip = 3; c.at([0, 0, 0.02], () => c.box(w + 0.5, h + 0.5, 0.14, { c: PAL.stone, j: 0.1 })); c.at([0, 0, 0.08], () => c.box(w, h + 0.14, 0.14, { c: col, hi: mix(col, '#ffffff', 0.18) })); c.at([0, -0.14, 0.42], () => c.box(w + 0.6, 0.2, 0.6, PAL.stone)); c.skip = k; return; }
  c.at([0, 0, 0.03], () => { c.box(w, h, 0.12, { c: col, hi: mix(col, '#ffffff', 0.18) }, { b: 0.04 }); c.at([0, h - 0.04, 0, Math.PI / 2], () => c.lathe([[0, -0.05], [w / 2, -0.05], [w / 2, 0.05], [0, 0.06]], col, { seg: 14 })); });
  for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI; c.at([Math.cos(a) * (w / 2 + 0.12), h + Math.sin(a) * (w / 2 + 0.12), 0.05, 0, 0, a - Math.PI / 2], () => c.box(0.36, 0.24, 0.24, { c: PAL.stone, j: 0.14 }, { b: 0.05, cy: true })); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) c.at([s * (w / 2 + 0.12), 0.1 + k * 0.58, 0.05], () => c.box(k % 2 ? 0.22 : 0.3, 0.55, 0.22, { c: PAL.stone, j: 0.14 }, { b: 0.05, cy: true }));
  c.at([w * 0.32, h * 0.5, 0.12], () => c.ball(0.05, 0.05, 0.05, '#e8c25a', { seg: 6, rings: 4 }));
  c.at([0, -0.14, 0.42], () => c.box(w + 0.6, 0.2, 0.6, { c: PAL.stone, j: 0.1 }, { b: 0.06 }));
}
function walls(c, w, d, h, paint, y0 = -0.2) { // one skin round the corners, bellied and uneven
  const b = 0.16, W = w / 2, D = d / 2, pts = [], side = (x0, z0, x1, z1, n) => { for (let k = 0; k <= n; k++) pts.push([lerp(x0, x1, k / n), lerp(z0, z1, k / n)]); };
  const q = c.low ? 2 : 4; side(-W + b, D, W - b, D, q); side(W, D - b, W, -D + b, q); side(W - b, -D, -W + b, -D, q); side(-W, -D + b, -W, D - b, q);
  const N = pts.length; const keep = c.detail; c.detail = Math.max(c.detail, 0.7);
  c.surf(N, c.low ? 3 : 5, (u, v, o) => { const q = pts[Math.round(u * N) % N], k = 1 + Math.sin(v * Math.PI) * 0.022; o[0] = q[0] * k; o[1] = lerp(y0, h, v); o[2] = q[1] * k; }, paint, { wrapU: true, flip: true }); c.detail = keep;
}
function gable(c, w, d, h, rise, paint) { for (const s of [-1, 1]) c.surf(c.lean ? 2 : 6, c.lean ? 1 : 4, (u, v, o) => { o[0] = s * w / 2; o[1] = h - 0.05 + rise * v * 0.98; o[2] = (u - 0.5) * d * (1 - v) * 1.0; }, paint, { flip: s < 0 }); }
const stoneBand = (c, w, d, y, hh) => { // rubble footing
  if (c.low) { c.at([0, y, 0], () => c.box(w + 0.32, hh, d + 0.32, { c: mix(PAL.stone, PAL.stoneLo, 0.4) })); return; }
  const R = c.R, run = (x0, z0, x1, z1, ry) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / (c.low ? 1.5 : 0.95)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; c.at([lerp(x0, x1, t), y, lerp(z0, z1, t), 0, ry], () => c.box(L / n * 0.98, hh * (0.8 + R() * 0.5), 0.36, { c: mix(PAL.stone, PAL.stoneLo, R() * 0.6), j: 0.1 }, { b: 0.07, j: 0.08 })); } };
  run(-w / 2, d / 2, w / 2, d / 2, 0); run(-w / 2, -d / 2, w / 2, -d / 2, 0); run(-w / 2, -d / 2, -w / 2, d / 2, Math.PI / 2); run(w / 2, -d / 2, w / 2, d / 2, Math.PI / 2);
};
export function chimneyStack(c, h, col = '#b98468') { // stands on y=0
  const R = c.R, n = Math.max(2, Math.round(h / 0.34)); for (let k = 0; k < n; k++) c.at([(R() - 0.5) * 0.05, k * h / n, (R() - 0.5) * 0.05, 0, (R() - 0.5) * 0.1], () => c.box(0.82 - k / n * 0.1, h / n * 1.02, 0.74 - k / n * 0.1, { c: mix(col, k % 2 ? '#d9a487' : '#96664f', 0.35), j: 0.1 }, { b: 0.06, j: 0.03 }));
}
function ivy(c, n, sx, sy, seed) { for (let k = 0; k < c.sg(n); k++) { const t = c.R(), x = (c.R() - 0.5) * sx * (1 - t * 0.6) + noise(t * 4, seed, 0) * 0.3, y = t * sy; c.leaf(x, y, 0.08 + c.R() * 0.1, c.R() - 0.5, 0.35, 1, 0.3, 0.27, { c: c.R.pick(PAL.leaf), j: 0.15, sway: 0.1 }, c.R() * 6); } }
function tuft(c, x, z, r, cols, n = 9, y = 0) { for (let k = 0; k < c.sg(n); k++) { const a = c.R() * TAU, q = c.R() * r, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (k % 3) { const h = 0.26 + c.R() * 0.2; c.leaf(X, y + h * 0.42, Z, Math.cos(a), 0.45, Math.sin(a), h, 0.09, { c: mix(c.R.pick(PAL.leaf), '#b9c766', 0.3), sway: 0.12 }, (c.R() - 0.5) * 0.6); } else { const fl = c.R.pick(cols), h = y + 0.2 + c.R() * 0.1; for (const sp of [0, 1.57]) c.leaf(X, h, Z, 0.1, 1, 0.25, 0.2, 0.17, { c: fl, sway: 0.1 }, sp); } } }
function barrel(c, x, y, z, s = 1) { c.at([x, y, z, 0, c.R() * 3, 0, s], () => { if (c.lean) return c.lathe([[0.27, 0], [0.36, 0.36], [0.27, 0.74], [0, 0.72]], { c: '#8d6340', lo: '#6d4a30' }, { seg: 12 }); c.lathe([[0.26, 0], [0.35, 0.3], [0.35, 0.42], [0.27, 0.74], [0.27, 0.74], [0.22, 0.72], [0, 0.7]], { c: '#8d6340', lo: '#6d4a30' }, { seg: 10 }); for (const h of [0.16, 0.56]) c.lathe([[0.31, h], [0.34, h + 0.02], [0.34, h + 0.07], [0.31, h + 0.09]], '#5d5a58', { seg: 10 }); }); }

export function onWall(o, side, u, y) { return side === 0 ? [u, y, o.d / 2 + 0.04, 0, 0] : side === 1 ? [o.w / 2 + 0.04, y, -u, 0, Math.PI / 2] : side === 2 ? [-u, y, -o.d / 2 - 0.04, 0, Math.PI] : [-o.w / 2 - 0.04, y, u, 0, -Math.PI / 2]; }
function house(c, h, i, out) {
  const o = { ...h, over: 0.5, eave: 0.62, sag: 0.34, seed: i * 3.7 + 1, T: 0.4 }, y = Math.min(ground(h.x, h.z), ground(h.x + 1.8, h.z), ground(h.x - 1.8, h.z), ground(h.x, h.z + 1.8), ground(h.x, h.z - 1.8)) + 0.12, W = crook(i * 5.3 + 2, 0.035);
  c.object(h.x, y, h.z, h.ry, 1, W, () => {
    c.at([0, -1.1, 0], () => c.box(h.w + 0.16, 1.3, h.d + 0.16, PAL.stoneLo)); stoneBand(c, h.w + 0.02, h.d + 0.02, -0.25, 0.55);
    const wp = { c: h.wall, lo: mix(h.wall, '#b08a66', 0.42), y0: -0.2, y1: 2.2, k: 0.1 }; walls(c, h.w, h.d, h.h, wp); gable(c, h.w, h.d, h.h, h.rise, { c: h.wall, k: 0.1 });
    const beam = (side, x0, y0, x1, y1, t = 0.2) => { const L = Math.hypot(x1 - x0, y1 - y0), p = onWall(o, side, (x0 + x1) / 2, (y0 + y1) / 2); c.at(p, () => c.at([0, 0, 0, 0, 0, Math.atan2(y1 - y0, x1 - x0)], () => c.box(L, t, 0.16, { c: PAL.timber, hi: PAL.timberHi, j: 0.12 }, { b: 0.035, cy: true, j: 0.03 }))); };
    if (h.beams) { for (const s of [0, 2]) { beam(s, -h.w / 2, h.h - 0.1, h.w / 2, h.h - 0.1); for (const x of [-h.w / 2 + 0.1, h.w / 2 - 0.1]) beam(s, x, 0.2, x, h.h); beam(s, -h.w / 2 + 0.2, 0.4, -h.w / 2 + 1.1, h.h - 0.2, 0.16); beam(s, h.w / 2 - 0.2, 0.4, h.w / 2 - 1.1, h.h - 0.2, 0.16); } }
    for (const s of [1, 3]) { beam(s, -h.d / 2, h.h, h.d / 2, h.h, 0.22); if (h.beams) { beam(s, 0, h.h, 0, h.h + h.rise * 0.9); beam(s, -h.d * 0.28, h.h, 0, h.h + h.rise * 0.55, 0.15); beam(s, h.d * 0.28, h.h, 0, h.h + h.rise * 0.55, 0.15); for (const x of [-h.d / 2 + 0.1, h.d / 2 - 0.1]) beam(s, x, 0.2, x, h.h); } }
    const dv = (i % 2 ? -1 : 1) * 0.7, win = (s, u, yy, w = 0.75, hh = 0.85, fl = false) => c.at(onWall(o, s, u, yy), () => windowAt(c, w, hh, { shut: h.shut, flowers: fl }));
    for (const s of [0, 2]) { if (s === 0 || i % 3 === 0) c.at(onWall(o, s, dv, 0.12), () => doorAt(c, h.door)); win(s, -dv * 1.9, 1.45, 0.85, 0.85, true); if (h.w > 5.5) win(s, dv * 3.05, 1.45, 0.6, 0.7); }
    win(1, 0, 1.4, 0.8, 0.8, true); win(3, 0.3, 1.4, 0.7, 0.8); for (const s of [1, 3]) c.at(onWall(o, s, 0, h.h + h.rise * 0.38), () => windowAt(c, 0.5, 0.55, {}));
    const S = h.roof === 'thatch' ? thatch(c, o) : shingles(c, o, h.roof === 'slate' ? PAL.slate : PAL.tile);
    // an eyebrow of a dormer on the bigger thatches would hide the sag, so the chimney does the talking
    const [cx, cz] = h.stack, p = new THREE.Vector3(); S.at(cx / S.L + 0.5, cz / (h.d / 2) / S.reach, p); const base = p.y - 0.6, sh = 1.5;
    c.at([cx, base, cz, 0, 0.1, (c.R() - 0.5) * 0.12], () => { chimneyStack(c, sh); if (!h.loose) { c.at([0, sh, 0], () => { c.box(0.98, 0.16, 0.9, { c: PAL.stone }, { b: 0.05 }); c.at([0.02, 0.14, 0, 0.05, 0, 0.1], () => c.lathe([[0.2, 0], [0.24, 0.1], [0.17, 0.5], [0.22, 0.56], [0.22, 0.62], [0.13, 0.62], [0.12, 0.3]], { c: '#c56f4a', hi: '#8a4a38' }, { seg: 9 })); }); } });
    const top = new THREE.Vector3(cx, base + sh + (h.loose ? 0 : 0.8), cz), v = top.clone(); W(v); v.applyMatrix4(c.base); out.smoke.push({ x: v.x, y: v.y, z: v.z, id: h.loose ? h.id : null }); if (h.loose) out.perch.push({ x: v.x, y: v.y, z: v.z, id: h.id, ry: h.ry });
    if (i % 3 === 0) c.at(onWall(o, 0, h.w * 0.36, 0), () => ivy(c, 60, 1.5, 2.6, i)); if (i % 3 === 1) c.at(onWall(o, 1, 1.2, 0), () => ivy(c, 50, 1.3, 3, i));
    barrel(c, h.w / 2 - 0.6, -0.1, h.d / 2 + 0.5); if (i % 2) { c.at([-h.w / 2 + 1.3, 0, h.d / 2 + 0.45], () => { c.at([0, 0.42, 0], () => c.box(1.2, 0.1, 0.4, PAL.timberHi, { b: 0.03 })); for (const s of [-1, 1]) c.at([s * 0.45, 0, 0], () => c.box(0.12, 0.42, 0.34, PAL.timber, { b: 0.03 })); }); }
    else if (c.lean) c.at([-h.w / 2 - 0.35, 0, -0.33], () => c.box(0.84, 0.72, 0.84, { c: '#9a7049', j: 0.2 }, { b: 0.08, j: 0.08 })); else for (let k = 0; k < 9; k++) c.at([-h.w / 2 - 0.35, 0.14 + Math.floor(k / 3) * 0.24, -0.6 + (k % 3) * 0.27 + (Math.floor(k / 3) % 2) * 0.1, 0, 0, Math.PI / 2], () => c.lathe([[0, -0.42], [0.13, -0.42], [0.13, -0.42], [0.13, 0.42], [0.13, 0.42], [0, 0.42]], { c: '#9a7049', j: 0.2 }, { seg: 6 }));
    for (let k = 0; k < 5; k++) tuft(c, (c.R() - 0.5) * h.w, (c.R() < 0.5 ? -1 : 1) * (h.d / 2 + 0.35), 0.4, ['#e9d05a', '#e9e4ee', '#d9678a'], 7);
  });
}
function chapel(c, out) {
  const { x, z, ry } = CHAPEL, y = ground(x, z) - 0.25, o = { w: 7.2, d: 4.6, h: 3.4, rise: 3.0, over: 0.35, eave: 0.45, sag: 0.3, seed: 31, T: 0.2 }, W = crook(41, 0.012, 0.12), st = '#cfc3aa', R = c.R;
  c.object(x, y, z, ry, 1, W, () => {
    c.at([0, 0, 0, 0, Math.PI / 2], () => {
      c.at([0, -1, 0], () => c.box(7.4, 1.4, 4.8, PAL.stoneLo)); stoneBand(c, 7.2, 4.6, -0.1, 0.6); walls(c, 7.2, 4.6, 3.4, { c: st, lo: '#a3937c', k: 0.12 }); gable(c, 7.2, 4.6, 3.4, 3.0, { c: st, k: 0.12 });
      shingles(c, o, ['#5a6f80', '#677d8b', '#4e6273', '#74868a']);
      for (const s of [0, 2]) for (const u of [-2.2, 0, 2.2]) { c.at(onWall(o, s, u, 1.9), () => lancet(c, 0.55, 1.3)); c.at(onWall(o, s, u + 1.1, 0), () => { c.box(0.42, 2.5, 0.6, { c: PAL.stone, j: 0.1 }, { b: 0.08, j: 0.05, taper: 0.8 }); }); }
      c.at(onWall(o, 3, 0, 0.15), () => doorAt(c, '#8a3b2c', 1.2, 1.7)); c.at(onWall(o, 3, 0, 4.35), () => { c.at([0, 0, 0, Math.PI / 2], () => c.lathe([[0, 0], [0.5, 0], [0.5, 0], [0.5, 0.06], [0, 0.07]], { c: '#c58b3a', glow: 0.9, j: 0 }, { seg: 14 })); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; c.at([Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.04, 0, 0, a], () => c.box(0.2, 0.36, 0.2, { c: PAL.stone, j: 0.12 }, { b: 0.05, cy: true })); } });
    });
    // tower, open belfry, crooked spire
    c.at([0, 0, -5.2], () => {
      const tw = { w: 3.5, d: 3.5 }; c.at([0, -1.2, 0], () => c.box(3.8, 1.5, 3.8, PAL.stoneLo)); walls(c, 3.5, 3.5, 7.4, { c: st, lo: '#a3937c', k: 0.14 });
      for (let k = 4; k < 11; k++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.at([sx * 1.66, 0.1 + k * 0.67, sz * 1.66, 0, k % 2 ? 0 : Math.PI / 2], () => c.box(0.66, 0.56, 0.42, { c: PAL.stone, j: 0.12 }, { b: 0.07, j: 0.05 }));
      for (const yy of [4.6, 7.35]) c.at([0, yy, 0], () => c.box(3.86, 0.26, 3.86, { c: '#ddd0b4' }, { b: 0.08 }));
      c.at(onWall(tw, 0, 0, 6.15), () => { c.at([0, 0, 0, Math.PI / 2], () => { c.lathe([[0, 0], [1.02, 0], [1.02, 0], [1.02, 0.12], [0.86, 0.16], [0.86, 0.16]], '#8a6a3a', { seg: 22 }); c.lathe([[0.88, 0.1], [0.88, 0.12], [0, 0.13]], { c: '#f6ecd2', glow: 0.45, j: 0 }, { seg: 22 }); }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; c.at([Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.16, 0, 0, -a], () => c.box(0.07, 0.16, 0.03, '#4a3528', { b: 0.01, cy: true })); } c.at([0, 0, 0.18, 0, 0, -0.5], () => c.box(0.09, 0.62, 0.04, '#4a3528', { b: 0.02 })); c.at([0, 0, 0.2, 0, 0, 1.9], () => c.box(0.11, 0.42, 0.04, '#4a3528', { b: 0.02 })); });
      for (const s of [1, 3, 2]) c.at(onWall(tw, s, 0, 5.8), () => lancet(c, 0.5, 1.2));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.at([sx * 1.45, 7.55, sz * 1.45], () => c.box(0.62, 2.5, 0.62, { c: st, j: 0.08 }, { b: 0.09, j: 0.05 }));
      for (let s = 0; s < 4; s++) c.at([0, 0, 0, 0, s * Math.PI / 2], () => { for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI; c.at([Math.cos(a) * 1.12, 9.35 + Math.sin(a) * 0.72, 1.45, 0, 0, a - Math.PI / 2], () => c.box(0.56, 0.4, 0.5, { c: PAL.stone, j: 0.12 }, { b: 0.06, cy: true })); } });
      c.at([0, 10.05, 0], () => c.box(3.7, 0.34, 3.7, '#ddd0b4', { b: 0.09 })); c.at([0, 9.75, 0], () => c.box(3.0, 0.2, 0.3, PAL.timber));
      const rows = c.sg(13, 7); for (let r = 0; r < rows; r++) { const t = r / rows, yy = 10.35 + t * 5.0, w = 2.12 * Math.pow(1 - t, 0.92) + 0.06, n = Math.max(5, Math.round(16 * (1 - t * 0.6))), lx = Math.sin(t * 2.2) * 0.34, nxt = 2.12 * Math.pow(1 - (r + 1) / rows, 0.92) + 0.06;
        c.at([lx, yy, t * 0.12, 0, r * 0.2], () => c.surf(n * 2, 2, (u, v, q) => { const a = u * TAU, sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 6 - 4 * t) + Math.pow(Math.abs(Math.sin(a)), 6 - 4 * t), 1 / (6 - 4 * t)), sc = Math.round(u * n * 2) % 2; const rr = (v === 0 ? w * 1.0 : v < 0.7 ? w * 1.03 : nxt * 0.97) * lerp(sq, 1, smooth(0, 0.5, t)); q[0] = Math.cos(a) * rr * 0.95; q[2] = Math.sin(a) * rr * 0.95; q[1] = v === 0 ? -0.06 - sc * 0.13 : v < 0.7 ? 0.02 - sc * 0.05 : 5.0 / rows + 0.04; }, { c: mix(PAL.slate[r % 5], r % 4 === 3 ? '#a86b52' : '#5a6f80', 0.4), j: 0.1 }, { wrapU: true })); }
      const v = new THREE.Vector3(Math.sin(2.2) * 0.34, 15.3, 0.12); W(v.add(new THREE.Vector3(0, 0, -5.2))); v.applyMatrix4(c.base); out.cock = v;
      const b = new THREE.Vector3(0, 9.72, -5.2); W(b); b.applyMatrix4(c.base); out.bell = b;
    });
    for (let k = 0; k < 8; k++) { const sx = k % 2 ? 1 : -1; c.at([sx * (3.3 + R() * 0.5), -0.2, -1.5 + Math.floor(k / 2) * 1.35, (R() - 0.5) * 0.3, (R() - 0.5) * 0.5, (R() - 0.5) * 0.35], () => { c.box(0.5, 0.72, 0.16, { c: '#a9a597', j: 0.12 }, { b: 0.07, j: 0.05 }); }); tuft(c, sx * 3.4, -1.3 + Math.floor(k / 2) * 1.35, 0.5, ['#f2efe6', '#e6c94f'], 6, -0.1); }
  });
}
function lancet(c, w, h) { c.box(w + 0.24, h + 0.2, 0.16, PAL.stone, { b: 0.05, cy: true }); c.at([0, h / 2 + 0.05, 0, 0, 0, Math.PI / 4], () => c.box(w * 0.86, w * 0.86, 0.16, PAL.stone, { b: 0.05, cy: true })); c.at([0, 0, 0.07], () => { c.box(w, h, 0.06, { c: '#4b5a68', glow: 1, j: 0 }, { b: 0.01, cy: true }); c.at([0, h / 2, 0, 0, 0, Math.PI / 4], () => c.box(w * 0.7, w * 0.7, 0.06, { c: '#4b5a68', glow: 1, j: 0 }, { b: 0.01, cy: true })); if (c.detail > 0.7) for (const yy of [-h * 0.25, h * 0.1, h * 0.42]) c.at([0, yy, 0.04], () => c.box(w, 0.04, 0.04, '#6c6458', { b: 0.01, cy: true })); }); }
function mill(c, out) {
  const y = ground(MILL.x, MILL.z) - 0.3, W = crook(61, 0.02, 0.12); c.object(MILL.x, y, MILL.z, MILL.ry, 1, W, () => {
    const body = (px, py, pz) => { const a = Math.atan2(pz, px), k = noise(a * 1.6, py * 0.7, 3); return k > 0.42 && py > 1.8 ? '#c9a887' : mix('#c8b797', '#f7efdd', smooth(0, 5, py)); };
    c.lathe([[2.3, -1], [2.3, 0.4], [2.18, 1.4], [2.0, 2.6], [1.86, 3.8], [1.72, 5], [1.6, 6.2], [1.52, 7.1]], { f: body, k: 0.09 }, { seg: 22, wob: 0.03 });
    for (let k = 0; k < c.sg(16); k++) { const a = k / c.sg(16) * TAU; for (const yy of [0, 0.44]) c.at([Math.cos(a + yy) * 2.24, yy - 0.1, Math.sin(a + yy) * 2.24, 0, -a - yy], () => c.box(0.34, 0.42, 0.84, { c: mix(PAL.stone, PAL.stoneLo, c.R() * 0.5), j: 0.12 }, { b: 0.08, j: 0.06 })); }
    c.lathe([[1.9, 2.85], [2.75, 2.95], [2.8, 3.0], [2.8, 3.08], [1.9, 3.1]], { c: PAL.timberHi }, { seg: 22 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; c.at([Math.cos(a) * 2.66, 3.05, Math.sin(a) * 2.66], () => c.box(0.1, 0.72, 0.1, PAL.timber, { b: 0.02 })); c.tube([[Math.cos(a) * 1.95, 2.0, Math.sin(a) * 1.95], [Math.cos(a) * 2.6, 2.95, Math.sin(a) * 2.6]], 0.06, PAL.timber, { seg: 4, cap: false }); } c.lathe([[2.6, 3.72], [2.72, 3.72], [2.72, 3.8], [2.6, 3.8], [2.6, 3.72]], PAL.timberHi, { seg: 22 });
    for (const [a, yy] of [[1.3, 1.9], [2.9, 4.4], [0.6, 5.2], [4.0, 2.0], [1.7, 5.6]]) { const r = lerp(2.2, 1.52, yy / 7.1) + 0.02; c.at([Math.cos(a) * r, yy, Math.sin(a) * r, 0, Math.PI / 2 - a], () => windowAt(c, 0.5, 0.62, { flowers: yy < 3 })); }
    c.at([Math.cos(2.0) * 2.3, 0.35, Math.sin(2.0) * 2.3, 0, Math.PI / 2 - 2.0], () => doorAt(c, '#3f6f8c', 0.95, 1.6));
    // the cap, an upturned boat of shingles
    const rows = 7; for (let r = 0; r < rows; r++) { const t = r / rows, f = a => Math.sqrt(1 - a * a * 0.98); c.at([0, 7.05 + Math.sin(t * 1.45) * 1.9, 0], () => c.surf(c.sg(24, 12), 2, (u, v, q) => { const a = u * TAU, tt = v < 0.7 ? t : t + 1 / rows, sc = Math.round(u * 24) % 2, rr = 1.86 * f(Math.min(1, tt)) * (v === 0 ? 1.05 : 1); q[0] = Math.cos(a) * rr; q[2] = Math.sin(a) * rr * 1.16; q[1] = v === 0 ? -0.1 - sc * 0.08 : v < 0.7 ? 0 : (Math.sin((t + 1 / rows) * 1.45) - Math.sin(t * 1.45)) * 1.9 + 0.03; }, { c: mix('#a9583c', '#7c4634', (r % 3) * 0.35), j: 0.08 }, { wrapU: true })); }
    c.at([0, 9.0, 0], () => { c.ball(0.2, 0.2, 0.2, '#e3b74f', { seg: 8, rings: 6 }); }); c.tube([[0, 7.9, 1.9], [0, 7.2, 3.0], [0, 5.8, 4.0], [0, 3.4, 4.6]], 0.09, PAL.timber); // tail pole
    c.tube([[0, 7.75, -1.2], [0, 7.8, -2.3]], 0.2, PAL.timber);
    const v = new THREE.Vector3(0, 7.82, -2.35); W(v); v.applyMatrix4(c.base); out.sails = { p: v, ry: MILL.ry };
    for (let k = 0; k < 4; k++) c.at([2.7 + (k % 2) * 0.55, 0.1 + (k > 2 ? 0.5 : 0), 1.2 + Math.floor(k / 2) * 0.5 * (k > 2 ? 0.4 : 1), 0.1, k, 0.1], () => c.ball(0.34, 0.42, 0.28, { c: '#e9dcc0', lo: '#b9a57e' }, { seg: 8, rings: 6, y: 0.3 }));
  });
}
function greatTree(c, out) {
  const y = ground(TREE.x, TREE.z), R = c.R, blobs = [[0, 7.6, 0, 2.7], [-2.3, 6.4, 0.7, 2.1], [2.4, 6.6, 0.3, 2.15], [0.6, 6.4, 2.2, 2.0], [-0.4, 6.7, -2.2, 2.1], [1.5, 8.7, -0.9, 1.7], [-1.6, 8.4, -0.4, 1.7], [3.7, 5.5, 1.1, 1.25], [-3.5, 5.3, -0.7, 1.25]];
  c.object(TREE.x, y, TREE.z, 0.4, 1, null, () => {
    const bark = { c: '#7a5a42', hi: '#94724f', k: 0.14 }; c.surf(c.sg(14, 8), 8, (u, v, o) => { const a = u * TAU, r = 0.62 + 0.75 * Math.pow(1 - v, 5) * (1 + 0.5 * Math.sin(a * 5 + 1)) + 0.05 * Math.sin(a * 7) + v * 0.05; o[0] = Math.cos(a) * r + Math.sin(v * 2.4) * 0.35; o[1] = v * 4.4 - 0.4; o[2] = Math.sin(a) * r - Math.sin(v * 3) * 0.2; }, bark, { wrapU: true });
    const br = [[[0.2, 3.6, 0], [1.1, 4.8, 0.2], [2.4, 6.2, 0.4]], [[0.2, 3.4, 0], [-1.0, 4.5, 0.2], [-2.3, 5.9, 0.6]], [[0.2, 3.8, 0], [0.4, 5.2, 0.8], [0.6, 6.4, 1.9]], [[0.2, 3.8, 0], [0, 5.4, -0.9], [-0.4, 6.6, -2]], [[0.3, 3.0, 0.1], [1.9, 3.7, 1.0], [3.4, 4.6, 1.3], [4.4, 5.0, 1.4]]]; for (const b of br) c.tube(b, [0.42, 0.14], bark, { seg: 7 });
    const sway = (px, py) => clamp((py - 3) / 6) * 0.5; for (const [bx, by, bz, r] of blobs) {
      const bump = wool(bx + by, 26, 0.16, 0.5); c.at([bx, by, bz], () => c.ball(r * 0.9, r * 0.78, r * 0.9, { lo: '#3f6238', hi: '#7f9f45', k: 0.12, sway: () => sway(0, by) }, { seg: 14, rings: 10, bump }));
      const n = c.sg(c.low ? 170 : 150); c.oneSided = c.lean; for (let k = 0; k < n; k++) { const yy = 1 - 1.75 * (k + 0.5) / n, rr = Math.sqrt(1 - yy * yy), a = k * 2.39996 + bx, dx = Math.cos(a) * rr, dz = Math.sin(a) * rr, q = 0.92 + R() * 0.16; const t = clamp(yy * 0.5 + 0.5 + (R() - 0.5) * 0.4); c.leaf(bx + dx * r * q, by + yy * r * 0.86 * q, bz + dz * r * q, dx + (R() - 0.5) * 0.9, yy + 0.25, dz + (R() - 0.5) * 0.9, 0.62 + R() * 0.25, 0.4, { c: R() < 0.05 ? '#e9b04c' : mix('#4c7440', '#b5c456', t), j: 0.1, sway: () => sway(0, by) + 0.12 }, R() * 6); } c.oneSided = false;
    }
  }); out.swing = new THREE.Vector3(3.55, 4.75, 1.33).applyMatrix4(new THREE.Matrix4().makeRotationY(0.4)).add(new THREE.Vector3(TREE.x, y, TREE.z));
}
function stoneWall(c, W, h = 0.85) {
  const R = c.R; let len = 0; for (let i = 0; i < W.length - 1; i++) len += Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1]);
  const P = t => { let d = t * len; for (let i = 0; i < W.length - 1; i++) { const l = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1]); if (d <= l || i === W.length - 2) { const k = d / l; return [lerp(W[i][0], W[i + 1][0], k), lerp(W[i][1], W[i + 1][1], k), Math.atan2(-(W[i + 1][1] - W[i][1]), W[i + 1][0] - W[i][0])]; } d -= l; } };
  const low = c.low, courses = low ? 1 : 2, sw = low ? 1.5 : 0.95, ch = h * 0.72 / courses;
  for (let k = 0; k < courses; k++) { const n = Math.round(len / sw); for (let i = 0; i < n; i++) { const t = (i + 0.5 + (k % 2) * 0.4) / n; if (t > 1) continue; const [x, z, a] = P(t); c.at([x, ground(x, z) - 0.12 + k * ch, z, (R() - 0.5) * 0.1, a + (R() - 0.5) * 0.12, (R() - 0.5) * 0.08], () => c.box(len / n * (0.9 + R() * 0.16), ch * (1 + R() * 0.2), 0.58 - k * 0.08, { c: mix(PAL.stone, R() < 0.2 ? PAL.moss : PAL.stoneLo, R() * 0.7), j: 0.12 }, { b: 0.09, j: 0.1 })); } }
  const n = Math.round(len / (low ? 0.95 : 0.52)); for (let i = 0; i < n; i++) { const [x, z, a] = P((i + 0.5) / n); if (R() < 0.05) continue; c.at([x, ground(x, z) + h * 0.55, z, (R() - 0.5) * 0.2, a, (R() - 0.5) * 0.45], () => c.box(len / n * 0.82, h * (0.36 + R() * 0.16), 0.46, { c: mix('#c6baa2', PAL.stoneLo, R() * 0.55), j: 0.12 }, { b: 0.08, j: 0.1, taper: 0.8 })); }
}
function fence(c, F) { const R = c.R; for (let i = 0; i < F.length - 1; i++) { const [x0, z0] = F[i], [x1, z1] = F[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.3)); for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), z = lerp(z0, z1, k / n); if (k === n && i < F.length - 2) continue; c.at([x, ground(x, z) - 0.2, z, (R() - 0.5) * 0.25, R(), (R() - 0.5) * 0.25], () => c.box(0.17, 1.2, 0.17, { c: '#9b7a56', hi: '#c2a07a', j: 0.15 }, { b: 0.04 })); } for (const h of [0.42, 0.8]) c.tube([[x0, ground(x0, z0) + h, z0], [(x0 + x1) / 2, ground((x0 + x1) / 2, (z0 + z1) / 2) + h - 0.07 + R() * 0.1, (z0 + z1) / 2], [x1, ground(x1, z1) + h + (R() - 0.5) * 0.2, z1]], 0.055, { c: '#a88660' }, { seg: 5 }); } }
function lamp(c, x, z, out) { const R = c.R, y = ground(x, z); c.object(x, y, z, R() * 6, 1, null, () => { const lean = (R() - 0.5) * 0.3; c.tube([[0, -0.3, 0], [lean * 0.3, 1.4, 0], [lean, 2.7, 0], [lean + 0.25, 3.0, 0], [lean + 0.55, 2.95, 0]], [0.09, 0.055], PAL.timber, { seg: 5 }); c.at([lean + 0.55, 2.5, 0], () => { c.lathe([[0.1, 0], [0.17, 0.05], [0.19, 0.3], [0.19, 0.3]], { c: '#a99263', glow: 1.6, j: 0 }, { seg: 6 }); c.lathe([[0.26, 0.28], [0.2, 0.36], [0.06, 0.46], [0, 0.48]], '#3f3a38', { seg: 6 }); }); const v = new THREE.Vector3(lean + 0.55, 2.66, 0).applyMatrix4(c.base); out.lamps.push(v); }); }
function stall(c) { const { x, z, ry } = STALL, y = ground(x, z); c.object(x, y, z, ry, 1, crook(77, 0.03, 0.06), () => {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.at([sx * 1.4, -0.2, sz * 0.7], () => c.box(0.13, sz > 0 ? 2.2 : 2.7, 0.13, PAL.timber, { b: 0.03 }));
  c.surf(20, 6, (u, v, o) => { o[0] = (u - 0.5) * 3.5; o[2] = lerp(-1.0, 1.25, v); o[1] = 2.55 - v * 0.6 - Math.sin(v * Math.PI) * 0.12 + (v === 1 ? (Math.round(u * 20) % 2 ? -0.16 : -0.02) : 0) + (1 - (2 * u - 1) ** 2) * -0.1; }, { f: px => Math.floor((px + 1.75) / 0.35 + 0.001) % 2 ? '#d6513f' : '#f7ecd6' }, { cells: true }); c.surf(10, 5, (u, v, o) => { o[0] = (u - 0.5) * 3.5; o[2] = lerp(-1.0, 1.25, v); o[1] = 2.53 - v * 0.6 - Math.sin(v * Math.PI) * 0.12 + (1 - (2 * u - 1) ** 2) * -0.1; }, '#a8493c', { flip: true });
  c.at([0, 0.75, 0.1], () => c.box(2.8, 0.12, 1.3, PAL.timberHi, { b: 0.04 })); c.at([0, 0, 0.1], () => c.box(2.6, 0.75, 1.0, { c: '#a57a50' }));
  const veg = ['#dd6a33', '#7fa045', '#c6413a', '#e6b33c', '#9c5a86']; for (let k = 0; k < 5; k++) c.at([-1.12 + k * 0.56, 0.86, 0.15, 0.22], () => { c.box(0.5, 0.16, 0.9, '#c49a68', { b: 0.03 }); for (let q = 0; q < (c.low ? 2 : c.sg(8, 4)); q++) c.at([(c.R() - 0.5) * 0.32, 0.2, (c.R() - 0.5) * 0.7], () => c.ball(c.low ? 0.17 : 0.11, 0.1, c.low ? 0.17 : 0.11, { c: veg[k], j: 0.15 }, { seg: 6, rings: 4 })); });
}); }
function well(c) { const y = ground(WELL.x, WELL.z); c.object(WELL.x, y, WELL.z, 0.5, 1, null, () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = (i + k * 0.5) / 9 * TAU; c.at([Math.cos(a) * 0.72, k * 0.38 - 0.1, Math.sin(a) * 0.72, 0, -a], () => c.box(0.32, 0.4, 0.54, { c: mix(PAL.stone, PAL.stoneLo, c.R() * 0.5), j: 0.1 }, { b: 0.07, j: 0.05 })); } c.lathe([[0.7, 0.3], [0, 0.32]], '#27404a', { seg: 9 }); for (const s of [-1, 1]) c.at([s * 0.78, 0, 0, 0, 0, s * 0.04], () => c.box(0.13, 2.1, 0.13, PAL.timber, { b: 0.03 })); c.tube([[-0.8, 1.6, 0], [0.8, 1.6, 0]], 0.09, PAL.timberHi, { seg: 6 }); shingles(c, { w: 1.7, d: 1.2, h: 1.95, rise: 0.75, over: 0.15, eave: 0.25, sag: 0.08, seed: 5, T: 0.1, plain: true }, PAL.tile, { rowH: 0.3, tw: 0.34 }); }); }
function hay(c, x, z, r) { const y = ground(x, z), sd = x * 3; c.object(x, y, z, 0, r, null, () => {
  const prof = [[1.0, -0.2], [1.12, 0.16], [1.02, 0.42], [1.1, 0.5], [1.0, 0.86], [1.05, 0.94], [0.84, 1.28], [0.88, 1.36], [0.56, 1.66], [0.58, 1.72], [0.22, 1.98], [0.1, 2.02], [0, 2.04]];
  c.lathe(prof, { f: (px, py, pz) => mix('#b07f36', '#f2d283', clamp(0.5 + noise(Math.atan2(pz, px) * 8 + sd, py * 2.4, 2) * 0.7 + ((py * 2.2) % 1 - 0.5) * 0.25)) }, { seg: 22, wob: 0.2 });
  for (let k = 0; k < c.sg(110); k++) { const a = c.R() * TAU, h = 0.1 + Math.pow(c.R(), 1.3) * 1.8, q = 1.1 - Math.pow(h / 2.05, 1.8) * 1.0 + 0.02; c.leaf(Math.cos(a) * q, h, Math.sin(a) * q, Math.cos(a), 0.2 + h * 0.4, Math.sin(a), 0.4 + c.R() * 0.25, 0.06, { c: c.R() < 0.5 ? '#f6dc97' : '#c4913f', j: 0.15 }, (c.R() - 0.5) * 1.6); }
  c.tube([[1.15, 0, 0.75], [0.72, 2.3, 0.5]], 0.035, PAL.timber, { seg: 4 }); for (const d of [-0.1, 0, 0.1]) c.tube([[0.72 + d, 2.28, 0.5], [0.66 + d * 1.2, 2.62, 0.46]], 0.018, '#6c6a68', { seg: 4 }); }); }
function patch(c, [x, z, ry, w, d], i) { const R = c.R, nk = c.low ? 3 : c.lean ? 4 : 5; if (c.lean) for (let r = 0; r < 4; r++) { const lz = (r - 1.5) * d / 4, X = x + lz * Math.sin(ry), Z = z + lz * Math.cos(ry); c.at([X, ground(X, Z) - 0.06, Z, 0, ry], () => c.ball(w / 2, 0.16, d / 10, { c: '#7b5638' }, { seg: 14, rings: 4 })); }
  for (let r = 0; r < 4; r++) for (let k = 0; k < nk; k++) { const lx = (k - (nk - 1) / 2) * w / nk, lz = (r - 1.5) * d / 4, X = x + lx * Math.cos(ry) + lz * Math.sin(ry), Z = z - lx * Math.sin(ry) + lz * Math.cos(ry), y = ground(X, Z); if (!c.lean) c.at([X, y - 0.05, Z, 0, ry], () => c.ball(w / 11, 0.13, d / 11, { c: '#7b5638', j: 0.12 }, { seg: 5, rings: 3 })); if (R() < 0.12) continue; if ((r + i) % 3 === 0) { c.at([X, y + 0.14, Z], () => c.ball(0.17, 0.14, 0.17, '#a9c178', { seg: 7, rings: 5 })); for (let q = 0; q < 5; q++) { const a = q * 1.3 + k; c.leaf(X + Math.cos(a) * 0.16, y + 0.13, Z + Math.sin(a) * 0.16, Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6, 0.3, 0.27, '#6f9a56', 0); } } else if ((r + i) % 3 === 1) { c.at([X, y + 0.12, Z], () => c.ball(0.2, 0.15, 0.2, { c: '#e0762e', j: 0.12 }, { seg: 9, rings: 5, bump: (a, b, e) => 1 + 0.07 * Math.cos(Math.atan2(e, a) * 6) })); c.leaf(X + 0.2, y + 0.1, Z, 0.5, 1, 0, 0.34, 0.3, '#5f8a3c'); } else for (let q = 0; q < 4; q++) c.leaf(X, y + 0.2, Z, Math.cos(q * 1.6), 0.4, Math.sin(q * 1.6), 0.45, 0.14, { c: '#7fae46', sway: 0.2 }, 0); }
  const a = [x + 0.2, z]; c.object(a[0], ground(a[0], a[1]), a[1], ry + 0.4, 1, null, () => { if (i) return; c.at([0, -0.2, 0], () => c.box(0.1, 2.0, 0.1, PAL.timber)); c.tube([[-0.7, 1.32, 0], [0.7, 1.4, 0]], 0.05, PAL.timber, { seg: 4 }); c.lathe([[0.36, 0.7], [0.3, 1.0], [0.24, 1.45], [0.1, 1.55]], { c: '#7c6a94' }, { seg: 9, wob: 0.1 }); for (const s of [-1, 1]) c.tube([[s * 0.1, 1.42, 0], [s * 0.6, 1.37, 0]], [0.16, 0.13], '#7c6a94', { seg: 6 }); c.at([0, 1.78, 0], () => { c.ball(0.23, 0.25, 0.23, '#e9cd8c', { seg: 9, rings: 6 }); c.lathe([[0.46, 0.1], [0.44, 0.13], [0.2, 0.17], [0.16, 0.42], [0, 0.45]], '#b98a48', { seg: 10, wob: 0.1 }); }); }); }
function skeps(c) { for (const [x, z] of [[-12.0, -3.4], [-11.6, -4.6]]) c.object(x, ground(x, z), z, 0.3, 1, null, () => { c.at([0, 0, 0], () => c.box(0.8, 0.34, 0.7, PAL.timberHi, { b: 0.04 })); const p = []; for (let k = 0; k <= 12; k++) p.push([0.36 * Math.sqrt(1 - (k / 12.5) ** 2.4) * (k % 2 ? 1 : 0.93), 0.34 + k * 0.055]); p.push([0, 1.03]); c.lathe(p, { c: '#e0b25c' }, { seg: 10 }); c.at([0, 0.44, 0.34], () => c.ball(0.08, 0.06, 0.05, '#4a3320', { seg: 6, rings: 4 })); }); }
function pondBank(c) { const { x, z, r } = POND, y = ground(x, z), R = c.R; c.object(x, 0, z, 0, 1, null, () => {
  // a dew pond: a low bank of turf and stones that holds the water up where we can see it slop
  c.surf(c.sg(30, 16), 5, (u, v, o) => { const a = u * TAU, q = [r - 0.28, r - 0.02, r + 0.3, r + 0.75, r + 1.25][Math.min(4, Math.round(v * 5))] ?? r + 1.3, hh = [-0.1, 0.52, 0.6, 0.3, -0.25][Math.min(4, Math.round(v * 5))] ?? -0.4, X = Math.cos(a) * q, Z = Math.sin(a) * q; o[0] = X; o[2] = Z; o[1] = (Math.round(v * 5) < 2 ? y : ground(x + X, z + Z) * 0.75 + y * 0.25) + hh + noise(a * 2, v * 3, 1) * 0.06; }, { f: (px, py, pz) => { const q = Math.hypot(px, pz); return q < r ? '#7d6a4d' : mix('#96a552', '#7f9a48', noise(px, py, pz) * 0.5 + 0.5); }, k: 0.12 }, { wrapU: true, flip: true });
  c.lathe([[r - 0.2, 0.02 + y], [r * 0.6, 0.1 + y], [r * 0.3, 0.08 + y], [0, 0.07 + y]], { c: '#75684c', k: 0.2 }, { seg: 22 });
  const n = c.sg(26, 14); for (let k = 0; k < n; k++) { const a = (k + R() * 0.4) / n * TAU, X = Math.cos(a) * (r + 0.05), Z = Math.sin(a) * (r + 0.05); if (k % 9 === 4) continue; c.at([X, y * 0.8 + ground(x + X, z + Z) * 0.2 + 0.3, Z, (R() - 0.5) * 0.3, -a, (R() - 0.5) * 0.3], () => c.box(0.42 + R() * 0.2, 0.34 + R() * 0.14, r * TAU / n * 0.92, { c: mix('#c2b69f', PAL.stoneLo, R() * 0.6), j: 0.12 }, { b: 0.1, j: 0.1 })); }
  for (let k = 0; k < c.sg(46); k++) { const a = 2.3 + R() * 1.3, q = r - 0.1 + R() * 0.8, X = Math.cos(a) * q, Z = Math.sin(a) * q, h = 0.8 + R() * 0.7; c.leaf(X, y + 0.35 + h / 2, Z, R() - 0.5, 0.12, R() - 0.5, h, 0.09, { c: R.pick(['#7f9c48', '#94ab54', '#6b8b41']), sway: (a1, py) => clamp(py - y - 0.4) * 0.35 }, 0); if (k % 6 === 0) c.at([X, y + 0.4 + h, Z], () => c.ball(0.05, 0.17, 0.05, { c: '#6b4630', sway: 0.35 }, { seg: 5, rings: 4 })); }
}); }

export function buildStatic(c) {
  const out = { smoke: [], perch: [], lamps: [], cock: null, bell: null, sails: null, swing: null }, R = c.R;
  HOUSES.forEach((h, i) => house(c, h, i, out)); chapel(c, out); mill(c, out); greatTree(c, out); stall(c); well(c); pondBank(c); skeps(c);
  for (const [x, z, r] of HAY) hay(c, x, z, r); VEG.forEach((v, i) => patch(c, v, i)); for (const W of WALLS) stoneWall(c, W); for (const F of FENCES) fence(c, F); for (const [x, z] of LAMPS) lamp(c, x, z, out);
  for (const L of LINES) for (const [x, z] of L) c.at([x, ground(x, z) - 0.3, z, 0, 0, (R() - 0.5) * 0.12], () => { c.tube([[0, 0, 0], [0, 2.9, 0]], [0.08, 0.06], PAL.timber, { seg: 5 }); c.at([0, 2.75, 0], () => c.box(0.6, 0.09, 0.09, PAL.timberHi, { cy: true, b: 0.02 })); });
  // bushes, molehills, flowers where nobody walks
  for (const [x, z, r] of [[-12.2, -7, 0.9], [12.3, 2.2, 0.8], [-1.9, -13.8, 0.8], [6.6, -1.9, 0.6], [-8.6, 9.6, 0.7], [12.0, 8.6, 0.8], [2.2, 16.6, 0.65], [-6.4, -13.6, 0.8], [6.2, -20, 0.9], [-4.0, 11.4, 0.55]]) { const y = ground(x, z) + r * 0.45; c.at([x, y, z], () => c.ball(r, r * 0.8, r, { lo: '#46683a', hi: '#85a349', k: 0.14 }, { seg: 10, rings: 7, bump: wool(x, 18, 0.2, 0.6) })); const fl = R.pick(['#f0e7ea', '#e27f93', '#f0c04a']); for (let k = 0; k < c.sg(46); k++) { const a = R() * TAU, yy = R() * 1.1 - 0.2, q = Math.sqrt(Math.max(0, 1 - yy * yy)); c.leaf(x + Math.cos(a) * q * r, y + yy * r * 0.85, z + Math.sin(a) * q * r, Math.cos(a) * q, yy + 0.3, Math.sin(a) * q, 0.3, 0.22, { c: k % 5 ? R.pick(PAL.leaf) : fl, sway: 0.12, j: 0.12 }, R() * 6); } }
  for (let k = 0; k < c.sg(46); k++) { const a = R() * TAU, q = Math.sqrt(R()), x = Math.cos(a) * 13.4 * q, z = Math.sin(a) * 24 * q; tuft(c, x, z, 0.35, ['#f3efe4', '#f1cf55', '#e3849c', '#b7a4d8'], 5, ground(x, z) - 0.08); }
  return out;
}
