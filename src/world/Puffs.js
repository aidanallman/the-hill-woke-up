// Soft drifting puffs: wisps that rest on the cloud sea, puffs that whip past the camera, spray when a wing skims.
import * as THREE from 'three';
import { cloudU, CLOUD_GLSL } from './cloudlook.js';
import { rng } from '../shared/rng.js';
export class Puffs {
  constructor({ quality }) {
    const N = this.N = { low: 90, mid: 170, high: 300 }[quality]; this.quality = quality; this.r = rng(404);
    const g = new THREE.InstancedBufferGeometry(); const b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.attributes.position);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.a.usage = this.b.usage = THREE.DynamicDrawUsage;
    g.setAttribute('ia', this.a); g.setAttribute('ib', this.b); this.c = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.c.usage = THREE.DynamicDrawUsage; g.setAttribute('ic', this.c); // xyz size | alpha turn seed floor
    this.object3d = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: cloudU, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 ia, ib, ic; varying vec4 vC; varying vec2 vU; varying vec3 vW, vR, vT; varying vec4 vB; void main(){ vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), T = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float c = cos(ib.y), s = sin(ib.y); vR = R * c + T * s; vT = T * c - R * s; vU = position.xy; vB = ib; vC = ic; float st = 1.0; vec3 F = normalize(ia.xyz - cameraPosition); if (ic.w < 0.5) { vec3 A = ic.xyz - F * dot(ic.xyz, F); float l = length(A); if (l > 0.05) { vR = A / l; vT = normalize(cross(vR, F)); st = 1.0 + l; } } vW = ia.xyz + (vR * position.x * st + vT * position.y) * ia.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: CLOUD_GLSL + `varying vec4 vC; varying vec2 vU; varying vec3 vW, vR, vT; varying vec4 vB; void main(){ float d = length(vU); if (d > 1.0) discard;
        vec3 q = vec3(vU * 0.36, vB.z); vec2 t = texture(uVox, q).rg; float e = 0.05; vec2 g = vec2(texture(uVox, q + vec3(e, 0.0, 0.0)).r - t.r, texture(uVox, q + vec3(0.0, e, 0.0)).r - t.r) / e; float t2 = texture(uVox, q * 2.6 + 0.3).r;
        float den = (1.0 - d * d) * 1.25 - 0.55 + t.g * 0.55 + t.r * 0.42 + (t2 - 0.5) * 0.28; float a = smoothstep(0.28, 1.0, den) * smoothstep(1.0, 0.72, d);
        vec3 v = cameraPosition - vW; float dist = length(v); v /= dist; vec2 k = vU * 0.75 - g * 0.10; vec3 n = normalize(vR * k.x + vT * k.y + v * (1.0 - 0.45 * d));
        a *= vB.x * mix(smoothstep(30.0, 130.0, dist), smoothstep(6.0, 40.0, dist), step(0.5, vC.a)) * smoothstep(-3.0, 16.0, vW.y - vB.w) * mix(lookClearTo(vW, 44.0, 80.0, 30.0), 1.0, 0.85 * step(0.5, vC.a)); if (a < 0.004) discard;
        vec3 c = cloudShade(vW, n, v, 0.55 + 0.45 * t.r, 1.0 - 0.7 * d); float ts = max(-dot(v, uSunDir), 0.0); c = mix(c, mix(uCloudMid, uCloudLit, 0.35 + 0.65 * ts), 0.55 + 0.25 * ts); if (vC.a > 0.5) { float dl = smoothstep(0.15, 0.85, dot(n, uSunDir) * 0.5 + 0.5 + (t.r - 0.4) * 0.35); vec3 ea = vC.rgb; c = mix(ea * uSkyColor * 0.75, ea * (uSkyColor * 0.5 + uSunColor * 0.95), dl); c += vec3(1.0, 0.82, 0.52) * uSunColor * (0.04 + 0.34 * pow(ts, 3.0)) * smoothstep(0.75, 0.15, a) * 0.5; a *= 1.0; } c = lookAir(c, vW); gl_FragColor = vec4(lookGrade(c), a);
        #include <colorspace_fragment>
      }` }));
    this.object3d.frustumCulled = false; this.object3d.renderOrder = 20;
    this.mist = []; this.mistK = 0; this.mt = 0; this.spray = []; this.whip = []; this.wisps = []; this.order = [];
    const W = { low: 9, mid: 16, high: 26 }[quality]; for (let i = 0; i < W; i++) this.whip.push({ x: 0, y: 0, z: 1e9, s: 1, a: 0, r: 0, v: this.r() });
  }
  // kick up cloud: p Vector3, strength 0..1, vel drags it along
  kick(p, k, vel, floor) {
    const r = this.r, cap = this.quality === 'low' ? 34 : this.quality === 'mid' ? 70 : 130; if (this.spray.length >= cap) this.spray.shift();
    this.spray.push({ x: p.x + r.range(-3, 3), y: floor + r.range(-2, 4), z: p.z + r.range(-3, 3), vx: vel.x * 0.16 + r.range(-3, 3), vy: r.range(5, 13) * (0.4 + k), vz: vel.z * 0.16 + r.range(-3, 3), s0: r.range(4, 9) * (0.7 + k * 0.7), t: 0, l: r.range(1.7, 3.2), a: 0.35 + 0.5 * k, r: r() * 6, w: r.range(-0.5, 0.5), v: r(), f: floor - 6 });
  }
  // earth thrown up by feet, wings and falling turf
  dust(x, y, z, vx, vy, vz, size, life) { const cap = this.quality === 'low' ? 34 : 110; if (this.spray.length >= cap) this.spray.shift(); const r = this.r; this.spray.push({ x, y, z, vx, vy, vz, s0: size, t: 0, l: life, a: 0.95, r: r() * 6, w: r.range(-0.3, 0.3), v: r(), f: -1e5, d: 1 }); }
  // amount 0..1 of whipping puffs, colour comes from the sky script
  update(dt, camera, vel, amount, sea, wispAmount) {
    const c = camera.position, r = this.r, sp = Math.max(Math.hypot(vel.x, vel.z), 1), fx = vel.x / sp, fz = vel.z / sp, L = this.order; L.length = 0;
    const add = (x, y, z, s, a, t, v, f, d, k = 0, ax = fx, az = fz) => { if (a > 0.004) L.push([(x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2, x, y, z, s, a, t, v, f, d, k, ax, az]); };
    for (const p of this.whip) { const ah = (p.x - c.x) * fx + (p.z - c.z) * fz; if (ah < -60 || ah > 900) { const a = r.range(300, 820), side = r.range(62, 260) * (r() < 0.5 ? -1 : 1); p.x = c.x + fx * a - fz * side; p.z = c.z + fz * a + fx * side; p.y = c.y + r.range(-70, 50); p.s = r.range(9, 22); p.r = r() * 6; p.a = r.range(0.3, 0.6); p.b = 0; }
      p.b = Math.min(1, p.b + dt * 0.6); add(p.x, p.y, p.z, p.s, p.a * amount * p.b * (1 - Math.min(1, Math.max(0, (ah - 600) / 280))), p.r, p.v, -1e5, 0, 3.2); }
    for (const m of this.mist) add(m.x, m.y, m.z, m.s, m.a * this.mistK, 0, m.v + this.mt, m.y - m.s * 0.6, 0, 1.6, 0.94, 0.34); this.mt += dt * 0.004;
    for (let i = this.spray.length - 1; i >= 0; i--) { const p = this.spray[i]; p.t += dt; if (p.t > p.l) { this.spray.splice(i, 1); continue; } const k = p.t / p.l, dr = Math.exp(-dt * 1.1); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - (p.d ? 0.6 : 2.2) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; add(p.x, p.y, p.z, p.s0 * (1 + (p.d ? 1.0 : 2.1) * Math.sqrt(k)), p.a * (1 - k) * (1 - k) * Math.min(1, p.t * 9), p.r, p.v + p.t * 0.06, p.f, p.d); }
    if (wispAmount > 0.01) { const cell = 95, R = { low: 2, mid: 3, high: 5 }[this.quality], cx = Math.round((c.x + fx * 260) / cell), cz = Math.round((c.z + fz * 260) / cell);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = cx + i, Z = cz + j, h = Math.abs(Math.sin(X * 127.1 + Z * 311.7) * 43758.5) % 1, h2 = Math.abs(Math.sin(X * 269.5 + Z * 183.3) * 43758.5) % 1; if (h > 0.62) continue; const x = (X + h2 - 0.5) * cell, z = (Z + h * 1.6 - 0.5) * cell, y = sea.heightAt(x, z), s = 26 + 52 * h2, e = Math.max(Math.abs(i), Math.abs(j)) / (R + 0.5); add(x, y + s * 0.10, z, s, 0.5 * wispAmount * (1 - e * e), h * 6, h2 * 5 + h, y - 6); } }
    L.sort((a, b) => b[0] - a[0]); const n = Math.min(this.N, L.length), off = L.length - n;
    for (let i = 0; i < n; i++) { const p = L[i + off]; this.a.array.set([p[1], p[2], p[3], p[4]], i * 4); this.b.array.set([p[5], p[6], p[7], p[8]], i * 4); if (p[9]) this.c.array.set([0.36, 0.27, 0.19, 1], i * 4); else this.c.array.set([p[11] * p[10], 0, p[12] * p[10], 0], i * 4); }
    this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; this.object3d.geometry.instanceCount = n; this.object3d.visible = n > 0;
  }
}
