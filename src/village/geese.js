// A V of very cross geese. World space, one draw call, wings beat in the shader.
import * as THREE from 'three';
import { Clay, clamp } from './clay.js';
import { patched } from './materials.js';
import { applyLook } from '../shared/look.js';
import { rng } from '../shared/rng.js';

const SIZE = 3.7, GAP = 8.2;   // ten metres from tip to tip: this is a goose that means it
function goose(detail) {
  const c = new Clay({ detail, seed: 12 }), W = '#a98a72', G = '#6f554a', O = '#ff8a1f', K = '#241a18', N = '#2c2120';
  c.surf(9, 7, (u, v, o) => { const a = u * Math.PI * 2, t = v * Math.PI, z = -Math.cos(t), s = Math.sin(t); o[0] = Math.cos(a) * s * 0.3; o[1] = Math.sin(a) * s * 0.27 + (z > 0.4 ? (z - 0.4) * 0.22 : 0); o[2] = z * 0.72; }, { f: (x, y, z) => z > 0.45 ? '#fff6e6' : y > 0.05 ? G : W, k: 0.05 }, { wrapU: true, flip: true });
  c.tube([[0, 0.06, -0.5], [0, 0.16, -0.85], [0, 0.3, -1.12]], [0.17, 0.1], N, { seg: 7 });
  c.at([0, 0.36, -1.2], () => c.ball(0.15, 0.14, 0.19, N, { seg: 8, rings: 6 })); c.at([0, 0.33, -1.42], () => c.ball(0.08, 0.06, 0.15, O, { seg: 7, rings: 4 }));
  for (const s of [-1, 1]) { c.at([s * 0.12, 0.42, -1.26], () => c.ball(0.06, 0.065, 0.045, '#ffffff', { seg: 6, rings: 4 })); c.at([s * 0.05, 0.3, -1.16], () => c.ball(0.1, 0.07, 0.1, '#f4e6d2', { seg: 6, rings: 4 })); c.at([s * 0.1, 0.5, -1.27, 0.25, 0, s * 0.55], () => c.box(0.13, 0.035, 0.05, K, {})); c.at([s * 0.1, -0.24, 0.42, 0.3], () => c.box(0.1, 0.03, 0.3, O, {}));
    c.surf(5, 3, (u, v, o) => { const x = 0.2 + u * 1.25, w = 0.42 * (1 - u * u * 0.72); o[0] = s * x; o[1] = 0.1 + 0.05 * Math.sin(v * 3.1); o[2] = (v - 0.45) * w * 2 + u * u * 0.34; }, { f: x => Math.abs(x) > 1.02 ? K : Math.abs(x) > 0.75 ? G : W, k: 0.04 }, { flip: s > 0 });
    c.surf(5, 3, (u, v, o) => { const x = 0.2 + u * 1.25, w = 0.42 * (1 - u * u * 0.72); o[0] = s * x; o[1] = 0.06 + 0.05 * Math.sin(v * 3.1); o[2] = (v - 0.45) * w * 2 + u * u * 0.34; }, { f: x => Math.abs(x) > 1.02 ? K : '#b99a7e', k: 0.04 }, { flip: s < 0 }); }
  return c.geometry();
}
export class Geese {
  constructor(max = 28, quality = 'high') {
    const src = goose(quality === 'low' ? 0.45 : 0.7), g = new THREE.InstancedBufferGeometry(); g.setIndex(src.index); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); this.max = max; this.P = new Float32Array(max * 4); this.Q = new Float32Array(max * 4);
    g.setAttribute('gP', new THREE.InstancedBufferAttribute(this.P, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('gQ', new THREE.InstancedBufferAttribute(this.Q, 4).setUsage(THREE.DynamicDrawUsage)); // place and size, then turn, tip, roll, wing
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); applyLook(m, { rim: 1.9 }); const rot = `vec3 gTurn(vec3 p) { float c = cos(gQ.z), s = sin(gQ.z); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); c = cos(gQ.y); s = sin(gQ.y); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); c = cos(gQ.x); s = sin(gQ.x); p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c); return p; }`;
    patched(m, 'geese', s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 gP, gQ;\n' + rot).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = gTurn(normal);').replace('#include <begin_vertex>', 'vec3 gp = position; float gw = max(0.0, abs(gp.x) - 0.2); float gf = sin(gQ.w - gw * 1.1) * 0.95 + 0.12; if (gw > 0.0 && gp.z > -0.6) { gp.y += gw * gf; gp.x -= sign(gp.x) * gw * abs(gf) * 0.32; } vec3 transformed = gP.xyz + gTurn(gp * gP.w);'); });
    this.object3d = new THREE.Mesh(g, m); this.object3d.frustumCulled = false; this.object3d.visible = false; this.tris = src.index.count / 3; this.reset(1);
  }
  reset(seed) { this.R = rng(seed * 77 + 5); this.flocks = []; this.t = 0; this.object3d.visible = false; }
  // one V. pos is the middle of it, vel metres a second in the world
  launch({ pos, vel, n = 7 }) {
    const R = this.R, F = { pos: pos.clone(), vel: vel.clone(), alive: true, said: false, t: 0, out: 0, birds: [], h: Math.atan2(vel.x, -vel.z) }; n = Math.min(n, this.max - this.flocks.reduce((a, f) => a + f.birds.length, 0)); for (let i = 0; i < n; i++) { const k = Math.ceil(i / 2), sd = i % 2 ? -1 : 1; F.birds.push({ x: sd * k * GAP * 0.86, z: (k - n / 4) * GAP * 0.72, y: R.range(-0.7, 0.7), ph: R() * 6, k: R.range(0.9, 1.12), vx: 0, vy: 0, vz: 0, spin: 0, a: 0, b: 0 }); }
    F.scatter = v => { if (!F.alive) return; F.alive = false; F.out = 0; const p = v || F.vel; for (const b of F.birds) { b.vx = F.vel.x * 0.25 + p.x * 0.5 + R.range(-16, 16); b.vy = R.range(5, 17); b.vz = F.vel.z * 0.25 + p.z * 0.5 + R.range(-12, 12); b.spin = R.range(5, 10) * (R() < 0.5 ? -1 : 1); } }; this.flocks.push(F); return F;
  }
  update(dt, flight, A, sprites, events) {
    this.t += dt; let j = 0; for (const F of [...this.flocks]) {
      F.t += dt; if (F.alive) F.pos.addScaledVector(F.vel, dt); else F.out += dt; const c = Math.cos(F.h), s = Math.sin(F.h), dx = F.pos.x - flight.pos.x, dy = F.pos.y - flight.pos.y, dz = F.pos.z - flight.pos.z, d = Math.hypot(dx, dy, dz), close = d ? -(dx * (F.vel.x - flight.vel.x) + dy * (F.vel.y - flight.vel.y) + dz * (F.vel.z - flight.vel.z)) / d : 0;
      if (F.alive && !F.said && close > 1 && d / close < 3) { F.said = true; events.push({ type: 'honk', id: -1, kind: 'goose', name: 'Geese', pos: F.pos.clone(), secs: d / close }); }
      const back = dx * Math.sin(flight.heading || 0) - dz * Math.cos(flight.heading || 0); if (F.out > 4 || back < -260 || F.t > 60) { F.alive = false; this.flocks.splice(this.flocks.indexOf(F), 1); continue; }
      for (const b of F.birds) { let x, y, z, tip = 0, roll = 0, beat = this.t * 9.5 + b.ph; if (F.alive) { x = F.pos.x + b.x * c - b.z * s; z = F.pos.z + b.x * s + b.z * c; y = F.pos.y + b.y + Math.sin(this.t * 2.1 + b.ph) * 0.6; b.px = x; b.py = y; b.pz = z; }
        else { const right = clamp((F.out - 1.1) / 0.8); b.vy += (-15 * (1 - right) + (7 - b.vy) * 1.5 * right) * dt; b.px += b.vx * dt; b.py += b.vy * dt; b.pz += b.vz * dt; b.a += b.spin * dt * (1 - right); x = b.px; y = b.py; z = b.pz; tip = b.a * (1 - right); roll = b.a * 0.7 * (1 - right); beat = this.t * 24 + b.ph; if (F.out < 1 && this.R() < dt * 9) sprites.burst('wool', x - A.x, y - A.y, z - A.z, 1, b.vx, b.vz); }
        if (j >= this.max) break; this.P.set([x - A.x, y - A.y, z - A.z, SIZE * b.k], j * 4); this.Q.set([F.h, tip, roll, beat], j * 4); j++; }
    }
    const g = this.object3d.geometry; g.instanceCount = j; this.object3d.visible = j > 0; g.attributes.gP.needsUpdate = g.attributes.gQ.needsUpdate = true;
  }
}
