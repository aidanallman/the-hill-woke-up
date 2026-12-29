// Thunder cells: dark knots of cloud with something hot inside. Whoever calls for one raises its glow, then cracks it.
//   const c = world.cell(x, y, z, r); c.glow = 0..1; c.crack(); then it falls apart by itself. c.pos may be moved, c.free() takes it away quietly.
import * as THREE from 'three';
import { look } from '../shared/look.js';
import { cloudU, CLOUD_GLSL, COVER } from './cloudlook.js';
import { smooth } from './route.js';
import { stub } from './foundry.js';
const MAX = 4;
export class Cells {
  constructor({ quality, foundry, storm }) {
    this.storm = storm; this.object3d = new THREE.Group(); this.list = Array.from({ length: MAX }, (_, i) => { const c = { i, on: false, pos: new THREE.Vector3(), r: 60, glow: 0, g: 0, ph: 0, born: 0, t: -1, crack: () => this._crack(c), free: () => { if (c.on && c.t < 0) c.out = true; } }; return c; });
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); const u = { ...cloudU }, geo = stub(); geo.setAttribute('ic', this.a); // ic: heat, burst, how much of it is left, seed
    this.mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: u, alphaToCoverage: true, ...COVER,
      vertexShader: `attribute float ao; attribute vec4 ic; varying vec3 vW, vN, vL; varying float vAo; varying vec4 vC; void main(){ mat3 m = mat3(instanceMatrix); vec3 s2 = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); vN = normalize(m * (normal / s2)); vAo = ao; vC = ic; vL = position; vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: CLOUD_GLSL + `varying vec3 vW, vN, vL; varying float vAo; varying vec4 vC; void main(){ vec3 v = cameraPosition - vW; float dist = length(v); v /= dist; vec3 n = normalize(vN); vec3 q = vL * 0.80 + vC.w + vec3(0.0, -uTime * 0.03, 0.0); float e = 0.04; vec2 t0 = texture(uVox, q).rg; vec3 g = vec3(texture(uVox, q + vec3(e, 0, 0)).r, texture(uVox, q + vec3(0, e, 0)).r, texture(uVox, q + vec3(0, 0, e)).r) - t0.r; g /= e; g -= n * dot(g, n); float nv0 = clamp(dot(n, v), 0.0, 1.0); n = normalize(n - g * 0.24); float t2 = texture(uVox, q * 2.3 + 0.3).r;
        float nv = clamp(dot(n, v), 0.0, 1.0), up = n.y * 0.5 + 0.5, crev = 1.0 - clamp(vAo * (0.7 + t0.r * 0.45), 0.0, 1.0);
        vec3 c = mix(vec3(0.030, 0.026, 0.060), vec3(0.150, 0.130, 0.235), smoothstep(0.25, 0.95, up * mix(0.55, 1.0, vAo) + (t2 - 0.4) * 0.35)); c += vec3(0.42, 0.50, 0.58) * pow(1.0 - nv, 3.0) * up * up * 0.8;
        // the heat shows first in the folds, then through the whole of it
        float h = vC.x, vein = smoothstep(0.50 + 0.22 * h, 0.16, t0.r * 0.75 + t2 * 0.25), core = smoothstep(0.75, 0.25, t0.g * 0.55 + t2 * 0.45 - 0.35 * h + 0.15);
        float heat = h * vein * (0.55 + 0.9 * crev) * 1.5 + h * h * core * 0.75; c *= 1.0 - 0.6 * clamp(heat, 0.0, 1.0); c += mix(vec3(0.95, 0.42, 0.06), vec3(1.0, 0.90, 0.58), clamp(heat * 1.1 - 0.15, 0.0, 1.0)) * heat * 1.35; c = mix(c, vec3(1.35, 1.35, 1.25), clamp(vC.y, 0.0, 1.0) * 0.8);
        float a = smoothstep(0.04, 0.34, nv0 + (t0.r - 0.42) * 0.62 + (t2 - 0.4) * 0.34) * smoothstep(0.0, 0.25, vC.z * 1.5 - 0.35 + (t0.g * 0.6 + t0.r * 0.4 - 0.5) * 0.9) * smoothstep(14.0, 60.0, dist) * lookClearTo(vW, 26.0, 46.0, clamp(0.96 - vC.z, 0.0, 0.5) * 90.0); if (a < 0.05) discard;
        gl_FragColor = vec4(lookGrade(mix(lookAir(c, vW), c, 0.62)), a);
        #include <colorspace_fragment>
      }` }), MAX); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = -3; this.object3d.add(this.mesh);
    foundry.fine(q => { q.setAttribute('ic', this.a); this.mesh.geometry = q; }, 'cloud', 3, { low: 22, mid: 26, high: 34 }[quality]);
    // the glow round it, so it reads on a small bright screen
    const b = new THREE.PlaneGeometry(2, 2), h = new THREE.InstancedBufferGeometry(); h.index = b.index; h.setAttribute('position', b.attributes.position); this.h = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.k = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); h.setAttribute('ia', this.h); h.setAttribute('ib', this.k); h.instanceCount = 0;
    this.halo = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: { ...look }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 ia; attribute vec2 ib; varying vec2 vU, vK; void main(){ vU = position.xy; vK = ib; vec4 p = viewMatrix * vec4(ia.xyz, 1.0); p.xy += position.xy * ia.w; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec2 vU, vK; void main(){ float d = length(vU); float g = pow(max(1.0 - d, 0.0), 2.2); gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.26), vec3(0.9, 0.96, 1.0), vK.y) * g * (vK.x * vK.x * 0.34 + vK.y * 0.42), 1.0);
        #include <colorspace_fragment>
      }` })); this.halo.frustumCulled = false; this.halo.renderOrder = 9; this.object3d.add(this.halo);
    // three forks out of the crack, borrowed from the storm
    this.forks = [0, 1, 2].map(() => { const m = new THREE.Mesh(storm.bolts[0], new THREE.MeshBasicMaterial({ color: '#fffbe9', side: THREE.DoubleSide, transparent: true, depthWrite: false })); m.visible = false; m.frustumCulled = false; m.renderOrder = 10; this.object3d.add(m); return m; }); this.fork = null;
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.Y = new THREE.Vector3(0, 1, 0); this.S = new THREE.Vector3(); this.P = new THREE.Vector3();
  }
  make(x, y, z, r = 60) { let c = this.list.find(c => !c.on) || this.list.reduce((a, b) => (b.t >= 0) > (a.t >= 0) || (b.t >= 0) === (a.t >= 0) && b.born > a.born ? b : a); c.pos.set(x, y, z); Object.assign(c, { on: true, out: false, r, glow: 0, g: 0, ph: 0, born: 0, t: -1 }); return c; }
  _crack(c) { if (!c.on || c.t >= 0) return; c.t = 0; this.fork = c; const S = this.storm; look.uFlashPos.value.copy(c.pos); S.strikes.push({ t: 0, k: 0.55, b: false }); S.nextStrike = Math.max(S.nextStrike, 2); this.forks.forEach((m, i) => { m.geometry = S.bolts[(c.i + i * 2) % S.bolts.length]; m.position.copy(c.pos).setY(c.pos.y + c.r * (0.3 - 0.35 * i)); m.scale.set(0.8 - i * 0.2, 0.55 - i * 0.12, 1); }); }
  clear() { for (const c of this.list) { c.on = false; c.t = -1; } }
  update(dt, camera, events) {
    let n = 0; const cp = camera.position; for (const c of this.list) { if (!c.on) continue; c.born += dt; if (c.t >= 0) c.t += dt; if (c.out) c.fade = (c.fade ?? 1) - dt * 1.4; else c.fade = 1;
      if (c.t === dt && dt > 0) events.push({ type: 'thunder', pos: c.pos.clone(), delay: 0.03, k: 1.2, loud: 1, cell: true });
      if (c.t > 1.9 || c.fade <= 0 || c.pos.z > cp.z + 260) { c.on = false; continue; }
      // the pulse quickens as it heats, and there is always a mutter in it, so nobody takes it for a plain cloud
      c.g += (Math.min(1, Math.max(0, c.glow)) - c.g) * (1 - Math.exp(-dt / 0.06)); c.ph += dt * (3.2 + 26 * c.g * c.g); const pulse = 0.5 + 0.5 * Math.sin(c.ph + c.i * 2), idle = 0.10 + 0.14 * pulse * pulse, heat = c.t >= 0 ? Math.exp(-c.t * 5) * 1.4 : Math.max(idle, c.g * (0.55 + 0.6 * pulse * pulse));
      const burst = c.t < 0 ? 0 : Math.exp(-c.t * 8) + 0.6 * smooth(0.12, 0.15, c.t) * Math.exp(-(c.t - 0.15) * 7), left = smooth(0, 0.9, c.born) * c.fade * (c.t < 0 ? 1 : 1 - smooth(0.25, 1.7, c.t)), w = c.r * 0.86 * (0.96 + 0.05 * c.g * pulse) * (c.t > 0 ? 1 + 0.35 * (1 - Math.exp(-c.t * 3)) : 1), h = w * 1.15;
      this.mesh.setMatrixAt(n, this.M.compose(this.P.set(c.pos.x, c.pos.y - h * 0.42, c.pos.z), this.Q.setFromAxisAngle(this.Y, c.i * 1.9 + c.born * 0.05), this.S.set(w, h, w))); this.a.setXYZW(n, heat, burst, left, c.i * 0.37);
      this.h.setXYZW(n, c.pos.x, c.pos.y, c.pos.z, c.r * (2.1 + 0.5 * pulse * c.g + 1.2 * burst)); this.k.setXY(n, heat * left, burst); n++; }
    this.mesh.count = n; this.halo.geometry.instanceCount = n; this.object3d.visible = n > 0; if (!n) { for (const m of this.forks) m.visible = false; return; } this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.h.needsUpdate = this.k.needsUpdate = true;
    const f = this.fork, on = f && f.on && f.t >= 0 && f.t < 0.38; this.forks.forEach((m, i) => { m.visible = on && f.t > i * 0.05; if (!m.visible) return; m.material.opacity = Math.min(1, 1.5 * Math.exp(-(f.t - i * 0.05) * 7) + 0.5 * smooth(0.13, 0.15, f.t) * (1 - smooth(0.2, 0.36, f.t))); m.lookAt(cp.x, m.position.y, cp.z); m.rotateZ((i - 1) * 0.75); });
  }
}
