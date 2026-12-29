// Seeded noise for shapes. No three.js in here, the shape worker loads it.
import { rng } from '../shared/rng.js';
const P = new Uint8Array(512); { const r = rng(77), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
export const hash2 = (x, y) => P[(P[x & 255] + y) & 255] / 255;
export const hash3 = (x, y, z) => P[(P[(P[x & 255] + y) & 255] + z) & 255] / 255;
export const q = t => t * t * t * (t * (t * 6 - 15) + 10);
export const mix = (a, b, t) => a + (b - a) * t;
export function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), u = q(x - xi), v = q(y - yi);
  return mix(mix(hash2(xi, yi), hash2(xi + 1, yi), u), mix(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v) * 2 - 1; }
export function vnoise3(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = q(x - xi), v = q(y - yi), w = q(z - zi);
  const f = k => mix(mix(hash3(xi, yi, k), hash3(xi + 1, yi, k), u), mix(hash3(xi, yi + 1, k), hash3(xi + 1, yi + 1, k), u), v);
  return mix(f(zi), f(zi + 1), w) * 2 - 1; }
export function fbm(x, y, o = 4) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); const t = x * 1.6 - y * 1.2 + 7.1; y = x * 1.2 + y * 1.6 + 3.7; x = t; a *= 0.5; } return s; }
export function fbm3(x, y, z, o = 3) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise3(x, y, z); x = x * 2.03 + 5.1; y = y * 2.01 + 1.7; z = z * 2.02 + 9.2; a *= 0.5; } return s; }

