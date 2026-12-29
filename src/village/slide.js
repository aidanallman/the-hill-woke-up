// The slide: a flat little physics of everything loose on a tilting hill.
// ---------------------------------------------------------------- tuning, all of it
// deg    lean at which it starts to lose its grip (degrees)     hold   seconds of that before it really goes
// drag   sliding friction once it is moving (0 is ice)          mass   who shoves whom
// cling  seconds it can hang off the rim (steeper runs out faster)       walk  speed going home
const D = d => Math.tan(d * Math.PI / 180);
export const TUNE = {
  gravity: 9.8,
  // The steps of a steady lean: look 9 degrees (heads turn), deg * scrabble about 15 (feet go), deg about 20 (slides), then the rim.
  look: D(9), scrabble: 0.75, creep: 0.42,
  pitchShare: 0.5,       // nose up and nose down count for this much of a sideways lean, so dives stay fun
  domeShare: 0.22,       // how much the hill's own roundness pulls outward
  joltPush: 1.5, joltGrip: 0.055, joltHop: 0.34,
  settle: 0.62,          // below this share of its grip a thing stops and gets its feet back
  climbBack: D(13),      // lean outward less than this and clinging things scramble up again
  wallPatience: 0.8,     // how long a wall holds something that is pressed against it (longer at gentle leans)
  graceSpeed: 9.5,       // nothing slides faster than this
  grace: 2.2,            // seconds a neighbour who was just caught keeps its feet whatever happens
  // whipping from side to side: above this roll rate (radians a second) everything loose goes up like popcorn
  toss: { from: 1.35, up: 4.2, base: 0.35, rough: 0.9, across: 1.5, out: 2.4, loose: 1.75 },   // loose: hands at the rim let go above this
  kinds: {
    sheep:   { deg: 20,   hold: 0.50, drag: 0.24, mass: 1,   r: 0.62, cling: 1.6, walk: 2.6 },
    person:  { deg: 21.5, hold: 0.58, drag: 0.27, mass: 1.2, r: 0.42, cling: 1.8, walk: 2.6 },
    bath:    { deg: 20.5, hold: 0.50, drag: 0.17, mass: 2.4, r: 0.85, cling: 1.5, walk: 1.9 },
    cart:    { deg: 17.5, hold: 0.40, drag: 0.07, mass: 3,   r: 1.0,  cling: 1.3, walk: 1.7 },
    piano:   { deg: 19.5, hold: 0.45, drag: 0.12, mass: 4.5, r: 0.95, cling: 1.4, walk: 1.5 },
    pig:     { deg: 20,   hold: 0.45, drag: 0.19, mass: 1.7, r: 0.6,  cling: 1.6, walk: 2.8 },
    dog:     { deg: 36,   hold: 0.60, drag: 0.36, mass: 0.8, r: 0.42, cling: 2.6, walk: 5.8 },
    cow:     { deg: 26,   hold: 0.95, drag: 0.16, mass: 9,   r: 1.05, cling: 1.6, walk: 1.6 },
    chimney: { deg: 22,   hold: 0.10, drag: 0.24, mass: 2,   r: 0.55, cling: 1.0, walk: 1.5, topple: 43, wobble: 1.7 },
    bell:    { deg: 22,   hold: 0.10, drag: 0.20, mass: 3,   r: 0.7,  cling: 1.1, walk: 1.4, topple: 46, wobble: 2.1 },
    furniture: { deg: 21, hold: 0.50, drag: 0.22, mass: 1.8, r: 0.75, cling: 1.6, walk: 1.9 },
  },
  as: { goat: 'sheep', cloudsheep: 'sheep', postman: 'person', granny: 'furniture', boat: 'furniture', hens: 'person', bed: 'furniture', cat: 'furniture' },
};
// ----------------------------------------------------------------
import { rng } from '../shared/rng.js';
import { BACK, backHeight, backR } from '../shared/back.js';
import { colliders, TREE } from './plan.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, G = TUNE.gravity;
const NX = 44, NZ = 68, OX = -22, OZ = -34; // one metre walking map

export class Slide {
  constructor(seed = 1, big = 1) { this.seed = seed; this.wide = 1 + (big - 1) * 0.6; this.rate = 0; this.swing = 0; this.whip = 0; this.rough = 0; this.tossed = 0; this.C = colliders(); this.items = []; this.t = 0; this.events = []; this.fallen = []; this.puffs = []; this.trouble = 0; this.a = { x: 0, z: 0 }; this.lx = 0; this.lz = 0; this.gy = 1; this.blocked = this.#map(); this.fields = new Map(); this.grabbed = new Set(); this.R = rng(seed * 101 + 9); this.jm = 0; }
  #map() { const b = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = OX + i + 0.5, z = OZ + j + 0.5; if (backR(x, z) > 0.97) { b[j * NX + i] = 2; continue; } for (const c of this.C) if (this.#pen(c, x, z, 0.42, null)) { b[j * NX + i] = 1; break; } } return b; }
  // distance-to-home over the map, made once per home when somebody first needs it
  field(s) { let f = this.fields.get(s.id); if (f) return f; f = new Float32Array(NX * NZ).fill(1e9); const q = [], put = (i, j, d) => { const k = j * NX + i; if (d < f[k]) { f[k] = d; q.push(k); } }; put(clamp(Math.floor(s.hx - OX), 0, NX - 1), clamp(Math.floor(s.hz - OZ), 0, NZ - 1), 0);
    for (let n = 0; n < q.length; n++) { const k = q[n], i = k % NX, j = (k - i) / NX, d = f[k]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX || y >= NZ) continue; const kk = y * NX + x; if (this.blocked[kk] === 1 && d > 1.5) continue; if (a && b && (this.blocked[j * NX + x] === 1 || this.blocked[y * NX + i] === 1) && d > 1.5) continue; put(x, y, d + (a && b ? 1.414 : 1) + (this.blocked[kk] === 2 ? 2 : 0)); } } this.fields.set(s.id, f); return f; }
  // push a circle out of a collider. fills out {nx, nz, d}; returns true on touch
  #pen(c, x, z, r, o) {
    let dx, dz, d, R; if (c.t === 'cir') { dx = x - c.x; dz = z - c.z; d = Math.hypot(dx, dz); R = c.r + r; if (d >= R) return false; if (o) { o.nx = dx / (d || 1); o.nz = d ? dz / d : 1; o.d = R - d; } return true; }
    if (c.t === 'cap') { const ex = c.x2 - c.x, ez = c.z2 - c.z, t = clamp(((x - c.x) * ex + (z - c.z) * ez) / (ex * ex + ez * ez), 0, 1); dx = x - c.x - ex * t; dz = z - c.z - ez * t; d = Math.hypot(dx, dz); R = c.r + r; if (d >= R) return false; if (o) { o.nx = dx / (d || 1); o.nz = d ? dz / d : 1; o.d = R - d; } return true; }
    const px = x - c.x, pz = z - c.z, u = px * c.c - pz * c.s, v = px * c.s + pz * c.c, qu = clamp(u, -c.hw, c.hw), qv = clamp(v, -c.hd, c.hd); let du = u - qu, dv = v - qv; d = Math.hypot(du, dv); if (d >= r) return false; if (!o) return true;
    if (d < 1e-5) { const a = c.hw - Math.abs(u), b = c.hd - Math.abs(v); if (a < b) { du = Math.sign(u) || 1; dv = 0; o.d = a + r; } else { du = 0; dv = Math.sign(v) || 1; o.d = b + r; } } else { du /= d; dv /= d; o.d = r - d; } o.nx = du * c.c + dv * c.s; o.nz = -du * c.s + dv * c.c; return true;
  }
  free(x, z, r) { for (const c of this.C) if (this.#pen(c, x, z, r, null)) return false; for (const s of this.items) if (s.mode !== 'gone' && Math.hypot(s.hx - x, s.hz - z) < r + s.k.r + 0.55) return false; return backR(x, z) < 0.88; }
  nearestFree(x, z, r) { for (let k = 0; k < 400; k++) { const a = k * 2.39996, q = 0.16 * Math.sqrt(k) * 2.2; const X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (this.free(X, Z, r)) return [X, Z]; } return [x, z]; }
  add(id, kind, x, z, o = {}) {
    const kk = TUNE.kinds[TUNE.as[kind] || kind], k = this.wide === 1 || o.perch ? kk : { ...kk, r: kk.r * this.wide }, R = rng(this.seed * 977 + id * 131 + 5); const [hx, hz] = o.perch ? [x, z] : this.nearestFree(x, z, k.r);
    const s = { id, kind, k, R, hx, hz, hyaw: o.yaw ?? R() * 6.28, grip: D(k.deg + (R() - 0.5) * 3.4), perch: o.perch || null, calmOne: o.calm, taken: false }; this.items.push(s); this.place(s); return s;
  }
  place(s) { Object.assign(s, { x: s.hx, z: s.hz, vx: 0, vz: 0, y: s.perch ? s.perch.y - backHeight(s.hx, s.hz) : 0, vy: 0, yaw: s.hyaw, mode: s.perch ? 'perch' : 'calm', slip: 0, load: 0, clingT: 0, t: 0, press: 0, pass: 0, wob: 0, wait: 1 + s.R() * 7, tx: s.hx, tz: s.hz, sq: 0, sqv: 0, said: -9, spin: 0, roll: 0, speed: 0, post: null, tired: 0, joy: 0, crashT: 0, tip: 0, safe: 0, popT: -1, tossed: false, doom: false, peek: 0 }); }
  event(type, s, extra) { this.events.push({ type, s, ...extra }); }
  puff(type, x, y, z, n = 1, vx = 0, vz = 0) { if (this.puffs.length < 90) this.puffs.push({ type, x, y, z, n, vx, vz }); }

  // down: unit vector of gravity in hill space, jolt: sudden shove in hill space
  // rate: roll rate in radians a second, right side going down is plus
  update(dt, down, jolt, rate = 0) {
    const n = Math.max(1, Math.ceil(dt / 0.0168 - 0.01)), h = dt / n; this.lx = down.x; this.lz = down.z * TUNE.pitchShare; this.gy = Math.max(0.35, Math.abs(down.y)); const jm = jolt ? Math.hypot(jolt.x, jolt.y, jolt.z) : 0;
    this.jx = jolt ? -jolt.x * TUNE.joltPush : 0; this.jz = jolt ? -jolt.z * TUNE.joltPush : 0; this.kick = jm > this.jm + 1.2 ? jm : 0; this.jm = jm; this.jolting = jm;
    this.rough = Math.max(0, this.rough - dt); this.#whip(rate); for (let i = 0; i < n; i++) { this.#step(h); this.kick = 0; }
    let tr = 0, sk = 0; for (const s of this.items) { if (s.mode === 'cling') tr = Math.max(tr, 1); else if (s.mode === 'skid' || s.mode === 'grab') sk++; else if (s.mode === 'worried') tr = Math.max(tr, 0.3); } this.trouble = Math.max(tr, sk ? Math.min(0.95, 0.5 + sk * 0.05) : 0);
  }
  // One swing of the hill is one toss. A fast change of side throws everybody loose, a little apart from each other.
  #whip(rate) {
    const T = TUNE.toss, w = Math.abs(rate), d = Math.sign(rate); this.rate = rate; if (w < T.from * 0.7 || d !== this.whipDir) this.whip = 0;
    if (w > T.from && !this.whip) { this.whipDir = d; this.swing++; this.tossed = 0; for (const s of this.items) if (/calm|worried|skid|daze|home|grab|climb|cling/.test(s.mode)) s.popT = s.R() * 0.24; else if (s.mode === 'perch') s.wob += 0.22; }
    if (w > T.from) this.whip = Math.max(this.whip, w), this.rough = T.rough;
  }
  #pop(s) {
    const T = TUNE.toss, w = Math.max(T.from, this.whip || Math.abs(this.rate)), d = this.whipDir || 1; if (s.mode === 'cling') { if (w < T.loose || this.soft) return; const l = Math.hypot(s.x / 361, s.z / 961) || 1; this.#over(s, s.x / 361 / l, s.z / 961 / l); return; }
    if (s.post) { this.grabbed.delete(s.post); s.post = null; } const heavy = s.k.mass > 6 ? 0.55 : s.k.mass > 2 ? 0.8 : 1; s.mode = 'air'; s.t = 0; s.tossed = true; s.y = Math.max(s.y, 0.02); s.vy = T.up * (w - T.from + T.base) * (0.75 + s.R() * 0.6) * heavy + 1.6; s.vx = d * w * T.across * (0.25 + s.R() * 0.9) + s.x / 19 * T.out; s.vz = (s.R() - 0.5) * 3.4 + s.z / 31 * T.out * 0.7; s.spin = (s.R() < 0.5 ? -1 : 1) * (3 + s.R() * 4) * (heavy < 1 ? 0.3 : 1); s.pass = 0.8; s.joy = 0; this.tossed++; this.puff('dust', s.x, 0.1, s.z, 1); if (this.tossed === 1) this.event('toss', s);
  }
  // the n loose ones nearest the rim on this side go over at once. side -1 left, 1 right
  knock(n, side) {
    const sd = Math.sign(side) || 1, out = [], rim = s => 19 * Math.sqrt(Math.max(0.02, 1 - (s.z / 31) ** 2)) * sd, L = this.items.filter(s => !/gone|held|leap/.test(s.mode) && !s.doom).map(s => ({ s, d: Math.max(0, (rim(s) - s.x) * sd) })); for (const q of L) q.v = q.d + (q.s.kind === 'sheep' ? 0 : q.s.mode === 'perch' || /bell|chimney/.test(q.s.kind) ? 500 : q.s.kind === 'dog' ? 60 : 5) + (q.s.safe > 0 ? 40 : 0); L.sort((a, b) => a.v - b.v || a.s.id - b.s.id);
    for (const { s, d } of L.slice(0, n)) { if (s.post) { this.grabbed.delete(s.post); s.post = null; } const t = Math.min(0.95, Math.max(0.42, d / 17)) + out.length * 0.05; Object.assign(s, { mode: 'air', t: 0, doom: true, tossed: true, vx: sd * (d + 1.2) / t, vz: (s.R() - 0.5) * 3, vy: 7 * t + 1.2, spin: 4 + s.R() * 4, joy: 0, safe: 0, popT: -1 }); s.y = Math.max(s.y, 0.05); this.puff('dust', s.x, 0.2, s.z, 4); this.puff('grass', s.x, 0.2, s.z, 4); out.push(s.id); }
    return out;
  }
  #step(h) {
    this.t += h; const I = this.items, T = TUNE, o = { nx: 0, nz: 0, d: 0 }; let skidSheep = null, sd = 1e9; const dog = I.find(s => s.kind === 'dog' && s.mode !== 'gone');
    for (const s of I) {
      if (s.mode === 'gone' || s.mode === 'held') continue; const k = s.k; s.t += h; s.crashT -= h; s.joy = Math.max(0, s.joy - h); s.safe = Math.max(0, s.safe - h); if (s.popT >= 0) { s.popT -= h; if (s.popT < 0 && !s.safe) { this.#pop(s); if (s.mode === 'gone') continue; } } s.sqv += (-s.sq * 260 - s.sqv * 13) * h; s.sq += s.sqv * h;
      const r = backR(s.x, s.z), dr = 1.24 * T.domeShare * BACK.crown; // slope of the dome, pulling outward
      const ax = G * (this.lx + dr * s.x / 361) + this.jx, az = G * (this.lz + dr * s.z / 961) + this.jz, pull = Math.hypot(ax, az), lean = pull / (G * this.gy); s.lean = lean; s.dx = pull ? ax / pull : 0; s.dz = pull ? az / pull : 0; const over = s.safe > 0 ? Math.min(0.5, lean / s.grip) : lean / s.grip; s.peek = Math.hypot(this.lx, this.lz) / this.gy > T.look ? 1 : 0;
      if (this.kick && s.mode !== 'perch' && s.mode !== 'cling' && s.mode !== 'air') { s.vy = this.kick * T.joltHop * (0.7 + s.R() * 0.6); s.y = 0.01; if (s.mode === 'calm' || s.mode === 'home') { s.mode = 'worried'; s.t = 0; } s.slip += this.kick * T.joltGrip; }
      if (s.y > 0 || s.vy > 0) if (s.mode !== 'air' && s.mode !== 'perch') { s.vy -= 15 * h; s.y += s.vy * h; if (s.y <= 0) { s.y = 0; s.sqv -= Math.min(6, -s.vy) * 1.1; s.vy = 0; } }
      switch (s.mode) {
        case 'perch': { const lim = D(k.topple); s.tip = clamp((lean - 0.42) / (lim - 0.42), 0, 1.3); if (lean > lim || this.jolting > 3) s.wob += h * (lean > lim ? lean / lim : 0.5); else s.wob = Math.max(0, s.wob - h * 0.8); if (this.kick) s.sqv -= 2.5;
          if (s.wob > k.wobble) { s.mode = 'air'; s.t = 0; s.vx = s.dx * 3.4; s.vz = s.dz * 3.4; s.vy = 2.6; s.pass = 1.6; s.spin = 2.2; this.event('skid', s); this.event('crash', s); this.puff('brick', s.x, s.y + backHeight(s.x, s.z), s.z, 6); } break; }
        case 'calm': case 'worried': {
          if (over > 1) s.slip += h * (1 + (over - 1) * 3.2); else s.slip = Math.max(0, s.slip - h * 1.6);
          if (s.mode === 'calm' && (over > T.scrabble || this.jolting > 1.4)) { s.mode = 'worried'; s.t = 0; if (this.t - s.said > 4) { s.said = this.t; this.event('worried', s); } } else if (s.mode === 'worried' && over < 0.6 && s.t > 0.9 && this.jolting < 0.6) { s.mode = 'calm'; s.wait = 0.6 + s.R() * 3; if (Math.hypot(s.x - s.hx, s.z - s.hz) > 1.8) this.#homeward(s, 0.2); }
          if (s.slip > k.hold) { this.#skid(s); break; }
          if (s.mode === 'worried') { const cr = s.kind === 'dog' ? 0 : clamp((over - T.scrabble) / (1 - T.scrabble), 0, 1) * T.creep, e = 1 - Math.exp(-h * 9); s.vx += (s.dx * cr - s.vx) * e; s.vz += (s.dz * cr - s.vz) * e; s.tx = s.x; s.tz = s.z; if (cr > 0.05) { if (/sheep|person|pig|cow/.test(s.kind)) this.#turn(s, Math.atan2(s.dx, s.dz), h * 2.5); if (s.R() < h * 3) this.puff(s.R() < 0.6 ? 'grass' : 'dust', s.x, 0.1, s.z, 1, s.dx, s.dz); } }
          else if (s.kind === 'dog' ) { /* the dog is steered below */ } else if (!/cart|piano|chimney|bell|bath/.test(s.kind)) { s.wait -= h; const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz); if (this.asleep) s.wait = Math.max(s.wait, 2); if (s.wait < 0 && d < 0.15) { const a = s.R() * 6.28, q = 0.6 + s.R() * 1.5; const nx = s.hx + Math.cos(a) * q, nz = s.hz + Math.sin(a) * q; s.wait = 3 + s.R() * 9; let ok = backR(nx, nz) < 0.88; for (const c of this.C) if (ok && this.#pen(c, nx, nz, k.r + 0.1, null)) ok = false; if (ok) { s.tx = nx; s.tz = nz; } }
            const w = d > 0.12 ? 0.85 : 0; s.vx += ((d ? dx / d : 0) * w - s.vx) * Math.min(1, h * 5); s.vz += ((d ? dz / d : 0) * w - s.vz) * Math.min(1, h * 5); if (w) this.#turn(s, Math.atan2(-dx, -dz), h * 4); if (d > 0.12 && s.wait < 0) { s.tx = s.x; s.tz = s.z; } } else { s.vx = s.vz = 0; }
          break; }
        case 'skid': {
          const v = Math.hypot(s.vx, s.vz), f = (over < 1 ? s.grip * 1.15 : k.drag) * G * this.gy; let nvx = s.vx + ax * h, nvz = s.vz + az * h; const nv = Math.hypot(nvx, nvz), red = Math.min(nv, f * h); if (nv > 0) { nvx -= nvx / nv * red; nvz -= nvz / nv * red; } const dg = Math.exp(-h * 0.22); s.vx = nvx * dg; s.vz = nvz * dg; const sp = Math.hypot(s.vx, s.vz); if (sp > T.graceSpeed) { s.vx *= T.graceSpeed / sp; s.vz *= T.graceSpeed / sp; } s.speed = sp;
          if (s.kind === 'cart') this.#turn(s, Math.atan2(-s.dx, -s.dz), h * 2.2); else if (s.kind === 'cow') this.#turn(s, Math.atan2(-s.dx, -s.dz) + 1.4, h * 1.2); else if (s.kind === 'pig') s.yaw += h * sp * 0.9; else if (/chimney|bell|piano/.test(s.kind)) s.yaw += h * sp * 0.25 * (s.id % 2 ? 1 : -1); else if (!s.calmOne) this.#turn(s, Math.atan2(s.dx, s.dz), h * 7);
          if (s.R() < h * (4 + sp * 3)) this.puff(s.R() < 0.55 ? 'dust' : 'grass', s.x + (s.R() - 0.5) * k.r, 0.15, s.z + (s.R() - 0.5) * k.r, 1, -s.vx * 0.2, -s.vz * 0.2);
          if (over < T.settle && sp < 0.5) this.#homeward(s, 0.5 + s.R() * 0.9); else if (over < 1 && sp < 0.12) { s.mode = 'worried'; s.slip = k.hold * 0.5; s.t = 0; }
          if (s.kind === 'person' && sp > 0.8 && s.tired <= 0) for (const c of this.C) if (c.grab && !this.grabbed.has(c) && Math.hypot(s.x - c.x, s.z - c.z) < c.r + 0.75) { this.grabbed.add(c); s.post = c; s.mode = 'grab'; s.t = 0; s.vx = s.vz = 0; this.event('cling', s, { post: true }); break; } s.tired = Math.max(0, s.tired - h);
          if (s.kind === 'sheep' && dog) { const d = Math.hypot(s.x - dog.x, s.z - dog.z); if (d < sd) { sd = d; skidSheep = s; } }
          break; }
        case 'grab': { const c = s.post; const q = c.r + 0.35; const e = Math.min(1, h * 10); s.x += (c.x + s.dx * q - s.x) * e; s.z += (c.z + s.dz * q - s.z) * e; this.#turn(s, Math.atan2(s.dx, s.dz), h * 8); if (over < 0.7) { this.grabbed.delete(c); s.post = null; this.#homeward(s, 0.8); } else if (s.t > 4.5 + s.R() * 0.02) { this.grabbed.delete(c); s.post = null; s.tired = 2.5; s.mode = 'skid'; s.t = 0; } break; }
        case 'cling': { const l = Math.hypot(s.x / 361, s.z / 961) || 1, ox = s.x / 361 / l, oz = s.z / 961 / l, out = (ax * ox + az * oz) / (G * this.gy); this.#turn(s, Math.atan2(ox, oz), h * 12); s.vx = s.vz = 0; const rr = backR(s.x, s.z), e = 1 + (1.03 / rr - 1) * Math.min(1, h * 9); s.x *= e; s.z *= e;
          if (out < T.climbBack) { s.press += h; if (s.press > 0.22) { s.mode = 'climb'; s.t = 0; this.event('safe', s); } } else { s.press = 0; s.clingT -= h * clamp(out / 0.6, 0.7, 1.35); if (this.soft) s.clingT = Math.max(s.clingT, 0.8); if (s.clingT <= 0) this.#over(s, ox, oz); } break; }
        case 'climb': { const q = 1 - h * 0.24; s.x *= q; s.z *= q; if (backR(s.x, s.z) < 0.9) this.#homeward(s, 0.4); break; }
        case 'air': { s.vy -= 14 * h; if (s.doom && s.y <= 0.05 && s.vy < 0) { s.vy = 4; s.vx = Math.sign(s.vx || 1) * Math.max(9, Math.abs(s.vx)); } s.y += s.vy * h; s.vx += ax * h * 0.35; s.vz += az * h * 0.35; s.roll += s.spin * h; if (s.y <= 0 && s.vy < 0) { const hit = -s.vy; s.y = 0; s.sqv -= Math.min(9, hit) * 1.3; this.puff('dust', s.x, 0.1, s.z, Math.min(5, 1 + hit | 0)); if (hit > 3) { s.vy = s.joy && s.safe > TUNE.grace - 0.5 ? 6.6 : hit * (s.joy ? 0.48 : 0.36); s.vx *= 0.7; s.vz *= 0.7; s.spin *= 0.5; if (s.crashT < 0 && /cart|piano|chimney|bell|cow|bath/.test(s.kind)) { s.crashT = 0.5; this.event('crash', s); } } else { s.vy = 0; s.spin = 0; s.roll = 0; s.tossed = false; if (!s.safe && lean > s.grip * 0.9) this.#skid(s); else this.#homeward(s, s.joy ? 1.1 : 0.5); } } break; }
        case 'daze': { s.vx *= Math.exp(-h * 8); s.vz *= Math.exp(-h * 8); if (over > 1) { s.slip += h * 1.5; if (s.slip > k.hold) this.#skid(s); } else if (s.t > s.wait) { s.mode = 'home'; s.t = 0; } break; }
        case 'home': {
          if (over > 1) { s.slip += h * (1 + (over - 1) * 3); if (s.slip > k.hold) { this.#skid(s); break; } } else s.slip = Math.max(0, s.slip - h);
          const d = Math.hypot(s.hx - s.x, s.hz - s.z), slow = over > 0.7 ? 0.35 : 1; let tx = s.hx, tz = s.hz;
          if (d > 1.6) { const f = this.field(s); let bi = clamp(Math.floor(s.x - OX), 0, NX - 1), bj = clamp(Math.floor(s.z - OZ), 0, NZ - 1); for (let st = 0; st < 2; st++) { let b = f[bj * NX + bi], ni = bi, nj = bj; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const x = bi + a, y = bj + c; if (x < 0 || y < 0 || x >= NX || y >= NZ) continue; const v = f[y * NX + x]; if (v < b) { b = v; ni = x; nj = y; } } bi = ni; bj = nj; } tx = OX + bi + 0.5; tz = OZ + bj + 0.5; }
          const dx = tx - s.x, dz = tz - s.z, l = Math.hypot(dx, dz) || 1, w = k.walk * slow * Math.min(1, 0.35 + d * 0.6); s.vx += (dx / l * w - s.vx) * Math.min(1, h * 6); s.vz += (dz / l * w - s.vz) * Math.min(1, h * 6); this.#turn(s, Math.atan2(-s.vx, -s.vz), h * 6);
          if (d < 0.3 || s.t > 26) { if (s.perch) { s.mode = 'leap'; s.t = 0; s.lx = s.x; s.lz = s.z; } else { s.mode = 'calm'; s.tx = s.x; s.tz = s.z; s.wait = 2 + s.R() * 5; if (s.t > 26) { s.x = s.hx; s.z = s.hz; } } } break; }
        case 'leap': { const t = Math.min(1, s.t / 0.9), py = s.perch.y - backHeight(s.hx, s.hz); s.x = s.lx + (s.hx - s.lx) * t; s.z = s.lz + (s.hz - s.lz) * t; s.y = py * t + Math.sin(t * Math.PI) * 2.2; s.yaw += h * 7 * (1 - t); if (t >= 1) { s.mode = 'perch'; s.wob = 0; s.y = py; s.yaw = s.hyaw; s.sqv -= 6; s.vx = s.vz = 0; } break; }
      }
      if (s.mode === 'gone') continue; if (/perch|leap|grab|cling|climb/.test(s.mode)) continue;
      s.x += s.vx * h; s.z += s.vz * h; s.pass = Math.max(0, s.pass - h);
      // houses, walls, trees
      const slack = s.mode === 'home' || s.mode === 'calm' ? 0.6 : 1; let touching = false;
      if (!s.doom) for (const c of this.C) { if (s.pass > 0 && (c.id === 'wall' || c.id === 'fence' || s.perch)) continue; if (s.y > c.h) continue; if (Math.abs(s.x - c.x) > 9 || Math.abs(s.z - c.z) > 9) continue; if (!this.#pen(c, s.x, s.z, k.r * slack, o)) continue; s.x += o.nx * o.d; s.z += o.nz * o.d; const vn = s.vx * o.nx + s.vz * o.nz; if (vn < 0) { if (vn < -2.6 && s.crashT < 0) { s.crashT = 0.45; s.sqv -= Math.min(6, -vn) * 0.9; this.event('crash', s, { force: -vn }); this.puff(c.id === 'hay' ? 'straw' : 'dust', s.x - o.nx * k.r, 0.4, s.z - o.nz * k.r, 3); } const e = c.id === 'hay' ? 0.6 : 0.24; s.vx -= o.nx * vn * (1 + e); s.vz -= o.nz * vn * (1 + e); }
        if ((c.id === 'wall' || c.id === 'fence') && s.mode === 'skid') { touching = true; s.press += h * lean * Math.max(0.3, -(s.dx * o.nx + s.dz * o.nz)) * (k.mass > 6 ? 2 : 1); if (s.press > T.wallPatience) { s.press = 0; s.pass = 0.9; s.mode = 'air'; s.t = 0; s.vy = 4.3; s.spin = k.mass < 2 ? 5 : 0; s.vx = -o.nx * 3.2; s.vz = -o.nz * 3.2; } } }
      if (!touching && s.mode === 'skid') s.press = Math.max(0, s.press - h * 0.5);
      if (s.mode === 'air' && s.tossed) { const rr = backR(s.x, s.z); if (rr > 1 && this.soft && !s.doom) { Object.assign(s, { mode: 'cling', t: 0, y: 0, vy: 0, roll: 0, spin: 0, press: 0, tossed: false, clingT: s.k.cling }); this.event('cling', s); continue; } // soft: early on everybody catches the rim
        if (rr > 1 && (s.doom || s.y <= 0.35 || rr > 1.14)) { const l = Math.hypot(s.x / 361, s.z / 961) || 1; this.#over(s, s.x / 361 / l, s.z / 961 / l); continue; } }
      else if (backR(s.x, s.z) > 1.0 && (s.mode === 'skid' || s.mode === 'air' && s.y < 0.6 || s.mode === 'worried' || s.mode === 'daze')) { s.mode = 'cling'; s.t = 0; s.y = 0; s.vy = 0; s.roll = 0; s.spin = 0; s.press = 0; s.clingT = k.cling; this.event('cling', s); this.puff('grass', s.x, 0.1, s.z, 4); }
      else if (backR(s.x, s.z) > 0.93 && (s.mode === 'home' || s.mode === 'calm')) { const q = 0.93 / backR(s.x, s.z); s.x *= q; s.z *= q; }
    }
    // each other: pile-ups
    for (let i = 0; i < I.length; i++) { const a = I[i]; if (/gone|held|perch|leap|cling|grab|climb/.test(a.mode)) continue; for (let j = i + 1; j < I.length; j++) { const b = I[j]; if (/gone|held|perch|leap|climb/.test(b.mode)) continue; const dx = b.x - a.x, dz = b.z - a.z, R = (a.k.r + b.k.r) * (a.mode === 'home' || b.mode === 'home' ? 0.7 : 1); if (Math.abs(dx) > R || Math.abs(dz) > R || Math.abs(a.y - b.y) > 1.3) continue; const d = Math.hypot(dx, dz) || 0.01; if (d >= R) continue; const nx = dx / d, nz = dz / d, fixed = b.mode === 'cling' || b.mode === 'grab', ma = 1 / a.k.mass, mb = fixed ? 0 : 1 / b.k.mass, m = ma + mb, p = (R - d) * 0.6; a.x -= nx * p * ma / m; a.z -= nz * p * ma / m; b.x += nx * p * mb / m; b.z += nz * p * mb / m; const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0) { const J = -rv * 1.3 / m; a.vx -= nx * J * ma; a.vz -= nz * J * ma; b.vx += nx * J * mb; b.vz += nz * J * mb; if (rv < -2 && (/skid|air/.test(a.mode) || /skid|air/.test(b.mode))) for (const [s, q] of [[a, b], [b, a]]) { s.sqv -= Math.min(5, -rv); if (s.mode !== 'skid' && s.mode !== 'air' && s.mode !== 'cling' && s.mode !== 'grab' && /skid|air/.test(q.mode) && q.k.mass * -rv > s.k.mass * 2.2) this.#skid(s); if (s.crashT < 0) { s.crashT = 0.5; this.event('crash', s, { force: -rv }); } } } } }
    if (dog) this.#dog(dog, skidSheep, h);
  }
  #dog(d, sheep, h) { // runs below the nearest sliding sheep and shoves; otherwise tidies up the ones walking home
    if (/skid|cling|air|climb|daze/.test(d.mode)) return; let tx = d.tx, tz = d.tz, v = 0;
    if (sheep) { tx = sheep.x + sheep.dx * 0.9; tz = sheep.z + sheep.dz * 0.9; v = 8.5; d.mode = 'worried'; d.busy = 1; if (Math.hypot(sheep.x - d.x, sheep.z - d.z) < 1.5) { sheep.vx -= sheep.dx * 5.2 * h; sheep.vz -= sheep.dz * 5.2 * h; } }
    else { let far = null, fd = 1.2; for (const s of this.items) if (s.kind === 'sheep' && s.mode === 'home') { const q = Math.hypot(s.hx - s.x, s.hz - s.z); if (q > fd) { fd = q; far = s; } } d.busy = far ? 0.7 : 0; if (far) { const q = Math.hypot(far.hx - far.x, far.hz - far.z) || 1, w = Math.sin(this.t * 2.4) * 1.3; tx = far.x - (far.hx - far.x) / q * 1.7 + (far.hz - far.z) / q * w; tz = far.z - (far.hz - far.z) / q * 1.7 - (far.hx - far.x) / q * w; v = 5.5; } else if (Math.hypot(d.hx - d.x, d.hz - d.z) > 1.2) { if (d.mode === 'calm') { d.mode = 'home'; d.t = 0; } return; } else { d.vx = d.vz = 0; return; } }
    if (backR(tx, tz) > 0.95) { const q = 0.95 / backR(tx, tz); tx *= q; tz *= q; } const dx = tx - d.x, dz = tz - d.z, l = Math.hypot(dx, dz) || 1, w = Math.min(v, l * 6); d.mode = d.mode === 'home' ? 'calm' : d.mode; d.vx += (dx / l * w - d.vx) * Math.min(1, h * 9); d.vz += (dz / l * w - d.vz) * Math.min(1, h * 9); if (l > 0.3) this.#turn(d, Math.atan2(-dx, -dz), h * 11); d.slip = 0; d.tx = d.x; d.tz = d.z;
  }
  #turn(s, to, k) { let d = to - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); s.yaw += d * Math.min(1, k); }
  #skid(s) { if (s.post) { this.grabbed.delete(s.post); s.post = null; } s.mode = 'skid'; s.t = 0; s.slip = 0; s.press = 0; if (this.t - (s.skidSaid ?? -9) > 1.6) { s.skidSaid = this.t; this.event('skid', s); } }
  #homeward(s, wait) { s.mode = 'daze'; s.t = 0; s.wait = wait; s.slip = 0; s.press = 0; s.roll = 0; }
  #over(s, ox, oz) { const y = Math.max(0, s.y); s.mode = 'gone'; s.doom = s.tossed = false; s.popT = -1; this.fallen.push({ s, x: s.x, y: backHeight(s.x, s.z) - 0.6 + y, z: s.z, vx: ox * 2.4, vz: oz * 2.4 }); this.event('over', s); }
  // comes back from the sky at this spot on the hill, y metres above the grass
  land(s, x, z, y) { const r = backR(x, z); if (r > 0.86) { x *= 0.86 / r; z *= 0.86 / r; } Object.assign(s, { x, z, y: Math.max(0.6, y), vx: 0, vz: 0, vy: -8.5, mode: 'air', t: 0, spin: 0, roll: 0, tossed: false, doom: false, popT: -1, safe: TUNE.grace, pass: 0, slip: 0, press: 0, joy: 3.2, clingT: 0, wob: 0, post: null }); s.vx = -x * 0.12; s.vz = -z * 0.08; }
}
