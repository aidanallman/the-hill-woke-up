// The village on the hill's back. A child of dragon.back.
//
//   const village = new Village({ seed, quality });   village.object3d
//   new Village({ big: 1.5 })                         people and animals that much bigger, for phones
//   village.reset({ aboard: 40, seed })               everybody home at once, same every time. aboard 24 leaves out the sixteen who are flung.
//   village.fling(ids, { up, out })                   off the hill and high into the air. village.volleys = [ids, ids, ids], sixteen in all
//   village.knock(n, side)                            the n nearest that rim go over at once (-1 left, 1 right). Returns their ids
//   village.cheer()                                   everybody. cheer(x, z, r) just those near a spot
//   village.update(dt, { up, tilt, jolt, airspeed, light, asleep, calm, rollRate })
//       up      unit direction gravity pulls, in hill space (0,-1,0 when level). Without it, tilt {x,z} is used the same way.
//       jolt    Vector3, world space shake.   light  1 is day, 0 is dark: lanterns and windows come on below about 0.6.
//   village.aboard (number), .events (drain it), .trouble 0..1, .slip (lean where trouble starts), .roster [{id,name,line,kind,aboard,stranger}]
//   village.setMood('calm' | 'home')                  home: bunting, dancing, everybody on the square
//   village.ringBell()                                a proper ring; everybody looks
//       rollRate  radians a second, plus is right side going down. Above 1.3 everything loose is thrown up. Left out, it is worked out from up.
//   events: worried skid cling safe over crash caught bell toss   {type, id, kind, name, line, pos (world), stranger}
import * as THREE from 'three';
import { Clay, clamp, smooth, hex } from './clay.js';
import { buildStatic } from './buildings.js';
import { buildFigures, FigureMesh } from './figures.js';
import { staticMaterial, castMaterial, wind } from './materials.js';
import { Slide } from './slide.js';
import { Actor, Poser } from './poses.js';
import { Sprites, makeCloth, Pond, makeGround, Blobs } from './effects.js';
import { backHeight, backR } from '../shared/back.js';
import { VOLLEYS } from './cast.js';
import { LAMPS, POND, SQUARE, CHAPEL } from './plan.js';
import { rng } from '../shared/rng.js';

const DETAIL = { low: [0.38, 0.38], mid: [0.52, 0.45], high: [0.7, 0.55] };
const RING = { x: 0.5, z: 17.6, r: 2.5 };
const PLACES = { 'Dot Crumb': [3.6, -2.5], 'Reverend Moss': [-2.2, -3.9], 'Pip Nettle': [-6.2, 2.4], 'Pop Nettle': [-6.6, 3.6], 'Mister Tubbs': [7.0, 2.6], 'Hettie Vale': [-0.6, -1.0], 'Mrs Flannel': [8.8, 2.8], Wick: [2.4, 17.6], 'Mayor Plum': [1.6, 0.2],
  Duchess: [9.2, 19.4], Biscuit: [1.4, 19.4], Hamlet: [-9.0, 3.4], 'The turnip cart': [0.4, 5.6], 'The hay cart': [-3.4, 23.4], 'The piano': [-0.4, 9.6] };
const FLOCK = [[4.6, 21.6, 3.4, 7], [-3.4, 12.6, 1.6, 2], [-10.2, 13.0, 1.6, 3], [12.4, -9.2, 1.0, 2], [-11.0, -5.6, 1.3, 2], [0.2, 15.2, 1.3, 2], [-5.0, -17.0, 1.3, 2], [10.4, 12.4, 1.2, 2]];

// the ones who can be loved get the most of it, the piano stays sensible, and everybody's head and eyes grow a little more
function grow(set, big) { if (big === 1) return; const q = big - 1; for (const r of set.rigs) { if (r.kind === 'prop' || /chimney|bell/.test(r.kind)) continue; const k = /cart|piano|cow|boat|bed|bath/.test(r.kind) ? 0.5 : 1; r.scale *= 1 + q * k; if (r.ix.head !== undefined) r.parts[r.ix.head].s = 1 + q * 0.32; r.eye = 1 + q * 0.3; } }

export class Village {
  constructor({ seed = 1, quality = 'high', big = 1 } = {}) {
    this.seed = seed; this.quality = quality; this.object3d = new THREE.Group(); this.object3d.name = 'village'; this.events = []; this.fallen = []; this.t = 0; this.slip = 0.36; this.tosses = true; this.trouble = 0;
    const [ds, df] = DETAIL[quality] || DETAIL.high, c = new Clay({ detail: ds, seed: 41 }); this.spots = buildStatic(c); this.staticMesh = new THREE.Mesh(c.geometry(), staticMaterial()); this.staticMesh.castShadow = this.staticMesh.receiveShadow = true; this.staticTris = c.tris;
    this.set = buildFigures({ detail: df, seed: 5 }); this.figGeo = this.set.c.geometry(true); this.set.c = null; this.big = big; grow(this.set, big); this.volleys = VOLLEYS.map(v => v.map(n => this.set.rigs.find(r => r.info.name === n).id)); this.adrift = this.volleys.flat(); this.mesh = new FigureMesh(this.set, this.figGeo, castMaterial(), { grounded: true }); this.poser = new Poser(this.set);
    this.ground = makeGround(quality); this.cloth = makeCloth(this.spots); this.pond = new Pond(); this.sprites = new Sprites(quality === 'low' ? 300 : 420, 7); this.sprites.big = 1 + (big - 1) * 1.6; this.blobs = new Blobs();
    this.lamps = this.spots.lamps.map(l => ({ x: l.x, y: l.y, z: l.z, s: 1.9, k: 3, a: 0, c: [1, 0.55, 0.2], rot: 0, asp: 0.006 })); this.sprites.fixed = this.lamps;
    this.object3d.add(this.staticMesh, this.ground, this.mesh, this.cloth, this.pond.object3d, this.blobs.object3d, this.sprites.object3d);
    this.down = new THREE.Vector3(0, -1, 0); this.jl = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.start = 40; this.#cast(); this.reset();
  }
  #cast() {
    const sl = this.slide = new Slide(this.seed, this.big), R = rng(this.seed * 31 + 2), set = this.set; this.actors = []; let f = 0, left = FLOCK[0][3];
    const add = (r, x, z, o) => { const s = sl.add(r.id, r.kind, x, z, o); const a = new Actor(r, s); this.actors[r.id] = a; };
    // big things choose their ground first, sheep fill in round them
    for (const r of set.rigs) { if (r.id >= set.home || r.kind === 'sheep') continue; const n = r.info.name; if (r.kind === 'chimney') { const p = this.spots.perch.find(p => p.id === r.info.look); add(r, p.x, p.z, { perch: p, yaw: p.ry }); } else if (r.kind === 'bell') { const b = this.spots.bell; add(r, b.x, b.z, { perch: b, yaw: CHAPEL.ry }); } else { const p = PLACES[n]; add(r, p[0], p[1], { yaw: { 'The piano': 0.5, 'The turnip cart': 0.4, 'The hay cart': -0.5, Duchess: 2.2, 'Mayor Plum': 2.6, 'Dot Crumb': 3.4 }[n] }); } }
    for (const r of set.rigs) { if (r.kind !== 'sheep') continue; while (left <= 0) left = FLOCK[++f % FLOCK.length][3]; left--; const F = FLOCK[f % FLOCK.length], a = R() * 6.28, q = Math.sqrt(R()) * F[2]; add(r, F[0] + Math.cos(a) * q, F[1] + Math.sin(a) * q, { calm: r.info.look === 'calm', yaw: R() < 0.7 ? Math.PI + R.range(-1.1, 1.1) : undefined }); }
    for (const r of set.rigs) if (r.info.stranger) { add(r, R.range(-4, 4), R.range(-3, 20), {}); this.actors[r.id].s.stranger = true; }
    sl.items.sort((a, b) => a.id - b.id); this.veg = Object.keys(set.props).filter(k => k.startsWith('veg')).map(k => ({ rig: set.props[k], on: false })); this.homes = sl.items.map(s => [s.hx, s.hz]);
  }
  reset({ aboard, seed } = {}) {
    if (seed !== undefined && seed !== this.seed) { this.seed = seed; this.#cast(); } if (aboard !== undefined) this.start = Math.max(0, Math.min(40, aboard)); const sl = this.slide;
    sl.R = rng(this.seed * 101 + 9); sl.t = 0; sl.events.length = sl.fallen.length = sl.puffs.length = 0; sl.grabbed.clear(); sl.rate = sl.rough = sl.whip = sl.swing = sl.whipDir = 0; const out = new Set([...this.adrift, ...this.slide.items.map(s => s.id).filter(i => i < 40 && !this.adrift.includes(i)).reverse()].slice(0, 40 - this.start)); this.lastRoll = null; sl.trouble = 0; sl.jm = 0; sl.items.forEach((s, i) => { s.R = rng(this.seed * 977 + s.id * 131 + 5); [s.hx, s.hz] = this.homes[i]; sl.place(s); s.skidSaid = -9; s.taken = false; if (s.stranger || out.has(s.id)) s.mode = 'gone'; }); sl.fields.clear();
    for (const a of this.actors) a.reset(); this.events.length = 0; this.fallen.length = 0; this.t = 0; this.trouble = 0; this.mood = 'calm'; this.bunting = 0; this.sail = 0.3; this.bellT = 0; this.bellSide = 1; this.toll = 0; this.smokeT = 0; this.beat = 0; this.lampK = 0; this.vegT = 0; this.cartCalm = 0; this.swing = 0; this.swingV = 0; this.cock = 0; for (const v of this.veg) v.on = false; this.pond.reset(); this.sprites.list.length = 0; this.sprites.R = rng(7); wind.vgBunting.value = 0; this.recount();
  }
  recount() { let n = 0; for (const s of this.slide.items) if (s.mode !== 'gone') n++; this.aboard = n; return n; }
  get roster() { return this.set.rigs.filter(r => r.kind !== 'prop').map(r => ({ id: r.id, name: r.info.name, line: r.info.line, kind: r.kind, stranger: !!r.info.stranger, aboard: this.slide.items[r.id].mode !== 'gone' })); }
  setMood(m) { if (m === this.mood) return; this.mood = m; if (m === 'home') { this.beat = 0; this.ringBell(); this.partyT = 0.4; for (const s of this.slide.items) if (s.kind !== 'person' && !s.perch) { const x = s.hx - RING.x, z = s.hz - RING.z, d = Math.hypot(x, z) || 1; if (d < RING.r + 1.7) { [s.hx, s.hz] = this.slide.nearestFree(RING.x + x / d * (RING.r + 2.1), RING.z + z / d * (RING.r + 2.1), s.k.r); if (s.mode === 'calm') { s.mode = 'home'; s.t = 0; } } } } else for (let i = 0; i < this.homes.length; i++) [this.slide.items[i].hx, this.slide.items[i].hz] = this.homes[i]; this.slide.fields.clear(); }
  ringBell() { const b = this.actors.find(a => a && a.kind === 'bell'); if (b.s.mode === 'perch') { b.swing[2] += 4.4; this.glance(b.s.hx, b.s.hz, 0.5, 2.6); } }
  // everybody looks that way for a moment
  glance(x, z, y = 0.3, time = 2) { for (const a of this.actors) if (a && a.s.mode !== 'gone' && a.kind !== 'bell') { const d = 0.35 * ((a.id * 7) % 5) / 5; a.look.x = x; a.look.z = z; a.look.y = y; a.look.on = time + d; } }
  // a neighbour is back: hats up
  cheer(x, z, r = 9) { if (x === undefined) { for (const a of this.actors) if (a && !/gone|air|cling|perch/.test(a.s.mode)) a.s.joy = Math.max(a.s.joy, 1 + (a.id % 5) * 0.09); return; } for (const a of this.actors) if (a && /calm|home|daze|worried/.test(a.s.mode) && Math.hypot(a.s.x - x, a.s.z - z) < r) { a.s.joy = Math.max(a.s.joy, 1.6 + (a.id % 5) * 0.2); a.look.x = x; a.look.z = z; a.look.y = 0.15; a.look.on = 1.8; } }
  // the hill gets up and these do not: high, tumbling, arms and legs going. They leave through .fallen like anybody else
  fling(ids, { up = 19, out = 6 } = {}) {
    const gone = []; for (const id of ids || this.adrift) { const s = this.slide.items[id], r = this.set.rigs[id]; if (!s || s.mode === 'gone') continue; const y = backHeight(s.x, s.z) + (s.y || 0) + 0.3, l = Math.hypot(s.x / 19, s.z / 31) || 1, q = s.R(); s.mode = 'gone'; s.popT = -1; gone.push(id); this.#emit('over', s, { flung: true });
      this.fallen.push({ id, x: s.x, y, z: s.z, vx: s.x / 19 / l, vz: s.z / 31 / l, fling: { up: up * (0.82 + q * 0.36) * (s.k.mass > 6 ? 0.8 : 1), out: out * (0.6 + s.R() * 0.8), wait: gone.length * 0.07 } }); this.sprites.burst('grass', s.x, y, s.z, 5); this.sprites.burst('dust', s.x, y, s.z, 4); if (r.kind === 'piano') this.sprites.burst('note', s.x, y + 1, s.z, 5); }
    if (gone.length) { const s = this.slide.items[gone[0]]; this.glance(s.x, s.z, 0.7, 2.6); } this.recount(); return gone;
  }
  knock(n, side) { const ids = this.slide.knock(n, side); if (ids.length) { const s = this.slide.items[ids[0]]; this.glance(s.x + side * 8, s.z, 0.1, 1.5); } return ids; }
  // called by Drifters: somebody comes home. x, z on the hill, y metres above it
  land(id, x, z, y = 2) { const s = this.slide.items[id], r = this.set.rigs[id], a = this.actors[id]; if (s.mode !== 'gone') return false; this.slide.land(s, x, z, y); s.taken = false; a.reset(); a.w.air = 1; a.w.joy = 0.5; if (r.info.stranger) { const f = this.slide.nearestFree(clamp(s.x, -8, 8), clamp(s.z, -14, 20), s.k.r); [s.hx, s.hz] = f; this.slide.fields.delete(id); } const gy = backHeight(s.x, s.z); this.sprites.burst('pop', s.x, gy + 1.4, s.z, 14); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; this.sprites.burst('dust', s.x + Math.cos(a) * 0.8, gy + 0.15, s.z + Math.sin(a) * 0.8, 1, Math.cos(a) * 7, Math.sin(a) * 7); } this.sprites.burst('confetti', s.x, gy + 1.5, s.z, 8); s.joy = 3.2; this.recount(); this.cheer(s.x, s.z, 15); this.#emit('caught', s); return true; }
  #emit(type, s, extra = {}) { const r = this.set.rigs[s.id]; if (this.events.length > 60) this.events.shift(); this.events.push({ type, id: s.id, kind: r.kind, name: r.info.name, line: r.info.line, stranger: !!r.info.stranger, pos: this.object3d.localToWorld(new THREE.Vector3(s.x, backHeight(s.x, s.z) + (s.y || 0) + 0.6, s.z)), ...extra }); }

  update(dt, e = {}) {
    if (dt <= 0) { if (this.first) return; dt = 1e-4; } this.first = true; this.t += dt; const { down, slide: sl, sprites: sp } = this, air = e.airspeed ?? 0, light = e.light ?? 1;
    if (e.up) down.set(e.up.x, e.up.y, e.up.z); else if (e.tilt) down.set(e.tilt.x, -Math.sqrt(Math.max(0.1, 1 - e.tilt.x ** 2 - e.tilt.z ** 2)), e.tilt.z); if (down.y > 0) down.negate(); down.normalize();
    this.jl.set(0, 0, 0); if (e.jolt) { this.jl.copy(e.jolt); if (this.object3d.parent) this.jl.applyQuaternion(this.object3d.getWorldQuaternion(this.q).invert()); }
    // shared wind: the hill flies toward -Z so the air comes back along +Z
    const gust = 1 + 0.25 * Math.sin(this.t * 1.3) + 0.15 * Math.sin(this.t * 3.1), w = wind.vgWind.value.set(Math.sin(this.t * 0.7) * (0.8 + air * 0.02) - down.x * air * 0.1, 0, (0.9 + air * 0.3) * gust); wind.vgT.value = this.t; wind.vgDown.value.copy(down); this.lampK += ((1 - smooth(0.32, 0.72, light)) - this.lampK) * Math.min(1, dt * 1.6); wind.vgLamp.value = this.lampK; const fl = i => 0.86 + 0.1 * Math.sin(this.t * 7 + i * 2.1) + 0.06 * Math.sin(this.t * 17 + i); this.lamps.forEach((l, i) => { l.a = this.lampK * 0.85 * fl(i); }); this.bunting += ((this.mood === 'home' ? 1 : 0) - this.bunting) * Math.min(1, dt * 1.4); wind.vgBunting.value = this.bunting; this.cloth.party(this.bunting > 0.012);
    sl.asleep = !!e.asleep; if (this.mood === 'home') this.#party(dt); { const a = Math.atan2(down.x, -down.y), rr = e.rollRate ?? (this.lastRoll == null || dt < 0.002 ? 0 : (a - this.lastRoll) / dt); this.lastRoll = a; sl.update(dt, down, this.jl, e.asleep || this.mood === 'home' ? 0 : rr); } this.trouble = e.calm ? 0 : sl.trouble;
    for (const ev of sl.events) { const { type, s, ...x } = ev; this.#emit(type, s, x); if (type === 'skid' && (s.kind === 'cart' || s.kind === 'piano')) this.glance(s.x, s.z, 0, 1); } sl.events.length = 0;
    if (sl.fallen.length) { for (const f of sl.fallen) { this.fallen.push({ id: f.s.id, ...f, s: undefined }); if (this.fallen.length > 60) this.fallen.shift(); this.glance(f.x, f.z, -0.2, 1.2); } sl.fallen.length = 0; this.recount(); }
    for (const p of sl.puffs) sp.burst(p.type, p.x, backHeight(p.x, p.z) + (p.type === 'brick' ? p.y - backHeight(p.x, p.z) : p.y), p.z, p.n, p.vx, p.vz); sl.puffs.length = 0;
    // actors
    const env = this.env || (this.env = { down }); env.t = this.t; env.dt = dt; env.asleep = !!e.asleep; env.dance = this.mood === 'home'; env.beat = this.beat; env.face = Math.PI; // the watcher is usually behind
    const P = this.poser, M = this.mesh, B = this.blobs; B.begin(); for (const a of this.actors) { if (!a) continue; const s = a.s, on = s.mode !== 'gone'; M.show(a.id, on); if (!on) continue; if (a.kind === 'cart' && a.rig.info.look === 'veg') this.#tip(a, dt); P.act(a, env); P.place(a, env).write(a, M); if (s.mode !== 'perch' && s.mode !== 'cling') B.add(s.x, s.z, s.k.r * 1.75, 0.42 * clamp(1 - s.y * 0.25)); if (a.kind === 'piano' && a.w.skid > 0.4 && sp.R() < dt * 9) sp.burst('note', s.x, backHeight(s.x, s.z) + 1.8, s.z, 1, 0, 0); if (a.kind === 'bath' && a.w.skid > 0.4 && sp.R() < dt * 16) sp.burst('splash', s.x, backHeight(s.x, s.z) + 1.2, s.z, 1, -s.vx * 0.3, -s.vz * 0.3); }
    this.#props(dt, air, w, e); B.end(); M.flush();
    // bell: tolls whenever it swings hard enough to matter
    const b = this.actors.find(a => a && a.kind === 'bell'); this.bellT -= dt; const sw = Math.abs(b.swing[0]) > Math.abs(b.swing[1]) ? 0 : 1, side = Math.sign(b.swing[sw + 2]); if (side !== this.bellSide) { this.bellSide = side; if (b.s.mode === 'perch' && this.bellT < 0 && Math.abs(b.swing[sw] - (sw ? Math.atan2(down.z, -down.y) : Math.atan2(down.x, -down.y))) > 0.34) { this.bellT = 0.7; this.#emit('bell', b.s); if (this.toll++ % 4 === 0) this.glance(b.s.hx, b.s.hz, 0.45, 1.2); } }
    this.pond.update(dt, down, this.jl.length(), sp);
    // smoke, only from chimneys that are where they should be
    this.smokeT -= dt; if (this.smokeT < 0) { this.smokeT = 0.085; const c = this.smokeI = ((this.smokeI || 0) + 1) % this.spots.smoke.length, q = this.spots.smoke[c], own = q.id && this.actors.find(a => a && a.kind === 'chimney' && a.rig.info.look === q.id); if (!own || own.s.mode === 'perch') sp.burst('smoke', q.x, q.y + (own ? 1.6 : 0), q.z, 1); }
    if (this.mood === 'home' && sp.R() < dt * 5) { const h = sp.R.range(-6, 7), z = sp.R.range(-2, 22); sp.burst('confetti', h, backHeight(h, z) + 3.5, z, 4); }
    sp.update(dt, [w.x, 0.3, w.z], down);
  }
  #tip(a, dt) { // the turnip cart gives up its turnips
    const s = a.s; let out = 0; for (const v of this.veg) if (v.on) out++; if (s.mode === 'skid' && Math.hypot(s.vx, s.vz) > 0.9 || s.mode === 'cling' || s.mode === 'air' && s.joy <= 0) { this.vegT -= dt; this.cartCalm = 0; if (this.vegT < 0 && out < this.veg.length) { this.vegT = 0.09; const v = this.veg.find(v => !v.on), R = this.sprites.R; Object.assign(v, { on: true, x: s.x + (R() - 0.5), z: s.z + (R() - 0.5), y: 1.0, vy: 2.4, vx: s.vx * 0.7 + R.range(-1.6, 1.6), vz: s.vz * 0.7 + R.range(-1.6, 1.6), rx: 0, rz: 0, t: 0, k: 1 }); } } else if (s.mode === 'calm') this.cartCalm += dt; a.load += (1 - out / this.veg.length * 0.95 - a.load) * Math.min(1, dt * 5);
  }
  #props(dt, air, w, e) {
    const P = this.poser, M = this.mesh, pr = this.set.props, d = this.down, sp = this.spots; for (const k in pr) if (!k.startsWith('veg')) M.show(pr[k].id, true); this.sail += dt * (0.22 + Math.min(air, 70) * 0.045); const sl = sp.sails; P.prop(pr.sails, M, sl.p.x, sl.p.y, sl.p.z, 0, sl.ry, this.sail);
    const cw = Math.sin(this.t * 1.7) * 0.12 + Math.sin(this.t * 0.6) * (air > 5 ? 0.1 : 0.7) + d.x * 0.8; this.cock += (cw - this.cock) * Math.min(1, dt * 4); P.prop(pr.cock, M, sp.cock.x, sp.cock.y, sp.cock.z, 0, this.cock, 0); const aim = Math.atan2(d.x, -d.y); this.swingV += ((aim - this.swing) * 3.6 - this.swingV * 0.25 + Math.cos(this.t * 1.9) * 0.5) * dt; this.swing += this.swingV * dt; P.prop(pr.swing, M, sp.swing.x, sp.swing.y, sp.swing.z, -Math.atan2(d.z, -d.y) * 0.8, 0, this.swing);
    // ducks: perfectly happy, always level with the water
    for (let i = 0; i < 3; i++) { const pd = this.pond, a = this.t * (0.16 + i * 0.05) + i * 2.1, q = 0.9 + i * 0.5; let x = Math.cos(a) * q + pd.sx * 2.6, z = Math.sin(a) * q + pd.sz * 2.6; const l = Math.hypot(x, z); if (l > 2.5) { x *= 2.5 / l; z *= 2.5 / l; } const y = Math.min(pd.height(x, z), pd.y + 0.78); P.prop(pr['duck' + i], M, POND.x + x, y, POND.z + z, Math.atan(pd.sz) * 0.9, -a, -Math.atan(pd.sx) * 0.9 * 0 + Math.atan(pd.sx) * 0.9, 1.35 * pr['duck' + i].scale, Math.sin(this.t * 0.8 + i * 2) * 0.7); }
    let any = false; for (const v of this.veg) { M.show(v.rig.id, v.on); if (!v.on) continue; any = true; v.t += dt; v.vy -= 13 * dt; v.y += v.vy * dt; if (v.y < 0) { v.y = 0; v.vy = v.vy < -1.5 ? -v.vy * 0.45 : 0; } const f = v.y > 0 ? 0 : 1; v.vx += d.x * 9.8 * dt; v.vz += d.z * 6 * dt; const vl = Math.hypot(v.vx, v.vz), br = Math.min(vl, 1.5 * dt * f); if (vl > 0) { v.vx -= v.vx / vl * br; v.vz -= v.vz / vl * br; } v.x += v.vx * dt; v.z += v.vz * dt; for (const c of this.slide.C) if (c.t === 'box') { const px = v.x - c.x, pz = v.z - c.z, u = px * c.c - pz * c.s, q = px * c.s + pz * c.c; if (Math.abs(u) < c.hw + 0.2 && Math.abs(q) < c.hd + 0.2) { const a = c.hw + 0.2 - Math.abs(u), b = c.hd + 0.2 - Math.abs(q); let nx, nz; if (a < b) { nx = Math.sign(u) * c.c; nz = -Math.sign(u) * c.s; v.x += nx * a; v.z += nz * a; } else { nx = Math.sign(q) * c.s; nz = Math.sign(q) * c.c; v.x += nx * b; v.z += nz * b; } const vn = v.vx * nx + v.vz * nz; if (vn < 0) { v.vx -= nx * vn * 1.5; v.vz -= nz * vn * 1.5; } } }
      v.rx += v.vz * dt / 0.23; v.rz -= v.vx * dt / 0.23; if (this.cartCalm > 3) v.k -= dt * 1.5; if (backR(v.x, v.z) > 1.35 || v.k <= 0) { v.on = false; continue; } P.prop(v.rig, M, v.x, backHeight(v.x, v.z) + v.y + 0.2, v.z, v.rx, 0, v.rz, 1.25 * Math.max(0.01, v.k)); this.blobs.add(v.x, v.z, 0.36, 0.3); }
  }
  #party(dt) { // round the square, arms up, all wrong and all together
    this.beat += dt * 2.2; const folk = this.actors.filter(a => a && a.kind === 'person' && a.s.mode !== 'gone'); folk.forEach((a, i) => { const s = a.s; if (!/calm|home|daze|worried/.test(s.mode)) return; const th = i / folk.length * Math.PI * 2 + this.beat * 0.22, x = RING.x + Math.cos(th) * RING.r, z = RING.z + Math.sin(th) * RING.r, dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); s.hx = x; s.hz = z; if (d < 1.4) { s.mode = 'calm'; s.wait = 9; s.x += dx * Math.min(1, dt * 5); s.z += dz * Math.min(1, dt * 5); s.vx = s.vz = 0; s.tx = s.x; s.tz = s.z; s.yaw = Math.atan2(s.x - RING.x, s.z - RING.z) + Math.sin(this.beat * 1.57) * 0.5; } else if (s.mode === 'calm') { s.mode = 'home'; s.t = 0; this.slide.fields.delete(s.id); } }); this.partyT -= dt; if (this.partyT < 0) { this.partyT = 2.6; this.ringBell(); }
  }
}
