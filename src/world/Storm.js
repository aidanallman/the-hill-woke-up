// The Weather: rain on the glass, curtains of it far off, lightning inside the clouds, wind you can see a second before it hits.
import * as THREE from 'three';
import { look, lookUniforms, LOOK_GLSL } from '../shared/look.js';
import { cloudU } from './cloudlook.js';
import { rng } from '../shared/rng.js';
import { hash2 } from './noise.js';
import { BEATS, CLOUD_Y, pathX, smooth } from './route.js';
const GAP = 4.6;
export class Storm {
  constructor({ quality }) {
    this.S0 = BEATS[3].from; this.S1 = BEATS[3].to; const r = rng(99); this.r = rng(1212); this.quality = quality; const g = this.object3d = new THREE.Group(); this.gust = new THREE.Vector3(); this.nextStrike = 1.2; this.strikes = [];
    // rain: thin strokes in a box that travels with the camera, slanted by how fast we fly
    { const n = { low: 340, mid: 800, high: 1500 }[quality], b = new THREE.PlaneGeometry(1, 1), q = new THREE.InstancedBufferGeometry(); q.index = b.index; q.setAttribute('position', b.attributes.position); q.setAttribute('uv', b.attributes.uv); q.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4)); q.instanceCount = n;
      this.ru = lookUniforms({ uAmt: { value: 0 }, uFall: { value: new THREE.Vector3(0, -60, 0) }, uOff: { value: new THREE.Vector3() } });
      this.rain = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: this.ru, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 ia; uniform vec3 uFall, uOff; uniform float uAmt; varying float vA; varying vec2 vU; void main(){ vec3 B = vec3(150.0, 110.0, 150.0); vec3 p = mod(ia.xyz * B + uOff, B) - B * 0.5; vec3 c = cameraPosition + p; vec3 d = normalize(uFall); vec3 s = normalize(cross(d, normalize(p))); float L = 6.0 + 9.0 * ia.w; vec3 w = c + d * position.y * L + s * position.x * (0.03 + 0.03 * ia.w + length(p) * 0.0013); vU = uv; vA = uAmt * step(ia.w * 0.999, uAmt) * smoothstep(75.0, 40.0, length(p)) * smoothstep(12.0, 30.0, length(p)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
        fragmentShader: LOOK_GLSL + `varying float vA; varying vec2 vU; void main(){ float a = vA * smoothstep(0.0, 0.5, vU.y) * smoothstep(1.0, 0.8, vU.y) * 0.5; gl_FragColor = vec4(lookGrade(mix(uSkyHorizon * 1.35 + 0.10, uSunColor, 0.15) + uFlashColor * uFlash * 0.7), a);
          #include <colorspace_fragment>
        }` })); this.rain.frustumCulled = false; this.rain.renderOrder = 40; g.add(this.rain); }
    // far curtains hanging from the ceiling
    { const L = []; for (let i = 0; i < (quality === 'low' ? 9 : 20); i++) { const s = this.S0 + 250 + (this.S1 - this.S0 - 350) * (i + r() * 0.8) / (quality === 'low' ? 9 : 20), side = i % 2 ? 1 : -1; L.push([pathX(s) + side * r.range(210, 760), CLOUD_Y + 330, -s, r.range(120, 270), r.range(-60, 60), r(), r.range(0.5, 1), 0]); }
      const b = new THREE.PlaneGeometry(2, 1, 1, 4), q = new THREE.InstancedBufferGeometry(); q.index = b.index; q.setAttribute('position', b.attributes.position); q.setAttribute('uv', b.attributes.uv); q.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(a => a.slice(0, 4))), 4)); q.setAttribute('ib', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(a => a.slice(4))), 4)); q.instanceCount = L.length;
      this.curt = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: lookUniforms({ uBrush: cloudU.uBrush }), transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 ia, ib; varying vec2 vU; varying vec3 vW; varying vec4 vB; void main(){ vec2 d = normalize(cameraPosition.xz - ia.xz); float t = 1.0 - uv.y; vW = ia.xyz + vec3(-d.y, 0.0, d.x) * (position.x * ia.w + ib.x * t) + vec3(0.0, -t * 380.0, 0.0); vU = uv; vB = ib; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
        fragmentShader: LOOK_GLSL + `varying vec2 vU; varying vec3 vW; varying vec4 vB; uniform sampler2D uBrush; void main(){ float s = texture2D(uBrush, vec2(vU.y * 0.22 + uTime * 0.09 + vB.y, vU.x * 0.31 + vU.y * 0.04 + vB.y)).g; float e = 1.0 - pow(abs(vU.x * 2.0 - 1.0), 1.6); float a = smoothstep(0.30, 0.75, s) * e * smoothstep(0.0, 0.35, vU.y) * smoothstep(1.0, 0.8, vU.y) * vB.z * 0.55 * smoothstep(60.0, 260.0, length(vW - cameraPosition));
          gl_FragColor = vec4(lookGrade(mix(lookSky(normalize(vW - cameraPosition)), uSkyHorizon, 0.45) + uFlashColor * uFlash * 0.12), a);
          #include <colorspace_fragment>
        }` })); this.curt.frustumCulled = false; this.curt.renderOrder = 6; g.add(this.curt); }
    // wind made visible: long curling strokes that run ahead of the gust
    { const n = { low: 10, mid: 16, high: 20 }[quality], b = new THREE.PlaneGeometry(1, 1, 44, 1), q = new THREE.InstancedBufferGeometry(); q.index = b.index; q.setAttribute('position', b.attributes.position); q.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4)); q.instanceCount = n;
      this.wu = lookUniforms({ uDir: { value: new THREE.Vector3(1, 0, 0) }, uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, -1) } });
      this.wind = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: this.wu, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 ia; uniform vec3 uDir, uC, uF; uniform float uK, uT; varying float vA; varying vec2 vU; void main(){ float u = position.x + 0.5; float head = uT * (150.0 + 60.0 * ia.w) - 250.0 - ia.x * 90.0; float L = 90.0 + 70.0 * ia.y; float x = head - (1.0 - u) * L;
          vec3 o = uC + uF * (ia.z * 330.0 - 70.0) + vec3(0.0, (ia.w - 0.4) * 95.0, 0.0); float curl = clamp((u - 0.55) / 0.45, 0.0, 1.0); curl *= curl; float an = curl * 6.6; float R = (7.0 + 7.0 * ia.y) * (1.0 - 0.55 * curl); vec3 p = o + uDir * (x - curl * L * 0.28 + sin(an) * R) + vec3(0.0, (1.0 - cos(an)) * R * (ia.x > 0.5 ? 1.0 : -1.0) + sin(x * 0.021 + ia.z * 9.0) * 5.0, 0.0);
          float w = 0.55 * sin(3.14159 * clamp(u, 0.02, 0.98)) * (0.6 + ia.y * 0.9); vec3 v = normalize(cameraPosition - p); p += normalize(cross(v, uDir)) * position.y * w; vU = vec2(u, position.y + 0.5); vA = uK * smoothstep(0.0, 0.25, u); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
        fragmentShader: LOOK_GLSL + `varying float vA; varying vec2 vU; void main(){ float a = vA * smoothstep(0.0, 0.3, vU.y) * smoothstep(1.0, 0.7, vU.y) * 0.6 * smoothstep(1.0, 0.9, vU.x); gl_FragColor = vec4(lookGrade(uSkyHorizon * 1.25 + 0.16), a);
          #include <colorspace_fragment>
        }` })); this.wind.frustumCulled = false; this.wind.renderOrder = 39; g.add(this.wind); }
    // bolts: a few drawn ahead of time, reused
    { this.bolts = []; for (let k = 0; k < 5; k++) { const pos = [], ix = []; const seg = (x, y, z, dir, len, w, d) => { let px = x, py = y, pz = z; const n = Math.round(len / 16); for (let i = 0; i <= n; i++) { const t = i / n, ww = w * (1 - t * 0.75), o = pos.length / 3; pos.push(px - ww, py, pz, px + ww, py, pz); if (i) ix.push(o - 2, o - 1, o, o, o - 1, o + 1); if (d && i > 1 && r() < 0.28) seg(px, py, pz, dir + (r() < 0.5 ? -1 : 1) * r.range(0.5, 1), len * r.range(0.2, 0.45), ww * 0.5, d - 1); px += Math.sin(dir) * 16 + r.range(-9, 9); py -= Math.cos(dir) * 16 * r.range(0.7, 1.2); } }; seg(0, 0, 0, r.range(-0.3, 0.3), 330, 4.2, 2); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix); this.bolts.push(q); }
      this.bolt = new THREE.Mesh(this.bolts[0], new THREE.MeshBasicMaterial({ color: '#f4fbff', side: THREE.DoubleSide, transparent: true, depthWrite: false })); this.bolt.visible = false; this.bolt.frustumCulled = false; this.bolt.renderOrder = 7; g.add(this.bolt); }
  }
  // clouds of the storm: a wall with a way in, then walls either side
  clouds(K) {
    const r = rng(77), L = [], S0 = this.S0, S1 = this.S1, add = (x, s, w, hh, y, k) => L.push({ storm: 1, k, x, z: -s, w, hh, h: w * hh, y0: y, y, r: r() * 6.28, rank: 0, s });
    for (let i = -9; i <= 9; i++) { const s = S0 + 90 + Math.abs(i) * 26 + r() * 90, off = i === 0 ? 0 : Math.sign(i) * (170 + Math.abs(i) * 215 + r() * 60); if (i === 0) continue; const w = r.range(230, 330) + Math.abs(i) * 16; add(pathX(s) + Math.sign(off) * Math.max(Math.abs(off), w + 105), s, w, r.range(1.5, 2.05), CLOUD_Y - 80, K.tower[Math.abs(i) % 3]); }
    for (let s = S0 + 330; s < S1 + 60; s += r.range(120, 180)) for (const side of [-1, 1]) { if (r() < 0.16) continue; const w = r.range(120, 250); add(pathX(s) + side * (w + r.range(120, 270)), s, w, r.range(0.9, 1.6), CLOUD_Y - 60, r() < 0.5 ? K.tower[r.int(0, 2)] : K.heap[r.int(0, 1)]); if (r() < 0.6) add(pathX(s) + side * r.range(560, 1150), s + 60, r.range(240, 380), 1.7, CLOUD_Y - 90, K.tower[r.int(0, 2)]); }
    for (let i = -6; i <= 6; i++) { const w = r.range(170, 240) + Math.abs(i) * 14; add(pathX(S1) + i * 165 + r.range(-20, 20), S1 + 15 + Math.abs(i) * 14, w, r.range(1.5, 1.9), CLOUD_Y - 90, K.tower[Math.abs(i) % 3]); } // the wall we burst out of
    for (let s = S0 + 260; s < S1 - 200; s += r.range(160, 260)) { const w = r.range(110, 190); add(pathX(s) + r.range(-1, 1) * 330, s, w, 0.5, CLOUD_Y + 250 + r.range(0, 60), K.long[r.int(0, 1)]); }
    return L;
  }
  // one shove every few seconds, never two alike, always announced
  slot(t) { const i = Math.floor(t / GAP), h = hash2(i * 3 + 11, 5), h2 = hash2(i + 71, 9), st = i * GAP + 1.5 + h2 * 1.1; return { i, st, side: hash2(i * 7, 3) > 0.5 ? 1 : -1, k: 0.55 + 0.45 * h, up: (hash2(i, 44) - 0.55) * 0.5, len: 1.15 + 0.6 * h2 }; }
  env(t) { const g = this.slot(t), u = t - g.st; return { g, warn: smooth(-1.05, -0.35, u) * (1 - smooth(g.len - 0.3, g.len + 0.2, u)), push: smooth(0, 0.28, u) * (1 - smooth(g.len * 0.55, g.len, u)), u }; }
  update(dt, camera, world, k, s) {
    const rk = this.rk = smooth(this.S0 + 40, this.S0 + 330, s) * (1 - smooth(this.S1 - 160, this.S1 - 20, s)); this.rain.visible = rk > 0.01; this.ru.uAmt.value = rk;
    const f = this.ru.uFall.value.set(look.uWind.value.x * 0.9, -62, look.uWind.value.z * 0.9), v = world.vel; this.ru.uOff.value.addScaledVector(f, dt); f.sub(v);
    // offset is in the world, the box moves with the camera
    const c = camera.position; if (this.lc) { this.ru.uOff.value.x -= c.x - this.lc.x; this.ru.uOff.value.y -= c.y - this.lc.y; this.ru.uOff.value.z -= c.z - this.lc.z; } (this.lc ||= new THREE.Vector3()).copy(c); for (const a of ['x', 'y', 'z']) this.ru.uOff.value[a] %= 16500;
    this.curt.visible = s > this.S0 - 900 && s < this.S1;
    const e = this.env(world.t); this.wind.visible = e.warn * rk > 0.01; if (this.wind.visible) { this.wu.uK.value = e.warn * rk; this.wu.uT.value = e.u + 1.4; this.wu.uDir.value.set(e.g.side, e.g.up * 0.4, 0.12).normalize(); this.wu.uC.value.copy(world.pos); this.wu.uF.value.copy(world.vel).normalize(); }
    // lightning
    let fl = 0; if (rk > 0.05) { this.nextStrike -= dt; if (this.nextStrike < 0) { const r = this.r; this.nextStrike = r.range(2.3, 5.6); const a = r.range(330, 1100), side = r() < 0.5 ? -1 : 1, z = c.z - a, b = r() < 0.5; this.strikes.push({ t: 0, k: b ? 1 : r.range(0.45, 0.8), b }); { const T = (world.stormClouds || []).filter(o => o.hh > 1.1 && o.z < c.z - 260 && o.z > c.z - 1100), o = T.length && !b ? T[r.int(0, T.length - 1)] : null; if (o) { const dx = o.x - c.x, dz = o.z - c.z, l = Math.hypot(dx, dz); look.uFlashPos.value.set(o.x + dx / l * o.w * 1.25 - Math.sign(dx) * o.w * 0.5, CLOUD_Y + o.h * 0.5, o.z + dz / l * o.w * 1.25); } else look.uFlashPos.value.set(pathX(-z) + side * r.range(70, 170), CLOUD_Y + r.range(90, 200), c.z - r.range(480, 820)); }
        this.bolt.geometry = this.bolts[r.int(0, 4)]; this.bolt.position.copy(look.uFlashPos.value); this.bolt.position.y = CLOUD_Y + 300; this.bolt.lookAt(c.x, this.bolt.position.y, c.z); world.events.push({ type: 'thunder', pos: look.uFlashPos.value.clone(), delay: look.uFlashPos.value.distanceTo(c) / 700, loud: b ? 1 : 0.5 }); } }
    this.bolt.visible = false; for (let i = this.strikes.length - 1; i >= 0; i--) { const q = this.strikes[i]; q.t += dt; const u = q.t, en = Math.exp(-u * 9) + 0.85 * smooth(0.13, 0.15, u) * Math.exp(-(u - 0.14) * 6) + 0.25 * smooth(0.36, 0.4, u) * Math.exp(-(u - 0.38) * 5); fl = Math.max(fl, en * q.k); if (q.b && u < 0.42) { this.bolt.visible = true; this.bolt.material.opacity = Math.min(1, en * 1.3); } if (u > 1.6) this.strikes.splice(i, 1); }
    look.uFlash.value = fl * rk; this.object3d.visible = s > this.S0 - 900 && s < this.S1 + 200;
  }
}
// Flying through a cloud layer, in two sheets. The back one stands behind the hill and may go fully white, which also hides the change of scenery.
// The front one is streaks rushing past the camera, half strength at most and thin over the village, so you always see your sheep.
export class Veil {
  constructor() {
    const G = new THREE.PlaneGeometry(2, 2); this.object3d = new THREE.Group(); this.sheets = [0, 1].map(front => {
      const u = lookUniforms({ uK: { value: 0 }, uCap: { value: 1 }, uZ: { value: 0 }, uSee: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() }, uCol2: { value: new THREE.Color() }, uVox: cloudU.uVox, uAsp: { value: 1 } });
      const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: !front, depthWrite: false, vertexShader: 'varying vec2 u; uniform float uZ; void main(){ u = position.xy; gl_Position = vec4(position.xy, uZ, 1.0); }',
        fragmentShader: LOOK_GLSL + `varying vec2 u; uniform float uK, uAsp, uCap; uniform vec3 uCol, uCol2, uSee; uniform mediump sampler3D uVox; void main(){ vec2 p = u * vec2(uAsp, 1.0); float r = length(p) + 0.12; vec2 d = p / r; float z = log(r) * 0.55 - uTime * 0.75; float n = texture(uVox, vec3(d * 0.42, z * 0.42)).g * 0.62 + texture(uVox, vec3(d * 0.9 + 0.3, z * 0.95)).r * 0.4; float a = smoothstep(1.02 - uK * 1.25, 1.42 - uK * 1.05, n + 0.34 * uK + 0.10 * r); a = max(a, smoothstep(0.75, 1.0, uK)) * uCap; a *= mix(0.15, 1.0, smoothstep(uSee.z * 0.9, uSee.z * 2.4 + 0.001, length(p - uSee.xy))); gl_FragColor = vec4(lookGrade(mix(uCol, uCol2, smoothstep(0.35, 0.95, n))), a);
          #include <colorspace_fragment>
        }` })); m.frustumCulled = false; m.renderOrder = front ? 60 : -50; this.object3d.add(m); return { m, u }; });
  }
  set({ back, cap, front, far, x, y, r, a, b, camera }) {
    this.object3d.visible = back > 0.005; if (!this.object3d.visible) return; const asp = camera.aspect, e = camera.projectionMatrix.elements;
    this.sheets.forEach(({ m, u }, f) => { const k = f ? front : back; m.visible = k > 0.005; u.uK.value = k; u.uCap.value = f ? 0.5 : cap; u.uZ.value = f ? 0 : -e[10] + e[14] / far; u.uSee.value.set(x * asp, y, f ? r : 0); u.uCol.value.copy(a); u.uCol2.value.copy(b); u.uAsp.value = asp; });
  }
}
