// Clay: a small modelling kit. Everything in the village is made from these few hand-shaped pieces,
// each pushed into one big vertex-coloured buffer so a whole village costs a handful of draw calls.
import * as THREE from 'three';
import { rng } from '../shared/rng.js';

const _c = new THREE.Color();
const cache = new Map();
export function hex(h) { if (Array.isArray(h)) return h; let v = cache.get(h); if (!v) { _c.set(h); v = [_c.r, _c.g, _c.b]; cache.set(h, v); } return v; }
export const mix = (a, b, t) => { a = hex(a); b = hex(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) { // value noise, -1..1
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = lerp; return 2 * L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w) - 1;
}

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _nb = new THREE.Matrix3(), _t = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
export function trs(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
}

export class Clay {
  constructor({ detail = 1, seed = 7 } = {}) {
    this.detail = detail; this.R = rng(seed);
    this.p = []; this.n = []; this.c = []; this.fx = []; this.b = []; this.i = [];
    this.m = new THREE.Matrix4(); this.stack = []; this.base = new THREE.Matrix4(); this.warp = null; this.bone = 0;
    this.sway = 0; this.low = detail < 0.5; this.lean = detail < 0.6; this.skip = 0; // low: phones. lean: low and mid. skip: faces of small blocks nobody can see (bit 1 underneath, bit 2 behind)
  }
  // segment count helper: fewer on small machines
  sg(n, min = 3) { return Math.max(min, Math.round(n * this.detail)); }
  push(...a) { this.stack.push(this.m.clone()); this.m.multiply(trs(...a)); return this; }
  pop() { this.m.copy(this.stack.pop()); return this; }
  at(a, fn) { this.push(...a); fn(this); return this.pop(); }
  // begin one object: base places it in the village, warp bends it out of true first
  object(x, y, z, ry, s, warp, fn) { const b = this.base, w = this.warp; this.base = b.clone().multiply(trs(x, y, z, 0, ry, 0, s)); this.warp = warp; fn(this); this.base = b; this.warp = w; }

  // paint: '#hex' or {c, hi, lo, y0, y1, j, k, glow, sway, f(p,n)->rgb}
  emit(P, N, I, paint) {
    { const J = [], same = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-6; for (let t = 0; t < I.length; t += 3) if (!same(I[t], I[t + 1]) && !same(I[t + 1], I[t + 2]) && !same(I[t], I[t + 2])) J.push(I[t], I[t + 1], I[t + 2]); I = J; } // poles and creases cost nothing
    const o = typeof paint === 'string' || Array.isArray(paint) ? { c: paint } : paint;
    const base = hex(o.c || '#ffffff'), hi = o.hi && hex(o.hi), lo = o.lo && hex(o.lo), j = 1 + (this.R() - 0.5) * 2 * (o.j ?? 0.05), warm = (this.R() - 0.5) * (o.j ?? 0.05);
    const start = this.p.length / 3, nv = P.length / 3; _nm.getNormalMatrix(this.m); _nb.getNormalMatrix(this.base);
    const glow = o.glow || 0, k = o.k ?? 0.07, seed = start % 97; let y0 = o.y0, y1 = o.y1;
    if ((hi || lo) && y0 === undefined) { y0 = 1e9; y1 = -1e9; for (let a = 1; a < P.length; a += 3) { if (P[a] < y0) y0 = P[a]; if (P[a] > y1) y1 = P[a]; } }
    for (let a = 0; a < nv; a++) {
      const px = P[a * 3], py = P[a * 3 + 1], pz = P[a * 3 + 2];
      let col = base; if (hi || lo) { const t = clamp((py - y0) / (y1 - y0 || 1)); col = lo ? mix(lo, hi || base, t) : mix(base, hi, t); }
      if (o.f) col = hex(o.f(px, py, pz, N[a * 3], N[a * 3 + 1], N[a * 3 + 2]) || col);
      _v.set(px, py, pz).applyMatrix4(this.m); _n.set(N[a * 3], N[a * 3 + 1], N[a * 3 + 2]).applyMatrix3(_nm).normalize();
      const nn = noise(_v.x * 1.3 + seed, _v.y * 1.3, _v.z * 1.3) * k + noise(_v.x * 4.1, _v.y * 4.1 + seed, _v.z * 4.1) * k * 0.6;
      if (this.warp) this.warp(_v);
      _v.applyMatrix4(this.base); _n.applyMatrix3(_nb).normalize();
      const under = _n.y < 0 ? 1 + _n.y * 0.16 : 1, g = glow ? 1 : (j + nn) * under;
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      this.c.push(clamp(col[0] * g * (1 + warm), 0, 1.4), clamp(col[1] * g, 0, 1.4), clamp(col[2] * g * (1 - warm) * (1 + (1 - under) * 0.5), 0, 1.4));
      const sw = o.sway ?? this.sway; this.fx.push(glow, typeof sw === 'function' ? sw(px, py, pz) : sw, o.grain ? o.grain(px, py, pz) : 0); this.b.push(this.bone);
    }
    for (let a = 0; a < I.length; a++) this.i.push(I[a] + start);
    return this;
  }
  // any smooth surface: fn(u, v, out[3]). wrapU joins the edges; v ends may collapse to a point.
  surf(nu, nv, fn, paint, { wrapU = false, wrapV = false, flip = false, cells = false } = {}) {
    const cu = wrapU ? nu : nu + 1, cv = wrapV ? nv : nv + 1, P = new Array(cu * cv * 3), I = [], out = [0, 0, 0];
    for (let b = 0; b < cv; b++) for (let a = 0; a < cu; a++) { fn(a / nu, b / nv, out); const k = (b * cu + a) * 3; P[k] = out[0]; P[k + 1] = out[1]; P[k + 2] = out[2]; }
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const a1 = (a + 1) % cu, b1 = (b + 1) % cv, p = b * cu + a, q = b * cu + a1, r = b1 * cu + a1, s = b1 * cu + a; if (flip) I.push(p, q, r, p, r, s); else I.push(p, r, q, p, s, r); }
    if (!cells || !paint.f) return this.emit(P, normals(P, I), I, paint);
    // cells: every quad keeps one flat colour, so checks and patches stay crisp on few triangles
    const N = normals(P, I), by = new Map(); for (let q = 0; q < I.length; q += 6) { const c = [I[q], I[q + 1], I[q + 2], I[q + 3], I[q + 4], I[q + 5]], u = [...new Set(c)], m = [0, 0, 0]; for (const k of u) for (let d = 0; d < 3; d++) m[d] += P[k * 3 + d] / u.length; const col = paint.f(m[0], m[1], m[2], 0, 1, 0), key = Array.isArray(col) ? col.map(v => v.toFixed(3)).join() : col; let g = by.get(key); if (!g) by.set(key, g = { col, P: [], N: [], I: [] }); const o = g.P.length / 3, at = new Map(u.map((k, n) => [k, o + n])); for (const k of u) { g.P.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]); g.N.push(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]); } for (const k of c) g.I.push(at.get(k)); }
    for (const g of by.values()) this.emit(g.P, g.N, g.I, { ...paint, f: null, c: g.col, j: 0.02 }); return this;
  }
  ball(rx, ry, rz, paint, { seg = 12, rings = 8, bump = null, y = 0, cells = false } = {}) {
    const big = Math.max(rx, ry, rz); if (this.low && big < 0.06) return this; const nu = this.sg(big < 0.07 ? Math.min(seg, seg > 8 ? 8 / this.detail : 5) : big < 0.13 ? Math.min(seg, 7 / this.detail) : seg, 5), nv = this.sg(big < 0.07 && rings <= 6 ? 3 : big < 0.13 ? Math.min(rings, rings > 6 ? 9 : 4) : rings, big < 0.13 || (this.low && big < 0.3) ? 3 : 4);
    return this.surf(nu, nv, (u, v, o) => { const a = u * TAU, t = v * Math.PI, s = Math.sin(t), x = Math.cos(a) * s, yy = Math.cos(t), z = Math.sin(a) * s, k = bump ? bump(x, yy, z) : 1; o[0] = x * rx * k; o[1] = yy * ry * k + y; o[2] = z * rz * k; }, paint, { wrapU: true, flip: true, cells });
  }
  // turned on a wheel: profile is [[radius, y], ...] from bottom to top. Repeat a point for a hard edge.
  lathe(prof, paint, { seg = 12, wob = 0, sx = 1, sz = 1 } = {}) {
    const nu = this.sg(seg, 5), nv = prof.length - 1, sd = this.R() * 50;
    return this.surf(nu, nv, (u, v, o) => { const q = prof[Math.round(v * nv)], a = u * TAU, r = q[0] * (1 + (wob ? noise(Math.cos(a) * 1.2 + sd, q[1] * 0.7, Math.sin(a) * 1.2) * wob : 0)); o[0] = Math.cos(a) * r * sx; o[1] = q[1]; o[2] = Math.sin(a) * r * sz; }, paint, { wrapU: true });
  }
  tube(pts, rad, paint, { seg = 6, cap = true, flat = 1 } = {}) {
    const rf = typeof rad === 'function' ? rad : Array.isArray(rad) ? t => lerp(rad[0], rad[1], t) : () => rad, V = pts.map(p => new THREE.Vector3(...p)), rings = [];
    const L = V.length - 1; let nx = null; if (this.low && Math.max(rf(0), rf(0.5), rf(1)) < 0.032) return this;
    for (let k = 0; k <= L; k++) {
      const d = new THREE.Vector3().subVectors(V[Math.min(L, k + 1)], V[Math.max(0, k - 1)]).normalize();
      if (!nx) nx = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(d).normalize() : new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize();
      else nx = nx.clone().addScaledVector(d, -nx.dot(d)).normalize();
      const ny = new THREE.Vector3().crossVectors(d, nx), r = rf(k / L);
      if (cap && k === 0) { rings.push([V[0].clone().addScaledVector(d, -r * 0.5), nx, ny, 0]); if (r > 0.12) rings.push([V[0].clone().addScaledVector(d, -r * 0.3), nx, ny, r * 0.75]); }
      rings.push([V[k], nx, ny, r]);
      if (cap && k === L) { if (r > 0.12) rings.push([V[L].clone().addScaledVector(d, r * 0.3), nx, ny, r * 0.75]); rings.push([V[L].clone().addScaledVector(d, r * 0.5), nx, ny, 0]); }
    }
    const nu = this.sg(seg, 3), nv = rings.length - 1;
    return this.surf(nu, nv, (u, v, o) => { const [c, a, b, r] = rings[Math.round(v * nv)], t = u * TAU, x = Math.cos(t) * r, y = Math.sin(t) * r * flat; o[0] = c.x + a.x * x + b.x * y; o[1] = c.y + a.y * x + b.y * y; o[2] = c.z + a.z * x + b.z * y; }, paint, { wrapU: true, flip: true });
  }
  // chamfered block, standing on y = 0. 44 triangles, edges that catch light. j pushes corners about.
  box(w, h, d, paint, { b = 0.06, j = 0, taper = 1, cy = false } = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2, big = Math.max(w, h, d), thin = Math.min(w, h, d); if (thin < 0.075 || (this.detail < 0.78 && big < 1.0) || (this.low && big < 3)) return this.brick(X, Y, Z, paint, j, taper, cy, thin < 0.075); b = Math.min(b, X * 0.8, Y * 0.8, Z * 0.8); const P = [], N = [], I = [], R = this.R, off = cy ? 0 : Y;
    for (let c = 0; c < 8; c++) {
      const sx = c & 1 ? 1 : -1, sy = c & 2 ? 1 : -1, sz = c & 4 ? 1 : -1, tp = sy > 0 ? taper : 1, jx = j * (R() - 0.5), jy = j * (R() - 0.5), jz = j * (R() - 0.5);
      const A = (x, y, z, nx, ny, nz) => { P.push(x * tp + jx, y + jy + off, z * tp + jz); N.push(nx, ny, nz); };
      A(sx * X, sy * (Y - b), sz * (Z - b), sx, 0, 0); A(sx * (X - b), sy * Y, sz * (Z - b), 0, sy, 0); A(sx * (X - b), sy * (Y - b), sz * Z, 0, 0, sz);
    }
    I.push(...BOX_I); return this.emit(P, N, I, paint);
  }
  // the cheap block: twelve triangles, corners shaded soft for stones, crisp for thin slats
  brick(X, Y, Z, paint, j, taper, cy, crisp) {
    const P = [], N = [], I = [], C = [], R = this.R; for (let c = 0; c < 8; c++) { const sx = c & 1 ? 1 : -1, sy = c & 2 ? 1 : -1, sz = c & 4 ? 1 : -1, t = sy > 0 ? taper : 1; C.push([sx * X * t + j * (R() - 0.5), sy * Y + (cy ? 0 : Y) + j * (R() - 0.5), sz * Z * t + j * (R() - 0.5), sx, sy, sz]); }
    for (const [ax, s, q] of FACES) { if (s < 0 && ((ax === 1 && !cy && this.lean) || (ax === 1 && this.skip & 1) || (ax === 2 && this.skip & 2))) continue; const o = P.length / 3; for (const c of q) { const p = C[c], n = [p[3] * 0.32, p[4] * 0.32, p[5] * 0.32]; if (crisp) n.fill(0); n[ax] = s; P.push(p[0], p[1], p[2]); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return this.emit(P, N, I, paint);
  }
  // a flat little leaf, two triangles bent along the middle, facing n
  leaf(x, y, z, nx, ny, nz, len, wid, paint, spin = 0) {
    const d = _v.set(nx, ny, nz).normalize().clone(); let t = Math.abs(d.y) < 0.95 ? new THREE.Vector3(0, 1, 0).cross(d).normalize() : new THREE.Vector3(1, 0, 0); let b = new THREE.Vector3().crossVectors(d, t);
    const cs = Math.cos(spin), sn = Math.sin(spin), T = t.clone().multiplyScalar(cs).addScaledVector(b, sn), B = b.clone().multiplyScalar(cs).addScaledVector(t, -sn);
    const L = len / 2, W = wid / 2, P = [], N = [], f = (a, c, up) => { P.push(x + B.x * a + T.x * c + d.x * up, y + B.y * a + T.y * c + d.y * up, z + B.z * a + T.z * c + d.z * up); N.push(d.x + T.x * c * 0.6, d.y + T.y * c * 0.6, d.z + T.z * c * 0.6); };
    f(-L, 0, 0); f(0, W, 0.12 * len); f(L, 0, -0.05 * len); f(0, -W, 0.12 * len);
    return this.emit(P, N, this.low || this.oneSided ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], paint);
  }
  geometry(skin = false) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); 
    if (skin) { const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let a = 0; a < n; a++) { si[a * 4] = this.b[a]; sw[a * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    else g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.fx, 3));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); return g;
  }
  get tris() { return this.i.length / 3; }
}
const FACES = [[0, 1, [1, 3, 7, 5]], [0, -1, [0, 4, 6, 2]], [1, 1, [2, 6, 7, 3]], [1, -1, [0, 1, 5, 4]], [2, 1, [4, 5, 7, 6]], [2, -1, [0, 2, 3, 1]]];
const BOX_I = (() => { // built once from the corner layout above
  const I = [], v = (c, a) => c * 3 + a, P = c => [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1];
  const tri = (a, b, c, n) => { const p = [a, b, c].map(k => { const q = P(Math.floor(k / 3)), ax = k % 3; return q.map((s, i) => s * (i === ax ? 1 : 0.8)); }); const u = p[1].map((x, i) => x - p[0][i]), w = p[2].map((x, i) => x - p[0][i]); const cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) I.push(a, b, c); else I.push(a, c, b); };
  for (let ax = 0; ax < 3; ax++) for (const s of [0, 1]) { const cs = [0, 1, 2, 3, 4, 5, 6, 7].filter(c => ((c >> ax) & 1) === s), n = [0, 0, 0]; n[ax] = s ? 1 : -1; tri(v(cs[0], ax), v(cs[1], ax), v(cs[3], ax), n); tri(v(cs[0], ax), v(cs[3], ax), v(cs[2], ax), n); }
  for (let ax = 0; ax < 3; ax++) { const o = [0, 1, 2].filter(a => a !== ax); for (let c = 0; c < 8; c++) if (!((c >> ax) & 1)) { const d = c | (1 << ax), q = P(c), n = [0, 0, 0]; n[o[0]] = q[o[0]]; n[o[1]] = q[o[1]]; tri(v(c, o[0]), v(d, o[0]), v(d, o[1]), n); tri(v(c, o[0]), v(d, o[1]), v(c, o[1]), n); } }
  for (let c = 0; c < 8; c++) tri(v(c, 0), v(c, 1), v(c, 2), P(c)); return I;
})();
function normals(P, I) {
  const N = new Array(P.length).fill(0);
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } }
  for (let k = 0; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l; }
  // collapsed poles leave some vertices with no area: borrow from the neighbour ring
  return N;
}
// woolly bumps on a unit ball
export function wool(seed, count = 34, amp = 0.16, size = 0.42) {
  const pts = []; for (let i = 0; i < count; i++) { const y = 1 - 2 * (i + 0.5) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  return (x, y, z) => { let m = 9; for (const p of pts) { const d = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2; if (d < m) m = d; } return 1 + amp * (1 - Math.min(1, m / (size * size))); };
}
