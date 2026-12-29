// Everyone who is in the sky and not on the hill. Lives in world space, add .object3d to the scene.
//
//   const drifters = new Drifters({ village, quality, seed });
//   drifters.update(dt, { flight, camera, backMatrixWorld })   camera lets them stay big enough to see; both may be left out
//   drifters.spawn({ id, pos, vel, hold: true })  this very neighbour, there, waving, moving only with vel until caught or drop(id)
//   drifters.spawn({ pos, kind }) or spawn(kind, pos)          a stranger. kind 'ours' the next of ours still out there
//   drifters.drop(id)                             gone, no fuss
//   drifters.reach = { x, z, up, down }           hill space, metres. Inside it they are swept in and land with a bounce
//   drifters.geese({ pos, vel, n })               -> { pos, alive, scatter(vel) }
//   drifters.nearest(flight) -> { pos, dist, ahead, name, kind, stranger, id } or null       drifters.reset()
//   drifters.list[]: { id, name, line, kind, stranger, pos, radius, state, own, t }
//        state: flung (thrown at take-off, not catchable), fall, float, sweep (being caught now), away (missed)
//   events: parachute, drifted (out of reach), swept (a catch begins), honk (geese 3 s away), bell.  The village says caught.
import * as THREE from 'three';
import { FigureMesh, buildFigures } from './figures.js';
import { skyMaterial, patched, wind } from './materials.js';
import { applyLook } from '../shared/look.js';
import { Actor, Poser } from './poses.js';
import { Sprites } from './effects.js';
import { BACK, backHeight } from '../shared/back.js';
import { clamp, smooth, hex, lerp } from './clay.js';
import { STRANGER_KINDS } from './cast.js';
import { rng } from '../shared/rng.js';
import { Geese } from './geese.js';

export const SKY = {
  fall: 0.6, stay: 7,                              // seconds of tumbling, then seconds of floating ahead where we can fetch them
  ahead: [72, 60, 4], side: 38, cross: -36,        // how far in front when the chute opens, half way and at the end; the side they fell to, and where they cross to
  sweep: 0.46, arc: 7, spin: 6.28,               // the catch: seconds, metres of swing, one happy turn
  reach: { x: 26, z: 34, up: 16, down: 12 },
  near: 34, far: 110, big: 2.3,                    // true size inside near, grown by far, so a phone can see them
  share: 0.088,                                    // with a camera: never narrower than this much of the picture until they are close
  flungG: 11, flungT: 1.7,
};
const TOP = { sheep: 4.4, pig: 4.2, person: 4.0, postman: 4.05, cow: 5.2, dog: 3.4, cart: 5.0, piano: 5.6, bath: 4.8, bell: 3.4, chimney: 3.6, goat: 1.7, cloudsheep: 1.6, granny: 3.7, boat: 4.6, hens: 5.6, bed: 1.55, cat: 3.9 };

export class Drifters {
  constructor({ village = null, quality = 'high', seed = 1 } = {}) {
    this.village = village; this.seed = seed; this.object3d = new THREE.Group(); this.object3d.name = 'drifters'; let set = village && village.set, geo = village && village.figGeo; if (!set) { set = buildFigures({ detail: quality === 'low' ? 0.38 : 0.6, seed: 5 }); geo = set.c.geometry(true); }
    this.set = set; this.mesh = new FigureMesh(set, geo, skyMaterial()); this.poser = new Poser(set); this.sprites = new Sprites(160, 11); this.ribbons = new Ribbons(48); this.reach = { ...SKY.reach }; this.flocks = new Geese(28, quality); this.object3d.add(this.flocks.object3d, this.mesh, this.ribbons.object3d, this.sprites.object3d);
    this.anchor = new THREE.Vector3(); this.inv = new THREE.Matrix4(); this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.actors = []; this.lamps = []; this.sprites.fixed = this.lamps; this.reset();
  }
  reset() { this.R = rng(this.seed * 57 + 3); this.list = []; this.events = []; this.t = 0; this.order = [...STRANGER_KINDS, ...STRANGER_KINDS]; for (let i = STRANGER_KINDS.length - 1; i > 0; i--) { const j = Math.floor(this.R() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; } for (let i = 0; i < STRANGER_KINDS.length; i++) this.order[i + STRANGER_KINDS.length] = this.order[i]; this.way = null; this.next = 0; this.flocks.reset(this.seed); this.lamps.length = 0; this.sprites.list.length = 0; for (const r of this.set.rigs) this.mesh.show(r.id, false); this.mesh.flush(); }
  #busy(id) { return this.list.some(d => d.id === id) || (this.village && this.village.slide.items[id].mode !== 'gone'); }
  drop(id) { const d = this.list.find(d => d.id === id); if (d) this.#drop(d); return !!d; }
  geese(o) { return this.flocks.launch(o); }
  #pick(kind) { if (kind === 'ours') { const v = this.village, id = v && [...v.adrift, ...this.set.rigs.slice(0, this.set.home).map(r => r.id)].find(i => !this.#busy(i)); return id === undefined ? null : this.set.rigs[id]; } const f = k => this.set.rigs.find(r => r.kind === k && (k === 'sheep' || r.info.stranger) && !this.#busy(r.id)); if (kind) return f(kind) || (kind === 'sheep' ? f('cloudsheep') : null); for (let i = 0; i < this.order.length; i++) { const r = f(this.order[(this.next + i) % this.order.length]); if (r) { this.next = (this.next + i + 1) % this.order.length; return r; } } return this.set.rigs.find(r => r.id < this.set.home && !/chimney|bell/.test(r.kind) && !this.#busy(r.id)) || null; }
  spawn(a, b) {
    const o = typeof a === 'string' ? { kind: a, pos: b } : a; if (!o.pos) return null; let r; if (o.id !== undefined) { r = this.set.rigs[o.id]; const was = this.list.find(d => d.id === o.id); if (was) this.#drop(was); if (!r || r.kind === 'prop' || this.#busy(o.id)) return null; } else r = this.#pick(o.kind); if (!r) return null; const p = o.pos, d = this.#make(r, p.x, p.y, p.z); d.wild = true; d.state = 'float'; d.vx = this.R.range(-1.5, 1.5); d.vz = this.R.range(-1, 1); d.a.chute = 1; d.grow = SKY.big; d.s.mode = 'drift'; d.a.w.drift = 1; d.yaw0 = d.s.yaw = Math.PI + this.R.range(-0.7, 0.7); if (o.vel || o.hold) { d.vx = o.vel ? o.vel.x : 0; d.vy = o.vel ? o.vel.y : 0; d.vz = o.vel ? o.vel.z : 0; d.vel = o.vel || null; } d.hold = !!o.hold; return d;
  }
  #make(r, x, y, z) { const a = this.actors[r.id] || (this.actors[r.id] = new Actor(r, null)); a.reset(); const s = a.s = { id: r.id, kind: r.kind, x, y, z, vx: 0, vz: 0, yaw: 0, sq: 0, sqv: 0, dx: 0, dz: 1, joy: 0, t: 0, roll: 0, mode: 'air', calmOne: r.info.look === 'calm' }; const d = { id: r.id, rig: r, a, s, x, y, z, vx: 0, vy: 0, vz: 0, t: 0, state: 'fall', wild: false, stranger: !!r.info.stranger, own: !r.info.stranger, radius: 3, kind: r.kind, name: r.info.name, line: r.info.line, pos: new THREE.Vector3(x, y, z), spin: 0, bob: this.R() * 6, grow: 1 }; this.list.push(d); this.mesh.show(r.id, true); return d; }
  #drop(d) { this.mesh.show(d.id, false); this.list.splice(this.list.indexOf(d), 1); }
  // the one worth looking at: catchable, not far behind, our own before strangers
  nearest(flight) { let best = null, bs = 1e9; const f = flight, h = f.heading || 0, fx = Math.sin(h), fz = -Math.cos(h); for (const d of this.list) { if (d.state === 'fall' && d.t < 0.3 || /away|flung|sweep/.test(d.state)) continue; const dx = d.x - f.pos.x, dy = d.y - f.pos.y, dz = d.z - f.pos.z, dist = Math.hypot(dx, dy, dz), ahead = dx * fx + dz * fz, sc = dist + (ahead < -20 ? 200 : 0) + (d.wild ? 40 : 0); if (sc < bs) { bs = sc; best = { pos: d.pos, dist, ahead, name: d.name, kind: d.kind, stranger: d.stranger, id: d.id }; } } return best; }

  // how much bigger than life, so that somebody two seconds away is still somebody
  #size(d, dist, cam) {
    if (d.state === 'flung' || d.state === 'fall') return 1.15; const near = smooth(SKY.near * 0.6, SKY.near * 1.9, dist); if (!cam) return 1 + (SKY.big - 1) * clamp((dist - SKY.near) / (SKY.far - SKY.near), 0, 1.25); const c = this.w.setFromMatrixPosition(cam.matrixWorld), dc = Math.hypot(c.x - d.x, c.y - d.y, c.z - d.z), wide = 2 * dc * Math.tan(cam.fov * Math.PI / 360) * cam.aspect; return lerp(1, clamp(wide * SKY.share / (3 * d.rig.scale), 1, 4.2), near);
  }
  // the catch: a scoop through the air onto the grass, in hill space so it lands however the hill is leaning
  #sweep(d, dt, flight, env) {
    const { a, s } = d, A = this.anchor, u = Math.min(1, d.t / SKY.sweep), e = u * u * (3 - 2 * u), f = d.from, t = d.to; const p = this.v.set(lerp(f[0], t[0], e), lerp(f[1], t[1], e) + Math.sin(u * Math.PI) * d.lift, lerp(f[2], t[2], e)).applyMatrix4(this.m); d.x = p.x; d.y = p.y; d.z = p.z; a.chute = Math.max(0, 1 - u * 1.6); a.chuteV = 0; s.mode = 'drift'; s.joy = 1; a.wave = 1; s.yaw += dt * SKY.spin / SKY.sweep; this.poser.act(a, env); d.grow = a.r.k = lerp(d.g0, 1, e); this.poser.basis(a, d.x, d.y, d.z, 0, 1, 0, s.yaw).write(a, this.mesh, A.x, A.y, A.z); d.pos.set(d.x, d.y + 1, d.z);
    if (dt > 0) this.sprites.add({ k: 4, x: d.x - A.x, y: d.y - A.y + 1, z: d.z - A.z, vx: flight.vel.x * 0.93, vy: flight.vel.y, vz: flight.vel.z * 0.93, life: 0.6, s: 0.5 * (this.village && this.village.sprites.big || 1), grow: 0.25, c: hex(d.stranger ? '#ffd977' : '#fff4d8'), a: 1, drag: 0, spin: 6 });
    if (u >= 1) { this.#drop(d); if (this.village) this.village.land(d.id, t[0], t[2], 1.3); else this.events.push({ type: 'caught', id: d.id, kind: d.kind, name: d.name, stranger: d.stranger, pos: d.pos.clone() }); }
  }

  update(dt, { flight, backMatrixWorld, camera } = {}) {
    if (!flight || dt <= 0) return; this.t += dt; const { village, sprites: sp, R } = this; if (backMatrixWorld) this.m.copy(backMatrixWorld); else if (village) { village.object3d.updateWorldMatrix(true, false); this.m.copy(village.object3d.matrixWorld); } else this.m.compose(flight.pos, flight.quat, this.w.set(1, 1, 1)); this.inv.copy(this.m).invert();
    // keep numbers small near the camera however far we fly
    const ax = Math.round(flight.pos.x / 400) * 400, ay = Math.round(flight.pos.y / 400) * 400, az = Math.round(flight.pos.z / 400) * 400, A = this.anchor; if (ax !== A.x || ay !== A.y || az !== A.z) { for (const p of sp.list) { p.x += A.x - ax; p.y += A.y - ay; p.z += A.z - az; } A.set(ax, ay, az); this.object3d.position.copy(A); }
    const h = flight.heading || 0, fx = Math.sin(h), fz = -Math.cos(h), speed = flight.speed || 0; if (this.way === null || flight.jumped) this.way = h; this.way += Math.atan2(Math.sin(h - this.way), Math.cos(h - this.way)) * Math.min(1, dt / 1.6); const rough = !!village && village.slide.rough > 0; // nobody can be set down on a hill that is being shaken
    if (village && village.fallen.length) for (const f of village.fallen.splice(0)) { if (this.list.some(d => d.id === f.id)) continue; const p = this.v.set(f.x, f.y, f.z).applyMatrix4(this.m), w = this.w.set(f.vx, 1.5, f.vz).transformDirection(this.m).multiplyScalar(6.5), d = this.#make(this.set.rigs[f.id], p.x, p.y, p.z); d.side = [w.x, w.z]; d.vx = flight.vel.x + w.x; d.vz = flight.vel.z + w.z;
      if (f.fling) { const g = f.fling; w.x = w.x * 0.8 + fx * 5.5; w.z = w.z * 0.8 + fz * 5.5; const l = Math.hypot(w.x, w.z) || 1; d.state = 'flung'; d.wait = g.wait || 0; d.vy = flight.vel.y + g.up; d.vx = flight.vel.x + w.x / l * g.out; d.vz = flight.vel.z + w.z / l * g.out; d.side = [w.x / l * g.out, w.z / l * g.out]; d.gust = R.range(26, 46); d.high = R.range(10, 30); d.open = SKY.flungT + R.range(-0.25, 0.45); }
      else { d.vy = Math.max(-4, flight.vel.y) + 8.5; const rt = w.x * Math.cos(h) + w.z * Math.sin(h); d.sd = Math.abs(rt) > 1.2 ? Math.sign(rt) : (f.id % 2 ? 1 : -1); d.lane = { x: flight.pos.x, y: flight.pos.y, z: flight.pos.z, h: this.way, l: SKY.side + R.range(-6, 6) }; }
      d.s.yaw = Math.atan2(w.x, w.z); d.spin = d.kind === 'cow' ? 2.2 : R.range(5, 9) * (R() < 0.5 ? -1 : 1); }
    const env = this.env || (this.env = { down: { x: 0, y: -1, z: 0 }, dance: false, beat: 0, face: 0, asleep: false }); env.t = this.t; env.dt = dt; let li = 0; this.ribbons.begin();
    for (let i = 0; i < this.list.length; i++) for (let j = i + 1; j < this.list.length; j++) { const p = this.list[i], q = this.list[j]; if (p.hold || q.hold || p.state !== 'float' || q.state !== 'float') continue; const x = q.x - p.x + (i - j) * 0.01, y = q.y - p.y, z = q.z - p.z, l = Math.hypot(x, y, z) || 1; const room = 5 + 3.5 * Math.max(p.grow, q.grow); if (l < room) { const f = (room - l) * dt * 1.3 / l; p.x -= x * f; p.y -= y * f * 0.4; p.z -= z * f; q.x += x * f; q.y += y * f * 0.4; q.z += z * f; } } // room for everybody's umbrella
    for (const d of [...this.list]) {
      const s = d.s, a = d.a; d.t += dt; s.t = d.t; s.sqv += (-s.sq * 190 - s.sqv * 9) * dt; s.sq += s.sqv * dt; a.chuteV += ((d.state === 'fall' || d.state === 'sweep' || d.state === 'flung' && d.t < d.open ? 0 : 1) - a.chute) * 170 * dt; a.chuteV *= Math.exp(-dt * 9); a.chute = Math.max(0, a.chute + a.chuteV * dt);
      const pop = () => { s.mode = 'drift'; s.roll = 0; s.sqv += 5; sp.burst('wool', d.x - A.x, d.y - A.y + 1, d.z - A.z, d.kind === 'sheep' ? 9 : 4, d.vx, d.vz); this.events.push({ type: 'parachute', id: d.id, kind: d.kind, name: d.name, pos: d.pos.clone() }); };
      if (d.state === 'sweep') { this.#sweep(d, dt, flight, env); continue; }
      if (d.state === 'fall') { d.vy -= 16 * dt; s.roll += d.spin * dt; if (d.t > SKY.fall) { d.state = 'float'; d.t = 0; Object.assign(d.lane, { x: flight.pos.x, y: flight.pos.y, z: flight.pos.z, h: this.way }); pop(); } }
      else if (d.state === 'flung') { // up, over, a parachute, and away in front with the wind
        if (d.t < d.open) { d.vy -= SKY.flungG * dt; s.roll += d.spin * dt; } else { if (s.mode === 'air') pop(); const e = Math.min(1, dt * 1.5), q = smooth(d.open, d.open + 2.5, d.t); d.vx += (fx * (speed + d.gust * q) + d.side[0] * 1.6 - d.vx) * e; d.vz += (fz * (speed + d.gust * q) + d.side[1] * 1.6 - d.vz) * e; d.vy += (Math.max(-2, flight.vel.y) + clamp((flight.pos.y + d.high - d.y) * 1.3, -5, 22) + Math.sin(this.t * 1.6 + d.bob) - d.vy) * Math.min(1, dt * 3); if (d.t > 9) { this.#drop(d); continue; } } }
      else if (d.wild) { if (d.vel) { d.vx = d.vel.x; d.vy = d.vel.y; d.vz = d.vel.z; } else if (d.hold) d.vx = d.vy = d.vz = 0; else d.vy = Math.sin(this.t * 0.8 + d.bob) * 0.9 - (d.kind === 'sheep' ? 0.5 : 0.15); }
      else { // in front of us, at our height, crossing from the side they fell to the other one. Go and get them
        const n = d.lane, u = clamp(d.t / SKY.stay), away = d.state === 'away', K = SKY.ahead; let q = h - n.h; q = Math.atan2(Math.sin(q), Math.cos(q)); n.h += q * Math.min(1, dt * lerp(1.8, 0.15, smooth(0.4, 2.4, d.t))); const nx = Math.sin(n.h), nz = -Math.cos(n.h); n.x += nx * speed * dt; n.z += nz * speed * dt; n.y += (flight.pos.y + 2 - n.y) * Math.min(1, dt * 0.55);
        if (!away) { const ah = u < 0.5 ? lerp(K[0], K[1], u * 2) : lerp(K[1], K[2], (u - 0.5) * 2), la = d.sd * lerp(n.l, SKY.cross, smooth(0.08, 1, u)), gx = n.x + nx * ah - nz * la, gz = n.z + nz * ah + nx * la, gy = n.y + Math.sin(this.t * 1.4 + d.bob) * 1.2, e = Math.min(1, dt * 5), c = 1.5 + 2 * smooth(0, 1.4, d.t), far = speed + 75; let wx = nx * speed + (gx - d.x) * c, wz = nz * speed + (gz - d.z) * c; const wl = Math.hypot(wx, wz); if (wl > far) { wx *= far / wl; wz *= far / wl; } d.vx += (wx - d.vx) * e; d.vz += (wz - d.vz) * e; d.vy += (clamp((gy - d.y) * 1.8, -26, 26) - d.vy) * e; if (d.t > SKY.stay) { d.state = 'away'; this.events.push({ type: 'drifted', id: d.id, kind: d.kind, name: d.name, pos: d.pos.clone() }); } }
        else { const e = Math.min(1, dt * 1.2); d.vx += (nx * speed * 0.35 - d.vx) * e; d.vz += (nz * speed * 0.35 - d.vz) * e; d.vy += (-3.5 - d.vy) * e; if (d.t > SKY.stay + 6) { this.#drop(d); continue; } } }
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.wild) { const back = (d.x - flight.pos.x) * fx + (d.z - flight.pos.z) * fz; if (back < -240 || d.t > 120 && !d.hold) { this.#drop(d); continue; } }
      // are we under them yet
      if (d.state === 'float') {
        const L = this.v.set(d.x, d.y, d.z).applyMatrix4(this.inv), hh = backHeight(clamp(L.x, -19, 19), clamp(L.z, -31, 31)), y = L.y - hh, C = this.reach;
        const rr = Math.hypot(L.x / C.x, L.z / C.z); if (!d.wild && !d.left) d.left = rr > 1.25 && d.t > 0.5 || d.t > 2.6; // they have to be properly gone before they can come back
        if (!rough && (d.wild || d.left) && rr < 1 && y < C.up && y > -C.down) { let tx = clamp(L.x * 0.62 + (this.R() - 0.5) * 3, -12.5, 12.5), tz = clamp(18.5 + L.z * 0.12 + (this.R() - 0.5) * 3, 13, 24); /* over the roofs to the near side, where we can see it */ if (village) [tx, tz] = village.slide.nearestFree(tx, tz, d.kind === 'cow' ? 1.4 : 0.9); Object.assign(d, { state: 'sweep', t: 0, from: [L.x, L.y, L.z], to: [tx, backHeight(tx, tz) + 1.3, tz], g0: d.grow, lift: SKY.arc * (0.75 + 0.7 * smooth(8, -8, y)) }); this.events.push({ type: 'swept', id: d.id, kind: d.kind, name: d.name, line: d.line, stranger: d.stranger, pos: d.pos.clone() }); sp.burst('pop', d.x - A.x, d.y - A.y + 1, d.z - A.z, 5, flight.vel.x, flight.vel.z); this.#sweep(d, 0, flight, env); continue; }
      }
      // acting: they watch the hill go by, and wave when it is close enough to be worth it
      const dx = flight.pos.x - d.x, dy = flight.pos.y - d.y, dz = flight.pos.z - d.z, dist = Math.hypot(dx, dy, dz); a.look.on = 1; a.look.x = flight.pos.x; a.look.z = flight.pos.z; a.look.y = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.6, 0.6); a.wave = d.hold || d.state === 'float' ? 1 : smooth(150, 90, dist); s.x = d.x; s.z = d.z; s.y = 0; s.vx = s.vz = 0; if (s.mode === 'drift') { const want = Math.atan2(-dx, -dz) + (a.kind === 'boat' ? 0.9 : 0.35 * Math.sin(this.t * 0.5 + d.bob)); let q = want - s.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); s.yaw += q * Math.min(1, dt * 1.2); }
      const P = this.poser; P.act(a, env); const grow = this.#size(d, dist, camera); d.grow += (grow - d.grow) * Math.min(1, dt * 5); a.r.k = d.grow; const sway = Math.sin(this.t * 1.2 + d.bob) * 0.08; const rel = d.wild ? 0 : 0.0; P.basis(a, d.x, d.y, d.z, sway + rel, 1, 0.05, s.yaw).write(a, this.mesh, A.x, A.y, A.z); const tall = (TOP[d.kind] || 4) * a.rig.scale * a.r.k * Math.min(1, a.chute); d.pos.set(d.x, d.y + 0.6 + tall * 0.32, d.z); d.radius = Math.max(1.5 * a.rig.scale * a.r.k, tall * 0.62);
      // a lantern and a ribbon, so a dot far off is somebody
      if (a.chute > 0.2) { const top = (TOP[d.kind] || 4) * a.rig.scale * a.r.k, L = this.lamps[li] || (this.lamps[li] = { s: 0.95, k: 3, a: 0, c: [1, 0.52, 0.17], rot: 0, asp: 0.0125 }); li++; const sd = d.kind === 'goat' ? -1.2 : -0.35; L.x = d.x - A.x + Math.sin(this.t * 1.9 + d.bob) * 0.25; L.y = d.y - A.y + sd; L.z = d.z - A.z; L.a = (0.16 + 0.5 * smooth(40, 130, dist) + 0.05 * Math.sin(this.t * 4 + d.bob)) * smooth(0.2, 1, a.chute) * (d.state === 'away' ? Math.max(0, 1 - (d.t - SKY.stay) / 3) : 1); this.ribbons.add(d.x - A.x, d.y - A.y + top, d.z - A.z, d.bob, d.stranger ? 1 : 0, d.wild ? 0.35 : 1); }
      if (d.kind === 'piano' && d.state !== 'fall' && R() < dt * 4) sp.burst('note', d.x - A.x, d.y - A.y + 2, d.z - A.z, 1, d.vx, d.vz); if (d.kind === 'bell' && d.state !== 'fall') { d.toll = (d.toll ?? 0.5) - dt; if (d.toll < 0) { d.toll = 1.75; this.events.push({ type: 'bell', id: d.id, kind: 'bell', name: d.name, pos: d.pos.clone(), gain: 0.5 }); } }
    }
    this.flocks.update(dt, flight, A, sp, this.events); this.lamps.length = li; this.ribbons.end(); this.mesh.flush(); wind.vgT.value = wind.vgT.value || this.t; sp.update(dt);
  }
}

// long bright ribbons, one draw call, fluttering up and back
class Ribbons {
  constructor(max) {
    const n = 14, P = [], I = []; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) P.push(s, i / n, 0); for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setIndex(I);
    this.max = max; this.A = new Float32Array(max * 4); this.B = new Float32Array(max * 2); g.setAttribute('iA', new THREE.InstancedBufferAttribute(this.A, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(this.B, 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); applyLook(m, { trans: 0.6, rim: 0.4 }); patched(m, 'ribbon', s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA; attribute vec2 iB; uniform float vgT; varying vec3 vgRib;').replace('#include <beginnormal_vertex>', 'float rfar = clamp(-(modelViewMatrix * vec4(iA.xyz, 1.0)).z / 55.0, 1.0, 3.0); float rv = position.y, rl = 7.5 * sqrt(rfar); float rp = vgT * 5.2 - rv * 6.5 + iA.w; vec3 objectNormal = normalize(vec3(cos(rp), 0.25, 0.8));').replace('#include <begin_vertex>', `vec3 transformed = iA.xyz + vec3(sin(rp) * 0.55 * rv + sin(vgT * 1.3 + iA.w) * rv * 1.4, rv * rl * 0.75, rv * rl * 0.62 * iB.y + cos(rp * 0.8) * 0.4 * rv) + vec3(0.72, 0.0, 0.5) * position.x * 0.46 * rfar * (1.0 - rv * 0.65); vgRib = mix(vec3(0.86, 0.17, 0.12), vec3(1.0, 0.78, 0.30), iB.x); vgRib = mix(vgRib, vec3(1.0, 0.94, 0.84), step(0.5, fract(rv * 3.5)));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vgRib;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = vgRib;'); });
    this.object3d = new THREE.Mesh(g, m); this.object3d.frustumCulled = false; this.n = 0;
  }
  begin() { this.n = 0; } add(x, y, z, ph, gold, trail) { if (this.n >= this.max) return; const i = this.n++; this.A.set([x, y, z, ph], i * 4); this.B.set([gold, trail], i * 2); }
  end() { const g = this.object3d.geometry; g.instanceCount = this.n; this.object3d.visible = this.n > 0; g.attributes.iA.needsUpdate = g.attributes.iB.needsUpdate = true; }
}
