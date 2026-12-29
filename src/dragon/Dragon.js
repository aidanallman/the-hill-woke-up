// The dragon. A hill that flies.
//
//   const dragon = new Dragon({ quality: 'high' });  scene.add(dragon.object3d);  await dragon.ready;
//   dragon.back                      the village hangs here (origin at the centre of the back, see shared/back.js)
//   dragon.update(dt, flight, input) once a frame, after flight.update
//   dragon.wakeAt(seconds)           0..9: asleep to away.  dragon.settleAt(seconds) 0..10: landing to asleep.
//                                    Call before update. Pair them with flight.sleepAt / startWake / startSettle, whose
//                                    flight.scriptTime is the same clock. After 9 s call dragon.free() (or simply stop calling).
//   dragon.pose                      sleep 1..0, eye 0..1, wings 0..1, look {x: right, y: up}, jaw 0..1, pupil 0..1 (wide),
//                                    inner 0..1 (milky inner lid across), gaze {x, y} (eyeball only)
//
// FOR THE WORLD: numbers for the sleeping hill, all in dragon space (add flight.pos, unrotated when heading is 0)
//   the meadow meets it at y = -12.5 (SLEEP_HEIGHT): the belly is sunk 4 deeper, so a crater may be up to 5 deep.
//   the dragon brings its own skirt of turf (life.js, moundHeight) that rises from flat ground about 75 out to 9 high at the
//   flanks and falls away on waking, so the meadow only has to be flat (height 0) inside that and may put grass right up to it.
//   sleeping face: head from (40, -29) to (56, -12). The eye that opens is dragon.eyeWorld(out, -1), near (51, 3 above the
//   meadow, -27), and it looks out to (+0.67, 0, -0.74). A tiny sheep reads well about 5 to 8 units out along that line.
import * as THREE from 'three';
import { NECK, HEAD, TAIL, BONES, NECK0, HEAD_BONE, JAW_BONE, FRILL_R, FRILL_L, TAIL0, LEG0, EYE, EYE_R } from './rig.js';
import { Wings, restPose, SPREAD, FOLD } from './Wing.js';
import { clamp, ss, lerp, ease, drift, spring, stroke } from './flight.js';
import { SLEEP_HEIGHT, STAND_HEIGHT, WAKE, SETTLE, smooth, curve } from './performance.js';
import { hideMaterial, membraneMaterial, armMaterial } from './materials.js';
import { loadBody } from './load.js';
import { Life } from './life.js';
import { Eyes } from './Eye.js';

export { SLEEP_HEIGHT, STAND_HEIGHT };
const DEG = Math.PI / 180, NN = NECK.length, NT = TAIL.length;
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), qInv = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), v1 = new THREE.Vector3();
const neckDist = i => (i < NN ? -NECK[i][1] : -HEAD[1]) - 8;

// Asleep: cumulative directions of each joint relative to the body, [yaw right, pitch up, roll]
const SLEEP_NECK = [[0.5, -0.40, 0], [0.95, -0.43, 0], [1.32, -0.43, 0], [1.6, -0.47, 0], [1.84, -0.46, 0], [2.05, -0.37, 0], [2.2, -0.23, -0.22], [2.3, 0.0, -0.5]];
const SLEEP_TAIL = [[-0.5, 0.15, 0], [-0.95, 0.2, 0], [-1.3, 0.12, 0], [-1.52, 0.02, 0], [-1.7, 0.0, 0], [-1.9, 0, 0], [-2.1, 0, 0], [-2.35, -0.03, 0], [-2.6, -0.05, 0]];
// legs: [upper, middle, foot] swing about the side axis (+ is forward) and splay of the upper joint
const LEG = {
  fly: { F: [-0.75, 0.95, -1.45, 0.0], H: [-0.95, -0.35, -1.15, -0.12] },
  sleep: { F: [0.1, 0.35, 0.2, 0.25], H: [0.1, 0.2, 0.1, 0.3] },
  stand: { F: [0.15, -0.75, 0.55, -0.22], H: [0.1, -0.7, 0.6, -0.2] },
  crouch: { F: [-0.1, -0.1, 0.3, 0.05], H: [0.05, -0.05, 0.2, 0.05] },
  push: { F: [-0.7, -0.6, -0.4, -0.2], H: [-0.95, -0.85, -0.9, -0.1] },
  reach: { F: [0.7, -0.55, 0.35, -0.15], H: [0.65, -0.7, 0.45, -0.15] },
};
// wings folded down as the flanks of the hill
const FLANK = { e0: -21 * DEG, e1: 5 * DEG, e2: 14 * DEG, a0: 48 * DEG, a1: -44 * DEG, f: [52 * DEG, 66 * DEG, 81 * DEG, 97 * DEG], t0: 0, t2: 0 };

export class Dragon {
  constructor({ quality = 'high', seed = 7 } = {}) {
    this.quality = quality; this.seed = seed; this.time = 0;
    this.object3d = new THREE.Group(); this.object3d.name = 'dragon';
    this.back = new THREE.Object3D(); this.back.name = 'back'; this.object3d.add(this.back);
    this.pose = { sleep: 0, eye: 1, wings: 1, look: { x: 0, y: 0 }, jaw: 0, pupil: 0.45, inner: 0, gaze: { x: 0, y: 0 } };
    this.perf = null;         // what wakeAt / settleAt ask for this frame
    this._buildBones();
    this.uniforms = { uTurf: { value: 0 }, uAir: { value: 0 }, uPupil: { value: 0.35 } };
    this.hide = hideMaterial(this.uniforms, { quality }); this.wings = new Wings();
    this.skinMesh = new THREE.Mesh(this.wings.skin, membraneMaterial(this.uniforms)); this.boneMesh = new THREE.Mesh(this.wings.bone, armMaterial(this.uniforms));
    for (const m of [this.skinMesh, this.boneMesh]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.object3d.add(m); }
    this.wp = [restPose(), restPose()]; this.ws = [this._wingState(), this._wingState()];
    // springs: one set of three angles per joint
    const trio = () => [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }];
    this.neckS = Array.from({ length: NN + 1 }, trio); this.tailS = Array.from({ length: NT }, trio);
    this.lookS = [{ x: 0, v: 0 }, { x: 0, v: 0 }];
    this.trail = []; this.trailD = 0;           // the path really flown
    this._legNow = { F: LEG.fly.F.slice(), H: LEG.fly.H.slice() };
    this.ready = this._load();
  }
  _buildBones() {
    this.bones = BONES.map(b => { const o = new THREE.Bone(); o.name = b[0]; return o; });
    BONES.forEach((b, i) => { const p = b[1] < 0 ? [0, 0, 0, 0, 0] : BONES[b[1]]; this.bones[i].position.set(b[2] - p[2], b[3] - p[3], b[4] - p[4]); if (b[1] >= 0) this.bones[b[1]].add(this.bones[i]); });
    this.object3d.add(this.bones[0]); this.bones[0].updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.bones);
    this.rel = this.bones.map(() => new THREE.Quaternion());       // each bone's direction relative to the body
  }
  async _load() {
    const [body] = await Promise.all([loadBody(this.quality === 'low' ? 'low' : 'high'), this.skinMesh.material.userData.ready]); this._setBody(body);
    this.eyes = new Eyes(this.uniforms, hideMaterial(this.uniforms, { quality: this.quality, lids: true })); this.bones[HEAD_BONE].add(this.eyes.object3d); this.life = new Life(this); return this;
  }
  _setBody(geo) {
    if (this.body) { this.object3d.remove(this.body); this.body.geometry.dispose(); }
    this.body = new THREE.SkinnedMesh(geo, this.hide); this.body.frustumCulled = false; this.body.castShadow = this.body.receiveShadow = true; this.object3d.add(this.body); this.body.bind(this.skeleton, new THREE.Matrix4());
  }
  headWorld(out = new THREE.Vector3()) { return this.bones[HEAD_BONE].localToWorld(out.set(0, 0, -12)); }
  eyeWorld(out = new THREE.Vector3(), side = 1) { return this.bones[HEAD_BONE].localToWorld(out.set(EYE[0] * side, EYE[1] - HEAD[0], EYE[2] - HEAD[1])); }
  free() { this.perf = null; }

  // --- the two performances. Values here, movement in update().
  wakeAt(t) {
    const W = WAKE, k = smooth, p = this.perf = this.perf || {}; p.kind = 'wake'; p.t = t;
    // the seam splits, stops, and then the whole eye comes open; the slit is wide until it finds the sheep
    const crack = 0.17 * k(W.EYE, W.EYE + 0.35, t) + 0.05 * Math.sin(t * 9) * k(0.8, 0.9, t) * (1 - k(1.0, 1.1, t)), open = 0.60 * k(1.12, 1.62, t), blink = 1 - 0.96 * k(2.62, 2.7, t) * (1 - k(2.74, 2.92, t)), calm = -0.07 * k(3.0, 4.4, t);
    this.pose.eye = (crack + open - calm) * blink; this.pose.inner = 1 - k(1.24, 1.72, t); this.pose.pupil = lerp(0.8, 0.12, k(2.0, 2.28, t)) + 0.3 * k(2.8, 3.8, t);
    const find = k(1.98, 2.1, t) * (1 - k(2.7, 3.0, t)); this.pose.gaze.x = lerp(-0.16, -0.12, find) * (1 - k(2.7, 3.0, t)); this.pose.gaze.y = lerp(0.12, -0.13, find) * (1 - k(2.7, 3.0, t));
    p.sink = 1 - 0.55 * k(0.6, 1.7, t) - 0.45 * k(2.3, 3.4, t); p.crumbs = k(0.45, 0.5, t) * (1 - k(1.7, 1.8, t));
    this.pose.sleep = 1 - k(W.LIFT_HEAD, 4.8, t);
    p.neck = i => 1 - k(W.LIFT_HEAD + (NN - i) * 0.11, W.LIFT_HEAD + 1.75 + (NN - i) * 0.13, t);
    p.tail = i => 1 - k(2.5 + i * 0.1, 4.1 + i * 0.16, t);
    this.pose.wings = k(W.WINGS, 4.75, t); p.wingLag = 1;
    p.stand = k(W.STAND, 3.9, t) * (1 - k(5.35, 6.0, t)); p.crouch = k(W.CROUCH, 4.95, t) * (1 - k(5.0, 5.3, t)); p.push = k(5.0, 5.35, t) * (1 - k(6.2, 8.2, t)); p.fly = k(5.9, 8.2, t); p.reach = 0;
    p.ears = 1 - k(2.15, 2.75, t) - 0.12 * Math.sin((t - 2.75) * 14) * Math.exp(-Math.max(0, t - 2.75) * 5) * (t > 2.75 ? 1 : 0); p.raise = k(2.0, 3.1, t) * (1 - k(4.3, 5.0, t)); p.turf = 1 - k(2.9, 5.6, t); p.mound = 1 - k(1.85, 5.4, t); p.shake = k(3.75, 3.95, t) * (1 - k(4.35, 4.7, t));
    this.pose.look.x = 0.55 * k(2.3, 2.9, t) * (1 - k(3.2, 3.8, t)) - 0.25 * k(3.3, 3.8, t) * (1 - k(4.1, 4.6, t)); this.pose.look.y = 0.35 * k(4.5, 5.2, t) * (1 - k(6, 8, t));
    this.pose.jaw = 0.5 * k(2.9, 3.3, t) * (1 - k(3.6, 4.0, t)) + 0.35 * k(5.0, 5.3, t) * (1 - k(5.9, 6.5, t));
    p.ground = t < 5.6 ? 1 : 0;
    if (t >= W.END) { this.free(); this.pose.inner = 0; this.pose.sleep = 0; this.pose.wings = 1; this.pose.eye = 1; this.pose.pupil = 0.45; } return this;
  }
  settleAt(t) {
    const S = SETTLE, k = smooth, p = this.perf = this.perf || {}; p.kind = 'settle'; p.t = t;
    const droop = k(5.8, 7.4, t) * 0.45, close = k(S.EYE, S.EYE + 1.3, t), blink = 1 - 0.9 * k(7.45, 7.6, t) * (1 - k(7.75, 8.0, t));
    this.pose.eye = Math.max(0, 0.84 - droop - close * 0.39) * blink; this.pose.inner = k(S.EYE - 0.1, S.EYE + 0.7, t); this.pose.gaze.x = this.pose.gaze.y = 0; p.crumbs = 0; p.sink = k(S.EYE, 10, t); this.pose.pupil = 0.3 + 0.6 * k(5.5, 8.5, t);
    this.pose.sleep = k(5.0, S.CURLED, t);
    p.neck = i => k(5.2 + i * 0.12, 7.0 + i * 0.17, t); p.tail = i => k(5.0 + i * 0.12, 6.6 + i * 0.2, t);
    this.pose.wings = 1 - k(4.7, 6.9, t); p.wingLag = -1;
    p.fly = 1 - k(1.2, 2.8, t); p.reach = k(1.2, 2.8, t) * (1 - k(4.1, 4.7, t)); p.crouch = k(4.1, 4.75, t) * (1 - k(5.0, 5.5, t)) * 0.7; p.stand = k(4.0, 4.4, t) * (1 - k(5.4, 6.6, t)); p.push = 0;
    p.ears = k(6.6, 8.0, t); p.raise = k(3.6, 4.6, t) * (1 - k(5.4, 6.8, t)) * 0.6; p.turf = k(6.0, 9.2, t); p.mound = k(6.2, 9.6, t); p.shake = 0; p.ground = k(4.1, 4.5, t);
    this.pose.look.x = 0; this.pose.look.y = 0; this.pose.jaw = 0.3 * k(6.9, 7.4, t) * (1 - k(7.8, 8.3, t)); return this;
  }

  update(dt, flight, input = {}) {
    this.time += dt; const t = this.time, u = this.uniforms;
    const P = this.pose, perf = this.perf || (P.sleep > 0 ? this._still(P) : null);
    this.object3d.position.copy(flight.pos); this.object3d.quaternion.copy(flight.quat); qInv.copy(flight.quat).invert();
    const J = flight.jolt; if (J.lengthSq() > 1e-4) { v1.copy(J).applyQuaternion(qInv); this.object3d.position.add(J); qA.setFromEuler(eul.set(-v1.z * 0.006, 0, -v1.x * 0.014)); this.object3d.quaternion.multiply(qA); }
    u.uAir.value += (clamp(flight.speed / 45, 0, 1.8) - u.uAir.value) * ease(0.4, dt || 1e-3); u.uPupil.value = P.pupil; u.uTurf.value = perf ? perf.turf : 0;
    this._remember(dt, flight);
    this._neck(dt, flight, perf); this._tail(dt, flight, perf); this._legs(dt, flight, perf); this._breathe(t, flight, perf); this._face(dt, flight, perf);
    this._wingPose(dt, flight, perf); this.wings.update(this.wp[0], this.wp[1]);
    if (this.life) this.life.update(dt, flight, this);
    this.object3d.updateMatrixWorld(true); return this;
  }
  _still(P) { const s = P.sleep, o = this._st = this._st || {}; o.t = 0; o.kind = 'pose'; o.neck = o.tail = () => s; o.turf = o.mound = o.sink = o.ears = s; o.stand = o.crouch = o.push = o.reach = o.raise = o.shake = 0; o.fly = 1 - s; o.ground = s; return o; }

  // Keep where we have been: heading, slope, bank and beat, by distance flown.
  _remember(dt, f) {
    if (f.jumped || !this.trail.length) { this.trail.length = 0; for (let d = -140; d <= 0; d += 1) this.trail.push([this.trailD + d, f.heading, f.pitch, f.roll, 0]); }
    this.trailD += Math.max(f.speed, 24) * dt; const T = this.trail, last = T[T.length - 1];
    if (this.trailD - last[0] > 0.6) T.push([this.trailD, f.heading, f._gamma !== undefined && !f.script ? lerp(f.pitch, f._gamma, 0.6) : f.pitch, f.roll, f.heaveVel]);
    while (T.length > 2 && T[1][0] < this.trailD - 130) T.shift();
  }
  _past(dist, out) {
    const T = this.trail, d = this.trailD - dist; let lo = 0, hi = T.length - 1; if (d >= T[hi][0]) return T[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m][0] > d) hi = m; else lo = m; }
    const a = T[lo], b = T[hi], k = clamp((d - a[0]) / (b[0] - a[0] || 1), 0, 1); for (let i = 1; i < 5; i++) out[i] = lerp(a[i], b[i], k); return out;
  }
  // World-space aim of a joint, brought into the body's frame.
  _aim(out, f, yaw, pitch, roll) { return out.setFromEuler(eul.set(f.pitch + pitch, -(f.heading + yaw), -roll)).premultiply(qInv); }
  _chain(first, i, parentRel) { const b = this.bones[first + i]; b.quaternion.copy(parentRel).invert().multiply(this.rel[first + i]); }

  _neck(dt, f, perf) {
    const t = this.time, ix = f.intent ? f.intent.x : 0, iy = f.intent ? f.intent.y : 0, sp = Math.max(f.speed, 32), P = this.pose;
    // eyes and skull find the new direction first; idle glances when nobody steers
    const idle = 1 - Math.min(1, Math.abs(ix) * 3), glance = drift(t * 0.33, this.seed) ** 3 * 1.6 * idle;
    const lx = spring(this.lookS[0], clamp(ix * 0.42 + glance * 0.3 + P.look.x, -1.2, 1.2), 7.5, 0.8, dt), ly = spring(this.lookS[1], clamp((iy > 0 ? iy * 0.2 : iy * 0.16) + drift(t * 0.27, 4) * 0.05 + P.look.y, -0.8, 0.8), 6.5, 0.85, dt);
    const reach = f.tuck * 0.10, pull = f.flare;
    let parent = this.rel[0].identity();
    for (let i = 0; i <= NN; i++) {
      const k = i / NN, S = this.neckS[i], d = neckDist(i), fr = lerp(3.2, 6.2, k), bone = NECK0 + i;
      const arc = clamp(f.yawRate * d / sp * 1.05, -0.95, 0.95), sway = drift(t * 0.7 - k * 1.3, 2) * 0.05 * k;
      const yaw = spring(S[0], arc + lx * k * k * 0.65 + sway, fr, 0.72, dt);
      const rise = 0.30 * pull * Math.sin(k * Math.PI) - 0.12 * pull * k;       // the neck arches back when it brakes
      const pit = spring(S[1], clamp(f.pitchRate * d / sp * 0.6, -0.5, 0.6) + ly * k * k + rise + reach * Math.sin(k * 3) * 0.6 - f.pitch * (f.pitch > 0 ? 0.3 : 0.16) * k + drift(t * 0.6 - k, 8) * 0.025, fr, 0.78, dt);
      const rol = spring(S[2], f.roll * lerp(0.95, 0.42, k * k) + lx * 0.16 * k * k, fr * 1.1, 0.8, dt);
      // the body rides the beat; the neck gives so that the skull stays almost still
      const give = -f.heave / 40 * 0.92 * (k < 0.85 ? 0.7 + 0.75 * Math.sin(Math.min(1, k * 1.15) * Math.PI) : (1 - k) * 3.2) , thrust = -f.heaveVel * 0.004 * Math.sin(k * Math.PI);
      const q = this._aim(this.rel[bone], f, yaw, pit + give + thrust, rol);
      if (perf) {
        const s = perf.neck(i), n = SLEEP_NECK[i];
        if (s > 0) { qB.setFromEuler(eul.set(n[1] + Math.sin(t * 1.25 - 1) * 0.008, -n[0], -n[2])); q.slerp(qB, s); }
        const sh = perf.shake * Math.sin(perf.t * 23 - k * 1.6) * 0.16 * k, up = perf.raise * (0.62 * Math.sin(k * Math.PI * 0.8) - 0.25 * k * k); if (up || sh) q.multiply(qB.setFromEuler(eul.set(up * (1 - s), sh * 0.6, sh)));
      }
      this._chain(NECK0, i, parent); parent = q;
    }
  }
  _tail(dt, f, perf) {
    const t = this.time, past = this._pt = this._pt || [0, 0, 0, 0, 0]; let parent = this.rel[0].identity();
    for (let i = 0; i < NT; i++) {
      const k = i / (NT - 1), S = this.tailS[i], h = this._past(TAIL[i][1] + 2, past), fr = lerp(4.6, 3.0, k), bone = TAIL0 + i;
      const swish = (Math.sin(t * 0.83 - i * 0.52) * 0.045 + drift(t * 0.9 - k * 2.2, 13) * 0.06) * (0.25 + k * 1.3) * (1 - 0.5 * f.tuck);
      const yaw = spring(S[0], clamp((h[1] - f.heading) * 1.1, -1.25, 1.25) + swish, fr, 0.5, dt);
      const pit = spring(S[1], clamp((h[2] - f.pitch) * 0.95, -0.8, 0.8) + h[4] * 0.028 * (0.4 + k) + Math.sin(t * 0.61 - i * 0.45) * 0.03 * (0.3 + k) + f.flare * 0.16 * (1 - k * 1.7) - 0.05 * k, fr, 0.5, dt);
      const rol = spring(S[2], h[3] + swish * 0.8, fr, 0.55, dt);
      const q = this._aim(this.rel[bone], f, yaw, pit, rol);
      if (perf) { const s = perf.tail(i), n = SLEEP_TAIL[i]; if (s > 0) { qB.setFromEuler(eul.set(n[1], -n[0], n[2])); q.slerp(qB, s); } if (perf.raise) q.multiply(qB.setFromEuler(eul.set(0, Math.sin(t * 2.2 - i * 0.5) * 0.05 * perf.raise * k, 0))); }
      this._chain(TAIL0, i, parent); parent = q;
    }
  }
  _legs(dt, f, perf) {
    const now = this._legNow, t = this.time; let n = LEG0;
    for (const key of ['F', 'H']) {
      const w = this._lw = this._lw || {}; w.fly = 1; w.sleep = w.stand = w.crouch = w.push = w.reach = 0;
      if (perf) { w.fly = perf.fly; w.stand = perf.stand * (1 - perf.crouch); w.crouch = perf.crouch; w.push = perf.push; w.reach = perf.reach; w.sleep = Math.max(0, 1 - w.fly - w.stand - w.crouch - w.push - w.reach); }
      else { w.reach = f.flare * (key === 'H' ? 0.75 : 0.45) + Math.min(0.16, Math.abs(f.roll) * 0.2); w.fly = 1 - w.reach; }
      let sum = 0; for (const p in w) sum += w[p]; for (let j = 0; j < 4; j++) { let g = 0; for (const p in w) if (w[p]) g += LEG[p][key][j] * w[p]; now[key][j] += (g / sum - now[key][j]) * ease(0.09 + j * 0.03, dt || 1e-3); }
      for (const side of [1, -1]) for (let j = 0; j < 3; j++) { const b = this.bones[n++], dangle = (perf && !perf.fly ? 0 : 1) * (drift(t * 0.8 + side * 3 + (key === 'H' ? 7 : 0), 5 + j) * 0.05 - f.heaveVel * 0.012 * (j + 1)); b.quaternion.setFromEuler(eul.set(now[key][j] + dangle, 0, j === 0 ? now[key][3] * side : 0)); }
    }
  }
  _breathe(t, f, perf) {
    const asleep = this.pose.sleep, b = this.bones[1], a = Math.sin(t * lerp(1.9, 1.25, asleep)); const s = 1 + a * lerp(0.012, 0.03, asleep) + f.flap.amp * Math.sin(stroke(f.flap.phase) * Math.PI * 2) * 0.02; b.scale.set(s, s, 1); this.breath = a;
  }
  _face(dt, f, perf) {
    const P = this.pose, t = this.time; this._jaw = (this._jaw || 0) + (P.jaw * 0.42 + f.flare * 0.16 + Math.max(0, f.flap.amp * Math.sin(stroke(f.flap.phase) * Math.PI * 2)) * 0.05 + 0.015 * (1 + Math.sin(t * 1.9)) - (this._jaw || 0)) * ease(0.12, dt || 1e-3);
    this.bones[JAW_BONE].rotation.x = 0.055 - this._jaw;
    const air = f.speed / 45, ear = (s) => drift(t * 1.7 + s, 31 + s) * 0.14 + Math.sin(t * 9 + s * 2) * 0.02 * air;
    // asleep the ears lie folded back along the neck, out of sight; they flick up as the head lifts
    const fold = perf ? perf.ears : 0, up = 1 - fold;
    this.bones[FRILL_R].rotation.set(0, (0.12 * air + ear(1)) * up - fold * 0.95, (-0.1 - f.flare * 0.3 + ear(3) * 0.5) * up - fold * 0.5); this.bones[FRILL_L].rotation.set(0, (-0.12 * air - ear(2)) * up + fold * 0.95, (0.1 + f.flare * 0.3 - ear(4) * 0.5) * up + fold * 0.5);
    if (this.eyes) this.eyes.update(dt, this, f);
  }

  _wingState() { return { e0: 0, bend: [0, 0, 0, 0].map(() => ({ x: 0, v: 0 })), billow: { x: 0.4, v: 0 }, hand: 0 }; }
  // Shoulder leads, elbow and wrist follow, fingertips last.
  _wingPose(dt, f, perf) {
    const t = this.time, fl = f.flap, A = fl.amp, TAU = Math.PI * 2, c = lag => Math.cos(stroke(fl.phase - lag) * TAU), sn = lag => Math.sin(stroke(fl.phase - lag) * TAU);
    const ph = fl.phase - 0.06, up = Math.max(0, Math.sin((stroke(ph) - 0.5) * TAU)) ** 1.2 * A, down = Math.max(0, sn(0.02)) * A;   // up: recovering, down: pushing
    const want = f.intent ? f.intent.x * 50 * DEG : f.roll, lead = clamp((want - f.roll) / (50 * DEG), -1, 1), bank = clamp(f.roll / (50 * DEG), -1.2, 1.2);
    const D = f.tuck, B = f.flare, air = this.uniforms.uAir.value;
    for (let s = 0; s < 2; s++) {
      const side = s ? -1 : 1, p = this.wp[s], st = this.ws[s], inner = Math.max(0, lead * side), outer = Math.max(0, -lead * side), inB = Math.max(0, bank * side), outB = Math.max(0, -bank * side), n = k => drift(t * 0.9 + s * 1.7, 40 + k + s * 9);
      const g = 1 - A * 0.8, fold = clamp(0.03 + up * 0.36 + D * 0.62 + inner * 0.24 + inB * 0.07 - B * 0.03 + n(1) * 0.018, 0, 1), foldW = clamp(fold + up * 0.10 + D * 0.05 + sn(0.62) * 0, 0, 1);
      const ride = Math.sin(t * 0.92 + s * 0.35) * 2.4 + drift(t * 1.3 + s * 5, 77) * 2.2, rideLate = Math.sin(t * 0.92 + s * 0.35 - 0.7) * 3.2 + drift(t * 1.3 + s * 5 - 0.6, 77) * 2.6;   // the glide breathes
      let e0 = (10.5 * g + ride * g + 5 * A + 35 * A * c(0) + D * 9 + B * 13 - inner * 13 + outer * 8 - inB * 4 + outB * 3 + n(2) * 1.6) * DEG;
      let e1 = (-5 * g + 9 * A * c(0.075) - 3 * A - D * 16 + B * 2 - inner * 5 + n(3) * 1.1) * DEG;
      let e2 = (-5 * g + rideLate * g + 23 * A * c(0.165) - 4 * A - up * 13 - D * 10 + B * 5 + outB * 2 + n(4) * 1.6) * DEG;
      p.t0 = (2.5 - 4.5 * down + 9 * up + B * 15 - D * 6 - inner * 5 + outer * 4) * DEG; p.t2 = (-5 * down + 8 * up + B * 8 + outer * 4 + n(5) * 1.2) * DEG;
      const sweep = (-9 * down + 6 * up + D * 10 - B * 7 + inner * 4) * DEG;
      p.a0 = lerp(SPREAD.a0, FOLD.a0, fold) + sweep; p.a1 = lerp(SPREAD.a1, FOLD.a1, fold) + sweep;
      for (let j = 0; j < 4; j++) p.f[j] = lerp(SPREAD.f[j], FOLD.f[j], clamp(foldW - up * 0.03 * (3 - j), 0, 1)) + sweep * 0.7 + (down * -2 + B * -3) * (1.5 - j) * -DEG * 0.7;
      // air on the skin and fingers
      const push = clamp(f.load * 0.42 + down * 0.85 - up * 0.75 - D * 0.25 + outB * 0.12, -0.25, 1.75);
      for (let j = 0; j < 4; j++) p.bend[j] = spring(st.bend[j], push * (0.52 - j * 0.09) - up * 0.14 + n(6 + j) * 0.03 - D * 0.05, 7.5 - j * 0.4, 0.55, dt);
      p.billow = spring(st.billow, clamp(push * 1.05, -0.35, 1.7), 8.5, 0.55, dt); p.flutter = (0.12 + up * 0.75 + D * 0.3 + (1 - clamp(p.billow, 0, 1)) * 0.25) * Math.min(1.2, air); p.time = t + s * 3.7; p.lift = c(-0.02) * A * 0.7;
      p.ground = -1e3; p.groundMix = 0;
      if (perf) {
        const w = this.pose.wings, lag = perf.wingLag || 0; const at = (a, b) => 1 - ss(a, b, w), k0 = lag ? at(0, 0.55) : 1 - w, k1 = lag ? at(0.12, 0.75) : 1 - w, k2 = lag ? at(0.25, 0.9) : 1 - w, k3 = lag ? at(0.38, 1) : 1 - w;
        const mid = Math.sin(Math.PI * clamp(w, 0, 1)) , F = FLANK;         // half way through, the arm is lifted clear before the hand opens
        e0 = lerp(e0, F.e0 + mid * 0.5, k0); e1 = lerp(e1, F.e1, k1); e2 = lerp(e2, F.e2 - mid * 0.25, k2); p.a0 = lerp(p.a0, F.a0, k0); p.a1 = lerp(p.a1, F.a1, k1); for (let j = 0; j < 4; j++) { p.f[j] = lerp(p.f[j], F.f[j], k3); p.bend[j] = lerp(p.bend[j], -0.1, k3); }
        p.t0 = lerp(p.t0, 0, k0); p.t2 = lerp(p.t2, 0, k2); p.billow = lerp(p.billow, 1.5, k2); p.flutter *= 1 - k2; p.ground = -flightGround(f); p.groundMix = perf.ground; p.sink = perf.turf * 2.2;
      }
      p.e0 = e0; p.e1 = e1; p.e2 = e2;
    }
  }
}
const flightGround = f => f.script ? f.base.y - f.script.oy - 0.0 : SLEEP_HEIGHT;
