// The flight from the meadow to the sea: where the finger may take you, what gets in the way, who falls, who comes back, when it ends.
import * as THREE from 'three';
import * as route from '../world/route.js';
import { rng } from '../shared/rng.js';
import { clamp, smooth } from './camera.js';
import { BELLS, WORDS, tell } from '../ui/words.js';
import { memory } from './save.js';
import { Course } from './course.js';
import { backHeight } from '../shared/back.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = (tau, dt) => 1 - Math.exp(-dt / tau);
export const VILLAGE = 40, LONELY = 10;
const S = k => route.BEATS.find(b => b.stage === k), HOME = S('home'), LOOP_FROM = S('clouds').from + 200;
export const FACE = 2.4; // seconds to face forward again
const SOFT = 30; // seconds after the leaning lesson in which a lean alone loses nobody
const NAP = 8; // seconds without a hand before the hill nods off
const WAVES = [6.9, 7.4, 7.9]; // the hill tears loose, and three times a third of the village goes up with it

export class Run {
  constructor({ flight, dragon, village, drifters, world, seed = 1, ui, sound, rig }) {
    Object.assign(this, { flight, dragon, village, drifters, world, seed, ui, sound, rig }); this.steer = { x: 0, y: 0, hold: false }; this.gust = V(); this.fv = V(); this.a = V(); this.b = V(); this.tilt = { x: 0, z: 0 }; this.g = V(); this.q = new THREE.Quaternion(); this.hit = { hit: false, push: V(), normal: V(), dist: 0 };
    this.home = null; this.reset();
  }
  reset({ phase = 'title', stage = null, wander = false } = {}) {
    const f = this.flight; this.r = rng(this.seed * 7919 + 13); this.phase = phase; this.t = 0; this.phaseT = 0; this.wander = wander; this.lost = new Map(); this.found = []; this.won = false; this.over = false; this.caught = 0; this.fell = 0; this.bumpT = 0; this.bumps = 0; this.alarm = 0; this.lean = 0; this.asleep = false; this.nap = this.dozed = this.nods = 0; this.dozing = false; this.lostAt = 0; this.gapT = 0; this.row = this.bestRow = this.near = 0; this.rowT = 0; this.slow = 0; this.hits = []; this.pops = []; this.down = []; this.touch = 0; this.touched = false; this.homing = 0; if (this.course) this.course.stop(); this.fall = null; this.fallK = 0; this.lonely = 0; f.wind.set(0, 0, 0);
    this.village.reset && this.village.reset(); this.drifters.reset && this.drifters.reset(); this.recent = []; this.past = []; this.hitBy = new Set(); this.handed = new Set(); this.grace = 0; this.ducked = false; this.chance = null; this.chanced = false; this.knocked = 0; this.warned = false; this.teaSaid = false; this.goalSaid = false; this.softEnd = 44; this.taught = false; this.bellSaid = false; this.scrapes = 0; this.paidT = -9; this.waves = this.village.volleys.map(w => [...w]); this.flung = new Set(this.waves.flat()); this.saidT = -9; if (phase !== 'title') { for (const w of this.waves) for (const id of w) this.#leave(id); this.waves = []; }
    this.aboard = this.#count(); this.start = VILLAGE;
    if (phase === 'title') { f.sleepAt(0, this.#ground(0, 0), 0, 0); this.dragon.wakeAt(0); }
    else { const s = stage ? S(stage).from + (stage === 'meadow' ? 420 : 40) : S('clouds').from + 30, p = route.pathAt(-s, this.a), n = route.pathAt(-s - 30, this.b); if (route.lineX) { p.x = route.lineX(s); n.x = route.lineX(s + 30); } f.place(p.x, p.y, p.z, Math.atan2(n.x - p.x, p.z - n.z)); this.dragon.free(); Object.assign(this.dragon.pose, { sleep: 0, eye: 1, wings: 1, jaw: 0, pupil: 0.35, inner: 0 }); this.dragon.pose.look.x = this.dragon.pose.look.y = 0; /* inner: the milky lid it fell asleep behind */ }
    this.hill = f.base.clone(); this.course = new Course(this);
  }
  #leave(id) { const s = this.village.slide.items[id]; s.mode = 'gone'; this.lost.set(id, this.village.set.rigs[id].info.name); if (this.village.recount) this.village.recount(); }
  #fling(ids) { this.village.fling(ids); this.sound.play('gasp', { gain: 0.9 }); this.rig.bump(0.5); }
  // A hit costs people, and never the whole flight at once: a full hill 45 seconds ago cannot be an empty one now, unless they were tipped off
  knock(n, side) {
    if (this.chance) return [];
    this.hop(4.2); if (this.phase === 'play') { if (this.stage === 'weather') n = Math.min(n, Math.max(1, 6 - this.recent.length)); if (this.grace > 0) n = Math.min(n, 1); if (Math.max(...this.past.slice(-45), 0) > 20) n = Math.min(n, Math.max(this.aboard > LONELY + 1 ? 1 : 0, this.aboard - 12)); }
    if (n < 1) return []; const L = this.village.knock(n, side); for (const id of L) this.hitBy.add(id); this.knocked += L.length; return L; }
  backAt(x, z) { return backHeight(x, z); }
  hop(k) { for (const s of this.village.slide.items) if (/calm|worried|home|daze/.test(s.mode)) { s.vy = k * (0.75 + 0.5 * ((s.id * 0.618) % 1)); s.y = 0.01; if (s.mode !== 'home') { s.mode = 'worried'; s.t = 0; } } }
  pop(text, pos, big, color) { this.pops.push({ text, pos: pos ? pos.clone() : null, big, color }); }
  // whatever touches stone says so, or nobody knows why the sheep are leaving
  graze(text = 'Oof!', side = 1) { this.scrapes++; if (this.t - (this.saidT ?? -9) < 2.4) return; this.saidT = this.t; this.pop(text, null, text === 'Oof!', '#ff6a45'); this.emit('bump', this.flight.base); this.rig.bump(0.5); if (this.phase === 'play' && !this.chance && this.t - this.paidT > 4) { this.paidT = this.t; this.knock(1, side); } } // and it costs one
  why(text) { if (this.t - (this.saidT ?? -9) < 2.4) return; this.saidT = this.t; this.pop(text, null, false, '#ff6a45'); } // they slid because we leaned
  missed() { if (this.rowT <= 0) this.row = 0; }
  #ground(x, z) { return this.world.groundAt ? this.world.groundAt(x, z) : 0; }
  #count() { const n = this.village.aboard; return typeof n === 'number' ? n : VILLAGE; }
  wake() { if (this.phase !== 'title') return; this.phase = 'waking'; this.phaseT = 0; this.flight.startWake(); }
  get s() { return -this.flight.base.z; }
  get stage() { return this.phase === 'title' ? 'meadow' : this.phase === 'waking' ? 'waking' : this.phase === 'card' ? 'postcard' : route.at(this.flight.base.z).stage; }
  get stageT() { return this.phase === 'title' || this.phase === 'waking' ? clamp(this.phaseT / 9, 0, 1) : route.at(this.flight.base.z).stageT; }
  get flying() { return this.phase === 'play' || this.phase === 'waking'; }

  update(dt, input) {
    this.t += dt; this.phaseT += dt; this.still = Math.abs(input.x) > 0.12 ? 0 : (this.still || 0) + dt; this.nap = this.phase === 'play' && Math.hypot(input.x, input.y) < 0.12 ? (this.nap || 0) + dt : 0; const f = this.flight, d = this.dragon, st = this.steer; this.bumpT -= dt; this.rowT -= dt; this.scrapeT = (this.scrapeT || 0) - dt; this.grace -= dt; if (this.t >= this.past.length) { this.past.push(this.aboard); }
    if (this.phase === 'waking') while (this.waves.length && f.scriptTime > WAVES[3 - this.waves.length]) this.#fling(this.waves.shift());
    this.#shape(dt, input);
    if (this.phase === 'play' && !this.wander && this.s > route.HOME_S - 190) this.#settle();
    f.update(dt, st);
    if (f.script) { const k = f.script.kind; if (k === 'sleep') d.wakeAt(0); else if (k === 'wake') d.wakeAt(f.scriptTime); else d.settleAt(Math.min(10, f.scriptTime)); }
    else if (this.phase === 'waking') { this.phase = 'play'; this.phaseT = 0; d.free(); }
    if (this.phase === 'play' || this.phase === 'lost' && !this.asleep) this.#world(dt);
    if (this.phase === 'play') { this.drifters.reach.x = (this.chance ? 20 : this.caught ? 26 : 30) * (0.1 + 0.9 * smooth(8, 4.5, this.still)); /* nobody jumps for a hill that is not reaching */ this.course.update(dt); } this.#mercy(dt); this.#touchdown(dt); d.update(dt, f, st);
    // which way is down, as the village feels it
    this.g.set(0, -1, 0).applyQuaternion(this.q.copy(d.object3d.quaternion).invert()); this.tilt.x = this.g.x; this.tilt.z = this.g.z;
    this.village.update(dt, { tilt: this.tilt, up: this.g, rollRate: f.rollRate || 0, jolt: f.jolt, airspeed: f.speed, light: this.light ?? 1, asleep: this.asleep || this.phase === 'title' || this.phase === 'settled', heave: f.heave, calm: this.phase !== 'play' && this.phase !== 'waking' });
    if (this.drifters.update) this.drifters.update(dt, { flight: f, camera: this.rig.cam });
    if (!this.goalSaid && !this.wander && this.ui.mode === 'play') { this.goalSaid = true; this.ui.note(tell.goal, 'goal'); } // first of all, as the village settles
    if (this.phase === 'play' && !this.taught && this.done && this.done.l > 0.3 && this.done.r > 0.3) { this.taught = true; this.softEnd = clamp(this.t + SOFT, 30, 44); } this.village.slide.soft = this.phase === 'waking' ? false : this.phase === 'play' && this.t < this.softEnd; // a new hand swings too far: they skid, cling and shout, and nobody is lost for it yet
    this.#events(); this.aboard = this.phase === 'lost' ? this.lostAt : this.#count(); this.#danger(dt); this.#people(dt); if (this.phase === 'play') this.#teach();
    if (this.phase === 'play') { if (this.chance) this.#chance(dt); else if (this.aboard < LONELY && !this.#lastChance()) this.#lonely(); }
    if (this.phase === 'landing' && f.scriptTime > 10) { this.phase = 'settled'; this.phaseT = 0; this.won = this.over = true; }
  }
  // The finger flies. Nothing here follows the road for you: it only turns the hill round before it leaves the world,
  // and holds a height when nobody asks for another one.
  #shape(dt, input) {
    const f = this.flight, st = this.steer; let ix = input.x, iy = input.y; const s = this.s;
    if (this.phase === 'title' || this.phase === 'landing' || this.phase === 'settled') { st.x = st.y = 0; f.wind.multiplyScalar(Math.exp(-dt * 2)); return; }
    if (this.asleep) { st.x = st.y = 0; return; }
    if (this.phase === 'lost') { this.lonely += dt; st.x = Math.sin(this.lonely * 0.5) * 0.22; st.y = -0.34 * smooth(0, 3, this.lonely); return; }
    if (this.phase === 'waking') { st.x = ix; st.y = iy; return; }
    ix *= 0.56 + 0.44 * Math.abs(ix); // the last bit of a lean is there when you ask for all of it
    const p = route.pathAt(-s, this.a), n = route.pathAt(-s - 60, this.b), hp = Math.atan2(n.x - p.x, 60), err = wrapA(f.heading - hp), drift = (f.base.x - p.x) / 190;
    const beyond = Math.max(0, Math.abs(drift) - 0.85) * Math.sign(drift), turned = Math.max(0, Math.abs(err) - 0.7) * Math.sign(err), rest = 1 - Math.min(1, Math.abs(input.x) * 1.6);
    f.heading -= (clamp(turned, -1, 1) * 1.9 + clamp(beyond, -1, 1) * 1.1 + err / FACE * rest) * dt; // let go, and it faces the way it was going: a lean is a step to the side
    const roof = p.y + 85, floor = this.#floor(s, p.y), y = f.base.y, up = smooth(roof - 45, roof + 10, y), br = this.course.arch, near = br && br.s - s < 420, low = near && y < br.under - 14, down = near ? smooth(222, 206, y) : smooth(floor + 34, floor - 4, y); // there is room to duck under a bridge
    iy = iy > 0 ? iy * (1 - up) - up * 0.25 : iy * (1 - down); /* once down for a bridge it stays down until it is through */ iy += down * 0.55 + clamp((p.y - y) / 150, -0.3, low ? 0 : 0.3) * (1 - Math.min(1, Math.abs(input.y) * 2.5));
    // the first climb: up through the cloud into the sunrise, whoever is steering
    { const k = 1 - smooth(200, 246, y); if (s < S('clouds').from + 260 && k > 0) iy = Math.max(iy, 0.9 * k); }
    // the last stretch: the hill can smell the sea and lines itself up. How level it arrives is still yours
    if (!this.wander && s > HOME.from) { const k = this.homing = smooth(route.HOME_S - 640, route.HOME_S - 330, s), h = this.#home(), ty = h.pos.y + 72 + Math.max(0, route.HOME_S - 170 - s) * 0.105, tz = h.pos.z + 150 * Math.cos(h.heading), dz = Math.max(60, f.base.z - tz + 160), want = Math.atan2(h.pos.x - f.base.x, dz), e2 = wrapA(want - f.heading);
      f.heading += clamp(e2, -0.6, 0.6) * 1.1 * k * dt; ix = ix * (1 - k * 0.45) + clamp(e2 * 0.8, -0.3, 0.3) * k + Math.sin(this.t * 1.9) * 0.3 * k; iy = iy * (1 - k * 0.94) + clamp((ty - y) / 60, -0.5, 0.5) * k; if (k > 0.05 && !this.toldHome) { this.toldHome = true; this.ui.note(WORDS.level); for (let i = 0; i < 4; i++) this.sound.play('bell', { when: i * 0.8, gain: 0.7, rate: 0.75 }); } } else { this.homing = 0; this.toldHome = false; }
    const M = this.course, calmHome = 1 - this.homing; ix = ix * (1 - 0.25 * Math.abs(M.ix)) + M.ix * calmHome;
    // weather leans on you
    this.gust.set(0, 0, 0); if (this.world.gustAt) this.world.gustAt(this.world.t, this.gust); this.gust.x += M.wx * calmHome; this.gust.y += M.lift * calmHome; f.wind.lerp(this.gust, ease(0.25, dt)); ix += clamp((this.gust.x - M.wx * calmHome) * 0.03, -0.5, 0.5);
    ix += this.#doze() * calmHome;
    st.x = clamp(ix, -1, 1); st.y = clamp(iy, -1, 1) * (iy > 0 ? 1 : 0.86);
  }
  // nobody steers: after eight seconds the hill nods off. It says so, its head sinks, and it rolls further with every breath until a hand wakes it. Not while they are learning, nor on a last chance
  #doze() {
    const k = this.wander || this.chance || this.t < 44 ? 0 : smooth(NAP, NAP + 9, this.nap), was = this.dozed || 0, look = this.dragon.pose.look;
    if (k > 0.004 && !this.dozing) { this.dozing = true; this.napT = this.nap; this.ui.note(tell.doze, 'loud'); for (let i = 0; i < 2; i++) this.sound.play('bell', { when: i * 0.42, gain: 0.8 }); }
    if (this.dozing) look.y = -0.7 * k; if (k === 0 && this.dozing) { this.dozing = false; if (was > 0.25 && this.phase === 'play' && !this.chance) this.pop('Awake again!', null, true); }
    this.dozed = k; if (!this.dozing) { this.nods = 0; return 0; }
    const a = (this.nap - this.napT) * 0.62, n = Math.floor(a / Math.PI + 0.42), side = Math.sin(a); // every nod tips a few more over the edge than the one before
    if (n > this.nods) { this.nods = n; if (k > 0.3) { this.knock(Math.min(7, 2 + n), Math.sign(side) || 1); this.pop('Zzz... whoops!', null, false, '#ff6a45'); this.rig.bump(0.3); } }
    return side * 1.15 * k;
  }
  #floor(s, py) { return s > route.HOME_S - 1050 ? Math.max(this.#ground(this.flight.base.x, -s) + 50, 60) : s < 900 ? Math.min(route.CLOUD_Y + 34, py - 45) : Math.max(route.CLOUD_Y + 18, Math.min(238, (this.world.cloudHeight ? this.world.cloudHeight(this.flight.base.x, -s - 50) : 0) + 20)); } // the village never goes under the cloud
  #home() { return this.home || (this.home = this.world.homeSpot || { pos: V(route.pathX(route.HOME_S), 0, -route.HOME_S), heading: 0 }); }
  #settle() { const h = this.#home(); this.phase = 'landing'; this.phaseT = 0; this.touch = Math.max(this.touch, Math.abs(this.flight.roll)); this.touched = false; this.flight.startSettle(h.pos.x, h.pos.y, h.pos.z, h.heading || 0); this.flight.wind.set(0, 0, 0); this.village.setMood('home'); for (const d of [...this.drifters.list]) if (d.state !== 'sweep' && Math.hypot(d.x - h.pos.x, d.z - h.pos.z) < 260) this.drifters.drop(d.id); } // nobody hangs in front of the last picture
  // how level it came in decides how hard it sits down, and everybody can see which it will be
  #touchdown(dt) { if (this.phase === 'play') { this.touch += (Math.abs(this.flight.roll) - this.touch) * ease(0.8, dt); return; } if (this.phase !== 'landing' || this.touched || this.flight.scriptTime < 6.4) return; this.touched = true; const k = smooth(0.2, 0.62, this.touch); this.rough = k; if (k > 0.06) { this.rig.bump(0.6 + k); this.flight.addJolt(0, 2 + 3 * k, 0); this.hop(2 + 4 * k); const n = Math.round(1 + 6 * k), side = Math.sign(this.flight.roll) || 1; this.knock(Math.ceil(n / 2), side); if (n > 1) this.knock(Math.floor(n / 2), -side); this.pop('Bump!', null, true); this.sound.play('bump', {}); } else { this.pop('Like a feather', null, true); this.village.cheer(0, 0, 40); this.sound.play('cheer', {}); } }
  #world(dt) {
    const f = this.flight, w = this.world, a = this.a;
    let held = false; this.ghost = (this.ghost || 0) - dt; if (w.collide && this.ghost < 0) for (const [x, y, z, r] of [[0, 0, -72, 8], [0, 0, 0, 22], [62, 0, 0, 9], [-62, 0, 0, 9]]) {
      a.set(x, y, z).applyQuaternion(f.quat).add(f.base); const h = w.collide(a, r, this.hit) || this.hit; if (!h.hit) continue;
      if (h.normal.y < -0.22) { f.base.y -= 30 * dt; if (f._pitch) f._pitch.v -= 3 * dt; if (this.bumpT <= 0 && !(this.course.arch && f.base.y < this.course.arch.under - 14)) { this.bumpT = 1.5; /* whoever ducked gets under, however close */ if (!this.course.stone(h.id ?? 'arch' + Math.round(this.s / 300), 'arch', Math.sign(f.roll) || 1)) this.graze(); } continue; } // that was the arch
      const wing = x !== 0; held = true; if (h.id !== undefined) this.stoneId = h.id; f.base.addScaledVector(h.push, ease(0.06, dt)); const nx = h.normal.x, nz = h.normal.z, l = Math.hypot(nx, nz) || 1, into = Math.min(0, (f.vel.x * nx + f.vel.z * nz) / l); f.base.x -= nx / l * into * dt; f.base.z -= nz / l * into * dt;
      if (wing) { if (this.course.arch && Math.abs(this.course.arch.s - this.s) < 60 && f.base.y < this.course.arch.under - 14) continue; f.heading += Math.sign(x) * -0.5 * dt; if (this.scrapeT > 0 || this.course.rest > 0) continue; this.scrapeT = 1.6; f.addJolt(-Math.sign(x) * 1.5, 0.8, 0); this.rig.bump(0.35); this.emit('gust', a); this.graze('Scrape!', -Math.sign(x)); continue; } // a wing tip only slides by
      // turn along the stone, whichever way leads onward
      const on = route.pathAt(f.base.z - 140, this.b).sub(f.base), sgn = (-nz * on.x + nx * on.z) >= 0 ? 1 : -1, tx = -nz * sgn, tz = nx * sgn; f.heading += wrapA(Math.atan2(tx, -tz) - f.heading) * ease(0.4, dt); f.base.x += tx / l * 9 * dt; f.base.z += tz / l * 9 * dt;
      if (this.bumpT <= 0) { this.bumpT = 1.5; if (!this.course.stone(h.id ?? 'rock' + Math.round(this.s / 200), 'tower', -Math.sign(nx * Math.cos(f.heading) + nz * Math.sin(f.heading) || 1))) this.graze(); }
    }
    // never stuck: after a second against the same stone it is let round the nearer side
    this.wedged = held ? (this.wedged || 0) + dt : Math.max(0, (this.wedged || 0) - dt * 2); if (!this.wedged) this.way = 0; if (this.wedged > 0.8) { if (!this.way) { const c = (w.course || []).find(c => c.id === this.stoneId), d = f.base.x - (c ? c.x : route.pathX(this.s)); this.way = (Math.sign(d) || 1) * (c && c.type === 'arch' && Math.abs(d) < c.r + 18 ? -1 : 1); } f.base.x += this.way * 34 * dt; if (this.wedged > 2.2) { this.ghost = 1.6; this.wedged = 0; } }
    if (w.skim && !w.below && f.base.y > route.CLOUD_Y + 4) { // no spray from a cloud that is still over our heads
      for (const x of [-84, 84]) { a.set(x, -10, 6).applyQuaternion(f.quat).add(f.pos); w.skim(a, 1, f.vel); } a.set(0, -22, 10).add(f.pos); w.skim(a, 1, f.vel); }
    this.clearance = f.base.y - (w.cloudHeight && this.s < route.HOME_S - 1050 ? w.cloudHeight(f.base.x, f.base.z) : 0);
  }
  #danger(dt) { // what the cup of tea is told
    const g = Math.hypot(this.tilt.x, this.tilt.z * 0.62), v = this.village, limit = v.slip || 0.44; const mood = v.trouble ?? 0; let k = g / limit; k = Math.max(k, mood * 0.98); if (!this.flying) k *= 0.4;
    const sgn = Math.abs(this.tilt.x) > 0.02 ? Math.sign(this.tilt.x) : this.leanS || 1; this.leanS = sgn; this.lean = sgn * clamp(k, 0, 1.6) * (0.35 + 0.65 * Math.min(1, Math.abs(this.tilt.x) / Math.max(0.05, g))); this.alarm += (clamp(k, 0, 1.2) - this.alarm) * ease(0.12, dt);
  }
  #events() {
    const take = src => { const e = src && src.events; if (!e || !e.length) return; for (const x of e.splice(0)) this.#event(x); }; take(this.village); take(this.drifters);
  }
  #event(e) {
    if (e.type === 'over') { const up = this.flung.has(e.id) && this.phase === 'waking'; if (!e.stranger || !this.found.includes(e.name)) this.lost.set(e.id, e.name); else this.found.splice(this.found.indexOf(e.name), 1);
      e.look = this.village.set.rigs[e.id].info.look; if (!up) { this.fell++; this.recent.push(this.t); this.gapT = 0.9; this.row = 0; if (this.phase === 'play' && !this.hitBy.delete(e.id)) this.why(this.course.squall && this.course.squall.t > 2.7 ? 'Blown off!' : this.village.slide.rough > 0 ? 'Too sudden!' : 'Leaned too far!'); if (this.phase !== 'lost') { if (!this.chance) this.ui.event(e); this.down.push({ id: e.id, name: e.name, t: 0 }); if (this.down.length > 5) this.down.shift(); if (this.phase === 'play') { this.slow = Math.max(this.slow, 0.5); if (!this.ui.scooped && memory.flights < 2) { this.slow = 1.1; this.ui.scoop((e.pos.x - this.flight.base.x) < 0 ? -1 : 1); } } } } }
    else if (e.type === 'swept') this.course.aim.swept(e.id);
    else if (e.type === 'caught' || e.type === 'home') { e.look = this.village.set.rigs[e.id].info.look; if (e.type === 'caught') this.#caught(e); if (e.stranger) this.found.push(e.name); this.lost.delete(e.id); if (this.phase !== 'lost') this.ui.event(e); }
    this.emit(e);
  }
  // swept up: the bell climbs a step for each one in a row, and big hauls take a breath
  #caught(e) { this.caught++; if (this.handed.delete(e.id)) return; this.row++; this.rowT = 2.6; this.bestRow = Math.max(this.bestRow, this.row); const n = this.row; this.sound.play('bell', { rate: Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(n - 1, 10)] / 12), gain: 0.55 }); this.pop(n < 3 ? 'Got ' + e.name.replace(/^The /, 'the ') + '!' : n + ' in a row!', e.pos, true); this.landed = { pos: e.pos.clone(), n }; if (n === 1) this.slow = Math.max(this.slow, 0.14); if (n % 5 === 0) { this.slow = Math.max(this.slow, 0.5); this.sound.play('cheer', {}); this.village.cheer(0, 0, 40); } this.down = this.down.filter(d => d.id !== e.id); }
  emit(e, pos) { const f = this.flight, p = pos || e.pos; let pan = 0, dist = 0; if (p) { const x = p.x - f.base.x, z = p.z - f.base.z; dist = Math.hypot(x, p.y - f.base.y, z); pan = clamp((x * Math.cos(f.heading) + z * Math.sin(f.heading)) / 40, -1, 1); } if (typeof e === 'string') this.sound.play(e, { pan, dist }); else this.sound.event(e, { pan, dist }); }
  // who on the hill deserves a look: hanging off the rim first, then whoever slides nearest to it
  #fuss() { let best = null, b = 0; for (const s of this.village.slide.items) { const k = s.mode === 'cling' ? 3 - s.clingT * 0.3 : s.mode === 'skid' ? 1 + Math.hypot(s.x / 19, s.z / 31) : 0; if (k > b + (best && this.fussId === best.id ? 0.25 : 0)) { b = k; best = s; } } this.fussK = !best ? 0 : best.mode === 'cling' ? 1 : 0.65; this.fuss = null; this.hanging = best && best.mode === 'cling' ? best : null; if (best) { this.fussId = best.id; this.fuss = this.village.object3d.localToWorld(this.fv.set(best.x, 3, best.z)); } }
  // the camera gives a little toward whoever has just gone over
  #people(dt) {
    this.fall = null; this.fallK = 0; for (const d of [...this.down]) { d.t += dt; if (d.t > 8) this.down.splice(this.down.indexOf(d), 1); }
    const L = this.drifters.list || []; for (let i = this.down.length - 1; i >= 0; i--) { const d = this.down[i], q = L.find(x => x.id === d.id); if (q && d.t < 3) { this.fall = q.pos; this.fallK = 0.75 * (1 - smooth(1.6, 3, d.t)); break; } }
    if (this.phase === 'play') this.#fuss(); else this.fuss = null;
  }
  // Hanging on is one at a time, and never out of sight in a cloud. Hits do not ask.
  #mercy(dt) {
    this.gapT -= dt; const L = this.village.slide.items.filter(s => s.mode === 'cling'); if (!L.length) return; const s = this.s, blind = !!this.chance || (this.world.whiteout || 0) > 0.22 || s < HOME.from && Math.min(this.flight.base.y, this.rig.cam.position.y) < route.CLOUD_Y + 7;
    this.recent = this.recent.filter(t => this.t - t < 10); const lead = this.phase === 'play' && !blind && !(this.stage === 'weather' && this.recent.length > 3)  && this.gapT <= 0 ? L.reduce((a, b) => a.clingT < b.clingT ? a : b) : null; for (const q of L) if (q !== lead) q.clingT = Math.max(q.clingT, 0.25);
  }
  // the few things worth saying, each once and when it matters
  #teach() {
    if (this.wander) return; 
    // what the cup is for, and what the patch is: once each, the first time they matter
    { const k = this.ui.chalk, A = this.course.aim.now, say = (key, text, where) => { k.ask = { key, text, where }; }; k.ask = null; if (memory.flights < 2) { if (Math.abs(this.flight.roll) > 0.26 && this.alarm > 0.8 && this.t > 11) this.teaT = this.t; if (!k.told.has('cup') && (this.taught || this.t > 20) && this.t - (this.teaT ?? -9) < 3) say('cup', tell.tea, 'cup'); else if (!k.told.has('patch') && (this.taught || this.t > 20) && A && A.t > 0.4 && A.T > 1.6 && A.T < 5.5 && this.t > 11) say('patch', tell.land, 'patch'); } }
    if (!this.bellSaid && this.s > HOME.from - 60 && this.s < HOME.from + 400) { this.bellSaid = true; const i = BELLS.findIndex(n => this.aboard < n); if (i > 0 && BELLS[i] - this.aboard <= 9) this.ui.note(tell.bell(BELLS[i] - this.aboard, i)); } // something to reach for on the last stretch
    if (this.aboard > 16) this.warned = false; else if (this.aboard <= 14 && this.aboard >= LONELY && !this.warned && this.t > 14) { this.warned = true; if (this.still < 8) { this.grace = 9; this.course.rescue(); } this.ui.note(tell.low(this.aboard), 'loud', tell.low); for (let i = 0; i < 3; i++) this.sound.play('bell', { when: i * 0.42, gain: 0.9 }); }
  }
  // Under ten: once a flight, time slows and one friend hangs in the light, off to one side. Fetch them and they all come back hand in hand.
  #lastChance() {
    const c = this.course, D = this.drifters; if (this.chanced || this.wander || this.s > route.HOME_S - 860) return false; const near = [...this.down].reverse().map(d => D.list.find(q => q.id === d.id && q.state !== 'sweep')).find(Boolean), q = c.lifeline(near); if (!q) { if (q === 0 && (this.holdT = (this.holdT || 0) + 1 / 60) < 4) return true; return false; } // rock in the way: a moment's patience, and if they cannot be shown it is not offered
    this.holdT = 0; this.chanced = true; this.chance = { t: 0, q, id: q.id, name: q.d.name }; this.grace = 12; for (let i = 0; i < 3; i++) this.sound.play('bell', { when: i * 0.9, gain: 0.8 }); this.ui.note(tell.last(q.d.name), 'loud'); return true;
  }
  #chance(dt) {
    const k = this.chance; k.t += dt; this.slow = 0.1; const here = this.drifters.list.includes(k.q.d), by = k.q.d.state !== 'sweep' && k.q.d.z > this.flight.base.z + 45; /* flown past is flown past */ if (here && !by && k.t < 7) return; this.chance = null; this.course.aim.only = null;
    if (this.village.slide.items[k.id].mode === 'gone') { this.#lonely(); return; }
    let i = 0; for (const [id] of [...this.lost]) { if (this.#count() >= 13) break; const r = this.village.set.rigs[id]; if (!r || /chimney|bell/.test(r.kind) || this.village.slide.items[id].mode !== 'gone') continue; this.drifters.drop(id); this.handed.add(id); this.village.land(id, -9 + (i * 7.3) % 18, 16 + (i % 3) * 3, 9 + i * 3); i++; }
    this.grace = 10; this.course.calmT = 6; this.slow = 0.5; this.pop('Back, hand in hand!', null, true); this.village.cheer(0, 0, 40); this.sound.play('cheer', {});
  }
  #lonely() { this.lostAt = this.aboard; this.phase = 'lost'; this.phaseT = 0; this.over = true; this.won = false; this.lonely = 0;  }
  // after losing: back in its old hollow, with whoever is left
  tuckIn() { this.asleep = true; this.course.stop(); this.drifters.reset && this.drifters.reset(); const f = this.flight; f.wind.set(0, 0, 0); f.sleepAt(0, this.#ground(0, 0), 0, 0); this.dragon.wakeAt(0); this.hill = f.base.clone(); for (const s of this.village.slide.items) if (!/gone|perch/.test(s.mode)) this.village.slide.place(s); this.fuss = null; this.fall = null; }
  loop() { // wander: when home comes round again, slip back above the cloud
    const f = this.flight; if (!this.wander || this.s < HOME.from - 120) return false; const p = route.pathAt(-LOOP_FROM, this.a), dz = -LOOP_FROM - f.base.z; f.base.x += p.x - route.pathX(this.s); f.base.y += p.y - route.pathY(this.s); f.base.z += dz; f.update(1e-6, this.steer); this.course.stop(); this.drifters.reset && this.drifters.reset(); this.course.rewind(LOOP_FROM); return true;
  }
}
