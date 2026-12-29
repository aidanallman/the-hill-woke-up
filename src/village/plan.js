// The village map. Positions are dragon space: -Z is toward the head, +Z toward the tail (and the camera).
import { BACK, backHeight } from '../shared/back.js';

export const HOUSES = [
  { id: 'bakery', x: 5.0, z: -5.6, ry: 0.32, w: 6.0, d: 4.5, h: 2.7, rise: 2.7, roof: 'thatch', wall: '#f3dfb8', door: '#b5452f', shut: '#4f8a83', loose: true, stack: [1.7, 0.5], beams: true },
  { id: 'east', x: -9.6, z: -10.2, ry: 1.15, w: 5.0, d: 4.0, h: 2.5, rise: 2.5, roof: 'slate', wall: '#e9bda0', door: '#2f6f73', shut: '#f0e2c0', stack: [-1.5, 0.3] },
  { id: 'nose', x: 0.4, z: -19.6, ry: -0.18, w: 5.4, d: 4.2, h: 2.5, rise: 2.6, roof: 'thatch', wall: '#dfe0cf', door: '#c98a2c', shut: '#8b4a3c', stack: [1.6, -0.3] },
  { id: 'potter', x: 10.6, z: -5.0, ry: -1.15, w: 4.4, d: 3.8, h: 2.6, rise: 2.4, roof: 'tile', wall: '#f0e6d2', door: '#54713f', shut: '#54713f', stack: [1.2, 0.2], beams: true },
  { id: 'miller', x: 9.6, z: 5.6, ry: -1.32, w: 5.6, d: 4.3, h: 2.5, rise: 2.7, roof: 'thatch', wall: '#eac78c', door: '#3f5f86', shut: '#3f5f86', stack: [-1.7, 0.2] },
  { id: 'nettle', x: -5.2, z: 7.2, ry: 0.42, w: 5.6, d: 4.4, h: 2.8, rise: 2.7, roof: 'slate', wall: '#f2e7cf', door: '#c2572f', shut: '#6b8f8c', loose: true, stack: [1.5, 0.4], beams: true },
  { id: 'wick', x: 4.4, z: 13.0, ry: -0.3, w: 5.8, d: 4.5, h: 2.4, rise: 2.8, roof: 'thatch', wall: '#f5ead3', door: '#2f6f73', shut: '#b5452f', stack: [-1.8, 0.2] },
];
export const CHAPEL = { x: -3.4, z: -8.6, ry: 0.16 };
export const MILL = { x: 9.0, z: -14.2, ry: -0.42 };
export const TREE = { x: -9.4, z: 0.2 };
export const STALL = { x: 2.6, z: 2.6, ry: -0.35 };
export const WELL = { x: -2.7, z: 1.2 };
export const POND = { x: -6.6, z: 16.2, r: 3.1 };
export const HAY = [[-0.9, 21.6, 1.25], [9.6, 14.4, 1.05], [-11.2, 8.6, 0.9]];
export const VEG = [[-9.6, 5.6, 0.35, 3.0, 2.6], [9.2, 10.4, -0.2, 3.0, 2.4]];
export const LAMPS = [[-1.4, -2.6], [3.6, -1.0], [-1.9, 4.4], [1.0, 8.6], [-2.0, 13.2], [3.6, -11.2], [6.6, 18.4]];
export const LINES = [[[5.8, 1.0], [11.6, 1.7]], [[-10.8, 11.6], [-6.4, 11.2]], [[7.6, 9.0], [8.6, 16.0]]];
export const LANE = [[1.6, 26], [1.2, 21], [-0.4, 16], [-0.8, 11], [-0.3, 6], [0.4, 1.4], [0.7, -3], [1.0, -8], [2.6, -13], [5.0, -18], [4.4, -23.5]];
export const SQUARE = { x: 0.3, z: 0.6, r: 3.6 };
const arc = (a0, a1, k = 1) => { const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 9)), out = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, w = k + Math.sin(i * 1.9 + a0) * 0.018; out.push([13.7 * w * Math.cos(a), 24.4 * w * Math.sin(a)]); } return out; };
export const WALLS = [arc(-56, -16), arc(14, 40), arc(60, 76), arc(106, 126), arc(152, 174), arc(200, 236)];
export const FENCES = [[[4.0, 19.4], [5.6, 20.2], [7.4, 19.6]], [[-3.0, 19.2], [-4.6, 20.4]], [[12.0, -9.6], [12.2, -7.4]], [[-12.4, 3.4], [-12.6, 6.6]], [[-6.0, -17.6], [-3.4, -19.0]]];

const rot = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
// what sliding things bump into
export function colliders() {
  const C = [], box = (x, z, hw, hd, ry, h, id) => C.push({ t: 'box', x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry), h, id });
  for (const h of HOUSES) box(h.x, h.z, h.w / 2 + 0.12, h.d / 2 + 0.12, h.ry, h.h + h.rise, h.id);
  box(CHAPEL.x, CHAPEL.z, 2.45, 3.7, CHAPEL.ry, 6.4, 'chapel'); const [tx, tz] = rot(0, -5.2, CHAPEL.ry); box(CHAPEL.x + tx, CHAPEL.z + tz, 1.85, 1.85, CHAPEL.ry, 15, 'chapel');
  const cir = (x, z, r, h, id, grab) => C.push({ t: 'cir', x, z, r, h, id, grab });
  cir(MILL.x, MILL.z, 2.35, 9, 'mill'); cir(TREE.x, TREE.z, 1.0, 9, 'tree', true); cir(WELL.x, WELL.z, 0.95, 2.4, 'well');
  box(STALL.x, STALL.z, 1.5, 0.75, STALL.ry, 2.2, 'stall'); cir(POND.x, POND.z, POND.r + 0.35, 0.7, 'pond');
  for (const [x, z, r] of HAY) cir(x, z, r, r * 2, 'hay');
  for (const [x, z] of LAMPS) cir(x, z, 0.14, 3, 'lamp', true);
  for (const L of LINES) for (const [x, z] of L) cir(x, z, 0.1, 2.6, 'post', true);
  for (const [W, r, id] of [...WALLS.map(w => [w, 0.34, 'wall']), ...FENCES.map(w => [w, 0.14, 'fence'])]) for (let i = 0; i < W.length - 1; i++) C.push({ t: 'cap', x: W[i][0], z: W[i][1], x2: W[i + 1][0], z2: W[i + 1][1], r, h: 1, id });
  return C;
}
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export function laneDist(x, z) { let m = 99; for (let i = 0; i < LANE.length - 1; i++) m = Math.min(m, segD(x, z, LANE[i], LANE[i + 1])); return Math.min(m, Math.hypot(x - SQUARE.x, z - SQUARE.z) - SQUARE.r + 0.9); }
// For the dragon's grass: 0 where grass may grow long, 1 where the village stands or people walk.
export function footprint(x, z) {
  let d = laneDist(x, z) - 0.7;
  for (const h of HOUSES) { const [a, b] = rot(x - h.x, z - h.z, -h.ry); d = Math.min(d, Math.hypot(Math.max(0, Math.abs(a) - h.w / 2), Math.max(0, Math.abs(b) - h.d / 2)) - 0.3); }
  { const [a, b] = rot(x - CHAPEL.x, z - CHAPEL.z, -CHAPEL.ry); d = Math.min(d, Math.hypot(Math.max(0, Math.abs(a) - 2.3), Math.max(0, Math.abs(b + 1.6) - 5.4)) - 0.3); }
  d = Math.min(d, Math.hypot(x - MILL.x, z - MILL.z) - 2.5, Math.hypot(x - POND.x, z - POND.z) - 3.6);
  for (const v of VEG) d = Math.min(d, Math.hypot(x - v[0], z - v[1]) - 1.6);
  return Math.min(1, Math.max(0, 1 - d / 0.8));
}
export const ground = (x, z) => backHeight(x, z);
export { BACK };
