// The flight, written down: who is out there waving, what is in the way, and when.
// People float well to the side of the line we are on, so fetching them always means leaning.
// Dangers sit on that line, so a hill nobody steers runs into every one of them.
import * as THREE from 'three';
import * as route from '../world/route.js';
import { look } from '../shared/look.js';
import { rng } from '../shared/rng.js';
import { clamp, smooth } from './camera.js';
import { SKY } from '../village/Drifters.js';
import { HIT, tell } from '../ui/words.js';
import { Aim } from './aim.js';
import { memory } from './save.js';
const FACE = 2.4; // as in run.js
export const TUNE = {
  ahead: 300, side: [36, 54], reach: { x: 26, z: 34, up: 18, down: 14 }, // where people wait, and how close is close enough
  lead: { squall: 2.8, wash: 5.8 }, // the rest are set out TUNE.ahead metres early
  near: 17,            // metres of daylight that still count as a near miss
  bump: { tower: 3, arch: 4, geese: 3, cell: 5, dragon: 3, wash: 1 }, // how many a hit sends over: the stones and the storm are where it is lost, the last stretch gives a way back
  rest: 2.6,           // seconds to get your breath back before the next thing may hit us
};
// seconds into each stretch, what, and how. side: 1 right, -1 left, 0 straight ahead, otherwise it swaps sides by itself
const PLAN = {
  meadow: [[4.6, 'one', { want: 'Kevin', off: 44 }], [8.4, 'two', { off: 42 }]],
  clouds: [[3, 'curve', { n: 3, off: 38 }], [7.5, 'two', { off: 39 }], [12, 'curve', { n: 4, off: 40 }], [16.5, 'geese'], [18, 'curve', { off: 46 }], [22.5, 'two', { off: 39 }], [26, 'fork']], // gathering: friends close by, one flock to learn on. The stones do the testing
  needles: [[1.4, 'trail'], [7, 'two'], [11.5, 'one'], [15, 'one', { dy: -16 }], [18.5, 'curve', { n: 3 }], [23, 'ring'], [27.5, 'one', { dy: -16 }], [30.5, 'two']],
  weather: [[1.5, 'one'], [3.5, 'cell'], [6.5, 'two'], [10, 'squall'], [11.5, 'one'], [15, 'cell'], [17.5, 'curve', { n: 3 }], [20.5, 'squall'], [22, 'one'], [24.5, 'cell']],
  herd: [[0.5, 'curve'], [5, 'curve'], [9.5, 'two'], [11.8, 'wash'], [14.5, 'highlow'], [17, 'curve', { n: 4 }], [20.8, 'fork']],
  home: [[1, 'one'], [4, 'geese'], [5.5, 'two'], [9.5, 'curve', { n: 3, off: 36 }], [13, 'two', { off: 30 }], [16.4, 'one', { off: 24 }]],
};
const MET = { meadow: 1, clouds: 2, needles: 5, weather: 8, herd: 40, home: 40 };
const PEOPLE = /trail|one|two|curve|highlow|fork|ring/, V = () => new THREE.Vector3(), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Course {
  constructor(run) {
    this.run = run; this.r = rng(run.seed * 4231 + 77); this.held = []; this.danger = []; this.side = this.r() < 0.5 ? -1 : 1; this.line = null; this.log = []; this.ix = this.wx = this.lift = 0; this.rest = 0; this.squall = null; this.wash = null; this.seen = new Map(); this.v = V(); this.lookK = 0; this.lookAt = V(); this.told = 0; Object.assign(run.drifters.reach, TUNE.reach); Object.assign(SKY, { side: 20, cross: 40, ahead: [90, 80, 20], stay: 8, sweep: 0.58, arc: 9 }); this.aim = new Aim(run, this); // whoever falls floats ahead and out to their own side: a lean fetches them, waiting does not
    this.rewind(run.s);
  }
  rewind(s) { this.list = []; for (const b of route.BEATS) for (const [t, type, o] of PLAN[b.stage] || []) { const at = b.from + t * route.SPEED; if (at < b.to - 5) this.list.push({ at, go: at - (TUNE.lead[type] ? TUNE.lead[type] * route.SPEED : TUNE.ahead), type, o: o || {} }); } this.list.sort((a, b) => a.go - b.go); this.i = 0; while (this.i < this.list.length && this.list[this.i].go < s - 120) this.i++; }
  stop() { this.aim.reset(); for (const q of this.danger) q.gone && q.gone(); this.danger.length = this.held.length = 0; this.squall = this.wash = null; this.ix = this.wx = this.lift = 0; }

  // ---- who is still out there. Our own first, Kevin before anybody
  out() { const { village: v, drifters: d } = this.run, busy = new Set(d.list.filter(x => x.state !== 'flung' || x.t < 4).map(x => x.id)); return v.set.rigs.filter(r => r.id < v.slide.items.length && v.slide.items[r.id].mode === 'gone' && !busy.has(r.id) && !/chimney|bell/.test(r.kind)); }
  pick(want) { if (want === 'Kevin') { const k = this.run.village.set.rigs.find(r => r.info.name === 'Kevin'); if (k && this.run.village.slide.items[k.id].mode === 'gone') return k; } const L = this.out(); if (!L.length) return null; if (want && want !== 'Kevin') { const k = L.filter(r => r.kind === want); if (k.length) return this.r.pick(k); }
    const own = L.filter(r => !r.info.stranger), all = L.filter(r => r.info.stranger), met = this.run.village.slide.items.filter((s, i) => s.mode !== 'gone' && this.run.village.set.rigs[i].info.stranger).length, odd = met + this.held.filter(h => h.d.stranger).length < MET[route.at(this.run.flight.base.z).stage] ? all : own.length ? [] : all; // strangers turn up a few at a time, most of them in the herd
    return own.length && (this.r() < 0.6 || !odd.length) ? this.r.pick(own) : odd.length ? this.r.pick(odd) : null; }
  put(x, y, z, o = {}) {
    const { run } = this, D = run.drifters, r = this.pick(o.want); if (!r) return null; const p = new THREE.Vector3(x, y, z); // never inside a rock
    if (run.world.collide) for (let i = 0; i < 10; i++) { const h = run.world.collide(p, 21, run.hit) || run.hit; if (!h.hit) break; p.x += h.push.x + Math.sign(h.push.x || 1) * 2; p.z += h.push.z * 0.4; }
    const vel = o.vel || new THREE.Vector3(), d = D.spawn({ id: r.id, kind: r.kind, pos: p, vel, hold: true, stranger: true }) ; if (!d) return null;
    const h = { d, id: d.id, x: p.x, y: p.y, z: p.z, dy: o.dy || 0, vel, t: 0, ring: o.ring || null, free: !!o.free, born: run.s }; this.held.push(h); this.lineX = p.x; return h;
  }
  // where a hill with nobody steering would be, this many metres on: the same gentle rules as run.js, played ahead
  drift(a, hop = 0) {
    const f = this.run.flight; let s = this.run.s, x = f.base.x, h = f.heading + hop; const step = 23, dt = step / 46;
    for (let q = 0; q < a; q += step) { const p = route.pathX(s), e = wrapA(h - Math.atan2(route.pathX(s + 60) - p, 60)), d = (x - p) / 190, b = clamp(Math.max(0, Math.abs(d) - 0.85) * Math.sign(d), -1, 1), t = clamp(Math.max(0, Math.abs(e) - 0.7) * Math.sign(e), -1, 1); h -= clamp((t * 1.9 + b * 1.1 + e / FACE) * dt, -0.5, 0.5); x += Math.tan(clamp(h, -1, 1)) * Math.min(step, a - q); s += step; } return x;
  }
  level(a) { const f = this.run.flight, y = f.base.y, k = 1 - smooth(240, 262, y); return k > 0 && this.run.s < 700 ? Math.min(route.FLY_Y ?? 262, y + Math.max(0, f.vel.y) * a / 46) * k + y * (1 - k) : y; }
  people(type, o, A) {
    const { run, r } = this, f = run.flight, z = f.base.z - A, y = this.level(A) + 3 + (o.dy || 0), rest = this.drift(A), road = route.pathX(run.s + A), off = o.off || r.range(...TUNE.side);
    // swap sides, but lead back toward the middle when we have wandered
    let side = o.side ?? -this.side; if (o.side === undefined && Math.abs(rest - road) > 60) side = -Math.sign(rest - road); if (side) this.side = side; const x = rest + side * off, dy = o.dy || 0, S = side || 1;
    if (type === 'one') this.put(x, y, z, { dy, want: o.want });
    else if (type === 'two') { this.put(x, y, z); this.put(rest - side * Math.max(39, off * 0.8), y, z - 125); }
    else if (type === 'curve') { const n = o.n || 5; for (let i = 0; i < n; i++) { const u = i / (n - 1); this.put(rest + S * (Math.max(35, off * 0.85) + Math.sin(u * Math.PI) * 34), y + Math.sin(u * Math.PI) * 5, z - i * 34); } }
    else if (type === 'highlow') { this.put(x, y + 24, z, { dy: 24 }); this.put(rest - side * Math.max(33, off * 0.75), y - 20, z - 150, { dy: -20 }); }
    else if (type === 'fork') { for (let i = 0; i < 3; i++) this.put(rest - off - 6 + i * 5, y + (i % 2) * 5, z - i * 12, { want: 'sheep', free: 1 }); this.put(rest + off + 8, y, z - 12, { want: ['piano', 'cow', 'boat', 'bed', 'granny'].find(k => this.out().some(q => q.kind === k)), free: 1 }); }
    else if (type === 'trail') { const c = (run.world.course || []).find(c => c.type === 'tower' && c.s > run.s + 200), d = c ? c.x - road : 0, s2 = Math.sign(rest - (c ? c.x : road)) || S; this.side = s2; [[-170, 0.5], [-100, 0.85], [0, 1]].forEach(([dz, k]) => { const s = c ? c.s + dz : run.s + A + 170 + dz; this.put(route.pathX(s) + d + s2 * 88 * k, y, -s); }); run.ui.note(tell.rock); } // the first stone: three friends show the way round
    else if (type === 'ring') for (let i = 0; i < 4; i++) this.put(x, y, z, { ring: { x: rest + side * (off + 6), z: z - 20, r: 24, a: i * 1.571, w: 0.5 }, free: i > 0 });
  }
  trouble(type) {
    const { run } = this, f = run.flight, A = TUNE.ahead + 30, x = this.drift(A), p = V().set(x, f.base.y + 1, f.base.z - A);
    if (type === 'geese') { const vel = V().set(0, 0, 13), g = run.drifters.geese({ pos: p, vel, n: 9 }); if (!g) return; this.danger.push({ type, g, r: 17, h: 15, get pos() { return g.pos; }, vel, aim: 9, t: 0, gone: () => {} }); run.ui.note(tell.geese); }
    else if (type === 'cell') { const g = run.world.cell(p.x, p.y, p.z, 27); if (!g) return; this.danger.push({ type, g, r: 27, h: 34, get pos() { return g.pos; }, aim: 0, t: 0, gone: () => g.free() }); if (this.told++ === 0) run.ui.note(tell.cell); }
    else if (type === 'squall') { const q = this.held.filter(h => f.base.z - h.z > 60 && f.base.z - h.z < 330), s = q.length ? -Math.sign(q.reduce((a, h) => a + h.x - f.base.x, 0)) || 1 : this.r() < 0.5 ? -1 : 1; // it blows us away from whoever is waiting, so leaning into it and fetching them are the same thing
      this.squall = { t: 0, side: s }; run.sound.play('gust', { pan: -s * 0.8, gain: 1.2 }); }
    else if (type === 'wash') { this.wash = { t: 0 }; run.ui.note(tell.wash); run.sound.play('dragonCall', { gain: 0.9 }); }
  }
  // what a player could be steering for or away from right now
  sees() { const f = this.run.flight, L = this.danger.map(q => ({ type: q.type, x: q.pos.x, y: q.pos.y, z: q.pos.z, r: q.r, hit: !!q.hit })); for (const c of this.run.world.course || []) { const a = c.s - this.run.s; if (a > -20 && a < 420) L.push({ type: c.type, x: c.x, y: f.base.y, z: -c.s, r: c.r, under: c.under, hit: (this.seen.get(c.id) || {}).hit === 1 }); } if (this.squall) L.push({ type: 'squall', side: this.squall.side }); if (this.wash) L.push({ type: 'wash' }); return L; }
  seenIt(type) { this.log.push({ type, t: +this.run.t.toFixed(1), s: Math.round(this.run.s) }); }

  update(dt) {
    const { run } = this, f = run.flight, s = run.s; { const was = this.arch; this.arch = (run.world.course || []).find(c => c.type === 'arch' && c.s > s - 70) || null; if (was && was !== this.arch && !(this.under ||= new Set()).has(was.id)) { this.under.add(was.id); const n = run.hits.filter(h => h === 'arch').length, under = Math.abs(f.base.x - was.x) < was.r && f.base.y < was.under; if (n <= (this.bonks || 0)) run.ducked = true; if (n <= (this.bonks || 0) && under && run.scrapes === (this.scraped || 0)) { run.pop(tell.duck[this.ducks = ((this.ducks ?? -1) + 1) % tell.duck.length], null, true); run.near++; run.village.cheer(0, 0, 40); run.sound.play('cheer', { gain: 0.7 }); this.seenIt('duck'); } this.bonks = n; } if (this.arch && this.arch.s - s > 160) this.scraped = run.scrapes; } this.ix = this.wx = this.lift = 0; if (dt <= 0) return; this.rest -= dt; this.calmT = (this.calmT || 0) - dt; const end = run.wander ? 1e9 : route.HOME_S - 330;
    while (this.i < this.list.length && s > this.list[this.i].go) { const m = this.list[this.i++]; if (m.at > end || run.chance) continue; if (PEOPLE.test(m.type)) { const n = this.held.length, low = s > 1200 && run.aboard < 27 && !/ring|trail/.test(m.type); this.people(low ? 'curve' : m.type, low ? { n: 4, off: 52 } : m.o, clamp(m.at - s, 170, TUNE.ahead)); if (this.held.length > n) this.seenIt(m.type); } else if (!(this.calmT > 0)) { this.trouble(m.type); this.seenIt(m.type); } }
    const h = f.heading, fx = Math.sin(h), fz = -Math.cos(h), D = run.drifters;
    // the ones we placed
    for (const q of [...this.held]) { const d = q.d; q.t += dt; if (q.to) { if (q.t > 0.7 && d.state === 'rise') d.state = 'float'; const k = smooth(0, 0.7, q.t); q.x = q.from.x + (q.to.x - q.from.x) * k; q.z = q.from.z + (q.to.z - q.from.z) * k; } if (!D.list.includes(d)) { this.held.splice(this.held.indexOf(q), 1); continue; }
      if (q.ring) { q.ring.a += q.ring.w * dt; q.x = q.ring.x + Math.cos(q.ring.a) * q.ring.r; q.z = q.ring.z + Math.sin(q.ring.a) * q.ring.r; } else { q.x += q.vel.x * dt; q.z += q.vel.z * dt; }
      if (run.chance && run.chance.q === q) this.#inView(q, dt); const dx = q.x - f.base.x, dz = q.z - f.base.z, a = dx * fx + dz * fz, side = dx * -fz + dz * fx; if (a > 90 || run.chance && run.chance.q === q) q.y += clamp(this.level(a) + 3 + q.dy - q.y, -8 * dt, 14 * dt);
      if (q.d.state !== 'sweep') { d.x = q.x; d.y = q.y; d.z = q.z; }
      if (a < -90) { this.held.splice(this.held.indexOf(q), 1); D.drop(d.id); if (!q.free) run.missed(); }
    }
    this.#dangers(dt, fx, fz); this.#wind(dt); this.#stones(dt); this.#look(dt); this.aim.update(dt);
  }
  #dangers(dt, fx, fz) {
    const { run } = this, f = run.flight; const all = [...this.danger]; for (const p of run.world.passers || []) if (!p.said) { p.said = 1; const q = { type: 'dragon', pos: p.pos, vel: p.vel, r: p.r, h: p.r * 0.7, t: 0, from: 1 }; this.danger.push(q); }
    for (const q of all) { q.t += dt; const p = q.pos, dx = p.x - f.base.x, dz = p.z - f.base.z, a = dx * fx + dz * fz, side = dx * -fz + dz * fx, dy = p.y - f.base.y, eta = a / 58;
      if (q.type === 'geese') { if (eta > 2.3 && q.g.pos) { const want = f.base.x + f.vel.x * eta; p.x += clamp(want - p.x, -q.aim * dt, q.aim * dt); p.y += clamp(f.base.y + 2 - p.y, -9 * dt, 9 * dt); } if (eta < 3 && !q.honk) { q.honk = 1; run.sound.play('birds', { pan: clamp(side / 60, -1, 1) }); } }
      if (q.type === 'cell') { const glow = smooth(300, 40, a); q.g.glow = glow; if (a > 120) p.y += clamp(f.base.y - p.y, -8 * dt, 8 * dt); if (a < 24 && !q.cracked) { q.cracked = 1; look.uFlashPos.value.copy(p); q.g.crack(); } }
      const wide = q.r + 13, tall = q.h + 6; if (!q.hit && Math.abs(a) < 26 && Math.abs(side) < wide && Math.abs(dy) < tall) { q.hit = 1; if (this.rest <= 0) { if (q.g && q.g.scatter) q.g.scatter(f.vel); this.thump(q.type, Math.sign(side) || 1); } }
      if (a < -30 && !q.done) { q.done = 1; if (!q.hit) { const gap = Math.max(Math.abs(side) - wide, Math.abs(dy) - tall); if (gap < TUNE.near) this.close(q.type); } }
      if (a < -160 || q.t > 40) { q.gone && q.gone(); this.danger.splice(this.danger.indexOf(q), 1); } }
  }
  // something hit the hill. side is where it came from; they go over on the far side, or the low one
  thump(type, side) {
    const { run } = this, f = run.flight, rx = Math.cos(f.heading), rz = Math.sin(f.heading); this.rest = /tower|arch|dragon/.test(type) ? 4.5 : TUNE.rest; run.bumps++; const K = /tower|arch/.test(type) && run.hits.filter(h => /tower|arch/.test(h)).length < 2 ? 0.5 : 1; f.addJolt(-side * rx * 5 * K, 2.6 * K, -side * rz * 5 * K); if (f._roll) f._roll.v -= side * 2.6 * K; f.speed *= type === 'tower' ? 0.74 : 0.88; run.row = 0; run.gapT = 2.2; run.rig.bump(1.1); run.ui.tea.jolt(1.6); run.emit('bump', f.base); run.slow = Math.max(run.slow, 0.45); run.hits.push(type); run.pop(HIT[type] || 'Oof!', null, true, '#ff6a45'); run.saidT = run.t;
    const rocks = run.hits.filter(h => /tower|arch/.test(h)).length, n = Math.min(TUNE.bump[type] + (this.r() < 0.4 ? -1 : 0), /tower|arch/.test(type) ? type === 'arch' && !run.hits.includes('arch') ? 1 : rocks + (memory.flights ? 1 : 0) : 9); // the first knocks teach, the later ones cost
     run.knock(n, -side); this.seenIt('hit ' + type);
  }
  close(type) { const { run } = this; run.near++; run.village.cheer(0, 0, 40); run.sound.play('cheer', { gain: 0.6 }); run.pop('Close!', null); this.seenIt('near ' + type); }
  // the last one to fall is carried out ahead and off to their own side, and waits there. One good lean fetches them, waiting does not
  lifeline(near) {
    const { run } = this, f = run.flight, D = run.drifters, A = 172, r = near ? near.rig : this.out()[0]; if (!r) return null; const road = route.pathX(run.s + A), rest = this.drift(A), c = Math.cos(f.heading), sn = Math.sin(f.heading); let side = near ? Math.sign((near.x - f.base.x) * c + (near.z - f.base.z) * sn) || 1 : this.side; if (Math.abs(rest - road) > 70) side = -Math.sign(rest - road);
    const to = V().set(rest + side * 49, f.base.y + 4, f.base.z - A); if (run.world.collide) for (let i = 0; i < 10; i++) { const h = run.world.collide(to, 24, run.hit) || run.hit; if (!h.hit) break; to.x += h.push.x + Math.sign(h.push.x || 1) * 2; } if (!this.clearTo(to)) { to.x = rest - side * 49; side = -side; if (!this.clearTo(to)) return 0; } const from = V().set(f.base.x + (to.x - f.base.x) * 0.25, f.base.y - 14, to.z + 30); // they pop up in front of us, never behind

    for (const q of [...this.held]) { this.held.splice(this.held.indexOf(q), 1); D.drop(q.id); } const vel = V(), d = D.spawn({ id: r.id, pos: from, vel, hold: true }); if (!d) return null; d.state = 'rise'; // cannot be had until the wind has set them down
    const h = { d, id: d.id, x: from.x, y: from.y, z: from.z, dy: 1, vel, t: 0, ring: null, free: true, born: run.s, to, from }; this.held.push(h); this.aim.only = d; this.calmT = 6; return h;
  }
  // nothing but air between our eyes and that place
  clearTo(p) { const { run } = this, c = run.rig.cam.position, w = run.world; if (!w.collide) return true; for (let i = 2; i <= 12; i++) { const h = w.collide(this.v.copy(c).lerp(p, i / 12), 4, run.hit) || run.hit; if (h.hit) return false; } return true; }
  // while the last chance lasts they drift along the edge of the picture and never out of it
  #inView(q, dt) { const { run } = this, f = run.flight, cam = run.rig.cam, c = Math.cos(run.rig.h), s = Math.sin(run.rig.h), dx = q.x - cam.position.x, dz = q.z - cam.position.z, a = Math.max(30, dx * s - dz * c), side = dx * c + dz * s, lim = a * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 0.68, over = Math.abs(side) - lim; if (over > 0) { const k = Math.sign(side) * Math.min(over, 130 * dt); q.x -= k * c; q.z -= k * s; if (q.to) { q.to.x -= k * c; q.to.z -= k * s; } } }
  // not many left: friends float in close by, a little to the side, and nothing new gets in the way while we fetch them
  rescue() { const { run } = this, n = this.held.length; this.people('curve', { n: 4, off: 38 }, 200); this.calmT = 7; if (this.held.length > n) this.seenIt('rescue'); }
  // rock: one hit each, and a cheer for squeezing by
  #stones() {
    const { run } = this, f = run.flight, w = run.world; if (!w.course || !w.collide) return; for (const c of w.course) { const a = c.s - run.s; if (a > 60 || a < -70) continue; const m = this.seen.get(c.id) || { min: 1e9 }; this.seen.set(c.id, m); if (a > -20 && a < 30) { this.v.copy(f.base); const h = w.collide(this.v, 0, run.hit) || run.hit; m.min = Math.min(m.min, h.dist - 24); } if (a < -45 && !m.done) { m.done = 1; if (c.type !== 'arch' && !m.hit && m.min > 0 && m.min < TUNE.near + 6) this.close(c.type); } }
  }
  stone(id, type, side) { const m = this.seen.get(id) || { min: 0 }; this.seen.set(id, m); if (m.hit || this.rest > 0) return false; m.hit = 1; this.thump(type || 'tower', side); return true; }
  #wind(dt) {
    const { run } = this, f = run.flight, g = this.squall, w = this.wash;
    if (g) { g.t += dt; const k = smooth(2.7, 3.0, g.t) * (1 - smooth(4.0, 4.7, g.t)); this.ix = g.side * 0.8 * k; this.wx = g.side * 12 * k; if (g.t > 2.75 && !g.on) { g.on = 1; f.addJolt(-g.side * 2, 1.4, 0); run.rig.bump(0.4); run.ui.tea.jolt(0.8); } if (g.t > 4.9) this.squall = null; }
    if (w) { w.t += dt; const k = smooth(5.6, 6.1, w.t) * (1 - smooth(8.2, 9.4, w.t)); this.ix += Math.sin((w.t - 5.6) * 2.4) * 0.7 * k; this.lift = -6 * k; if (w.t > 5.8 && !w.on) { w.on = 1; f.addJolt(0, 2.2, 0); run.rig.bump(0.5); run.sound.play('gust', { gain: 1.1 }); } if (w.t > 10) this.wash = null; }
  }
  // the storm's own streaks announce a gust, wherever we are
  paint(world) { const S = world.storm, g = this.squall; if (!g || !S || !S.wind) return; const k = smooth(0.05, 0.5, g.t) * (1 - smooth(4.1, 4.7, g.t)); if (k < 0.01) return; S.object3d.visible = true; S.wind.visible = true; S.wu.uK.value = k; S.wu.uT.value = g.t + 0.3; S.wu.uDir.value.set(g.side, 0.05, 0.12).normalize(); S.wu.uC.value.copy(world.pos); S.wu.uF.value.copy(world.vel).normalize(); }
  // the dragon turns its head to whoever is nearest ahead
  #look(dt) { const { run } = this, f = run.flight, P = run.dragon.pose; let best = null, b = 280; for (const d of run.drifters.list) { if (d.state === 'fall') continue; const dx = d.x - f.base.x, dz = d.z - f.base.z, l = Math.hypot(dx, dz), a = dx * Math.sin(f.heading) - dz * Math.cos(f.heading); if (a > 14 && l < b) { b = l; best = d; } } this.target = best; this.lookK += ((best ? 1 : 0) - this.lookK) * (1 - Math.exp(-dt / 0.3)); if (best) this.lookAt.copy(best.pos); const e = wrapA(Math.atan2(this.lookAt.x - f.base.x, -(this.lookAt.z - f.base.z)) - f.heading); P.look.x = clamp(e * 1.25, -0.85, 0.85) * this.lookK; P.look.y = clamp((this.lookAt.y - f.base.y) / 80, -0.35, 0.35) * this.lookK; }
}
