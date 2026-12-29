// Things both valleys share: ground meshes that are fine near the hill and coarse far away, trees, walls, birds, houses.
import * as THREE from 'three';
import { applyLook, lookUniforms, LOOK_GLSL } from '../shared/look.js';
import { rng } from '../shared/rng.js';
import { vnoise, fbm } from './noise.js';
import { cloudU } from './cloudlook.js';
import { sm, footprint, groundArrays } from './fields.js';
export { sm, footprint };
// outline of the sleeping dragon on the ground, 1 at the edge (numbers from Dragon.js: right 52, left 46, ahead 62, behind 52)

// ground: rings round (cx, cz). height(x, z) in world space
export function groundFrom(a, cx, cz, material) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.n, 3)); if (a.ex) g.setAttribute('ex', new THREE.BufferAttribute(a.ex, a.ex.length / (a.p.length / 3))); g.setIndex(new THREE.BufferAttribute(a.i, 1));
  const m = new THREE.Mesh(g, material); m.position.set(cx, 0, cz); m.receiveShadow = true; m.frustumCulled = false; return m;
}
export const groundMesh = (cx, cz, rings, segs, r0, r1, height, material, extra) => groundFrom(groundArrays(cx, cz, rings, segs, r0, r1, height, extra), cx, cz, material);
// merge simple parts into one vertex-coloured geometry. Each part [geometry, colour, optional top colour]
export function merge(parts) {
  const pos = [], nor = [], col = [], ix = []; const c = new THREE.Color();
  for (const [g, a, b] of parts) { const o = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, A = new THREE.Color(a), B = b && new THREE.Color(b); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); c.copy(A); if (B) c.lerp(B, Math.min(1, Math.max(0, (n.getY(i) * 0.5 + 0.5) * 0.6 + (p.getY(i) - y0) / (y1 - y0 + 1e-3) * 0.4))); col.push(c.r, c.g, c.b); }
    if (g.index) for (const i of g.index.array) ix.push(i + o); else for (let i = 0; i < p.count; i++) ix.push(i + o); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(ix); return G;
}
const lump = (r, x, y, z, sx, sy, sz, seed, a = 10, b = 7) => { const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * vnoise(p.getX(i) * 2.1 + seed, p.getY(i) * 2.1 + p.getZ(i) * 1.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g.scale(sx * r, sy * r, sz * r).translate(x, y, z); };
export function treeGeo(seed, lo = false) { const r = rng(seed), A = lo ? 6 : 10, B = lo ? 4 : 7, L = [[new THREE.CylinderGeometry(0.28, 0.5, 4, 5, 1, true).translate(0, 1.6, 0), '#5d4a3f']]; const n = lo ? 3 : 6; for (let i = 0; i < n; i++) { const a = r() * 6.28, q = i ? r.range(1, 2) : 0; L.push([lump(1, Math.cos(a) * q, 4.4 + r.range(0, 2.8) * (i ? 1 : 0.7), Math.sin(a) * q, r.range(1.7, 2.5), r.range(1.5, 2.1), r.range(1.7, 2.5), seed + i, A, B), '#2f5a48', '#8fae52']); } return merge(L); }
// little leaves all over a lump, so its outline is leafy up close
function leaves(r, n, x, y, z, sx, sy, sz, size) { const P = [], N = []; for (let i = 0; i < n; i++) { const u = r.range(-0.45, 1), a = r() * 6.283, c = Math.sqrt(1 - u * u), d = [c * Math.cos(a), u, c * Math.sin(a)], k = r.range(0.93, 1.16), p = [x + d[0] * sx * k, y + d[1] * sy * k, z + d[2] * sz * k], q = () => r.range(-1, 1) * size; const n0 = [d[0] + r.range(-0.4, 0.4), d[1] + r.range(-0.2, 0.5), d[2] + r.range(-0.4, 0.4)], l = Math.hypot(...n0); for (let j = 0; j < 3; j++) { P.push(p[0] + q(), p[1] + q(), p[2] + q()); N.push(n0[0] / l, n0[1] / l, n0[2] / l); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; }
export function leafyTreeGeo(seed, n = 620) { const r = rng(seed), L = [[new THREE.CylinderGeometry(0.26, 0.55, 4.4, 7, 2, true).translate(0, 1.8, 0), '#5d4a3f']], K = 7; for (let i = 0; i < K; i++) { const a = r() * 6.28, q = i ? r.range(1, 2) : 0, x = Math.cos(a) * q, y = 4.4 + r.range(0, 2.8) * (i ? 1 : 0.7), z = Math.sin(a) * q, sx = r.range(1.5, 2.3), sy = r.range(1.3, 1.9), sz = r.range(1.5, 2.3); L.push([lump(1, x, y, z, sx * 0.9, sy * 0.9, sz * 0.9, seed + i, 10, 7), '#2c5644', '#7fa04a'], [leaves(r, n / K | 0, x, y, z, sx, sy, sz, 0.34), '#33604a', '#a3bf58']); } return merge(L); }
export function leafyHedgeGeo(seed, n = 230) { const r = rng(seed); return merge([[lump(1, 0, 0.8, 0, 3.2, 1.35, 1.1, seed, 9, 6), '#2b5542', '#6f9246'], [leaves(r, n, 0, 0.85, 0, 3.4, 1.5, 1.28, 0.26), '#33604a', '#9dba55']]); }
export function cypressGeo(seed) { return merge([[lump(1, 0, 4.6, 0, 1.15, 5, 1.15, seed, 8, 8), '#28503f', '#6e9149']]); }
export const hedgeGeo = seed => merge([[lump(1, 0, 0.8, 0, 3.3, 1.5, 1.25, seed, 6, 4), '#2f5b45', '#7f9f4c']]);
export function wallGeo(seed) { const r = rng(seed), L = []; for (let i = 0; i < 9; i++) L.push([new THREE.BoxGeometry(r.range(0.6, 1), r.range(0.5, 0.65), r.range(0.6, 0.85)).rotateY(r.range(-0.2, 0.2)).translate(-1.9 + (i % 5) * 0.95 + (i > 4 ? 0.45 : 0), i > 4 ? 0.95 : 0.35, 0), ['#a9a595', '#bdb7a2', '#8f9187'][i % 3]]); return merge(L); }
export function houseGeo(seed, { wall = '#efe2c8', roof = '#b1583f', w = 6, d = 5, h = 3.6 } = {}) { const r = rng(seed), R = new THREE.CylinderGeometry(0.02, d * 0.76, 3, 4, 1).rotateY(Math.PI / 4).scale(w / d * 1.02, 1, 1).translate(0, h + 1.5, 0); return merge([[new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), wall], [R, roof, roof], [new THREE.BoxGeometry(0.9, 2.2, 0.9).translate(w * 0.28, h + 2, 0), '#a08f80']]); }
export const plantMat = (o = {}) => applyLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { wrap: 0.5, trans: 0.2, sway: 0.012, rim: 1, ...o });
export function scatter(geo, mat, list, shadow = false) { // list of [x, y, z, scale, turn, scaleY]
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); list.forEach((a, i) => m.setMatrixAt(i, M.compose(P.set(a[0], a[1], a[2]), Q.setFromAxisAngle(Y, a[4] || 0), S.set(a[3], a[3] * (a[5] || 1), a[3])))); m.count = list.length; m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); return m;
}
// Many plants, few triangles: every frame only what the camera can see is packed into one mesh per distance.
// lods: [{ geo, to, shadow }] nearest first. list as for scatter, plus size = rough radius of one plant at scale 1
export class Grove {
  constructor(parent, mat, lods, list, size = 4) {
    this.n = list.length; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); this.m = new Float32Array(this.n * 16); this.p = new Float32Array(this.n * 4);
    list.forEach((a, i) => { M.compose(P.set(a[0], a[1], a[2]), Q.setFromAxisAngle(Y, a[4] || 0), S.set(a[3], a[3] * (a[5] || 1), a[3])).toArray(this.m, i * 16); this.p.set([a[0], a[1] + size * a[3] * 0.5, a[2], size * a[3]], i * 4); });
    this.l = lods.map(o => { const m = new THREE.InstancedMesh(o.geo, mat, Math.max(1, this.n)); m.count = 0; m.frustumCulled = false; m.receiveShadow = !!o.shadow; m.castShadow = !!o.shadow; m.instanceMatrix.usage = THREE.DynamicDrawUsage; parent.add(m); return { m, t: o.to * o.to }; });
  }
  update(camera, planes) {
    const c = camera.position, L = this.l, p = this.p; for (const q of L) q.m.count = 0;
    next: for (let i = 0, o = 0; i < this.n; i++, o += 4) { const x = p[o], y = p[o + 1], z = p[o + 2], r = p[o + 3], d = (x - c.x) ** 2 + (z - c.z) ** 2; let k = 0; while (k < L.length && d > L[k].t) k++; if (k === L.length) continue;
      for (let j = 0; j < 4; j++) { const f = planes[j]; if (f.normal.x * x + f.normal.y * y + f.normal.z * z + f.constant < -r) continue next; }
      const m = L[k].m, a = m.instanceMatrix.array, b = m.count++ * 16, e = i * 16; for (let j = 0; j < 16; j++) a[b + j] = this.m[e + j]; }
    for (const { m } of L) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; } }
  }
}
// the farthest versions: a couple of dozen triangles, same colours
export const tinyTree = seed => merge([[new THREE.CylinderGeometry(0.4, 0.5, 3.4, 3, 1, true).translate(0, 1.4, 0), '#5d4a3f'], [lump(1, 0.5, 5.6, 0, 2.7, 2.3, 2.6, seed, 5, 4), '#2f5a48', '#8fae52'], [lump(1, -1.2, 4.5, 0.6, 1.9, 1.6, 1.9, seed + 2, 5, 3), '#2f5a48', '#8fae52']]);
export const tinyHedge = seed => merge([[lump(1, 0, 0.8, 0, 3.4, 1.55, 1.3, seed, 5, 3), '#2f5b45', '#7f9f4c']]);
export const tinyWall = () => merge([[new THREE.BoxGeometry(4.9, 1.25, 0.75).translate(0, 0.6, 0), '#aaa595']]);
// Birds: two triangles a wing, all in the shader. mode circle: round a centre. mode burst: up and out from uFrom after uT = 0
export function birds(n, seed, { size = 2.2, color = '#3a4450' } = {}) {
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(), v = [], k3 = (...p) => { for (const q of p) v.push(...q); }; // z forward is minus. x is how far out on the wing
  for (const s of [-1, 1]) { k3([0, 0, -0.26], [0, 0, 0.16], [0.5 * s, 0, -0.20], [0, 0, 0.16], [0.5 * s, 0, 0.12], [0.5 * s, 0, -0.20], [0.5 * s, 0, -0.20], [0.5 * s, 0, 0.12], [1.12 * s, 0, 0.16]); }
  k3([0, 0.06, -0.62], [-0.09, 0.02, 0], [0.09, 0.02, 0], [-0.09, 0.02, 0], [0, 0, 0.42], [0.09, 0.02, 0], [0, 0.02, 0.3], [-0.14, 0, 0.66], [0.14, 0, 0.66], [0, 0.06, -0.62], [0, -0.1, -0.1], [0, 0, 0.42]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const f = k => new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * k }, () => r())), k); g.setAttribute('ia', f(4)); g.setAttribute('ib', f(4)); g.instanceCount = n;
  const u = lookUniforms({ uCtr: { value: new THREE.Vector4(0, 0, 0, 80) }, uT: { value: -1 }, uBurst: { value: 0 }, uSize: { value: size }, uCol: { value: new THREE.Color(color) }, uClock: { value: 0 } });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 ia, ib; uniform vec4 uCtr; uniform float uT, uBurst, uSize, uClock; varying vec3 vW; varying float vWh;
      vec3 at(float t){ if (uBurst > 0.5) { float a = ia.x * 6.2832; float s = max(t - ib.x * 0.9, 0.0); float sp = 9.0 + 13.0 * ia.y; vec3 d = vec3(sin(a), 0.0, cos(a)); float turn = s * (ib.y - 0.5) * 0.5; d = vec3(d.x * cos(turn) - d.z * sin(turn), 0.0, d.x * sin(turn) + d.z * cos(turn)); return uCtr.xyz + vec3(sin(a), 0.0, cos(a)) * uCtr.w * (0.75 + 0.3 * ia.z) + d * s * sp + vec3(0.0, (7.0 + 9.0 * ia.w) * s * (1.0 - s * 0.03) + sin(s * 2.0 + ib.z * 6.0) * 1.5 - 2.0, 0.0); }
        float w = 0.16 + 0.05 * ia.y; float a = ia.x * 0.9 + floor(ib.w * 3.0) * 2.1 + t * w; float R = uCtr.w * (0.7 + 0.5 * ia.z); return uCtr.xyz + vec3(sin(a) * R, (ia.w - 0.5) * 34.0 + sin(t * 0.4 + ia.x * 9.0) * 5.0, cos(a) * R); }
      void main(){ float t = uBurst > 0.5 ? uT : uClock; vec3 p = at(t), q = at(t + 0.12); vec3 f = normalize(q - p + 1e-4), rt = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(rt, f); float fl = sin(t * (uBurst > 0.5 ? 17.0 : 8.0) * (0.85 + 0.3 * ib.z) + ib.w * 6.28); if (uBurst < 0.5) fl = mix(0.35, fl, smoothstep(0.1, 0.5, sin(t * 0.7 + ib.z * 20.0)));
        float s = uSize * (0.75 + 0.5 * ib.z) * (uBurst > 0.5 ? smoothstep(0.0, 0.3, t - ib.x * 0.9) * smoothstep(16.0, 10.0, t) : 1.0); float ax = abs(position.x), sg = sign(position.x), a1 = fl * 0.75 + 0.12, a2 = a1 * 0.4 + 0.9 * sin(t * (uBurst > 0.5 ? 17.0 : 8.0) * (0.85 + 0.3 * ib.z) + ib.w * 6.28 - 1.1) * (uBurst > 0.5 ? 1.0 : 0.35); float i1 = min(ax, 0.5), o1 = max(ax - 0.5, 0.0); vec2 wp = vec2(cos(a1), sin(a1)) * i1 + vec2(cos(a2), sin(a2)) * o1; vWh = step(0.72, ib.y); vW = p + (rt * wp.x * sg + up * (wp.y + position.y) - f * position.z) * s; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: LOOK_GLSL + `varying vec3 vW; varying float vWh; uniform vec3 uCol; void main(){ gl_FragColor = vec4(lookGrade(lookAir(mix(uCol, vec3(0.93, 0.90, 0.84), vWh) * (uSkyColor + uSunColor * 0.25), vW)), 1.0);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.userData.u = u; return m;
}
// soft additive lamp glows: list of [x, y, z, size]
export function lamps(list, color = '#ffc26e') { const b = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 4)); g.instanceCount = list.length; const u = lookUniforms({ uCol: { value: new THREE.Color(color) }, uOn: { value: 1 } });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 ia; varying vec2 vU; varying float vK; uniform float uTime; void main(){ vec4 v = viewMatrix * vec4(ia.xyz, 1.0); float s = ia.w * (1.0 + 0.05 * sin(uTime * 3.0 + ia.x)); s = max(s, -v.z * 0.0045); v.z += ia.w * 0.4; vU = position.xy; vK = ia.w / s; v.xy += position.xy * s; gl_Position = projectionMatrix * v; }`, fragmentShader: `varying vec2 vU; varying float vK; uniform vec3 uCol; uniform float uOn; void main(){ float d = length(vU); float a = 0.85 * smoothstep(0.24, 0.10, d) + 0.42 * pow(max(1.0 - d, 0.0), 2.6); gl_FragColor = vec4(uCol * a * uOn * mix(0.55, 1.0, vK), 1.0);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 15; m.userData.u = u; return m; }
