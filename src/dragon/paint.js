// Textures made in code: one tile of slate scales, one tile of brushwork. The veined skin of the wing is
// painted by tools/sculpt/wingpaint.js and baked into public/dragon-wing.webp.
import * as THREE from 'three';
import { rng } from '../shared/rng.js';
let tiles;
const wrap = (a, n) => ((a % n) + n) % n;
export function paintTiles() {
  if (tiles) return tiles; const N = 256, r = rng(11);
  // --- scales: overlapping, rounded, each leaning toward the tail
  const C = 11, pts = Array.from({ length: C * C }, (_, i) => [(i % C + (((i / C) | 0) % 2 ? 0.5 : 0) + r.range(0.12, 0.62)) / C, (((i / C) | 0) + r.range(0.2, 0.8)) / C, r()]);
  const H = new Float32Array(N * N), id = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; let a = 9, b = 9, k = 0, dv = 0; const gx = Math.floor(u * C), gy = Math.floor(v * C);
    for (let j = -2; j <= 2; j++) { const row = ((gy + j + C) % C) * C; for (let i = -2; i <= 2; i++) { const p = pts[row + (gx + i + C) % C]; let dx = p[0] - u, dy = p[1] - v; if (dx > 0.5) dx -= 1; else if (dx < -0.5) dx += 1; if (dy > 0.5) dy -= 1; else if (dy < -0.5) dy += 1; const d = dx * dx * 1.2544 + dy * dy * 0.7396; if (d < a) { b = a; a = d; k = p[2]; dv = dy; } else if (d < b) b = d; } } a = Math.sqrt(a); b = Math.sqrt(b);
    const edge = Math.min(1, (b - a) * C * 1.7); H[y * N + x] = Math.pow(edge, 0.55) * 0.8 + (-dv * C) * 0.28 * edge; id[y * N + x] = k; }
  const A = new Uint8Array(N * N * 4), at = (x, y) => H[wrap(y, N) * N + wrap(x, N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; A[o] = 128 + Math.max(-1, Math.min(1, (at(x - 1, y) - at(x + 1, y)) * 2.2)) * 127; A[o + 1] = 128 + Math.max(-1, Math.min(1, (at(x, y - 1) - at(x, y + 1)) * 2.2)) * 127; A[o + 2] = Math.max(0, Math.min(1, H[y * N + x])) * 255; A[o + 3] = id[y * N + x] * 255; }
  // --- brushwork: soft blotches, blades, grain, dabs
  const lat = (n, seed) => { const q = rng(seed), g = Float32Array.from({ length: n * n }, () => q()); return (u, v) => { const x = u * n, y = v * n, X = Math.floor(x), Y = Math.floor(y); let a = x - X, b = y - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const f = (i, j) => g[wrap(Y + j, n) * n + wrap(X + i, n)]; return (f(0, 0) * (1 - a) + f(1, 0) * a) * (1 - b) + (f(0, 1) * (1 - a) + f(1, 1) * a) * b; }; };
  const n4 = lat(5, 1), n9 = lat(11, 2), n20 = lat(23, 3), n60 = lat(64, 4), B = new Uint8Array(N * N * 4), blade = new Float32Array(N * N), dab = new Float32Array(N * N);
  for (let i = 0; i < 2600; i++) { let x = r() * N, y = r() * N, a = r.range(-0.5, 0.5) - Math.PI / 2, l = r.range(8, 20), v = r(); for (let s = 0; s < l; s++) { const o = wrap(y | 0, N) * N + wrap(x | 0, N); blade[o] = Math.max(blade[o], v * (0.3 + 0.7 * s / l)); x += Math.cos(a); y += Math.sin(a); a += r.range(-0.03, 0.03); } }
  for (let i = 0; i < 95; i++) { const x = r() * N, y = r() * N, R = r.range(1.6, 3.4); for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) { const o = wrap((y | 0) + j, N) * N + wrap((x | 0) + k, N); dab[o] = Math.max(dab[o], Math.max(0, Math.min(1, R - Math.hypot(j, k)))); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, o = (y * N + x) * 4; B[o] = (n4(u, v) * 0.5 + n9(u + 0.1 * n4(v, u), v) * 0.32 + n20(u, v) * 0.18) * 255; B[o + 1] = blade[y * N + x] * 255; B[o + 2] = (n60(u, v) * 0.6 + n20(v, u) * 0.4) * 255; B[o + 3] = dab[y * N + x] * 255; }
  const mk = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return tiles = { scales: mk(A), brush: mk(B) };
}
// r: veins and thick skin, g: how much sun gets through, b: moss and wear
export function wingTexture() {
  const tex = new THREE.Texture(); tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; const base = (import.meta.env && import.meta.env.BASE_URL) || './';
  const im = new Image(); im.src = new URL(`${base}dragon-wing.webp`, document.baseURI).href; tex.userData.ready = im.decode().then(() => { tex.image = im; tex.needsUpdate = true; }); return tex;
}
