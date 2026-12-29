// The Needles: tall limestone towers with moss and leaning pines, arches to fly under, water falling into cloud.
// Laid out as a slalom round the corridor in route.js. Everything solid is also in `solids` for collide().
import * as THREE from 'three';
import { applyLook, look, lookUniforms, LOOK_GLSL } from '../shared/look.js';
import { rng } from '../shared/rng.js';
import { stub } from './foundry.js';
import { vnoise } from './noise.js';
import { cloudU } from './cloudlook.js';
import { BEATS, CLOUD_Y, FIELD, pathX, pathY } from './route.js';
const BASE_Y = 70;

// colour of the stone, shared with cliffs elsewhere
export const ROCK_COLOR = /* glsl */`
  { vec3 p = lookW; float br = texture2D(uBrush, p.xz * 0.011 + p.y * 0.004).r, dr = texture2D(uBrush, vec2((p.x + p.z) * 0.016, p.y * 0.0022)).r, dr2 = texture2D(uBrush, vec2((p.x - p.z) * 0.05, p.y * 0.006)).r;
    float band = texture2D(uBrush, vec2((p.x + p.z) * 0.0021 + p.y * 0.0007, p.y * 0.0085 + br * 0.03)).g;
    vec3 c = mix(uRockA, uRockB, smoothstep(0.32, 0.68, band * 0.5 + br * 0.5));
    c = mix(c, uRockC, smoothstep(0.52, 0.72, dr) * 0.55); c = mix(c, uRockC * 0.8, smoothstep(0.6, 0.8, dr2) * 0.35);
    float up = lookN.y + (br - 0.5) * 0.9 + (dr2 - 0.5) * 0.5; float m = smoothstep(0.24, 0.42, up);
    float drip = smoothstep(0.50, 0.66, dr) * smoothstep(-0.35, 0.15, up); m = max(m, drip * 0.85);
    vec3 moss = mix(uMossA, uMossB, smoothstep(0.3, 0.7, texture2D(uBrush, p.xz * 0.027 + p.y * 0.01).r)); c = mix(c, moss, m);
    diffuseColor.rgb = c * mix(vec3(0.42, 0.52, 0.56), vec3(1.0), clamp(vAo * 1.15, 0.0, 1.0)); }`;
export const rockUniforms = (a = '#d8ccab', b = '#b9ae92', c = '#7f8778', m1 = '#7fa04a', m2 = '#4f8049') => ({ uBrush: cloudU.uBrush, uCloudMid: cloudU.uCloudMid, uCloudLit: cloudU.uCloudLit, uFoot: { value: 1 }, uBelow: cloudU.uBelow, uRockA: { value: new THREE.Color(a) }, uRockB: { value: new THREE.Color(b) }, uRockC: { value: new THREE.Color(c) }, uMossA: { value: new THREE.Color(m1) }, uMossB: { value: new THREE.Color(m2) } });
export const ROCK_PARS = 'varying float vAo; uniform sampler2D uBrush; uniform vec3 uRockA, uRockB, uRockC, uMossA, uMossB, uCloudMid, uCloudLit; uniform float uFoot, uBelow;';
export function rockMaterial(...cols) { return rockWith({}, cols); }
function rockWith(extra, cols = []) { return applyLook(new THREE.MeshLambertMaterial({ color: '#ffffff', ...(extra.clear ? { transparent: true } : {}) }), { ...extra, rim: 0.8, wrap: 0.25, uniforms: rockUniforms(...cols), vertexPars: 'attribute float ao; varying float vAo;', vertex: 'vAo = ao;', fragmentPars: ROCK_PARS, color: ROCK_COLOR,
  shade: `{ float ft = texture2D(uBrush, lookW.xz * 0.006 + uTime * 0.004).r; outgoingLight = mix(outgoingLight, mix(mix(uCloudMid, uCloudLit, 0.5), lookSky(-lookV), uBelow), smoothstep(${CLOUD_Y + 26}.0, ${CLOUD_Y - 34}.0, lookW.y + (ft - 0.5) * 60.0) * uFoot); }` }); }

// an old pine leaning off a cliff: a trunk that has been fighting the wind, boughs, and pads made of needle sprays with light in their tips
// level 0 close to, 1 a stone's throw off, 2 far: the same tree with less and less in it
export function cliffPine(seed, sprays, level = 0) {
  const r = rng(seed * 31 + 7), pos = [], nor = [], col = [], C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z), bark = C('#4a3a33'), barkL = C('#a08468'), deep = C('#173f38'), mid = C('#3f7a45'), tip = C('#b4c25a'), dry = C('#b98a4e'), t3 = new THREE.Color();
  const tri = (a, b, c, na, ca, cb) => { for (const [p, k] of [[a, ca], [b, ca], [c, cb || ca]]) { pos.push(p.x, p.y, p.z); nor.push(na.x, na.y, na.z); col.push(k.r, k.g, k.b); } };
  const wood = (curve, r0, r1, seg, sides) => { const F = curve.computeFrenetFrames(seg, false), ring = []; for (let i = 0; i <= seg; i++) { const u = i / seg, p = curve.getPoint(u), R = r0 + (r1 - r0) * u; ring.push(Array.from({ length: sides }, (_, j) => { const a = j / sides * 6.283, k = R * (1 + 0.22 * Math.sin(a * 3 + u * 9)), d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); return { p: p.clone().addScaledVector(d, k), n: d, c: bark.clone().lerp(barkL, Math.max(0, d.y * 0.5 + 0.25 + 0.3 * Math.sin(a * 5 + u * 14))) }; })); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const q = [ring[i][j], ring[i][(j + 1) % sides], ring[i + 1][(j + 1) % sides], ring[i + 1][j]]; for (const o of [[0, 1, 2], [0, 2, 3]]) for (const k of o) { const v = q[k]; pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); col.push(v.c.r, v.c.g, v.c.b); } } };
  const lean = r.range(0.35, 0.6), pts = [V(-0.15, -0.8, 0), V(0, 0, 0)]; let x = 0, z = 0; for (let i = 1; i < 5; i++) { x += lean * (i % 2 ? 1.7 : 0.35); z += r.range(-0.5, 0.5); pts.push(V(x, i * 1.62, z)); } const trunk = new THREE.CatmullRomCurve3(pts); wood(trunk, 0.42, 0.13, [9, 4, 3][level], [6, 4, 3][level]);
  // boughs reach out flat, mostly with the wind, and every one carries a few pads
  const pads = [[trunk.getPoint(1).add(V(0.1, 0.35, 0)), 1.75], [trunk.getPoint(0.97).add(V(-0.9, 0.05, 0.6)), 1.15]]; const B = level === 2 ? 4 : 6; for (let i = 0; i < B; i++) { const u = 0.45 + 0.5 * i / (B - 1), p = trunk.getPoint(u), a = i * 2.35 + r.range(-0.4, 0.4), L = r.range(1.7, 2.7) * (1.18 - 0.45 * (u - 0.45)), d = V(Math.cos(a) + 0.25, 0, Math.sin(a)).normalize(), e = p.clone().addScaledVector(d, L).add(V(0, r.range(0.15, 0.55), 0)), m = p.clone().lerp(e, 0.5).add(V(0, -0.22, 0)); const R1 = r.range(1.0, 1.45), R2 = r.range(0.65, 0.95); if (level < 2) wood(new THREE.CatmullRomCurve3([p, m, e]), 0.13, 0.05, level ? 1 : 3, level ? 3 : 4); pads.push([e, R1 * (level === 2 ? 1.12 : 1)]); if (level < 2) pads.push([p.clone().lerp(e, 0.62).add(V(-d.z * 0.7, 0.3, d.x * 0.7)), R2]); }
  const sum = pads.reduce((a, p) => a + p[1] ** 2, 0); for (const [c, R] of pads) { const n = Math.round(sprays * R * R / sum), warm = r.range(0, 0.35), flat = r.range(0.30, 0.42);
    // a dark heart, so no sky shows through
    { const s = new THREE.IcosahedronGeometry(level ? 1.12 : 1, level ? 0 : 1), q = s.attributes.position, up = V(0, 0, 0); const at = i => { const k = 0.74 + 0.16 * vnoise(q.getX(i) * 2 + R * 7, q.getZ(i) * 2); return V(c.x + q.getX(i) * R * k, c.y + q.getY(i) * R * flat * (q.getY(i) < 0 ? 0.55 : 0.9), c.z + q.getZ(i) * R * k); }; for (let i = 0; i < q.count; i += 3) { const A = at(i), D = at(i + 1), E = at(i + 2); up.copy(A).add(D).add(E).divideScalar(3).sub(c); up.y *= 3; up.normalize(); t3.copy(deep).lerp(mid, Math.max(0, up.y) * (level ? 0.85 : 0.55)); if (level === 2) t3.lerp(tip, Math.max(0, up.y) * 0.22); tri(A, D, E, up.clone(), t3.clone()); } }
    for (let i = 0; i < n; i++) { const a = r() * 6.283, h = r() ** 0.6, q = Math.sqrt(r()) * 0.98, w = V(Math.cos(a) * q, (h * 0.95 - 0.12) * Math.sqrt(1.03 - q * q), Math.sin(a) * q), o = V(c.x + w.x * R, c.y + w.y * R * flat * 1.25, c.z + w.z * R), out = V(w.x * 1.1 + r.range(-0.4, 0.4), 0.55 + w.y * 0.7, w.z * 1.1 + r.range(-0.4, 0.4)).normalize(), nn = V(w.x * 0.6, 0.85, w.z * 0.6).normalize(), side = V(-out.z, r.range(-0.3, 0.3), out.x).normalize(), l = r.range(0.28, 0.5) * (0.7 + R * 0.25);
      const lo = t3.copy(deep).lerp(mid, 0.25 + 0.6 * Math.max(0, w.y)).clone(), hi = mid.clone().lerp(tip, 0.25 + 0.6 * Math.max(0, w.y) + r.range(-0.15, 0.15)).lerp(dry, r() < 0.06 ? 0.7 : warm * 0.25);
      for (let j = -1; j <= 1; j++) { const d = out.clone().addScaledVector(side, j * 0.62).normalize(), b = V(-d.z, 0, d.x).normalize().multiplyScalar(0.05 + 0.03 * R); tri(o.clone().sub(b), o.clone().add(b), o.clone().addScaledVector(d, l * (j ? 0.85 : 1.1)), nn, lo, hi); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
export function waterfallMaterial() { // ribbon that always turns to the camera, water in soft falling strands
  return new THREE.ShaderMaterial({ uniforms: lookUniforms({ uBrush: cloudU.uBrush }), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 ia; attribute vec4 ib; varying vec2 vU; varying vec3 vW; varying float vL; void main(){ float t = 1.0 - uv.y; vec3 c = ia.xyz; float L = ia.w; c.y -= t * L; float out1 = sqrt(t) * ib.y; c.xz += ib.zw * out1; vec2 d = normalize(cameraPosition.xz - c.xz); float w = ib.x * (0.55 + 0.75 * t); vW = c + vec3(-d.y, 0.0, d.x) * position.x * w; vU = vec2(position.x * 0.5 + 0.5, t); vL = L; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: LOOK_GLSL + `varying vec2 vU; varying vec3 vW; varying float vL; uniform sampler2D uBrush; void main(){ float y = vU.y * vL; float s = texture2D(uBrush, vec2(vU.x * 0.42 + vW.y * 0.0004, (y - uTime * 34.0) * 0.0042)).r, s2 = texture2D(uBrush, vec2(vU.x * 1.3 + 0.3, (y - uTime * 46.0) * 0.0065)).r;
      float e = abs(vU.x * 2.0 - 1.0); float a = smoothstep(1.0, 0.45, e + (s2 - 0.5) * 0.7) * mix(0.95, 0.45, vU.y) * smoothstep(0.0, 0.012, vU.y) * smoothstep(1.0, 0.78, vU.y) * smoothstep(0.25, 0.55, s * 0.6 + s2 * 0.4 + 0.12 * (1.0 - vU.y));
      vec3 c = mix(uSkyColor * 0.9 + 0.1, vec3(1.0, 0.995, 0.97) * (0.55 + 0.3 * uSunColor), smoothstep(0.35, 0.65, s)); a *= lookClear(vW, 24.0, 44.0); c = lookAir(c, vW); gl_FragColor = vec4(lookGrade(c), a);
      #include <colorspace_fragment>
    }` });
}
export function ribbons(list, mat = waterfallMaterial()) { const b = new THREE.PlaneGeometry(2, 1, 1, 14), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(w => [w.x, w.y, w.z, w.len])), 4)); g.setAttribute('ib', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(w => [w.w, w.out, w.dx, w.dz])), 4)); g.instanceCount = list.length; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 12; return m; }

// [middle x, middle z, half width] of each shape's stone at flying height, as shares of the tower's width
const FAT = [[0.004, 0.023, 0.147], [-0.015, -0.015, 0.151], [0.045, 0.026, 0.183], [-0.038, 0.03, 0.166], [0.028, -0.025, 0.112]];
export class Needles {
  constructor({ quality, foundry }) {
    this.object3d = new THREE.Group(); this.solids = []; const g = this.object3d, r = rng(2024), RES = { low: [38, 22], mid: [54, 28], high: [84, 38] }[quality], mat = rockMaterial(), soft = rockWith({ clear: [24, 44] }), // stone close by melts where it would hide the hill, a true smooth fade
      depth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); // laid down first, so a fading rock shows only its own front
    const B = BEATS[2], S0 = B.from, S1 = B.to, KN = 5; this.S0 = S0; this.S1 = S1; this.pn = ({ low: 230, mid: 300, high: 420 }[quality]) ** 2; this.pf = ({ low: 620, mid: 850, high: 1600 }[quality]) ** 2; this.near = { low: 230, mid: 300, high: 520 }[quality];
    const none = stub(), vf = Array(KN).fill(none), VF = { low: 13, mid: 16, high: 22 }[quality];
    // for collisions: middle and reach of every shape at 24 heights. For planting: places flat enough to stand on
    const profOf = geo => { const L = Array.from({ length: 24 }, () => [9, -9, 9, -9]), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.min(23, Math.max(0, Math.floor(p.getY(i) * 24))), l = L[k]; l[0] = Math.min(l[0], p.getX(i)); l[1] = Math.max(l[1], p.getX(i)); l[2] = Math.min(l[2], p.getZ(i)); l[3] = Math.max(l[3], p.getZ(i)); } return L.map(l => l[0] > l[1] ? null : [(l[0] + l[1]) / 2, (l[2] + l[3]) / 2, (l[1] - l[0] + l[3] - l[2]) / 4]); };
    const spotsOf = (geo, k) => { const p = geo.attributes.position, n = geo.attributes.normal, o = [], q = rng(k + 5); for (let i = 0; i < p.count; i++) if (n.getY(i) > 0.55 && p.getY(i) > 0.5 && q() < 0.5) o.push([p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getZ(i)]); return o; };
    const T = this.towers = []; const add = (x, s, H, thick, k = r.int(0, KN - 1)) => { const t = { x, z: -s, H, w: H * thick, k, r: r() * 6.283 }; T.push(t); return t; };
    // The field, laid out in route.js. FAT: where the stone of each shape sits at flying height and how thick it is, so gaps are true to the metre
    const HALF = 118, put = (x, s, half, H, more) => { const k = r.int(0, KN - 1), F = FAT[k], w = half / F[2], t = add(0, s, H, w / H, k), c = Math.cos(t.r), q = Math.sin(t.r); t.x = x - (F[0] * c + F[1] * q) * w; t.z += (F[0] * q - F[1] * c) * w; Object.assign(t, { near: 1, set: 1, cx: x, half, s, id: 't' + T.length }, more); return t; };
    for (const f of FIELD) { const s = S0 + f.at, c = pathX(s);
      if (f.type === 'split') put(c, s, 50, 400); else if (f.type === 'lone') put(c + f.x, s, r.range(38, 46), r.range(290, 390));
      else if (f.type === 'gate') for (const side of [-1, 1]) { const a = r.range(54, 64), b = r.range(50, 66); put(c + f.gap + side * (HALF + a), s + r.range(-14, 14), a, r.range(350, 470)); put(c + f.gap + side * (HALF + 2 * a + r.range(30, 60) + b), s + r.range(10, 60), b, r.range(300, 450)); } }
    // both banks of the road, out of reach but close enough to feel
    for (let s = S0 + 60, i = 0; s < S1 - 40; s += r.range(95, 150), i++) { const side = i % 2 ? 1 : -1, t = add(0, s, r.range(250, 460), r.range(0.8, 1.2)); t.x = pathX(s) + side * (r.range(275, 340) + t.w * 0.17); t.near = 1; }
    // small mossy stumps well below the belly
    for (let i = 0; i < 16; i++) { const s = r.range(S0 + 60, S1); add(pathX(s) + r.range(-120, 120), s, r.range(140, 152), r.range(1.6, 2.3)); }
    // the crowd behind, thinning into haze
    for (let i = 0; i < 95; i++) { const s = r.range(S0 - 60, S1 + 200), side = r() < 0.5 ? -1 : 1, o = 400 + r() ** 1.5 * 1600; add(pathX(s) + side * o, s, r.range(200, 500) * (1 + o / 5000), r.range(0.65, 1.35)); }
    // nobody may stand in each other. Those that make the course were planted first, so they stay
    this.towers = T.filter((t, i) => t.set || !T.slice(0, i).some(o => Math.hypot(o.x - t.x, o.z - t.z) < (o.w + t.w) * 0.15)); T.forEach((t, i) => { t.id ||= 'r' + i; });
    this.T0 = this.towers.length; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); this.tmp = { M, Q, Y, P, S };
    this.hi = vf.map(geo => this._inst(geo, mat, this.towers.length)); this.melt = vf.map(geo => this._melting(geo, soft, depth, 12)); this.lo = vf.map(geo => this._inst(geo, mat, this.towers.length)); this.vf = vf.map(geo => this._inst(geo, mat, this.towers.length)); this.all = [...this.hi, ...this.lo, ...this.vf, ...this.melt.flat()]; this.midD = { low: 520, mid: 680, high: 1150 }[quality]; g.add(...this.all);
    // arches: the course goes under
    this.arches = []; const ag = none; this.archMesh = this._inst(ag, mat, 2); this.archMesh.count = 2; this.archMelt = this._melting(ag, soft, depth, 2); this.archAt = []; g.add(this.archMesh, ...this.archMelt);
    // the lintel hangs a little above the road's own height, so the hill has to duck
    FIELD.filter(f => f.type === 'arch').forEach((f, i) => { const s = S0 + f.at, W = i ? 405 : 385, H = (pathY(s) + 8 - BASE_Y) / 0.775, dx = (pathX(s + 20) - pathX(s - 20)) / 40, yaw = -Math.atan(dx), x = pathX(s) + f.gap; this.archAt[i] = M.compose(P.set(x, BASE_Y, -s), Q.setFromAxisAngle(Y, yaw), S.set(W, H, W * 0.8)).clone(); this.archMesh.setMatrixAt(i, M); const c = Math.cos(yaw), sn = Math.sin(yaw), w = (u, y) => new THREE.Vector3(x + u * W * c, BASE_Y + y * H, -s - u * W * sn);
      const R = W * 0.12, id = 'arch' + i; this.arches.push({ s, x, H, id, half: W * 0.42, under: BASE_Y + H * 0.775 }); for (const q of [{ a: w(-0.53, 0), b: w(-0.51, 0.9), r: R }, { a: w(0.54, 0), b: w(0.52, 0.82), r: R }, { a: w(-0.5, 0.78), b: w(0, 0.86), r: H * 0.085 }, { a: w(0, 0.86), b: w(0.5, 0.78), r: H * 0.085 }]) this.solids.push({ ...q, id });
      this.towers = this.towers.filter(t => t.set || Math.hypot(t.x - (x - 0.53 * W * c), t.z + s) > 75 + t.w * 0.17 && Math.hypot(t.x - (x + 0.54 * W * c), t.z + s) > 75 + t.w * 0.17); });
    this.course = [...this.towers.filter(t => t.set).map(t => ({ id: t.id, type: 'tower', s: t.s, x: t.cx, r: t.half })), ...this.arches.map(a => ({ id: a.id, type: 'arch', s: a.s, x: a.x, r: a.half, under: a.under }))].sort((a, b) => a.s - b.s);
    this.archMesh.instanceMatrix.needsUpdate = true;
    // pines
    const pm = applyLook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 1, wrap: 0.4, trans: 0.25, sway: 0.03 }), SP = { low: [170, 40], mid: [270, 60], high: [520, 120] }[quality], pg = [3, 8].map(k => cliffPine(k, SP[1], 1)), cm = applyLook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, forceSinglePass: true }), { rim: 0.8, wrap: 0.55, trans: 0.55, sway: 0.03, clear: [24, 44] }); this.pc = ({ low: 90, mid: 140, high: 240 }[quality]) ** 2;
    this.pines = pg.map((geo, k) => { const near = this._inst(geo, pm, 400), far = this._inst(cliffPine(k ? 8 : 3, 0, 2), pm, 900); const close = this._inst(cliffPine(k ? 8 : 3, SP[0]), cm, 60); close.castShadow = quality === 'high'; close.renderOrder = 11; g.add(near, far, close); return { near, far, close, list: [] }; });
    // water
    const water = this.arches.flatMap((a, i) => (i ? [-104, -70, -36, -4, 30, 64, 98] : [-60]).map((o, j) => ({ x: a.x + o, y: BASE_Y + a.H * (0.84 - Math.abs(o) * 0.00035), z: -a.s + 26 + (j % 2) * 5, len: i ? 120 : 90, w: i ? 17 + (j % 3) * 3 : 5, out: 3, dx: 0, dz: 1 }))); /* the second bridge pours right across the way */ this.falls = water; this.water = ribbons(water); g.add(this.water);
    // the far ones first, the title sees them on the horizon and they do for bumping into. Then the fine ones: trees and water stand on the real ledges
    this.towers.forEach(t => { t.prof = Array(24).fill(null); }); this.seenFar = Promise.all(vf.map((_, i) => new Promise(ok => foundry.fine(q => { for (const m of [this.vf[i], this.lo[i], this.hi[i], ...this.melt[i]]) if (m.geometry === none) m.geometry = q; const p = profOf(q); if (!this.planted) for (const t of this.towers) if (t.k === i) t.prof = p; ok(); }, 'tower', i, VF))));
    const inOrder = [...this.towers], fine = []; this.ready = new Promise(ok => { for (let i = 0; i < KN; i++) foundry.fine(q => { this.hi[i].geometry = this.melt[i][0].geometry = this.melt[i][1].geometry = q; fine[i] = q; if (fine.filter(Boolean).length === KN) { this._plant(inOrder, fine.map(profOf), fine.map(spotsOf), water, r, quality); ok(); } }, 'tower', i, RES[0]); });
    for (let i = 0; i < KN; i++) foundry.fine(q => { this.lo[i].geometry = q; }, 'tower', i, RES[1]); foundry.fine(q => { this.archMesh.geometry = this.archMelt[0].geometry = this.archMelt[1].geometry = q; }, 'arch', RES[0] * 0.8 | 0);
    this.towers.sort((a, b) => b.z - a.z);
  }
  _plant(towers, prof, spots, water, r, quality) {
    const { P, Q, Y, S } = this.tmp, pl = [[], []];
    for (const t of towers) { const a = spots[t.k]; if (!a.length) continue; const n = Math.round((t.near ? 20 : 8) * (quality === 'low' ? 0.45 : quality === 'mid' ? 0.75 : 1)), c = Math.cos(t.r), s = Math.sin(t.r); for (let i = 0; i < n; i++) { const q = a[r.int(0, a.length - 1)], x = q[0] * t.w, z = q[2] * t.w, k = r.range(1.5, 3.1) * (t.near ? 1 : 1.35), yw = Math.atan2(-(q[4] * c - q[3] * s), q[3] * c + q[4] * s); pl[r() < 0.5 ? 0 : 1].push([t.x + x * c + z * s, BASE_Y + q[1] * t.H - 0.6, t.z - x * s + z * c, k, yw + r.range(-0.6, 0.6)]); } }
    pl.forEach((L, k) => { this.pines[k].list = L.map(p => ({ x: p[0], y: p[1], z: p[2], m: new THREE.Matrix4().compose(P.set(p[0], p[1], p[2]), Q.setFromAxisAngle(Y, p[4]), S.setScalar(p[3])) })); });
    const falls = []; for (const t of towers) if (t.near && t.H > 260 && r() < 0.5) { const side = Math.sign(pathX(-t.z) - t.x), a = r.range(-0.2, 0.9), dx = side * Math.cos(a), dz = Math.sin(a), h = r.range(0.62, 0.82), l = prof[t.k][Math.floor(h * 24)]; if (!l) continue; const c = Math.cos(t.r), s = Math.sin(t.r), cx = l[0] * t.w * c + l[1] * t.w * s, cz = -l[0] * t.w * s + l[1] * t.w * c, R = l[2] * t.w; falls.push({ x: t.x + cx + dx * R * 0.92, y: BASE_Y + h * t.H, z: t.z + cz + dz * R * 0.92, len: BASE_Y + h * t.H - (CLOUD_Y - 25), w: r.range(4.5, 9), out: R * 0.22 + 5, dx, dz }); }
    this.falls = [...falls, ...water]; const w = ribbons(this.falls, this.water.material); this.water.geometry = w.geometry;
    for (const t of towers) t.prof = prof[t.k]; this.planted = true;
  }
  _inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; return m; }
  // two meshes that share their places: the first only marks depth, the second paints the stone with a see-through edge
  _melting(geo, soft, depth, n) { const a = this._inst(geo, depth, n), b = this._inst(geo, soft, n); b.instanceMatrix = a.instanceMatrix; a.renderOrder = 9; b.renderOrder = 10; a.visible = b.visible = false; return [a, b]; }
  // could any of it stand between the camera and the hill, or right at the lens? Same lane as lookClear in look.js, a little generous
  _between(c, x, z, r) { const h = look.uHill.value; if (h.w < 0.01) return false; const dx = h.x - c.x, dz = h.z - c.z, u = Math.min(1, Math.max(0, ((x - c.x) * dx + (z - c.z) * dz) / Math.max(1, dx * dx + dz * dz))); return Math.hypot(c.x + dx * u - x, c.z + dz * u - z) < 90 + r; }
  seen(x, y, z, r) { const P = this.planes; for (let j = 0; j < 4; j++) { const f = P[j]; if (f.normal.x * x + f.normal.y * y + f.normal.z * z + f.constant < -r) return false; } return true; }
  update(camera, s, planes) {
    this.planes = planes;
    const on = s > this.S0 - 3600 && s < this.S1 + 500; this.object3d.visible = on; if (!on) return; const c = camera.position, { M, Q, Y, P, S } = this.tmp, e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10];
    for (const m of this.all) m.count = 0; const first = this.planted && (this.tried = (this.tried || 0) + 1) < 4; // the fade is met once while everybody still sleeps, so it never stutters later
    for (const t of this.towers) { const dx = t.x - c.x, dz = t.z - c.z, d = Math.hypot(dx, dz); if (dx * fx + dz * fz < -t.w * 0.3 - 30) continue; if (!this.seen(t.x, BASE_Y + t.H / 2, t.z, t.H * 0.62)) continue; if (d > 3400 + (t.near ? 600 : 0)) continue; M.compose(P.set(t.x, BASE_Y, t.z), Q.setFromAxisAngle(Y, t.r), S.set(t.w, t.H, t.w)); const [pre, soft] = this.melt[t.k]; if (pre.count < 12 && (d < this.near && this._between(c, t.x, t.z, t.w * 0.35) || first && !pre.count)) { pre.setMatrixAt(pre.count++, M); soft.count = pre.count; continue; }
      const m = (d < this.near ? this.hi : d < this.midD ? this.lo : this.vf)[t.k]; m.setMatrixAt(m.count++, M); }
    { const m = this.archMesh, [pre, soft] = this.archMelt; m.count = pre.count = 0; this.arches.forEach((a, i) => { const h = look.uHill.value, q = first || h.w > 0.01 && -a.s < c.z + 130 && -a.s > h.z - 130 ? pre : m; q.setMatrixAt(q.count++, this.archAt[i]); }); soft.count = pre.count; for (const q of [m, pre, soft]) { q.visible = q.count > 0; q.instanceMatrix.needsUpdate = true; } }
    for (const q of this.pines) { q.near.count = q.far.count = q.close.count = 0; for (const o of q.list) { const dx = o.x - c.x, dz = o.z - c.z; if (dx * fx + dz * fz < 0) continue; const d = dx * dx + dz * dz; if (!this.seen(o.x, o.y, o.z, 14)) continue; const m = d < this.pc && q.close.count < 60 ? q.close : d < this.pn ? q.near : d < this.pf ? q.far : null; if (m && m.count < m.instanceMatrix.count) m.setMatrixAt(m.count++, o.m); } q.near.instanceMatrix.needsUpdate = q.far.instanceMatrix.needsUpdate = q.close.instanceMatrix.needsUpdate = true; }
    for (const m of this.all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  // nearest solid to a ball. Returns out with dist (clearance), push, normal
  collide(p, rad, out) {
    for (const t of this.towers) { const dx = p.x - t.x, dz = p.z - t.z; if (dx * dx + dz * dz > (t.w * 0.35 + rad + 260) ** 2) continue; const y = (p.y - BASE_Y) / t.H, k = Math.min(23, Math.max(0, Math.floor(y * 24))); let l = t.prof[k], i = k; while (!l && i > 0) l = t.prof[--i]; if (!l) continue;
      const c = Math.cos(t.r), s = Math.sin(t.r), cx = (l[0] * c + l[1] * s) * t.w, cz = (-l[0] * s + l[1] * c) * t.w, R = l[2] * t.w * 0.93, ex = dx - cx, ez = dz - cz, h = Math.hypot(ex, ez) || 1e-3, over = Math.max(0, p.y - (BASE_Y + (i + 1) / 24 * t.H)); const hx = Math.max(0, h - R), d = over > 0 ? Math.hypot(hx, over) : h - R; hit(out, t.id, d - rad, over > 0 && d > 1e-3 ? ex / h * hx / d : ex / h, over > 0 && d > 1e-3 ? over / d : 0, over > 0 && d > 1e-3 ? ez / h * hx / d : ez / h); }
    for (const q of this.solids) { const ax = q.b.x - q.a.x, ay = q.b.y - q.a.y, az = q.b.z - q.a.z, px = p.x - q.a.x, py = p.y - q.a.y, pz = p.z - q.a.z, u = Math.min(1, Math.max(0, (px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az))), ex = px - ax * u, ey = py - ay * u, ez = pz - az * u, h = Math.hypot(ex, ey, ez) || 1e-3; if (h > rad + q.r + 260) continue; hit(out, q.id, h - q.r - rad, ex / h, ey / h, ez / h); }
    return out;
  }
}
export function hit(out, id, d, nx, ny, nz) { if (d < out.dist) { out.dist = d; out.id = id; out.normal.set(nx, ny, nz); } }
