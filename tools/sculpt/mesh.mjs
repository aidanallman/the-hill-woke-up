// Surface nets on a grid that is finer where the head is, then quadric edge collapse down to a triangle budget.
export function axis(ranges) { const a = [ranges[0][0]]; for (const [from, to, h] of ranges) { const n = Math.max(1, Math.round((to - from) / h)); for (let i = 1; i <= n; i++) a.push(from + (to - from) * i / n); } return Float64Array.from(a); }
export function surfaceNets(X, Y, Z, f) {
  const nx = X.length, ny = Y.length, nz = Z.length, V = new Float32Array(nx * ny * nz).fill(1e3), id = (i, j, k) => i + nx * (j + ny * k), B = 8; let evals = 0;
  for (let k0 = 0; k0 < nz - 1; k0 += B) for (let j0 = 0; j0 < ny - 1; j0 += B) for (let i0 = 0; i0 < nx - 1; i0 += B) {
    const i1 = Math.min(nx - 1, i0 + B), j1 = Math.min(ny - 1, j0 + B), k1 = Math.min(nz - 1, k0 + B), cx = (X[i0] + X[i1]) / 2, cy = (Y[j0] + Y[j1]) / 2, cz = (Z[k0] + Z[k1]) / 2, rad = Math.hypot(X[i1] - X[i0], Y[j1] - Y[j0], Z[k1] - Z[k0]) / 2; const d = f(cx, cy, cz); evals++;
    if (Math.abs(d) > rad * 1.6 + 0.9) { if (d < 0) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (V[id(i, j, k)] === 1e3) V[id(i, j, k)] = -1e2; continue; }
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = id(i, j, k); if (Math.abs(V[q]) >= 1e2) { V[q] = f(X[i], Y[j], Z[k]); evals++; } }
  }
  const P = [], cell = new Int32Array(nx * ny * nz).fill(-1), F = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [V[id(i, j, k)], V[id(i + 1, j, k)], V[id(i, j + 1, k)], V[id(i + 1, j + 1, k)], V[id(i, j, k + 1)], V[id(i + 1, j, k + 1)], V[id(i, j + 1, k + 1)], V[id(i + 1, j + 1, k + 1)]]; let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const c = a | (1 << b); if (c === a) continue; if ((v[a] < 0) === (v[c] < 0)) continue; const t = v[a] / (v[a] - v[c]); sx += (a & 1) + (b === 0 ? t : 0); sy += ((a >> 1) & 1) + (b === 1 ? t : 0); sz += ((a >> 2) & 1) + (b === 2 ? t : 0); n++; }
    cell[id(i, j, k)] = P.length / 3; P.push(X[i] + (X[i + 1] - X[i]) * sx / n, Y[j] + (Y[j + 1] - Y[j]) * sy / n, Z[k] + (Z[k + 1] - Z[k]) * sz / n);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[id(i, j, k)] < 0; for (let b = 0; b < 3; b++) { const o = b === 0 ? id(i + 1, j, k) : b === 1 ? id(i, j + 1, k) : id(i, j, k + 1); if (a === (V[o] < 0)) continue;
    const e = b === 0 ? [id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k)] : b === 1 ? [id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1)] : [id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k)]; const q = e.map(c => cell[c]); if (q.some(c => c < 0)) continue; if (!a) q.reverse(); F.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  return { P, F, evals };
}
// drop hidden bubbles
export function biggest({ P, F }) {
  const n = P.length / 3, par = Int32Array.from({ length: n }, (_, i) => i), find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }; for (let i = 0; i < F.length; i += 3) { par[find(F[i])] = find(F[i + 1]); par[find(F[i + 1])] = find(F[i + 2]); }
  const cnt = new Map(); for (let i = 0; i < F.length; i += 3) { const r = find(F[i]); cnt.set(r, (cnt.get(r) || 0) + 1); } let best = -1, bc = 0; for (const [r, c] of cnt) if (c > bc) { bc = c; best = r; }
  const map = new Int32Array(n).fill(-1), Q = [], G = []; for (let i = 0; i < F.length; i += 3) if (find(F[i]) === best) for (let k = 0; k < 3; k++) { const v = F[i + k]; if (map[v] < 0) { map[v] = Q.length / 3; Q.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } G.push(map[v]); } return { P: Q, F: G, dropped: cnt.size - 1 };
}
export function simplify({ P, F }, target, weight) {
  const n = P.length / 3, p = Float64Array.from(P), f = Int32Array.from(F), q = new Float64Array(n * 10), nf = f.length / 3, alive = new Uint8Array(nf).fill(1), vf = Array.from({ length: n }, () => []), ver = new Int32Array(n), dead = new Uint8Array(n), w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = weight(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  const nrm = (a, b, c) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  for (let t = 0; t < nf; t++) { const a = f[t * 3], b = f[t * 3 + 1], c = f[t * 3 + 2]; vf[a].push(t); vf[b].push(t); vf[c].push(t); const N = nrm(a, b, c), l = Math.hypot(...N) || 1e-12, x = N[0] / l, y = N[1] / l, z = N[2] / l, d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]), A = l * 0.5; const k = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (const v of [a, b, c]) for (let i = 0; i < 10; i++) q[v * 10 + i] += k[i] * A; }
  const H = []; const push = e => { let i = H.length; H.push(e); while (i > 0) { const u = (i - 1) >> 1; if (H[u][0] <= e[0]) break; H[i] = H[u]; i = u; } H[i] = e; }; const pop = () => { const top = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return top; };
  const Q = new Float64Array(10); const err = (x, y, z) => Q[0] * x * x + 2 * Q[1] * x * y + 2 * Q[2] * x * z + 2 * Q[3] * x + Q[4] * y * y + 2 * Q[5] * y * z + 2 * Q[6] * y + Q[7] * z * z + 2 * Q[8] * z + Q[9];
  const cost = (a, b) => { for (let i = 0; i < 10; i++) Q[i] = q[a * 10 + i] + q[b * 10 + i]; const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = Q; const c0 = m4 * m7 - m5 * m5, c1 = m2 * m5 - m1 * m7, c2 = m1 * m5 - m2 * m4, det = m0 * c0 + m1 * c1 + m2 * c2; const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2], L = Math.hypot(ax - bx, ay - by, az - bz); let x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2;
    if (Math.abs(det) > 1e-7) { const X = -(c0 * m3 + c1 * m6 + c2 * m8) / det, Y = -(c1 * m3 + (m0 * m7 - m2 * m2) * m6 + (m1 * m2 - m0 * m5) * m8) / det, Z = -(c2 * m3 + (m1 * m2 - m0 * m5) * m6 + (m0 * m4 - m1 * m1) * m8) / det; if (Math.hypot(X - x, Y - y, Z - z) < L * 1.2) { x = X; y = Y; z = Z; } }
    return [(Math.max(0, err(x, y, z)) + L * L * L * 0.0016) * Math.max(w[a], w[b]), a, b, ver[a], ver[b], x, y, z]; };
  for (let t = 0; t < nf; t++) for (let k = 0; k < 3; k++) { const a = f[t * 3 + k], b = f[t * 3 + (k + 1) % 3]; if (a < b) push(cost(a, b)); }
  let left = nf; while (left > target && H.length) {
    const [, a, b, va, vb, x, y, z] = pop(); if (dead[a] || dead[b] || ver[a] !== va || ver[b] !== vb) continue;
    const na = new Set(), nb = new Set(); for (const t of vf[a]) if (alive[t]) for (let k = 0; k < 3; k++) na.add(f[t * 3 + k]); for (const t of vf[b]) if (alive[t]) for (let k = 0; k < 3; k++) nb.add(f[t * 3 + k]); let shared = 0; for (const v of na) if (v !== a && v !== b && nb.has(v)) shared++; if (shared !== 2) continue;
    let bad = false; const old = [p[a * 3], p[a * 3 + 1], p[a * 3 + 2], p[b * 3], p[b * 3 + 1], p[b * 3 + 2]], before = []; const ts = []; for (const v of [a, b]) for (const t of vf[v]) if (alive[t]) { const T = [f[t * 3], f[t * 3 + 1], f[t * 3 + 2]]; if (T.includes(a) && T.includes(b)) continue; ts.push(t); before.push(nrm(...T)); }
    p[a * 3] = p[b * 3] = x; p[a * 3 + 1] = p[b * 3 + 1] = y; p[a * 3 + 2] = p[b * 3 + 2] = z; for (let i = 0; i < ts.length; i++) { const t = ts[i], N = nrm(f[t * 3], f[t * 3 + 1], f[t * 3 + 2]), M = before[i], d = N[0] * M[0] + N[1] * M[1] + N[2] * M[2]; if (d < 0.25 * Math.hypot(...N) * Math.hypot(...M) || Math.hypot(...N) < 1e-5) { bad = true; break; } }
    if (bad) { [p[a * 3], p[a * 3 + 1], p[a * 3 + 2], p[b * 3], p[b * 3 + 1], p[b * 3 + 2]] = old; continue; }
    for (const t of vf[b]) { if (!alive[t]) continue; const T = [f[t * 3], f[t * 3 + 1], f[t * 3 + 2]]; if (T.includes(a)) { alive[t] = 0; left--; } else { for (let k = 0; k < 3; k++) if (f[t * 3 + k] === b) f[t * 3 + k] = a; vf[a].push(t); } }
    vf[a] = vf[a].filter(t => alive[t]); vf[b] = []; dead[b] = 1; ver[a]++; for (let i = 0; i < 10; i++) q[a * 10 + i] += q[b * 10 + i]; w[a] = Math.max(w[a], w[b]);
    const nn = new Set(); for (const t of vf[a]) for (let k = 0; k < 3; k++) if (f[t * 3 + k] !== a) nn.add(f[t * 3 + k]); for (const v of nn) push(cost(Math.min(a, v), Math.max(a, v)));
  }
  const map = new Int32Array(n).fill(-1), OP = [], OF = []; for (let t = 0; t < nf; t++) if (alive[t]) for (let k = 0; k < 3; k++) { const v = f[t * 3 + k]; if (map[v] < 0) { map[v] = OP.length / 3; OP.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); } OF.push(map[v]); } return { P: OP, F: OF };
}
