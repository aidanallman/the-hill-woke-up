// The picture people judge. One rig, several shots, and every change between them is a blend, so the move never breaks.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, k) => a + (b - a) * k, ease = (tau, dt) => 1 - Math.exp(-dt / tau);
const turn = (v, h) => { const c = Math.cos(h), s = Math.sin(h), x = v.x * c - v.z * s, z = v.x * s + v.z * c; v.x = x; v.z = z; return v; }; // heading 0 looks down -Z and grows to the right
// a smooth value through [t, v] keys, flat at both ends, no overshoot
export function keys(K) {
  const n = K.length, dim = K[0].length - 1, m = K.map((k, i) => Array.from({ length: dim }, (_, d) => { if (!i || i === n - 1) return 0; const a = (k[d + 1] - K[i - 1][d + 1]) / (k[0] - K[i - 1][0]), b = (K[i + 1][d + 1] - k[d + 1]) / (K[i + 1][0] - k[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }));
  const out = new Array(dim); return t => { if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; for (let d = 0; d < dim; d++) out[d] = (2 * u3 - 3 * u2 + 1) * K[i][d + 1] + (u3 - 2 * u2 + u) * h * m[i][d] + (3 * u2 - 2 * u3) * K[i + 1][d + 1] + (u3 - u2) * h * m[i + 1][d]; return out; };
}
// Title and waking happen on the bright side of the hill, where the sleeping face is. +X is on the left from here.
const TITLE = { land: { p: V(70, 17, -112), l: V(8, 25, -6), fov: 42 }, port: { p: V(75, 18, -121), l: V(17, 28, -6), fov: 54 } };
const RAD = Math.PI / 180;

// chase distance, height, where it looks (up or down) and lens: [landscape, portrait]
export const CHASE = { D: [66, 104], H: [33, 58], L: [-2, 3], F: [51, 70] };

export class Rig {
  constructor(camera, { reduced = false } = {}) {
    this.cam = camera; this.reduced = reduced; this.h = 0; this.r = 0; this.p = 0; this.sp = 45; this.low = 0; this.t = 0; this.shake = 0; this.sv = V(); this.focus = V(); this.near = V(); this.fw = 0; this.tl = 0; this.cm = 0; this.ct = 0; this.ud = 0; this.K = CHASE; this.push = V(); this.y = 0;
    this.shot = { p: V(), l: V(), up: 0, fov: 50 }; this.b = { p: V(), l: V(), up: 0, fov: 50 }; this.hit = { hit: false, push: V(), normal: V(), dist: 0 }; this.o = V(); this.eye = V(); this.a = V(); this.c = V();
  }
  snap(f) { this.h = f.heading; this.r = f.roll; this.p = f.pitch; this.sp = f.speed || 45; this.fw = 0; this.push.set(0, 0, 0); this.low = 0; this.tl = 0; }
  thunder(k = 1) { this.shake = Math.max(this.shake, 0.9 * k); }
  bump(k = 1) { this.shake = Math.max(this.shake, 1.5 * k); }
  portraitness() { return smooth(1.15, 0.62, this.cam.aspect); }

  chase(dt, f, ctx, S) {
    const q = this.portraitness(), a = this.a;
    this.h += (Math.atan2(Math.sin(f.heading - this.h), Math.cos(f.heading - this.h))) * ease(0.42, dt); this.r += (f.roll - this.r) * ease(0.22, dt); this.p += (f.pitch - this.p) * ease(0.5, dt); this.sp += (f.speed - this.sp) * ease(0.9, dt);
    const clear = ctx.clearance ?? 100; this.low += (smooth(52, 16, clear) - this.low) * ease(0.9, dt);
    const fast = clamp((this.sp - 45) / 35, -0.4, 1), storm = ctx.storm || 0;
    this.wd = (this.wd || 0) + ((ctx.wide || 0) - (this.wd || 0)) * ease(1.1, dt);
    // it breathes: low and wide over the cloud, round to the low side in a long turn, where they are hanging on, closer when all is calm
    const calm = (1 - this.low) * (1 - Math.min(1, Math.abs(this.r) * 2.2)) * (1 - this.wd), K = this.K; this.tl += (clamp(f.roll / 0.55, -1, 1) - this.tl) * ease(1.7, dt); this.ud += ((ctx.under || 0) - this.ud) * ease(0.6, dt); this.cm += (calm - this.cm) * ease(2.6, dt); this.ct += dt;
    const tight = ctx.tight || 0, sway = this.reduced ? 0 : Math.sin(this.ct * 0.21) * mix(0.1, 0.17, q) * (1 - Math.abs(this.tl)) * (1 - this.fw), orb = (sway - this.tl * mix(0.3, 0.36, q)) * (1 - 0.55 * tight), hh = this.h + orb, up = Math.max(0, this.p), dn = Math.min(0, this.p);
    const D = mix(K.D[0], K.D[1], q) + fast * 7 - storm * 4 + this.wd * mix(26, 62, q) - this.cm * mix(4, 8, q) + this.low * mix(-2, 6, q), H = mix(K.H[0], K.H[1], q) + up * mix(16, 46, q) - dn * mix(42, 84, q) - this.ud * mix(16, 36, q) - this.low * mix(11, 13, q) - storm * 3 + this.wd * mix(-4, 14, q) - this.cm * 3;
    const base = f.base || f.pos; S.p.copy(turn(a.set(this.r * -5, H, D), hh)).add(base); S.p.y += f.heave * 0.25;
    // the first cloud: trail a little below until the hill is out on top, so the white takes us both and nothing is cut in half
    if (-base.z < 900) { if (base.y < 200) S.p.y = Math.min(S.p.y, Math.max(base.y - 17, 172)); const k = smooth(138, 176, base.y) * (1 - smooth(216, 246, base.y)); S.p.y += (base.y - 17 - S.p.y) * k; }
    // the head stays in the picture however steep it gets
    S.l.copy(turn(a.set(this.r * 9, mix(K.L[0], K.L[1], q) + up * mix(15, 4, q) + dn * 40 + this.ud * 12 + this.low * mix(2, 5, q) + this.wd * mix(6, 4, q), mix(-40, -30, q)), this.h)).add(base);
    // somebody is falling and can still be caught: open the frame toward them
    const want = ctx.fall ? ctx.fallK : 0; this.fw += (want - this.fw) * ease(want > this.fw ? 0.45 : 0.8, dt); if (ctx.fall) this.focus.lerp(ctx.fall, this.fw < 0.05 ? 1 : ease(0.18, dt));
    if (this.fw > 0.002) { const w = this.fw; a.copy(this.focus).sub(S.l); const m = a.length(), lim = mix(46, 30, q); if (m > lim) a.multiplyScalar(lim / m); S.l.addScaledVector(a, 0.62 * w); this.c.copy(this.focus).sub(base); const side = this.c.x * Math.cos(this.h) + this.c.z * Math.sin(this.h); S.p.add(turn(a.set(clamp(-side * 0.12, -10, 10), 12 * w, 13 * w), this.h)); }
    // somebody is sliding or hanging on: lean in a little
    this.nw = this.nw || 0; const nk = ctx.fuss && this.fw < 0.3 ? ctx.fussK : 0; this.nw += (nk - this.nw) * ease(nk > this.nw ? 0.55 : 0.9, dt); if (ctx.fuss) this.near.lerp(ctx.fuss, this.nw < 0.04 ? 1 : ease(0.22, dt)).add(this.c.copy(f.vel).multiplyScalar(this.nw < 0.04 ? 0 : dt * 0.8));
    if (this.nw > 0.003) { a.copy(this.near).sub(S.l); const m = a.length(); if (m > 50) a.multiplyScalar(50 / m); S.l.addScaledVector(a, 0.3 * this.nw); S.p.addScaledVector(this.c.copy(this.near).sub(S.p), 0.17 * this.nw); }
    S.up = this.r * 0.33; S.fov = mix(K.F[0], K.F[1], q) + fast * 7 + this.low * 6; return S;
  }
  title(ctx, S) { const q = this.portraitness(), A = TITLE.land, B = TITLE.port, o = ctx.hill, t = this.t; S.p.lerpVectors(A.p, B.p, q).add(o); S.l.lerpVectors(A.l, B.l, q).add(o); if (!this.reduced) { S.p.x += Math.sin(t * 0.11) * 3.2; S.p.y += Math.sin(t * 0.17 + 1) * 0.7; S.p.z += Math.cos(t * 0.11) * 2.4; } S.up = 0; S.fov = mix(A.fov, B.fov, q); return S; }
  // One unbroken move, all of it on a circle round the hill: in to the eye, a held breath, back past the face while the
  // wings tear out, then wide round the right wing tip and in behind as the second downstroke lifts everybody.
  wakeFrom() { this.w0 = { p: this.shot.p.clone(), l: this.shot.l.clone(), fov: this.shot.fov }; this.wk = null; }
  wake(t, f, ctx, S) {
    const q = this.portraitness(), o = ctx.hill, w0 = this.w0, a = this.a, G = ctx.groundY;
    if (!this.wk) { const e = this.eye.copy(ctx.eye), n = this.c.copy(ctx.eyeOut).setY(0).normalize(), pol = p => [Math.atan2(p.x - o.x, -(p.z - o.z)) / RAD, Math.hypot(p.x - o.x, p.z - o.z)], d = mix(10.6, 14.4, q), s0 = pol(w0.p), e0 = pol(a.copy(e).addScaledVector(n, d * 1.05)), e1 = pol(a.copy(e).addScaledVector(n, d * 0.93)), far = mix(1, 1.2, q);
      this.wk = { ang: keys([[0, s0[0]], [1.15, e0[0]], [2.15, e1[0]], [3.0, 60], [4.5, 34], [5.5, 38], [6.3, 64], [7.0, 101], [7.7, 139], [8.5, 168], [9.6, 180]]), r: keys([[0, s0[1]], [1.15, e0[1]], [2.1, e1[1]], [3.2, 124 * far], [4.6, 152 * far], [5.5, 156 * far], [6.3, 142 * far], [7.0, 132], [7.7, 122], [8.5, 106], [9.6, 88]]),
        y: keys([[0, w0.p.y], [1.15, e.y + 0.75], [2.1, e.y + 0.55], [3.2, G + 11], [4.7, G + 17], [5.5, G + 15], [6.3, G + 24], [7.0, G + 58], [7.7, G + 104], [8.5, G + 134], [9.6, G + 160]]),
        l: keys([[0, ...w0.l.toArray()], [1.05, e.x - n.z * q * -0.5, e.y + 0.1, e.z + n.x * q * -0.5], [2.2, e.x - n.z * q * -0.5, e.y + 0.1, e.z + n.x * q * -0.5]]), lh: keys([[2.4, 1], [3.6, 0.72], [4.7, mix(0.4, 0.62, q)], [6.3, mix(0.34, 0.6, q)], [7.9, 0]]), v: keys([[0, w0.fov], [1.15, 47], [2.2, 45], [3.4, mix(56, 66, q)], [5.6, mix(56, 66, q)], [9, mix(CHASE.F[0], CHASE.F[1], q)]]) }; }
    const W = this.wk, h = this.h * smooth(5.5, 7.5, t), ang = W.ang(t)[0] * RAD + h, r = W.r(t)[0]; S.p.set(f.base.x + Math.sin(ang) * r, W.y(t)[0], f.base.z - Math.cos(ang) * r); S.l.fromArray(W.l(t)); const g = smooth(1.7, 2.3, t) * (1 - smooth(2.4, 3.0, t)); if (g) { a.copy(ctx.eyeNow); S.l.lerp(a, g); } S.fov = W.v(t)[0]; const k = smoother(2.15, 3.3, t); if (k) S.l.lerp(a.set(f.base.x, f.base.y + 9, f.base.z - 8).lerp(ctx.headNow, W.lh(t)[0]), k); S.up = 0; return S;
  }
  home(t, f, ctx, S) { const q = this.portraitness(), h = ctx.home, k = this.homeAt || HOMESHOT, A = k.land, B = k.port; S.p.lerpVectors(A.p, B.p, q); turn(S.p, h.heading || 0).add(h.pos); S.l.lerpVectors(A.l, B.l, q); turn(S.l, h.heading || 0).add(h.pos); if (!this.reduced) { const d = Math.max(0, t - 5); S.p.x += d * 0.35; S.p.z -= d * 0.4; S.p.y -= d * 0.06; } S.up = 0; S.fov = mix(A.fov, B.fov, q); return S; }

  update(dt, f, ctx) {
    this.t += dt; const S = this.shot, B = this.b, ph = ctx.phase;
    if (ph === 'title') { this.title(ctx, S); this.snap(f); }
    else if (ctx.wakeT < 10.2 && this.w0) { const t = ctx.wakeT; this.wake(t, f, ctx, S); if (t < 4.9) this.snap(f); else { this.chase(dt, f, ctx, B); this.#blend(S, B, smoother(7.5, 10.1, t)); } }
    else if (ph === 'landing' || ph === 'settled' || ph === 'card') { const t = ph === 'landing' ? ctx.t : 10 + ctx.t; this.home(t, f, ctx, S); if (t < 6) { this.chase(dt, f, ctx, B); const k = smoother(0.2, 5.6, t); this.#blend(B, S, k); this.#copy(S, B); } }
    else if (ctx.asleep) this.title(ctx, S);
    else if (ph === 'lost') { // the hill sinks away and we stay up here
      if (!this.stay || ctx.t < dt * 1.5) { this.stay = S.p.clone(); this.sl = S.l.clone(); this.sf = S.fov; } S.p.copy(this.stay); S.p.y += ctx.t * 2.2; this.a.copy(f.base).setY(Math.max(f.base.y, ctx.cloudY + 4)); this.sl.lerp(this.a, ease(1.1, dt)); S.l.copy(this.sl); S.up *= Math.exp(-dt); S.fov = this.sf; }
    else this.chase(dt, f, ctx, S);
    const c = this.cam; c.position.copy(S.p);
    // never through a rock, never under the ground
    if (ctx.world && ctx.world.collide && (ph === 'play' || ph === 'lost')) { const h = ctx.world.collide(c.position, 9, this.hit) || this.hit; this.a.copy(h.hit ? h.push : this.a.set(0, 0, 0)); this.push.lerp(this.a, ease(h.hit ? 0.09 : 0.5, dt)); c.position.add(this.push); } else this.push.multiplyScalar(Math.exp(-dt * 3));
    if (ctx.ground && (ph !== 'play' || ctx.wakeT < 11) && (ph !== 'lost' || ctx.asleep)) c.position.y = Math.max(c.position.y, ctx.ground(c.position.x, c.position.z) + 2.2);
    this.shake *= Math.exp(-dt * 2.6); let sx = 0, sy = 0; if (this.shake > 0.004 && !this.reduced) { const t = this.t; sx = (Math.sin(t * 43) + Math.sin(t * 71 + 2)) * 0.5 * this.shake; sy = (Math.sin(t * 53 + 1) + Math.sin(t * 83)) * 0.5 * this.shake; c.position.x += sx * 0.5; c.position.y += sy * 0.5; }
    c.up.set(0, 1, 0); this.a.copy(S.l); this.a.x += sx * 0.35; this.a.y += sy * 0.35; c.lookAt(this.a); if (S.up || this.shake > 0.01) c.rotateZ(-(this.reduced ? S.up * 0.6 : S.up) + sx * 0.004);
    if (Math.abs(c.fov - S.fov) > 0.01) { c.fov = S.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  #blend(A, B, k) { A.p.lerp(B.p, k); A.l.lerp(B.l, k); A.up = mix(A.up, B.up, k); A.fov = mix(A.fov, B.fov, k); }
  #copy(A, B) { A.p.copy(B.p); A.l.copy(B.l); A.up = B.up; A.fov = B.fov; }
}
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const HOMESHOT = { land: { p: V(-74, 31, 88), l: V(17, 19, -22), fov: 39 }, port: { p: V(-70, 42, 104), l: V(13, 23, -20), fov: 50 } };
