// How the dragon flies. Pure motion: no meshes in here, and it never reads the clock.
//
//   const flight = new Flight({ y: 120 });
//   flight.update(dt, { x, y, hold });       x: -1 left .. 1 right,  y: -1 dive .. 1 climb,  hold: beat harder
//
// Everyone reads:
//   pos, quat   the back of the dragon, wing-beat heave included (put the village here)
//   base        the same place without the heave (hang the camera on this)
//   vel, speed, heading (0 looks down -Z, grows to the right), pitch (+ nose up), roll (+ right wing down)
//   rollRate, yawRate, pitchRate, heave, heaveVel, jolt (Vector3, decays), load (about 1 in level flight)
//   intent {x,y}  the steering as the head has understood it, about 80 ms behind the finger
//   flap {phase 0..1, amp 0..1, rate}, tuck 0..1 (dive), flare 0..1 (braking wings)
// Shake it with flight.addJolt(x, y, z) in world space.
import * as THREE from 'three';
import { wakeRoot, settleRoot, WAKE } from './performance.js';

const DEG = Math.PI / 180;
export const TUNE = {
  CRUISE: 45, MAX_SPEED: 82, MIN_SPEED: 31,
  MAX_BANK: 50 * DEG,       // full stick
  TURN_RATE: 0.50,          // radians per second at full bank
  TURN_SNAP: 0.38,          // share of the turn that starts at once, before the body has banked
  INTENT_TIME: 0.075,       // seconds for the head to understand the finger
  ROLL_FREQ: 2.7, ROLL_DAMP: 0.74,   // spring for the bank, a touch under critical so it overshoots softly
  PITCH_UP: 31 * DEG, PITCH_DOWN: 47 * DEG,
  PITCH_FREQ: 2.3, PITCH_DAMP: 0.85,
  PATH_LAG: 0.34,           // seconds the flown path trails behind the nose
  DIVE_GAIN: 47, CLIMB_COST: 24, SPEED_TIME_UP: 1.25, SPEED_TIME_DOWN: 2.0,
  FLAP_CRUISE: 0.37, FLAP_CLIMB: 0.47,   // beats per second
  GLIDE_MIN: 4.5, GLIDE_MAX: 9.5,        // seconds between bursts in level flight
  HEAVE: 1.55, HEAVE_CLIMB: 2.3,         // metres the body rides up on a downstroke
  JOLT_TIME: 0.32,
};
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (tau, dt) => 1 - Math.exp(-dt / tau);
// slow wandering value in about -1..1, never repeating in a run
export const drift = (t, k) => (Math.sin(t * 0.71 + k * 12.9) + Math.sin(t * 1.13 + k * 7.3) * 0.7 + Math.sin(t * 0.37 + k * 3.1) * 0.9) / 2.6;
// second-order spring, exact enough at 60 Hz and stable at long steps
export function spring(s, target, freq, damp, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += ((target - s.x) * freq * freq - 2 * damp * freq * s.v) * h; s.x += s.v * h; }
  return s.x;
}
// Wing stroke: phase 0 is the top, the downstroke takes the first 54 percent. Returns a warped 0..1 where 0.5 is the bottom.
const DOWN = 0.54;
export const stroke = p => { p -= Math.floor(p); return p < DOWN ? 0.5 * p / DOWN : 0.5 + 0.5 * (p - DOWN) / (1 - DOWN); };

export class Flight {
  constructor({ x = 0, y = 120, z = 0, heading = 0, seed = 3 } = {}) {
    this.pos = new THREE.Vector3(x, y, z); this.base = this.pos.clone(); this.quat = new THREE.Quaternion(); this.vel = new THREE.Vector3();
    this.heading = heading; this.pitch = 0; this.roll = 0; this.speed = TUNE.CRUISE;
    this.rollRate = 0; this.yawRate = 0; this.pitchRate = 0; this.heave = 0; this.heaveVel = 0; this.load = 1;
    this.jolt = new THREE.Vector3(); this.intent = { x: 0, y: 0 };
    this.flap = { phase: 0.77, amp: 0, rate: TUNE.FLAP_CRUISE, beats: 0 }; this.tuck = 0; this.flare = 0;
    this.time = 0; this.seed = seed; this.wind = new THREE.Vector3();   // the pilot may push the dragon about with wind (units per second)
    this._roll = { x: 0, v: 0 }; this._pitch = { x: 0, v: 0 }; this._gamma = 0; this._ampTarget = 0; this._glide = 2.2; this._left = 0; this._jv = new THREE.Vector3();
    this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this.script = null; this._write(0);
  }
  addJolt(x, y, z) { this.jolt.x += x; this.jolt.y += y; this.jolt.z += z; }
  // Put the dragon somewhere at once, for restarts.
  place(x, y, z, heading = 0) { this.base.set(x, y, z); this.heading = heading; this._roll.x = this._roll.v = this._pitch.x = this._pitch.v = this._gamma = this.yawRate = 0; this.speed = TUNE.CRUISE; this.intent.x = this.intent.y = 0; this.jolt.set(0, 0, 0); this.script = null; this._write(0); this.jumped = true; }
  // Asleep on the ground at (x, groundY, z), then wake with startWake(); steering fades in from about 5 s and it flies free at 9 s.
  sleepAt(x, groundY, z, heading = 0) { this.place(x, groundY, z, heading); this.script = { kind: 'sleep', t: 0, ox: x, oy: groundY, oz: z, h: heading }; this.speed = 0; this.vel.set(0, 0, 0); this._scripted(0, 0, 0); }
  startWake() { const s = this.script; if (s) { s.kind = 'wake'; s.t = 0; } }
  // Glide down onto a hill-shaped gap: from wherever it is now to the spot, over the settle time.
  startSettle(x, groundY, z, heading = 0) { this.script = { kind: 'settle', t: 0, ox: x, oy: groundY, oz: z, h: heading, from: this.base.clone(), v: this.vel.clone(), h0: this.heading, r0: this._roll.x, p0: this._pitch.x }; }
  get scriptTime() { return this.script ? this.script.t : -1; }

  update(dt, input = {}) {
    if (dt <= 0) return this;
    const T = TUNE; this.time += dt; this.jumped = false;
    const k = ease(T.INTENT_TIME, dt);
    this.intent.x += (clamp(input.x || 0, -1, 1) - this.intent.x) * k; this.intent.y += (clamp(input.y || 0, -1, 1) - this.intent.y) * k;
    this.jolt.multiplyScalar(Math.exp(-dt / T.JOLT_TIME));
    if (this.script) { this._scripted(dt, this.intent.x, this.intent.y); if (this.script) return this; }
    const ix = this.intent.x, iy = this.intent.y, t = this.time;
    // bank: slow wandering keeps it alive when nobody steers
    const wander = (1 - Math.min(1, Math.abs(ix) * 2.5)) * drift(t * 0.55, this.seed) * 2.4 * DEG;
    const was = this._roll.x; this.roll = spring(this._roll, ix * T.MAX_BANK + wander, T.ROLL_FREQ, T.ROLL_DAMP, dt); this.rollRate = (this.roll - was) / dt;
    // turn: part follows the head at once, the rest arrives with the bank
    const bankTurn = Math.sin(this.roll) / Math.sin(T.MAX_BANK);
    this.yawRate = T.TURN_RATE * (T.TURN_SNAP * ix + (1 - T.TURN_SNAP) * bankTurn) * Math.sqrt(T.CRUISE / Math.max(this.speed, 30));
    this.heading += this.yawRate * dt;
    // nose
    const wantPitch = (iy > 0 ? iy * T.PITCH_UP : iy * T.PITCH_DOWN) + drift(t * 0.4, this.seed + 5) * 0.8 * DEG;
    const pw = this._pitch.x; this.pitch = spring(this._pitch, wantPitch, T.PITCH_FREQ, T.PITCH_DAMP, dt); this.pitchRate = (this.pitch - pw) / dt;
    const sink = (1 - Math.cos(this.roll)) * 0.16;
    this._gamma += (this.pitch - sink - this._gamma) * ease(T.PATH_LAG, dt);
    // speed: paid for by height
    const s = Math.sin(this._gamma), wantSpeed = clamp(T.CRUISE - (s < 0 ? s * T.DIVE_GAIN : s * T.CLIMB_COST) + (input.hold ? 7 : 0), T.MIN_SPEED, T.MAX_SPEED);
    this.speed += (wantSpeed - this.speed) * ease(wantSpeed > this.speed ? T.SPEED_TIME_UP : T.SPEED_TIME_DOWN, dt);
    // shapes the wings read
    const wantTuck = ss(-13 * DEG, -40 * DEG, this.pitch) * ss(0.4, -0.02, this.pitchRate) * (1 - this.flare);
    this.tuck += (wantTuck - this.tuck) * ease(0.32, dt);
    const wantFlare = ss(0.16, 0.62, this.pitchRate) * ss(47, 64, this.speed);
    this.flare += (wantFlare - this.flare) * ease(wantFlare > this.flare ? 0.2 : 0.85, dt);
    const wantLoad = clamp(1 + (1 / Math.cos(this.roll) - 1) * 1.5 + this.pitchRate * this.speed / 45 * 1.5 + this.flare * 0.5 - this.tuck * 0.55, 0.15, 2.8);
    this.load += (wantLoad - this.load) * ease(0.16, dt);
    this._beat(dt, input);
    const cp = Math.cos(this._gamma);
    this.vel.set(Math.sin(this.heading) * cp, Math.sin(this._gamma), -Math.cos(this.heading) * cp).multiplyScalar(this.speed);
    this.base.addScaledVector(this.vel, dt).addScaledVector(this.wind, dt);
    this._write(dt); return this;
  }
  // The flap brain: long glides, bursts of two or three, steady work when climbing, silence in a dive.
  _beat(dt, input) {
    const T = TUNE, f = this.flap;
    const climb = clamp(ss(0.07, 0.42, this.pitch) + ss(40, 33, this.speed) * 0.5 + (input.hold ? 0.8 : 0), 0, 1), diving = this.pitch < -0.16 || this.flare > 0.35 || this.tuck > 0.15;
    const inBeat = f.amp > 0.02 || this._ampTarget > 0;
    if (!inBeat) {
      this._glide -= dt * (1 + climb * 14);
      if (this._glide <= 0 && !diving) { f.phase = 0.77; this._ampTarget = 1; this._left = climb > 0.2 ? 3 : 2 + (Math.sin(this.time * 13.7) > 0.1 ? 1 : 0); f.power = 0.72; }
    } else {
      f.rate += (lerp(T.FLAP_CRUISE, T.FLAP_CLIMB, climb) * (1 + drift(this.time * 0.9, 9) * 0.07) * (diving ? 0.8 : 1) - f.rate) * ease(0.4, dt);
      const before = f.phase; f.phase += f.rate * dt;
      if (before < 1 && f.phase >= 1) { f.beats++; this._left--; f.power = lerp(0.78 + 0.16 * Math.sin(f.beats * 2.4), 1.05, climb); }   // no two beats alike
      f.phase -= Math.floor(f.phase);
      if (climb > 0.2 && !diving) this._left = Math.max(this._left, 1);
      if (this._ampTarget > 0 && ((this._left <= 0 && f.phase > 0.5 && f.phase < 0.7) || diving)) { this._ampTarget = 0; this._glide = lerp(T.GLIDE_MIN, T.GLIDE_MAX, 0.5 + 0.5 * Math.sin(this.time * 7.7)); }
    }
    const rate = this._ampTarget > 0 ? 0.42 : 0.55; f._a = f._a || { x: 0, v: 0 };
    spring(f._a, this._ampTarget * (f._p = (f._p || 0.8) + ((f.power || 0.8) - (f._p || 0.8)) * ease(0.35, dt)), 1.9 / rate, 1, dt); f.amp = f._a.x < 0.004 && !this._ampTarget ? 0 : Math.max(0, f._a.x);
    const H = lerp(T.HEAVE, T.HEAVE_CLIMB, climb), w = stroke(f.phase - 0.035);
    this._setHeave(-Math.cos(w * Math.PI * 2) * H * f.amp + drift(this.time * 0.8, 21) * 0.35 * (1 - f.amp), dt);
  }
  _setHeave(h, dt) { if (dt > 0) this.heaveVel = clamp((h - this.heave) / dt, -20, 20); this.heave = h; }
  _write() {
    const f = this.flap, nod = f.amp * Math.sin(stroke(f.phase) * Math.PI * 2) * 0.022;
    this._e.set(this.pitch + nod, -this.heading, -this.roll); this.quat.setFromEuler(this._e);
    this.pos.copy(this.base); this.pos.y += this.heave;
  }
  _scripted(dt, ix, iy) {
    const s = this.script; if (s.kind !== 'sleep') s.t += dt;
    const r = s.kind === 'settle' ? settleRoot(s.t, s, this) : wakeRoot(s.kind === 'sleep' ? 0 : s.t);
    const f = this.flap, px = this.base.x, py = this.base.y, pz = this.base.z;
    if (s.kind === 'settle') {
      this.base.set(r.x, r.y, r.z); this.heading = r.heading; this.pitch = this._pitch.x = r.pitch; this.roll = this._roll.x = r.roll; this._setHeave(this.heave * Math.exp(-dt * 2), dt);
    } else {
      // steering seeps in: the finger already turns the climb
      const st = ss(WAKE.STEER_FROM, WAKE.STEER_FULL, s.t);
      const was = this._roll.x; this.roll = spring(this._roll, ix * TUNE.MAX_BANK * 0.8 * st + r.roll, TUNE.ROLL_FREQ, 0.8, dt || 1e-4); this.rollRate = dt ? (this.roll - was) / dt : 0;
      this.yawRate = TUNE.TURN_RATE * st * (0.4 * ix + 0.6 * Math.sin(this.roll) / Math.sin(TUNE.MAX_BANK)); this.heading += this.yawRate * dt;
      this.pitch = this._pitch.x = r.pitch + iy * 0.12 * st;
      const fx = Math.sin(this.heading), fz = -Math.cos(this.heading); s.ox += fx * r.fwd * dt; s.oz += fz * r.fwd * dt;
      this.base.set(s.ox, s.oy + r.y, s.oz); this._setHeave(0, dt);
    }
    if (dt > 0) { this.vel.set(this.base.x - px, this.base.y - py, this.base.z - pz).divideScalar(dt); this.speed = this.vel.length(); }
    f.phase = r.phase; f.amp = r.amp; f._a = { x: r.amp, v: 0 }; f.power = f._p = Math.max(0.8, r.amp); f.rate = r.rate || TUNE.FLAP_CLIMB; this.tuck *= Math.exp(-dt * 3); this.flare += ((r.flare || 0) - this.flare) * ease(0.25, dt || 1e-4); this.load += ((r.load ?? 1) - this.load) * ease(0.12, dt || 1e-4);
    this._write(dt);
    if (s.kind === 'wake' && s.t >= WAKE.END) { this.script = null; this._gamma = Math.asin(clamp(this.vel.y / Math.max(this.speed, 1), -0.9, 0.9)); this._pitch.v = 0; this._ampTarget = 1; this._left = 2; }
  }
}
