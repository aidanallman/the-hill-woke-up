// The cloud sea: one displaced sheet, always finest near the camera, painted with the same light as the towers.
import * as THREE from 'three';
import { cloudU, CLOUD_GLSL, COVER } from './cloudlook.js';
import { makeBillow } from './noise.js';
import { CLOUD_Y } from './route.js';
const T1 = 940, T2 = 3300, A1 = 92, A2 = 74, BASE = -106, N = 128, T3 = 270, A3 = 17;
const HGLSL = /* glsl */`
vec4 seaTex(sampler2D t, vec2 x, vec2 lod){ // height metres, slope x z, hollow
  vec2 p = x + uDrift; vec2 q = vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8), w = vec2(p.x * 0.4 + p.y * 0.9165, p.y * 0.4 - p.x * 0.9165);
  vec4 a = SEA(t, p / ${T1}.0, lod.x), b = SEA(t, q / ${T2}.0, lod.y), d = SEA(t, w / ${T3}.0, lod.x + 1.8);
  vec2 gd = vec2(d.g * 0.4 - d.b * 0.9165, d.g * 0.9165 + d.b * 0.4); float dk = 0.35 + 0.9 * a.r;
  vec2 gb = vec2(b.g * 0.8 + b.b * 0.6, -b.g * 0.6 + b.b * 0.8);
  float sw = sin(p.x * 0.0031 + sin(p.y * 0.0017) * 2.0) * sin(p.y * 0.0026 + 1.0);
  float k = 0.72 + 0.42 * sw;
  return vec4(${BASE}.0 + a.r * ${A1}.0 * k + b.r * ${A2}.0 + d.r * ${A3}.0 * dk, a.gb * ${(A1 / T1).toFixed(5)} * k + gb * ${(A2 / T2).toFixed(5)} + gd * dk * ${(A3 / T3 * 0.8).toFixed(5)}, a.a * 0.58 + b.a * 0.20 + d.a * 0.22);
}`;
export class CloudSea {
  constructor({ renderer, quality, flip = false, top = CLOUD_Y }) { // flip: the same sheet hung upside down, a ceiling
    cloudU.uBillow.value ||= makeBillow(renderer, quality === 'low' ? 512 : 1024); const F = flip ? '-1.0' : '1.0', q0 = quality; if (flip) quality = quality === 'high' ? 'mid' : 'low';
    const rings = { low: 80, mid: 106, high: 164 }[quality] * (flip ? 0.75 : 1) | 0, segs = { low: 104, mid: 146, high: 250 }[quality] * (flip ? 0.75 : 1) | 0, span = 215 * Math.PI / 180;
    this.step = span / segs;
    const g = new THREE.BufferGeometry(), p = [], ix = [];
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= segs; s++) p.push(6 * Math.pow(9500 / 6, r / rings), (s / segs - 0.5) * span, 0);
    for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) { const a = r * (segs + 1) + s, b = a + segs + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const growth = Math.log2(Math.pow(9500 / 6, 1 / rings) - 1), res = Math.log2((q0 === 'low' ? 512 : 1024) / T1), res2 = Math.log2((q0 === 'low' ? 512 : 1024) / T2);
    this.u = { ...cloudU, uYaw: { value: 0 }, uCover: { value: 1 }, uLane: { value: 0 }, uTop: { value: top }, uEdge: { value: new THREE.Vector2(-1e6, 1e6) }, uWake: { value: null }, uWakeBox: { value: new THREE.Vector4(0, 0, 640, 0) } };
    this.object3d = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, alphaToCoverage: true, side: THREE.DoubleSide, ...COVER,
      vertexShader: /* glsl */`uniform float uYaw, uTop, uStorm, uLane; uniform vec4 uHill; uniform vec2 uDrift; uniform sampler2D uBillow, uWake; uniform vec4 uWakeBox; varying vec3 vW; varying float vR;
        #define SEA(t, u, l) textureLod(t, u, l)
        ${HGLSL}
        void main(){ float r = position.x, a = uYaw + position.y; vec2 x = cameraPosition.xz + vec2(sin(a), -cos(a)) * r;
          float l = log2(r) + ${growth.toFixed(3)}; vec4 h = seaTex(uBillow, x, max(vec2(l + ${res.toFixed(3)}, l + ${res2.toFixed(3)}), 0.0));
          float y = uTop + ${F} * h.x * (1.0 + uStorm * ${flip ? '1.6' : '0.9'});
          vec2 wu = (x - uWakeBox.xy) / uWakeBox.z + 0.5; if (all(greaterThan(wu, vec2(0.02))) && all(lessThan(wu, vec2(0.98)))) { vec4 wk = textureLod(uWake, wu, 0.0); y += wk.g * 9.0 - wk.r * 15.0; }
          // a crest never stands between the camera and the village: the sheet sinks into a trough along that line
          if (uLane * uHill.w > 0.01 && r < 420.0) { vec2 hl = uHill.xz - cameraPosition.xz; float t = clamp(dot(x - cameraPosition.xz, hl) / max(dot(hl, hl), 1.0), 0.0, 1.0); float off = max(length(x - cameraPosition.xz - hl * t) - 34.0, 0.0), top = mix(cameraPosition.y, uHill.y, t) - 25.0 + off * off * 0.016; float k = clamp(0.5 + (y - top) / 24.0, 0.0, 1.0); y = mix(y, mix(y, top, k) - 12.0 * k * (1.0 - k), uHill.w); }
          ${flip ? 'y += r * 0.012;' : ''} y -= r * r * 0.0000009; vW = vec3(x.x, y, x.y); vR = r; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: CLOUD_GLSL + /* glsl */`uniform float uCover, uTop; uniform vec2 uDrift, uEdge; uniform sampler2D uWake; uniform vec4 uWakeBox; varying vec3 vW; varying float vR;
        #define SEA(t, u, l) texture2D(t, u)
        ${HGLSL}
        void main(){ vec4 h = seaTex(uBillow, vW.xz, vec2(0.0)); vec2 g = h.yz * (1.35 + uStorm * 0.6);
          vec3 v = cameraPosition - vW; float dist = length(v); v /= dist;
          float near = smoothstep(420.0, 40.0, dist); vec2 q = vW.xz + uDrift;
          if (near > 0.0) { vec4 f = texture2D(uBillow, q.yx / 96.0); g += f.bg * 0.035 * near; h.w = mix(h.w, h.w * 0.75 + f.a * 0.25, near); }
          vec2 wu = (vW.xz - uWakeBox.xy) / uWakeBox.z + 0.5; if (all(greaterThan(wu, vec2(0.02))) && all(lessThan(wu, vec2(0.98)))) { float e = 1.0 / 256.0; vec2 c0 = texture2D(uWake, wu).rg; vec2 cx = texture2D(uWake, wu + vec2(e, 0.0)).rg - c0, cz = texture2D(uWake, wu + vec2(0.0, e)).rg - c0; g += vec2(cx.g - cx.r, cz.g - cz.r) * 4.5; h.w -= c0.r * 0.35; }
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); ${flip ? 'n.y = -n.y; if (dist > 5200.0) discard;' : ''} float nv = clamp(dot(n, v), 0.0, 1.0);
          float ao = clamp(h.w * 1.25 - 0.12, 0.0, 1.0);
          vec3 c = cloudShade(vW, n, v, ao, nv);
          float s = -vW.z; float cov = uCover * smoothstep(uEdge.x, uEdge.x + 700.0, s) * smoothstep(uEdge.y, uEdge.y - 900.0, s);
          float a = 1.0; if (cov < 0.999) { float hh = (h.x + ${-BASE}.0) / ${A1 + A2}.0; a = smoothstep(0.0, 0.16, hh - (1.0 - cov) * 1.15 + 0.04); if (a < 0.02) discard; }
          if (dist < 260.0) { a *= lookClear(vW, 12.0, 5.0); if (a < 0.02) discard; }
          c = lookAir(c, vW); gl_FragColor = vec4(lookGrade(c), a);
          #include <colorspace_fragment>
        }` }));
    this.object3d.frustumCulled = false; this.object3d.renderOrder = -5;
    if (flip) { this.object3d.renderOrder = -6; return; }
    // a small copy of the height on the CPU so wings can touch the real surface
    const small = pass128(renderer, cloudU.uBillow.value); this.h = small;
    // wake map: r pressed down, g pushed up
    const mk = () => new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.wk = [mk(), mk()]; this.stamps = []; this.renderer = renderer; this.wakeOn = 0;
    this.wu = { t: { value: null }, uShift: { value: new THREE.Vector2() }, uFade: { value: 1 }, uN: { value: 0 }, uS: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } };
    this.ws = new THREE.Scene(); const wm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.wu, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 uShift; uniform float uFade; uniform int uN; uniform vec4 uS[8]; void main(){ vec2 p = u + uShift; float e = 1.0 / 256.0;
        vec4 c = texture2D(t, p) * 0.88 + (texture2D(t, p + vec2(e, 0.0)) + texture2D(t, p - vec2(e, 0.0)) + texture2D(t, p + vec2(0.0, e)) + texture2D(t, p - vec2(0.0, e))) * 0.03; if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) c = vec4(0.0); c *= uFade;
        for (int i = 0; i < 8; i++) { if (i >= uN) break; float d = length(u - uS[i].xy) / uS[i].z; c.r = max(c.r, uS[i].w * smoothstep(1.0, 0.25, d)); c.g = max(c.g, uS[i].w * smoothstep(0.8, 1.15, d) * smoothstep(1.9, 1.2, d)); } gl_FragColor = clamp(c, 0.0, 1.0); }` }));
    wm.frustumCulled = false; this.ws.add(wm); this.wc = new THREE.Camera(); this.u.uWake.value = this.wk[0].texture; this.box = new THREE.Vector2(0, 0);
  }
  // surface height of the cloud at a place, cheap enough for a few calls a frame
  heightAt(x, z) {
    const d = cloudU.uDrift.value, px = x + d.x, pz = z + d.y, qx = px * 0.8 - pz * 0.6, qz = px * 0.6 + pz * 0.8, sw = Math.sin(px * 0.0031 + Math.sin(pz * 0.0017) * 2) * Math.sin(pz * 0.0026 + 1), a = this.s(px / T1, pz / T1);
    return this.u.uTop.value + (BASE + this.s((px * 0.4 + pz * 0.9165) / T3, (pz * 0.4 - px * 0.9165) / T3) * A3 * (0.35 + 0.9 * a) + a * A1 * (0.72 + 0.42 * sw) + this.s(qx / T2, qz / T2) * A2) * (1 + cloudU.uStorm.value * 0.9);
  }
  s(u, v) { const x = (u - Math.floor(u)) * N - 0.5, y = (v - Math.floor(v)) * N - 0.5, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, g = (i, j) => this.h[((j + N) % N) * N + (i + N) % N]; return (g(xi, yi) * (1 - a) + g(xi + 1, yi) * a) * (1 - b) + (g(xi, yi + 1) * (1 - a) + g(xi + 1, yi + 1) * a) * b; }
  stamp(x, z, r, k) { if (this.stamps.length < 8) this.stamps.push([x, z, r, k]); }
  update(dt, camera, focus) {
    const e = camera.matrixWorld.elements; this.u.uYaw.value = Math.round(Math.atan2(-e[8], e[10]) / this.step) * this.step;
    if (!this.stamps) return; if (this.stamps.length) this.wakeOn = 9; else this.wakeOn -= dt;
    if (this.wakeOn > 0 && dt > 0) { // scroll, fade and stamp in one tiny pass
      const S = 640, px = S / 256, bx = Math.round(focus.x / px) * px, bz = Math.round((focus.z + 150) / px) * px, u = this.wu;
      u.uShift.value.set((bx - this.box.x) / S, (bz - this.box.y) / S); this.box.set(bx, bz); u.uFade.value = Math.exp(-dt / 2.6); u.uN.value = this.stamps.length; u.t.value = this.wk[0].texture;
      this.stamps.forEach((s, i) => u.uS.value[i].set((s[0] - bx) / S + 0.5, (s[1] - bz) / S + 0.5, s[2] / S, s[3]));
      const prev = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(this.wk[1]); this.renderer.render(this.ws, this.wc); this.renderer.setRenderTarget(prev); this.wk.reverse();
      this.u.uWake.value = this.wk[0].texture; this.u.uWakeBox.value.set(bx, bz, S, 0);
    }
    this.stamps.length = 0;
  }
}
function pass128(renderer, tex) {
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor = vec4(textureLod(t, u, 2.0).r); }' }));
  m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); const b = new Float32Array(N * N * 4), out = new Float32Array(N * N).fill(0.5);
  try { renderer.readRenderTargetPixels(rt, 0, 0, N, N, b); for (let i = 0; i < N * N; i++) out[i] = b[i * 4]; } catch (e) { /* flat is fine */ }
  renderer.setRenderTarget(null); rt.dispose(); return out;
}
