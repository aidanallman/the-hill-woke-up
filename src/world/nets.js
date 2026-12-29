// Surface nets: turn a signed distance function into a smooth mesh, as plain arrays. No three.js in here, the shape worker loads it.
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export function netArrays(sdf, min, max, res, { ao = [0.08, 0.2, 0.45], snap = 2, floor = false } = {}) {
  // one empty cell all round. No skin is drawn in the outermost layer, so a coarse shape that reached it came out with a square hole in its side. floor: open underneath on purpose
  const h = Math.max(...max.map((v, i) => v - min[i])) / res; min = min.map((v, i) => floor && i === 1 ? v : v - h); const n = max.map((v, i) => Math.ceil((v - min[i]) / h - 1e-6) + 2), [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (x, y, z) => (z * ny + y) * nx + x;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) g[at(x, y, z)] = sdf(min[0] + x * h, min[1] + y * h, min[2] + z * h);
  const pos = [], ix = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const v = C.map(c => g[at(x + c[0], y + c[1], z + c[2])]); let px = 0, py = 0, pz = 0, k = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); px += C[a][0] + (C[b][0] - C[a][0]) * t; py += C[a][1] + (C[b][1] - C[a][1]) * t; pz += C[a][2] + (C[b][2] - C[a][2]) * t; k++; }
    if (k) { id[at(x, y, z)] = pos.length / 3; pos.push(min[0] + (x + px / k) * h, min[1] + (y + py / k) * h, min[2] + (z + pz / k) * h); }
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = g[at(x, y, z)] < 0;
    const quad = (o, a, b, c, d) => { if (s === (o < 0)) return; const A = id[a], B = id[b], D = id[c], F = id[d]; if (A < 0 || B < 0 || D < 0 || F < 0) return; s ? ix.push(A, B, D, A, D, F) : ix.push(A, D, B, A, F, D); };
    quad(g[at(x + 1, y, z)], at(x, y, z), at(x, y - 1, z), at(x, y - 1, z - 1), at(x, y, z - 1));
    quad(g[at(x, y + 1, z)], at(x, y, z), at(x, y, z - 1), at(x - 1, y, z - 1), at(x - 1, y, z));
    quad(g[at(x, y, z + 1)], at(x, y, z), at(x - 1, y, z), at(x - 1, y - 1, z), at(x, y - 1, z));
  }
  const nor = new Float32Array(pos.length), occ = new Float32Array(pos.length / 3), e = h * 0.7;
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i], y = pos[i + 1], z = pos[i + 2], a, b, c, l;
    for (let k = 0; k < snap; k++) { a = sdf(x + e, y, z) - sdf(x - e, y, z); b = sdf(x, y + e, z) - sdf(x, y - e, z); c = sdf(x, y, z + e) - sdf(x, y, z - e); l = 1 / Math.max(Math.sqrt(a * a + b * b + c * c), 1e-6); a *= l; b *= l; c *= l; if (k < snap - 1) { const d = Math.max(-h * 0.5, Math.min(h * 0.5, sdf(x, y, z))); x -= a * d; y -= b * d; z -= c * d; } }
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nor[i] = a; nor[i + 1] = b; nor[i + 2] = c;
    let o = 0; for (const d of ao) o += Math.max(0, Math.min(1, (d - sdf(x + a * d, y + b * d, z + c * d)) / d)); occ[i / 3] = 1 - o / ao.length;
  }
  return { p: new Float32Array(pos), n: nor, ao: occ, i: pos.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix) };
}
