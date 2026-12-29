// The one sheep who was grazing next to the wrong bit of hill. It is here for the first few seconds, then it runs for the village.
import * as THREE from 'three';
import { FigureMesh } from '../village/figures.js';
import { Actor, Poser } from '../village/poses.js';
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Opening {
  constructor(village, world) {
    this.world = world; this.object3d = new THREE.Group(); const set = village.set, rig = set.rigs.find(r => r.kind === 'sheep'); this.mesh = new FigureMesh(set, village.figGeo, village.mesh.material); this.poser = new Poser(set); this.a = new Actor(rig, {}); this.rig = rig; this.object3d.add(this.mesh); this.env = { down: { x: 0, y: -1, z: 0 }, dance: false, beat: 0, face: 0, asleep: false, t: 0, dt: 0 }; this.object3d.visible = false;
  }
  // eye and out: where the great eye is and which way it looks
  place(eye, out, portrait) { this.eye = eye.clone(); const n = this.n = out.clone().setY(0).normalize(), side = portrait ? 1.75 : 3.0; this.k = portrait ? 0.62 : 1; /* on a tall screen the sheep is small and whole, and the eye is everything */ this.x0 = eye.x + n.x * 4.0 - n.z * side * -1; this.z0 = eye.z + n.z * 4.0 + n.x * side * -1; this.reset(); this.object3d.visible = true; }
  reset() { this.t = 0; const a = this.a, s = a.s = { id: this.rig.id, kind: 'sheep', x: this.x0, z: this.z0, y: 0, vx: 0, vz: 0, yaw: 0, sq: 0, sqv: 0, dx: 0, dz: 1, joy: 0, t: 0, roll: 0, mode: 'calm' }; a.reset(); s.yaw = Math.atan2(-(this.n.x * 0.5 - this.n.z), -(this.n.z * 0.5 + this.n.x)); this.yaw0 = s.yaw; this.vy = 0; this.object3d.visible = true; }
  // t: seconds since the poke, below 0 while everybody sleeps
  update(dt, t) {
    if (!this.object3d.visible || !this.a.s.mode) return; if (t > 5.2) { this.object3d.visible = false; return; } const { a, env, n } = this, s = a.s; env.dt = dt; env.t += dt; s.t += dt;
    const toEye = Math.atan2(-(this.eye.x - s.x), -(this.eye.z - s.z)), turn = (to, k) => { let d = to - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); s.yaw += d * Math.min(1, k * dt); };
    if (t < 1.15) s.mode = 'calm'; else if (t < 1.7) { a.look.on = 1; a.look.x = this.eye.x; a.look.z = this.eye.z; a.look.y = 0.35; }
    else if (t < 2.75) { a.look.on = 1; a.look.y = 0.35; if (s.mode === 'calm') { this.vy = 4.2; s.sqv = -4; } s.mode = 'worried'; turn(toEye, 9); }
    else { s.mode = 'skid'; const away = Math.atan2(-(n.x * 0.35 - n.z), -(n.z * 0.35 + n.x)); turn(away, 10); const v = 9 * ss(3.0, 3.7, t); s.vx = -Math.sin(s.yaw) * v; s.vz = -Math.cos(s.yaw) * v; s.x += s.vx * dt; s.z += s.vz * dt; }
    this.vy -= 15 * dt; s.y = Math.max(0, s.y + this.vy * dt); if (!s.y) this.vy = 0; s.sqv += (-s.sq * 260 - s.sqv * 13) * dt; s.sq += s.sqv * dt;
    this.mesh.show(this.rig.id, true); this.poser.act(a, env); a.r.k = this.k || 1; this.poser.basis(a, s.x, this.world.groundAt(s.x, s.z) + s.y + a.r.oy, s.z, 0, 1, 0, s.yaw + a.r.ry).write(a, this.mesh); this.mesh.flush();
  }
}
