// Both wings: arm, four fingers, membrane. Shaped on the CPU every frame from a handful of joint angles so the fingers
// bend as smooth curves and the skin between them can fill with air, go slack, sag and flutter for real.
// Everything is worked out for the right wing (x outward) and mirrored for the left.
import * as THREE from 'three';

const DEG = Math.PI / 180;
export const SHOULDER = [16.2, -3.2, -14.5];
const L0 = 21, L1 = 30, FL = [42, 46, 46, 48];
const HINGE = [[16.0, -3.6, -11], [18.6, -4.4, -2], [19.4, -4.8, 7], [18.2, -5.0, 16], [14.6, -5.0, 27]];   // where the skin meets the flank, front to back
export const SPREAD = { a0: 26 * DEG, a1: -31 * DEG, f: [16 * DEG, 42 * DEG, 69 * DEG, 100 * DEG] };        // in-plane angles, + is toward the tail
export const FOLD = { a0: 72 * DEG, a1: -78 * DEG, f: [66 * DEG, 73 * DEG, 80 * DEG, 88 * DEG] };
export function restPose() { return { e0: 0, e1: 0, e2: 0, a0: SPREAD.a0, a1: SPREAD.a1, f: SPREAD.f.slice(), t0: 0, t2: 0, bend: [0, 0, 0, 0], billow: 0, flutter: 0, time: 0, ground: -1e3, groundMix: 0, lift: 0 }; }

const NU1 = 18, NV = 14, NUF = 10, ARM_N = 22, ARM_R = 10, FIN_N = 11, FIN_R = 6, PRO_U = 14, PRO_V = 4;
const mul = (A, B) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return r; };
const Rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const ap = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z];
const lerp = (a, b, t) => a + (b - a) * t;
const armRadius = u => { const k = [[0, 5.6], [0.14, 4.6], [0.28, 3.5], [0.41, 3.3], [0.5, 2.9], [0.66, 3.0], [0.85, 2.1], [1, 1.9]]; let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; const t = (u - k[i][0]) / (k[i + 1][0] - k[i][0]); return lerp(k[i][1], k[i + 1][1], t * t * (3 - 2 * t)); };
const fingerRadius = (j, t) => (1.25 - j * 0.07) * (1 - t * 0.72) * (1 + 0.42 * Math.exp(-(((t - 0.36) / 0.045) ** 2)) + 0.36 * Math.exp(-(((t - 0.68) / 0.04) ** 2)) + 0.5 * Math.exp(-((t / 0.05) ** 2)));

export class Wings {
  constructor() {
    this.skinCount = (NU1 + 1) * (NV + 1) + 3 * (NUF + 1) * (NV + 1) + (PRO_U + 1) * (PRO_V + 1);
    this.boneCount = (ARM_N + 1) * (ARM_R + 1) + 4 * (FIN_N + 1) * (FIN_R + 1) + 6 * 7;
    const mk = n => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const at = new THREE.BufferAttribute(new Float32Array(n * 6), 3); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); } g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4), 2)); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(n * 8), 4)); return g; };
    this.skin = mk(this.skinCount); this.bone = mk(this.boneCount);
    this._index(); this.arm = Array.from({ length: ARM_N + 1 }, () => [0, 0, 0]); this.fin = Array.from({ length: 4 }, () => Array.from({ length: NV + 1 }, () => [0, 0, 0]));
    this.tips = [[0, 0, 0], [0, 0, 0]]; this.wrists = [[0, 0, 0], [0, 0, 0]];
    // rest shape gives texture coordinates and the relaxed widths
    this.restW = null; const p = restPose(); this._shape(p, 0, true); this._shape(p, 1, true);
    for (const g of [this.skin, this.bone]) { const P = g.attributes.position.array, U = g.attributes.uv.array; for (let i = 0; i < P.length / 3; i++) { U[i * 2] = (Math.abs(P[i * 3]) - 10) / 94; U[i * 2 + 1] = (P[i * 3 + 2] + 32) / 74; } }
    this.skin.boundingSphere = this.bone.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 130);
  }
  _index() {
    const a = [], b = [];
    for (let s = 0; s < 2; s++) {
      let o = s * this.skinCount; const quad = (list, p, q, r, t, flip) => flip ? list.push(p, r, q, q, r, t) : list.push(p, q, r, q, t, r);
      const grid = (nu, nv, f) => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = o + j * (nu + 1) + i; quad(a, p, p + 1, p + nu + 1, p + nu + 2, f); } o += (nu + 1) * (nv + 1); };
      const m = s === 1; grid(NU1, NV, !m); grid(NUF, NV, !m); grid(NUF, NV, !m); grid(NUF, NV, !m); grid(PRO_U, PRO_V, m);
      o = s * this.boneCount; const tube = (n, r) => { for (let j = 0; j < n; j++) for (let i = 0; i < r; i++) { const p = o + j * (r + 1) + i; quad(b, p, p + 1, p + r + 1, p + r + 2, !m); } o += (n + 1) * (r + 1); };
      tube(ARM_N, ARM_R); for (let k = 0; k < 4; k++) tube(FIN_N, FIN_R); tube(5, 6);
    }
    this.skin.setIndex(a); this.bone.setIndex(b);
  }
  update(right, left) { this._shape(right, 0); this._shape(left, 1); for (const g of [this.skin, this.bone]) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; } }

  _shape(p, side, rest) {
    const sx = side ? -1 : 1, F0 = mul(Rz(p.e0), Rx(p.t0)), F1 = mul(F0, Rz(p.e1)), F2 = mul(F1, mul(Rz(p.e2), Rx(p.t2)));
    const S = [SHOULDER[0], SHOULDER[1] + p.lift, SHOULDER[2]], h = ap(F0, Math.cos(p.a0), 0, Math.sin(p.a0)), f = ap(F1, Math.cos(p.a1), 0, Math.sin(p.a1));
    const E = [S[0] + h[0] * L0, S[1] + h[1] * L0, S[2] + h[2] * L0], W = [E[0] + f[0] * L1, E[1] + f[1] * L1, E[2] + f[2] * L1];
    const U0 = ap(F0, 0, 1, 0), U1 = ap(F1, 0, 1, 0), U2 = ap(F2, 0, 1, 0);
    const G = p.ground - (p.sink || 0), gm = p.groundMix, floor = (v, lift) => { if (gm > 0) { const lim = G + lift, d = Math.max(0, 3 - Math.abs(v[1] - lim)); v[1] = lerp(v[1], Math.max(v[1], lim) + d * d / 12, gm); } return v; };
    // arm centre line, rounded at the elbow
    const bow = 0.2, uE = L0 / (L0 + L1);
    for (let i = 0; i <= ARM_N; i++) {
      const u = i / ARM_N, v = this.arm[i]; let k = Math.min(1, Math.max(0, (u - uE + bow) / (2 * bow)));
      const w = uE - bow, a = u < uE - bow ? u / uE : w / uE, c = u > uE + bow ? (u - uE) / (1 - uE) : bow / (1 - uE);
      for (let q = 0; q < 3; q++) { const A = S[q] + (E[q] - S[q]) * a, C = E[q] + (W[q] - E[q]) * c; v[q] = u < uE - bow ? A : u > uE + bow ? C : (1 - k) * (1 - k) * A + 2 * k * (1 - k) * E[q] + k * k * C; }
      floor(v, 1.6);
    }
    // fingers, each a smooth bending curve
    for (let j = 0; j < 4; j++) for (let i = 0; i <= NV; i++) this._finger(p, F2, U2, W, j, i / NV, floor, this.fin[j][i]);
    const tip = this.fin[0][NV]; this.tips[side][0] = tip[0] * sx; this.tips[side][1] = tip[1]; this.tips[side][2] = tip[2]; this.wrists[side][0] = W[0] * sx; this.wrists[side][1] = W[1]; this.wrists[side][2] = W[2];
    // --- membrane
    const P = this.skin.attributes.position.array, AW = this.skin.attributes.aW.array; let o = side * this.skinCount; const first = o; const put = (x, y, z) => { P[o * 3] = x * sx; P[o * 3 + 1] = y; P[o * 3 + 2] = z; o++; };
    const RW = rest ? (this.restW = this.restW || []) : this.restW; let rw = 0;
    const T = p.time, tipBelly = p.billow;
    // inner panel: flank, arm, last finger, scalloped trailing edge (Coons patch)
    const armAt = u => { const x = u * ARM_N, i = Math.min(ARM_N - 1, x | 0), t = x - i, a = this.arm[i], b = this.arm[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
    const hingeAt = v => { const x = v * (HINGE.length - 1), i = Math.min(HINGE.length - 2, x | 0), t = x - i, a = HINGE[i], b = HINGE[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
    const c00 = this.arm[0], c10 = this.arm[ARM_N], c01 = HINGE[HINGE.length - 1], c11 = this.fin[3][NV], span = Math.hypot(c11[0] - c01[0], c11[1] - c01[1], c11[2] - c01[2]);
    if (rest) RW[60] = span; const slack1 = Math.sqrt(Math.max(0, (RW[60] ** 2 - span ** 2))) * 0.24;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, dl = hingeAt(v), dr = this.fin[3][j];
      const wide = Math.hypot(dl[0] - dr[0], dl[1] - dr[1], dl[2] - dr[2]);
      for (let i = 0; i <= NU1; i++) {
        const u = i / NU1, cu = armAt(u), sc = 4 * u * (1 - u), q = [0, 0, 0];
        for (let k = 0; k < 3; k++) { const edge = lerp(c01[k], c11[k], u) + (lerp(c00[k], c10[k], 0.5 + u * 0.3) - lerp(c01[k], c11[k], 0.5)) * 0.2 * sc; q[k] = (1 - v) * cu[k] + v * edge + (1 - u) * dl[k] + u * dr[k] - ((1 - u) * (1 - v) * c00[k] + u * (1 - v) * c10[k] + (1 - u) * v * c01[k] + u * v * c11[k]); }
        const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.62 + 0.02)) , edgeW = v * v * sc;
        const wave = (Math.sin(T * 6.3 - v * 5 + u * 7) + 0.6 * Math.sin(T * 9.7 - u * 11 + v * 3)) * p.flutter * edgeW * 0.55, b = belly * (tipBelly * 0.105 * wide - slack1 * (0.35 + 0.65 * (1 - Math.min(1, Math.abs(p.billow))))) + wave;
        const ux = lerp(U0[0], U2[0], u), uy = lerp(U0[1], U2[1], u), uz = lerp(U0[2], U2[2], u); q[0] += ux * b; q[1] += uy * b; q[2] += uz * b; floor(q, 0.5 + belly * 2.2);
        if (rest) { const a = o * 4; AW[a] = Math.min(u, 1 - u) * 2; AW[a + 1] = v; AW[a + 2] = 0.55; AW[a + 3] = 0; }
        put(q[0], q[1], q[2]);
      }
    }
    // hand panels between fingers
    for (let g = 3; g > 0; g--) {
      const A = this.fin[g], B = this.fin[g - 1]; const rs = 1 + g;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV; const wide = Math.hypot(A[j][0] - B[j][0], A[j][1] - B[j][1], A[j][2] - B[j][2]); if (rest) RW[g * 20 - 20 + j] = wide; const r0 = RW[g * 20 - 20 + j], slack = Math.sqrt(Math.max(0, r0 * r0 - wide * wide)) * 0.3;
        for (let i = 0; i <= NUF; i++) {
          const u = i / NUF, sc = 4 * u * (1 - u), vv = v * (1 - 0.12 * sc) * NV, k = Math.min(NV - 1, vv | 0), t = vv - k, q = [0, 0, 0];
          for (let c = 0; c < 3; c++) q[c] = lerp(lerp(A[k][c], A[k + 1][c], t), lerp(B[k][c], B[k + 1][c], t), u);
          const belly = Math.pow(Math.sin(Math.PI * u), 0.8) * Math.min(1, v * 1.6) * (1 - 0.35 * v * v);
          const wave = (Math.sin(T * 8.3 - v * 7 + g * 2.1 + u * 4) + 0.5 * Math.sin(T * 13.1 - v * 9 + g + u * 9)) * p.flutter * v * v * sc * 0.5;
          const b = belly * (p.billow * 0.17 * wide - slack * (1 - Math.min(1, Math.abs(p.billow)) * 0.8)) + wave; q[0] += U2[0] * b; q[1] += U2[1] * b; q[2] += U2[2] * b; floor(q, 0.4 + belly * 1.3);
          if (rest) { const a = o * 4; AW[a] = Math.min(u, 1 - u) * 2; AW[a + 1] = v; AW[a + 2] = 1; AW[a + 3] = rs; }
          put(q[0], q[1], q[2]);
        }
      }
    }
    // small sail in front of the elbow
    for (let j = 0; j <= PRO_V; j++) for (let i = 0; i <= PRO_U; i++) {
      const u = i / PRO_U, v = j / PRO_V, a = armAt(u), le = 4 * u * (1 - u), q = [0, 0, 0];
      const r = [c00[0], c00[1], c00[2] - 2.6];
      for (let c = 0; c < 3; c++) { const front = lerp(r[c], c10[c], u); q[c] = lerp(a[c], front, v * 0.9); }
      const b = Math.sin(Math.PI * v) * le * 1.1 * Math.max(0, p.billow); q[0] += U0[0] * b; q[1] += U0[1] * b; q[2] += U0[2] * b; floor(q, 0.8);
      if (rest) { const w = o * 4; AW[w] = 1 - v; AW[w + 1] = 0.2; AW[w + 2] = 0.3; AW[w + 3] = 5; }
      put(q[0], q[1], q[2]);
    }
    this._normals(this.skin, first, this.skinCount, side);
    // --- bones
    const Q = this.bone.attributes.position.array, N = this.bone.attributes.normal.array, BW = this.bone.attributes.aW.array; o = side * this.boneCount;
    const ring = (c, tx, ty, tz, ux, uy, uz, ra, rb, n, w0, w1) => {
      let bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux; const bl = 1 / (Math.hypot(bx, by, bz) || 1); bx *= bl; by *= bl; bz *= bl;
      const nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a); const rr = rest ? 1 : 1; Q[o * 3] = (c[0] + (bx * cs * ra + nx * sn * rb) * rr) * sx; Q[o * 3 + 1] = c[1] + by * cs * ra + ny * sn * rb; Q[o * 3 + 2] = c[2] + bz * cs * ra + nz * sn * rb;
        let mx = bx * cs / ra + nx * sn / rb, my = by * cs / ra + ny * sn / rb, mz = bz * cs / ra + nz * sn / rb; const ml = 1 / (Math.hypot(mx, my, mz) || 1); N[o * 3] = mx * ml * sx; N[o * 3 + 1] = my * ml; N[o * 3 + 2] = mz * ml;
        if (rest) { BW[o * 4] = w0; BW[o * 4 + 1] = w1; BW[o * 4 + 2] = i / n; BW[o * 4 + 3] = ny * sn; } o++; } };
    for (let i = 0; i <= ARM_N; i++) { const u = i / ARM_N, a = this.arm[Math.max(0, i - 1)], b = this.arm[Math.min(ARM_N, i + 1)], l = 1 / (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1), r = armRadius(u); const k = Math.min(1, Math.max(0, (u - 0.3) / 0.25)); ring(i ? this.arm[i] : [this.arm[0][0] - 5, this.arm[0][1] - 0.6, this.arm[0][2] + 0.5], (b[0] - a[0]) * l, (b[1] - a[1]) * l, (b[2] - a[2]) * l, lerp(U0[0], U1[0], k), lerp(U0[1], U1[1], k), lerp(U0[2], U1[2], k), r * 1.18, r * 0.86, ARM_R, u, 0); }
    const c = [0, 0, 0], d = [0, 0, 0], e = [0, 0, 0];
    for (let j = 0; j < 4; j++) for (let i = 0; i <= FIN_N; i++) { const t = i / FIN_N; this._finger(p, F2, U2, W, j, t, floor, c); this._finger(p, F2, U2, W, j, Math.max(0, t - 0.03), floor, d); this._finger(p, F2, U2, W, j, Math.min(1, t + 0.03), floor, e); const l = 1 / (Math.hypot(e[0] - d[0], e[1] - d[1], e[2] - d[2]) || 1), r = i === FIN_N ? 0.06 : fingerRadius(j, t); ring(c, (e[0] - d[0]) * l, (e[1] - d[1]) * l, (e[2] - d[2]) * l, U2[0], U2[1], U2[2], r, r, FIN_R, 1, 0.2 + t); }
    // thumb claw at the wrist
    for (let i = 0; i <= 5; i++) { const t = i / 5, x = 0.35 * t, z = -5.6 * t + 1.6 * t * t, y = 1.2 * t - 1.8 * t * t, q = ap(F2, x * 2.4, y, z), q2 = ap(F2, 0.3, 0.5 - t, -1), r = i === 5 ? 0.05 : 1.25 * (1 - t * 0.8), l = 1 / Math.hypot(...q2); ring(floor([W[0] + q[0], W[1] + q[1], W[2] + q[2]], 0.6), q2[0] * l, q2[1] * l, q2[2] * l, U2[0], U2[1], U2[2], r, r, 6, 1, 3 + t); }
  }
  _finger(p, F, U, W, j, t, floor, out) {
    const L = FL[j], b = p.bend[j] || 1e-4, a = p.f[j] + 0.16 * (t - 0.35), s = Math.abs(b) < 1e-3 ? t : Math.sin(b * t) / b, up = Math.abs(b) < 1e-3 ? 0 : (1 - Math.cos(b * t)) / b, d = ap(F, Math.cos(a), 0, Math.sin(a));
    out[0] = W[0] + (d[0] * s + U[0] * up) * L; out[1] = W[1] + (d[1] * s + U[1] * up) * L; out[2] = W[2] + (d[2] * s + U[2] * up) * L; return floor(out, 0.7);
  }
  _normals(g, first, count, side) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, half = I.length / 2; N.fill(0, first * 3, (first + count) * 3);
    for (let i = side * half; i < (side + 1) * half; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
    }
    for (let i = first; i < first + count; i++) { const l = 1 / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1); N[i * 3] *= l; N[i * 3 + 1] *= l; N[i * 3 + 2] *= l; }
  }
}
