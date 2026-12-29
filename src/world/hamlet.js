// The villages on the nearest other dragons. Same family as ours: crooked plaster houses with timber feet, steep roofs that
// overhang and sag, a chimney, lit windows, one thing that stands tall, and trees made of several crowns.
import * as THREE from 'three';
import { rng } from '../shared/rng.js';
import { backHeight } from '../shared/back.js';
import { merge } from './Land.js';
import { vnoise } from './noise.js';
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// a gable roof: ridge along x, eaves past the walls, the ridge dips in the middle
function gable(w, d, h, y, over = 0.7) {
  const X = w / 2 + over, Z = d / 2 + over, drop = over * h / (d / 2), P = [], I = [], N = 4, t = 0.42; const tri = (a, b, c) => { const o = P.length / 3; P.push(...a, ...b, ...c); I.push(o, o + 1, o + 2); }, quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  const at = (i, s, up) => { const u = i / N, x = -X + 2 * X * u, sag = Math.sin(u * Math.PI) * h * 0.13; return s === 0 ? [x, y + h + up - sag, 0] : [x, y - drop + up - sag * 0.3, s * Z]; };
  for (let i = 0; i < N; i++) { quad(at(i, 1, t), at(i + 1, 1, t), at(i + 1, 0, t), at(i, 0, t)); quad(at(i + 1, -1, t), at(i, -1, t), at(i, 0, t), at(i + 1, 0, t)); quad(at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1, t), at(i, 1, t)); quad(at(i + 1, -1, 0), at(i, -1, 0), at(i, -1, t), at(i + 1, -1, t)); }
  for (const [i, f] of [[0, 1], [N, -1]]) for (const s of [1, -1]) { const q = [at(i, s, 0), at(i, s, t), at(i, 0, t), at(i, 0, 0)]; if (s * f > 0) quad(q[0], q[1], q[2], q[3]); else quad(q[3], q[2], q[1], q[0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function gableWall(w, d, h, y) { const P = []; for (const s of [1, -1]) { const x = s * w / 2, a = [x, y, s * d / 2], b = [x, y, -s * d / 2], c = [x, y + h, 0]; P.push(...a, ...b, ...c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
const crown = (x, y, z, r, seed, lo) => { const g = new THREE.SphereGeometry(1, lo ? 6 : 9, lo ? 4 : 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.42 * vnoise(p.getX(i) * 2.3 + seed, p.getY(i) * 2.3 + p.getZ(i) * 1.9 + seed); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.86, p.getZ(i) * k); } g.computeVertexNormals(); return g.scale(r, r, r).translate(x, y, z); };
const LEAF = [['#2f5a3c', '#9db553'], ['#35633a', '#86a848'], ['#4a6030', '#b7b858']], WALL = ['#efe2c6', '#e6d3b0', '#f3e9d6', '#dcc6a4'];
function tree(L, x, y, z, k, r, lo) { const c = LEAF[r.int(0, 2)]; L.push([new THREE.CylinderGeometry(0.28 * k, 0.55 * k, 3.4 * k, 5).translate(x, y + 1.3 * k, z), '#5d4636']); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r() * 2, q = i ? 1.15 * k : 0; L.push([crown(x + Math.cos(a) * q, y + (3.9 + (i ? r.range(-0.7, 0.5) : 0.9)) * k, z + Math.sin(a) * q, (i ? 1.35 : 1.7) * k, r() * 9, lo), ...c]); } }
function house(L, x, y, z, turn, w, d, h, roof, r, wall = WALL[r.int(0, 3)]) {
  const lx = r.range(-0.05, 0.05), lz = r.range(-0.05, 0.05), put = (g, ...c) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i); p.setX(i, p.getX(i) + lx * k); p.setZ(i, p.getZ(i) + lz * k); } L.push([g.rotateY(turn).translate(x, y, z), ...c]); }, rh = d * r.range(0.72, 0.92);
  put(box(w, h + 2, d, 0, h / 2 - 1, 0), wall); put(gableWall(w, d, rh, h), wall); put(box(w + 0.25, 1.5, d + 0.25, 0, -0.1, 0), '#8f8475'); put(gable(w, d, rh, h), roof[1], roof[0]);
  for (const s of [-1, 1]) { put(box(0.32, h, 0.32, s * w / 2, h / 2, d / 2), '#6a4a33'); put(box(0.32, h, 0.32, s * w / 2, h / 2, -d / 2), '#6a4a33'); put(box(w + 0.1, 0.3, 0.2, 0, h - 0.1, s * (d / 2 + 0.03)), '#6a4a33'); put(box(0.85, 1.0, 0.16, s * w * 0.26, h * 0.6, d / 2 + 0.05), '#ffd98a'); put(box(0.16, 1.0, 0.85, s * (w / 2 + 0.05), h * 0.62, 0), '#ffd98a'); put(box(0.85, 1.0, 0.16, s * w * 0.22, h * 0.6, -d / 2 - 0.05), '#ffd98a'); }
  put(box(1.0, 1.9, 0.18, 0, 1.15, d / 2 + 0.06), '#5b4030'); put(box(0.95, rh * 0.75, 0.95, w * 0.28, h + rh * 0.8, -d * 0.12), '#b98468'); put(box(1.25, 0.3, 1.25, w * 0.28, h + rh * 1.18, -d * 0.12), '#94664f');
}
const ROOFS = [[['#d2774c', '#a94a38'], ['#c4603f', '#93402f']], [['#7f95a2', '#526674'], ['#8a9a96', '#5f7482']], [['#e0b566', '#96692f'], ['#cfa150', '#8a5f2c']]];
export function hamlet(k, lo) {
  const r = rng(260 + k), L = [], N = lo ? 8 : 12, spots = []; const land = (x, z) => backHeight(x, z) - 0.2;
  house(L, 0, land(0, 1), 1, r.range(-0.3, 0.3), 7.4, 5.8, 4.6, ROOFS[k][0], r);
  for (let i = 0, a = k; spots.length < N - 1 && i < 60; i++, a += 2.4) { const q = 0.36 + 0.42 * Math.sqrt(i / 14), x = Math.cos(a) * 19 * q, z = Math.sin(a) * 31 * q; if (q > 0.86 || Math.hypot(x, z) < 8 || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 7.2)) continue; spots.push([x, z]); house(L, x, land(x, z), z, Math.atan2(x, z) + r.range(-0.4, 0.4), r.range(4.8, 6.4), r.range(4, 4.8), r.range(3.2, 4.4), ROOFS[k][i % 2], r); }
  const x = 5.5, z = -8, y = land(x, z); if (k === 0) { L.push([box(4, 13, 4, x, y + 6, z), '#d9ccb2'], [box(4.5, 0.6, 4.5, x, y + 12.4, z), '#b3a690'], [box(1.3, 2, 4.2, x, y + 10, z), '#4a4038'], [new THREE.CylinderGeometry(0.05, 3.6, 8, 4).rotateY(0.785).translate(x, y + 16.6, z), '#526674', '#7b8a96'], [box(0.2, 2.4, 0.2, x, y + 21.4, z), '#c9a441'], [box(1.2, 0.2, 0.2, x, y + 21.7, z), '#c9a441']); house(L, x - 0.2, y, z + 5, 1.571, 7, 4.8, 4.6, ROOFS[1][0], r, '#d9ccb2'); }
  if (k === 1) { L.push([new THREE.CylinderGeometry(2.2, 3.5, 12, 10).translate(x, y + 5.5, z), '#efe2c6'], [new THREE.CylinderGeometry(3.6, 3.8, 1.4, 10).translate(x, y + 0.4, z), '#8f8475'], [new THREE.SphereGeometry(2.6, 10, 5, 0, 6.3, 0, 1.6).scale(1, 1.15, 1).translate(x, y + 11.4, z), '#6a4a33', '#8a6544']); for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.571; L.push([box(0.3, 7.6, 0.25, 0, 3.9, 0).rotateZ(a).translate(x, y + 11.4, z + 3.2), '#6a4a33'], [box(1.7, 5.6, 0.12, 0.85, 4.6, 0).rotateZ(a).translate(x, y + 11.4, z + 3.25), '#f3ead8']); } }
  if (k === 2) tree(L, x - 2, y, z + 2, 3.2, r, false);
  for (let i = 0; i < (lo ? 6 : 11); i++) { const a = i * 2.05 + k, q = r.range(0.78, 0.95), X = Math.cos(a) * 19 * q, Z = Math.sin(a) * 31 * q; tree(L, X, land(X, Z), Z, r.range(0.75, 1.3), r, lo); }
  return merge(L);
}
// one cottage and its tree for the calf
export function cottage(lo) { const r = rng(277), L = []; house(L, 0, 0, 0, 0.3, 7.4, 6, 4.8, ROOFS[0][0], r); tree(L, -9, -1, 8, 2.0, r, lo); return merge(L).translate(0, backHeight(0, 0) - 0.3, 0).scale(1.5, 1.5, 1.5); }
