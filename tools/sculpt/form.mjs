// The dragon as one signed distance field, in the pose it is bound in: neck and tail out straight, legs half tucked.
import { backHeight, backR } from '../../src/shared/back.js';
import { NECK, HEAD, TAIL, LEGS, EYE, EYE_R, FRILL, JAW } from '../../src/dragon/rig.js';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t; return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v), l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1; }
export const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
const ell = (x, y, z, cx, cy, cz, a, b, c) => { const px = x - cx, py = y - cy, pz = z - cz, k0 = Math.hypot(px / a, py / b, pz / c), k1 = Math.hypot(px / (a * a), py / (b * b), pz / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
// capsule with two radii; also reports where along it we are
export let along = 0;
const cone = (x, y, z, A, B, ra, rb) => { const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2]; const t = clamp((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az), 0, 1); along = t; return Math.hypot(px - ax * t, py - ay * t, pz - az * t) - mix(ra, rb, t); };
const tube = (x, y, z, pts, k) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = smin(d, cone(x, y, z, pts[i], pts[i + 1], pts[i][3], pts[i + 1][3]), k); return d; };

const neckPts = NECK.map(n => [0, n[0], n[1], n[2]]).concat([[0, HEAD[0], HEAD[1], 5.4]]), tailPts = TAIL.map(n => [0, n[0], n[1], n[2]]);
const interp = (pts, z) => { const up = pts[1][2] < pts[0][2]; let i = 0; while (i < pts.length - 2 && (up ? z < pts[i + 1][2] : z > pts[i + 1][2])) i++; const t = clamp((z - pts[i][2]) / (pts[i + 1][2] - pts[i][2]), 0, 1); return [mix(pts[i][1], pts[i + 1][1], t), mix(pts[i][3], pts[i + 1][3], t)]; };
export const spineAt = z => z < 0 ? interp(neckPts, z) : interp(tailPts, z);
// weathered standing stones down the neck and tail, big in the middle and small toward head and tip
export const STONES = [];
{ let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let z = -36.5; z > -66; z -= mix(3.6, 2.2, (-36.5 - z) / 30)) { const k = Math.sin(clamp((-33 - z) / 34, 0, 1) * Math.PI) ** 0.6, [y, rad] = interp(neckPts, z); STONES.push([(r() - 0.5) * 1.1, y + rad * 0.93, z, 0.75 + 0.5 * k, (1.25 + 1.65 * k) * (0.75 + 0.5 * r()), 1.05 + 0.75 * k, 0.45 + 0.3 * r(), (r() - 0.5) * 0.5]); }
  for (let z = 35; z < 60; z += mix(3.7, 2.3, (z - 35) / 34)) { const k = 1 - (z - 35) / 40, [y, rad] = interp(tailPts, z); STONES.push([(r() - 0.5) * 0.9, y + rad * 0.93, z, 0.4 + 0.65 * k, (0.8 + 1.5 * k) * (0.75 + 0.5 * r()), 0.6 + 0.9 * k, 0.5 + 0.3 * r(), (r() - 0.5) * 0.5]); }
  for (const [x, z, a] of [[19.6, -5, 1.6], [18.9, 11, 1.9], [-19.8, 3, 2.1], [-18, 15, 1.5], [-18.6, -9, 1.3], [12.5, 26, 1.6], [-11, 27, 1.9], [11, -27.5, 1.5], [-12.5, -26, 1.8]]) STONES.push([x, backHeight(x, z) - 0.5, z, a, a * 0.8, a * 1.15, r(), (r() - 0.5) * 0.6]); }
const stone = (x, y, z, s) => { const px = x - s[0], py = y - s[1], pz = z - s[2]; if (px * px + py * py + pz * pz > 40) return 5; const c = Math.cos(s[6]), n = Math.sin(s[6]), c2 = Math.cos(s[7]), n2 = Math.sin(s[7]); let Y = py * c - (-pz) * n * -1, Z = pz * c + py * n * -1; Y = py * c + pz * n; Z = -py * n + pz * c; const X = px * c2 - Y * n2; Y = px * n2 + Y * c2;
  const a = s[3], b = s[4], d = s[5], q = [Math.abs(X) - a * 0.72, Math.abs(Y) - b * 0.8, Math.abs(Z) - d * 0.72 + Math.max(0, Y) * 0.28]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(0, Math.max(...q)) - 0.3 * a + fbm(x * 0.9, y * 0.9, z * 0.9) * 0.16; };

export const mouthY = z => { const t = clamp((-76.8 - z) / 17.5, 0, 1); return 7.7 - 1.75 * ss(0, 0.36, t) - 0.3 * Math.sin(t * 5.2) * t + 0.4 * ss(0.75, 1, t); };
const legPts = (k) => LEGS[k].map(p => p.slice()); const LF = legPts('F'), LH = legPts('H');
function leg(ax, y, z, L, hind) {
  if (y > 2 || ax < 3) return 9; let d = smin(smin(cone(ax, y, z, L[0], L[1], L[0][3], L[1][3]), cone(ax, y, z, L[1], L[2], L[1][3] * 1.05, L[2][3]), 2), cone(ax, y, z, L[2], L[3], L[2][3] * 0.95, L[3][3] * 1.05), 1.6);
  d = smin(d, ell(ax, y, z, (L[1][0] * 0.4 + L[2][0] * 0.6), mix(L[1][1], L[2][1], 0.35), mix(L[1][2], L[2][2], 0.35), L[1][3] * 0.9, 3.2, L[1][3] * 0.95), 2);
  const T = L[3]; for (const [dx, dz, s] of [[-1.9, -2.9, 0.95], [0.1, -3.7, 1.05], [2.1, -2.7, 0.92]]) { d = smin(d, cone(ax, y, z, [T[0] + dx * 0.35, T[1] - 0.1, T[2]], [T[0] + dx, T[1] - 0.75, T[2] + dz], 1.35 * s, 0.98 * s), 0.7); }
  return d; }
const claw = (ax, y, z, L) => { const T = L[3]; let d = 9; for (const [dx, dz] of [[-1.9, -2.9], [0.1, -3.7], [2.1, -2.7]]) d = Math.min(d, cone(ax, y, z, [T[0] + dx, T[1] - 0.6, T[2] + dz - 0.4], [T[0] + dx * 1.16, T[1] - 1.55, T[2] + dz - 2.3], 0.62, 0.12)); return d; };

// the parts a point is closest to, for painting and skinning
export const part = { stone: 9, horn: 9, claw: 9, legF: 9, legH: 9, body: 9, neck: 9, tail: 9, head: 9, frill: 9, fin: 9, shell: 9, hornM: 9, stoneM: 9, acc: 0 };
export function field(x, y, z) {
  const ax = Math.abs(x), P = part; P.stone = P.horn = P.claw = P.legF = P.legH = P.body = P.neck = P.tail = P.head = P.frill = P.fin = P.shell = P.hornM = P.stoneM = 9; let d = 1e9;
  const R = backR(x, z);
  if (z > -52 && z < 50) { // trunk
    let b = smin(ell(ax, y, z, 0, -7.4, -8, 20.6, 10.6, 26), ell(ax, y, z, 0, -7.6, 11, 17.6, 8.8, 20), 7); b = smin(b, ell(ax, y, z, 0, -9.2, -21, 11.5, 8.6, 13), 6); b = smin(b, ell(ax, y, z, 15.2, -4.6, -14.5, 5.6, 4.8, 8.5), 3.5);
    b = smin(b, ell(ax, y, z, 13, -6.6, 14.5, 6.4, 5.8, 8.5), 4);
    const top = (y - backHeight(x, z)) * 0.93, mound = smax(smax(top, (R - 1.1) * 17, 3), -(y + 9), 3); b = smin(b, mound, 3.5); P.body = b; d = b;
  }
  if (z < -22 && z > -80) { const wide = mix(0.76, 0.98, ss(-25, -56, z)); let n = tube(x * wide, y, z, neckPts, 2.5); n = smin(n, cone(ax, y, z, [13.5, -5.6, -17], [4.5, -3.2, -43], 5.6, 4.2), 5); P.neck = n; d = smin(d, n, 8); }
  if (z > 22) { const t = tube(x, y, z, tailPts, 2); P.tail = t; d = smin(d, t, 6);
    if (z > 66) { const u = clamp((z - 68.5) / 23.5, 0, 1), w = 7.8 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.9) * (1 + 0.05 * Math.sin(z * 1.9)) + 0.05, yc = -5.5 + ax * ax * 0.02 + Math.sin(u * 3) * 0.4, vein = Math.exp(-((((ax * 0.9 - (z - 69)) % 3.4 + 3.4) % 3.4 - 1.7) ** 2) * 5), th = 0.36 + 0.95 * Math.exp(-ax * 1.7) * (1 - u) + 0.14 * vein;
      const f = Math.max((ax - w) * 0.7, Math.abs(y - yc) - th, z - 92, 68.5 - z); P.fin = f; d = smin(d, f, 1.1); } }
  if (z < -3 && z > -38) { P.legF = leg(ax, y, z, LF); d = smin(d, P.legF, 2.6); P.claw = claw(ax, y, z, LF); }
  if (z > 0 && z < 30) { P.legH = leg(ax, y, z, LH, 1); d = smin(d, P.legH, 3); } if (z > -8 && z < 14) P.claw = Math.min(P.claw, claw(ax, y, z, LH));
  if (z < -58) { // head
    let h = ell(ax, y, z, 0, 11.0, -76.3, 6.7, 5.6, 8.2); h = smin(h, ell(ax, y, z, 0, 8.7, -85.6, 6.1, 3.9, 9), 3.6); h = smin(h, ell(ax, y, z, 0, 8.6, -91.2, 5.5, 3.5, 4.2), 2.4);
    h = smin(h, ell(ax, y, z, 0, 4.7, -84.2, 5.5, 2.5, 9.8), 1.6); h = smin(h, ell(ax, y, z, 0, 4.3, -91.4, 4.0, 2.1, 2.9), 1.8); h = smin(h, ell(ax, y, z, 4.7, 7.2, -75.0, 3.4, 4.5, 5.0), 3);
    const brow = smin(cone(ax, y, z, [3.6, 16.1, -72.8], [6.6, 16.1, -78.0], 1.3, 1.7), cone(ax, y, z, [6.6, 16.1, -78.0], [4.0, 12.7, -85.2], 1.7, 1.0), 1.2); h = smin(h, brow, 1.7);
    h = smin(h, cone(ax, y, z, [5.4, 8.4, -80.5], [4.6, 8.2, -87], 1.5, 0.8), 2);
    h = smin(h, cone(ax, y, z, [0, 13.4, -82], [0, 11.7, -90], 1.0, 0.8), 2.4);
    const e = Math.hypot(ax - EYE[0], y - EYE[1], z - EYE[2]); h -= 0.3 * Math.exp(-(((e - 4.4) / 0.5) ** 2)) * ss(13.5, 11, y) + 0.2 * Math.exp(-(((e - 5.5) / 0.4) ** 2)) * ss(11, 9, y); h = smax(h, -(e - EYE_R - 0.3), 0.6);
    const nb = ell(ax, y, z, 2.9, 10.6, -92.6, 1.95, 1.6, 2.1); h = smin(h, nb, 1.2); h = smax(h, -ell(ax, y, z, 3.5, 10.8, -93.9, 0.8, 0.9, 1.4), 0.4);
    // lips and the slit between the jaws; the corner of the mouth curls up
    const my = mouthY(z), inn = ss(-75.8, -79, z); h -= 0.34 * inn * Math.exp(-(((y - my) / 0.85) ** 2)); P.shell = h; h = smax(h, -smax(Math.abs(y - my) - 0.3, z + 77.6, 0.5), 0.25);
    const cav = ell(ax, y, z, 0, my + 0.3, -86.2, 3.9, 1.5, 7.2); h = smax(h, -cav, 0.4); h = smin(h, ell(ax, y, z, 0, my - 0.85, -86, 2.6, 0.7, 6.2), 0.5);
    P.head = h; d = smin(d, h, 3.6); const bare = d;
    // horns that sweep out and up like a lyre, so the head reads against the sky from behind
    let horn = 9; const H = [[4.4, 15.0, -72.4, 2.15], [7.0, 17.6, -69.2, 1.85], [9.6, 19.6, -65.2, 1.5], [11.3, 22.4, -61.6, 1.08], [11.4, 25.6, -59.4, 0.3]]; let acc = 0; for (let i = 0; i < 4; i++) { const q = cone(ax, y, z, H[i], H[i + 1], H[i][3], H[i + 1][3]); if (q < horn) { acc = i + along; } horn = smin(horn, q, 0.8); } horn += Math.sin(acc * 13) * 0.09 * ss(3.4, 2.8, acc); P.acc = acc;
    horn = Math.min(horn, cone(ax, y, z, [6.3, 5.0, -74.2], [8.5, 3.9, -71.0], 1.05, 0.25), cone(ax, y, z, [6.1, 7.4, -71.2], [8.2, 7.0, -68.0], 0.95, 0.25)); P.horn = horn; d = smin(d, horn, 0.8); P.hornM = horn - bare; const beforeEar = d;
    // ears like cupped leaves, held wide
    { const dx = ax - FRILL[0] - 0.2, dy = y - FRILL[1], dz = z - FRILL[2]; const f = [0.846, 0.2, 0.494], s = [-0.17, 0.98, -0.105], nn = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]]; const u = dx * f[0] + dy * f[1] + dz * f[2], v0 = dx * s[0] + dy * s[1] + dz * s[2] - 0.012 * u * u, n = dx * nn[0] + dy * nn[1] + dz * nn[2]; const t = clamp(u / 12, 0, 1), w = 3.3 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.66) * 0.985 + 0.02)), 0.8) + 0.35; const fr = Math.max((Math.abs(v0) - w) * 0.8, Math.abs(n + v0 * v0 * 0.1 - 0.4) - 0.42 - 0.35 * Math.exp(-v0 * v0 * 2.5) * (1 - t), u - 11.8, -u - 0.5) - 0.12; P.frill = fr; d = smin(d, fr, 0.9); P.hornM = Math.max(P.hornM, horn - fr); }
  }
  let st = 9; for (const s of STONES) if (Math.abs(z - s[2]) < 5) st = Math.min(st, stone(x, y, z, s)); P.stone = st;
  if (d > 3 && st > 3 && P.claw > 3) return Math.min(d, st, P.claw);
  // turf lies on the hide as a thick pad with a ragged edge; folds and muscle under the bare hide
  P.stoneM = st - d; const g = turf(x, y, z), rough = fbm(x * 0.16, y * 0.16, z * 0.16) * 0.42 * ss(-66, -56, z) + fbm(x * 0.5 + 9, y * 0.5, z * 0.5) * 0.13; const calm = 1 - ss(66, 69, z);
  if (R > 0.9 || y < -2) { const k = ss(0.94, 1.3, R); d += calm * (rough - g * 0.62 * (z < -66 ? 0.55 : 1)) * (y < -2 ? 1 : k); }
  d = smin(d, st, 0.45); const bareD = d; d = smin(d, P.claw, 0.25); if (P.claw < 3) P.hornM = Math.min(P.hornM, P.claw - bareD);
  // the village stands here: exactly the shared surface
  if (R < 1.12 && y > -4) { const w = 1 - ss(0.955, 1.12, R); d = mix(d, (y - backHeight(x, z)) * 0.95, w); }
  // belly plates: broad soft bands under throat, chest and tail
  return d;
}
// how much turf grows at a point: full on the hill, a ragged strip along neck and tail, tongues running down the flanks
export function turfAt(x, y, z) {
  const R = backR(x, z), n = fbm(x * 0.21 + 3, y * 0.21, z * 0.21), ax = Math.abs(x); let h;
  if (z < -26 || z > 27) { const [cy, r] = spineAt(z), a = (y - cy) / r, thin = z < 0 ? ss(-28, -74, z) : ss(28, 62, z); h = a - mix(-0.05, z < 0 ? 0.86 : 1.25, thin) + n * 0.55; if (z < -68) h = mix(h, (y - 15.4) * 0.42 + n * 0.8 - ss(-79, -85, z) * 2 - ss(8.5, 11, ax) * 3, ss(-68, -72, z)); const near = z < 0 ? ss(-34, -26, z) : ss(35, 27, z); if (near > 0) h = mix(h, flank(y, n, ax, z), near); }
  else h = flank(y, n, ax, z);
  if (z < -56 && ax > 7) h -= ss(7, 9, ax) * 3;
  return h;
}
export const turf = (x, y, z) => ss(-0.08, 0.14, turfAt(x, y, z));
const flank = (y, n, ax, z) => (y + 4.4 + Math.sin(z * 0.42 + n * 3) * 1.2) * 0.28 + n * 0.75;
