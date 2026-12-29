#!/usr/bin/env node
// Sculpts the dragon and writes public/dragon-high.bin and public/dragon-low.bin.
//   node tools/sculpt/sculpt.mjs [--coarse]     (coarse: quick look while shaping)
import { writeFileSync, mkdirSync } from 'node:fs';
import { field, part, turf, turfAt, noise, fbm, ss, clamp, mix, mouthY, spineAt, STONES } from './form.mjs';
import { axis, surfaceNets, biggest, simplify } from './mesh.mjs';
import { backR, backHeight } from '../../src/shared/back.js';
import { NECK, HEAD, TAIL, LEGS, FRILL, EYE, EYE_R, NECK0, HEAD_BONE, JAW_BONE, FRILL_R, FRILL_L, TAIL0, LEG0 } from '../../src/dragon/rig.js';
const coarse = process.argv.includes('--coarse'), q = coarse ? 1.8 : 1, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const X = axis([[-28, -9.9, 0.52 * q], [-9.9, 9.9, 0.3 * q], [9.9, 28, 0.52 * q]]), Y = axis([[-27, -1, 0.55 * q], [-1, 20, 0.3 * q], [20, 27.5, 0.42 * q]]), Z = axis([[-97, -57, 0.3 * q], [-57, 66, 0.6 * q], [66, 94, 0.4 * q]]);
let m = surfaceNets(X, Y, Z, field); log('grid', X.length, Y.length, Z.length, 'evals', m.evals, 'tris', m.F.length / 3); m = biggest(m); log('kept', m.F.length / 3, 'dropped', m.dropped);
const grad = (x, y, z, e = 0.09) => { const a = field(x + e, y - e, z - e), b = field(x - e, y - e, z + e), c = field(x - e, y + e, z - e), d = field(x + e, y + e, z + e); const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; };
// where triangles are worth spending
const weight = (x, y, z) => z < -66 ? 9 : z < -40 ? 2 : z > 66 ? 2.5 : backR(x, z) < 0.93 && y > -2 ? 0.35 : y < -8 ? 0.8 : 1.2;
function skin(x, y, z) {
  field(x, y, z); const P = { ...part }, W = new Map(), add = (b, w) => { if (w > 1e-4) W.set(b, (W.get(b) || 0) + w); }; const ax = Math.abs(x), R = backR(x, z);
  const bs = t => { t = Math.abs(t); return t < 0.5 ? 0.75 - t * t : t < 1.5 ? 0.5 * (1.5 - t) ** 2 : 0; };
  const chain = (J, first, endBone) => { let i = 0; const neg = J[1] < J[0]; while (i < J.length - 2 && (neg ? z < J[i + 1] : z > J[i + 1])) i++; const u = i + (z - J[i]) / (J[i + 1] - J[i]); const out = []; for (let b = -3; b < J.length + 2; b++) { const w = bs(u - (b + 0.5)); if (w > 0) out.push([b < 0 ? 0 : b >= J.length - 1 ? endBone : first + b, w]); } return out; };
  let list; const keep = R < 1.14 && y > backHeight(x, z) - 5 ? 1 - ss(0.955, 1.14, R) : 0;    // the hilltop never bends
  if (z < -20) list = chain([...NECK.map(n => n[1]), HEAD[1]], NECK0, HEAD_BONE); else if (z > 22) list = chain([...TAIL.map(n => n[1]), 79], TAIL0, TAIL0 + TAIL.length - 1); else list = [[0, 1]];
  if (z < -74.5) list = [[HEAD_BONE, 1]]; else if (z < -69) { const k = ss(-69, -74.5, z); list = list.map(([b, w]) => [b, w * (1 - k)]).concat([[HEAD_BONE, k]]); }
  for (const [b, w] of list) { add(0, b ? w * keep : w); if (b) add(b, w * (1 - keep)); }
  const take = (k, bones) => { for (const b of W.keys()) W.set(b, W.get(b) * (1 - k)); for (const [b, w] of bones) add(b, w * k); };
  if (y < -8 && Math.abs(z + 2) < 26) take(ss(-8, -13, y) * ss(26, 14, Math.abs(z + 2)) * 0.9, [[1, 1]]);
  if (z < -74) { const my = mouthY(z), soft = mix(0.03, 2.4, ss(-79.5, -75.5, z)); take(ss(-74, -78.5, z) * ss(soft, -soft, y - my), [[JAW_BONE, 1]]); }
  if (z < -56 && P.horn < 1.2) take(ss(1.2, 0.3, P.horn), [[HEAD_BONE, 1]]);        // horns belong to the skull, however far back they reach
  if (P.frill < 0.9 && ax > 4) { const u = (ax - FRILL[0]) * 0.846 + (y - FRILL[1]) * 0.2 + (z - FRILL[2]) * 0.494; take(ss(0.6, 3.2, u) * ss(0.9, 0.3, P.frill), [[x > 0 ? FRILL_R : FRILL_L, 1]]); }
  for (const [key, off] of [['F', 0], ['H', 6]]) { if (key === 'F' ? z > -4 : z < -4) continue; const L = LEGS[key], dl = Math.min(key === 'F' ? P.legF : P.legH, P.claw); if (dl > 2.5) continue; const near = ss(2.5, 0.2, dl - Math.min(0, (P.body + 0.5) * 0.0)) * ss(-0.8, 2.2, P.body); if (near <= 0) continue; let best = 1e9, u = 0;
    for (let i = 0; i < 3; i++) { const A = L[i], B = L[i + 1], bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], t = ((ax - A[0]) * bx + (y - A[1]) * by + (z - A[2]) * bz) / (bx * bx + by * by + bz * bz), tc = clamp(t, 0, 1), d = Math.hypot(ax - A[0] - bx * tc, y - A[1] - by * tc, z - A[2] - bz * tc) - mix(A[3], B[3], tc); if (d < best) { best = d; u = i + clamp(t, i ? 0 : -0.5, i === 2 ? 1.5 : 1); } }
    const base = LEG0 + off + (x > 0 ? 0 : 3), o = []; for (let b = -1; b < 4; b++) { const w = bs((u - (b + 0.5)) * 1.35); if (w > 0) o.push([b < 0 ? 0 : base + Math.min(2, b), w]); } const s = o.reduce((a, c) => a + c[1], 0) || 1; take(near, o.map(([b, w]) => [b, w / s])); }
  let e = [...W.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); const s = e.reduce((a, c) => a + c[1], 0); e = e.map(([b, w]) => [b, Math.round(w / s * 255)]); e[0][1] += 255 - e.reduce((a, c) => a + c[1], 0); while (e.length < 4) e.push([0, 0]); return e;
}
const dirs = []; for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 22 * 0.96, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
function occlusion(x, y, z, n) {
  const up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let tx = up[1] * n[2] - up[2] * n[1], ty = up[2] * n[0] - up[0] * n[2], tz = up[0] * n[1] - up[1] * n[0]; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l; const bx = n[1] * tz - n[2] * ty, by = n[2] * tx - n[0] * tz, bz = n[0] * ty - n[1] * tx; let open = 0, tot = 0;
  for (const d of dirs) { const wx = tx * d[0] + n[0] * d[1] + bx * d[2], wy = ty * d[0] + n[1] * d[1] + by * d[2], wz = tz * d[0] + n[2] * d[1] + bz * d[2]; let v = 1; for (const t of [0.35, 0.9, 2, 4.2, 8]) v = Math.min(v, clamp(0.25 + field(x + wx * t, y + wy * t, z + wz * t) / (t * 0.75), 0, 1)); open += v * d[1]; tot += d[1]; } return open / tot;
}
function bake(mesh, name) {
  const n = mesh.P.length / 3, P = mesh.P; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const N = new Int8Array(n * 4), M = new Uint8Array(n * 4), A = new Uint8Array(n * 4), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4), b8 = v => Math.round(clamp(v, 0, 1) * 255);
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const hx = x, hy = y, hz = z; for (let k = 0; k < 2; k++) { const d = clamp(field(x, y, z), -0.25, 0.25), g = grad(x, y, z); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } if (Math.hypot(x - hx, y - hy, z - hz) > 0.5) { x = hx; y = hy; z = hz; }
    if (backR(x, z) < 0.95 && y > -1) y = backHeight(x, z); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; [x, y, z].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
    const g = grad(x, y, z), d = field(x, y, z), p = { ...part }; N[i * 4] = g[0] * 127; N[i * 4 + 1] = g[1] * 127; N[i * 4 + 2] = g[2] * 127;
    // masks are stored as soft margins, 0.5 is the edge: the shader draws the crisp, wandering line
    const stone = clamp(0.5 - p.stoneM * 0.55, 0, 1), horn = clamp(0.5 - p.hornM * 0.6, 0, 1), up = g[1], R = backR(x, z); let grass = clamp(0.5 + turfAt(x, y, z) * 0.8, 0, 1) * ss(-0.75, -0.2, up); if (y > -3) grass = mix(1, grass, ss(0.95, 1.2, R));
    const patch = ss(0.12, 0.42, fbm(x * 0.085 + 40, y * 0.05, z * 0.085)) * ss(0.86, 1.0, R), heather = patch * grass * ss(-0.1, 0.4, up);
    const mossy = clamp(ss(0.05, 0.8, up + fbm(x * 0.35 + 8, y * 0.35, z * 0.35) * 0.7), 0, 1);
    const mouth = z < -76.5 ? clamp(0.5 + (-p.shell - 0.42) * 0.9, 0, 1) : 0;
    const [cy, rr] = z < -26 || z > 28 ? spineAt(z) : [-7, 11], belly = ss(-0.25, -0.75, (y - cy) / rr) * (z < -72 ? 0.5 : 1);
    M.set([b8(grass), b8(heather), b8(stone), b8(horn)], i * 4); A.set([b8(occlusion(x, y, z, g)), b8(mouth), b8(belly), b8(mossy)], i * 4); const e = skin(x, y, z); for (let k = 0; k < 4; k++) { SI[i * 4 + k] = e[k][0]; SW[i * 4 + k] = e[k][1]; }
  }
  const Q = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) Q[i * 4 + k] = Math.round((P[i * 3 + k] - lo[k]) / (hi[k] - lo[k]) * 65535);
  const I = n < 65536 ? Uint16Array.from(mesh.F) : Uint32Array.from(mesh.F), head = Buffer.from(JSON.stringify({ v: 1, n, i: mesh.F.length, wide: n >= 65536, lo, hi })), pad = Buffer.alloc((4 - (head.length + 4) % 4) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(head.length + pad.length);
  const buf = Buffer.concat([len, head, pad, ...[Q, N, M, A, SI, SW, I].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]); mkdirSync('public', { recursive: true }); writeFileSync(`public/dragon-${name}.bin`, buf); log(name, 'verts', n, 'tris', mesh.F.length / 3, (buf.length / 1024 | 0) + ' KB', lo.map(v => v.toFixed(1)), hi.map(v => v.toFixed(1)));
}
const high = simplify(m, coarse ? 24000 : 50000, weight); log('simplified'); if (!coarse) bake(simplify(high, 16500, weight), 'low'); bake(high, 'high'); if (coarse) bake(simplify(high, 16500, weight), 'low');
