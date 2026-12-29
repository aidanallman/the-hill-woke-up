// Small things that live on the dragon: grass and heather that lie down in the wind, roots and a mossy beard that swing,
// breath at the nostrils, and the clods that rain off when it wakes.
import * as THREE from 'three';
import { applyLook, look, lookUniforms, LOOK_GLSL } from '../shared/look.js';
import { rng } from '../shared/rng.js';
import { backR, backHeight } from '../shared/back.js';
import { footprint } from '../village/plan.js';
import { BONES, HEAD_BONE, HEAD, EYE } from './rig.js';
import { COMMON, sharedTiles, srgb as c } from './materials.js';
import { clamp, lerp, drift } from './flight.js';

const COUNT = { low: 650, mid: 1300, high: 2300 };
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();

// ---- grass
function clump(blades, seed, thin = 1) { // a few bent blades, y is along the ground's normal
  const r = rng(seed), P = [], T = [], I = [];
  for (let b = 0; b < blades; b++) { const a = b / blades * 6.283 + r() * 0.8, d = r.range(0.05, 0.34), h = r.range(0.6, 1), wd = r.range(0.09, 0.15) * thin, lean = r.range(0.25, 0.6), ca = Math.cos(a), sa = Math.sin(a), o = P.length / 3; for (const [t, ww] of [[0, 1], [0.55, 0.8], [1, 0]]) { const x = d + lean * t * t * h, y = t * h * (1 - 0.18 * t), side = ww * wd; if (ww) { P.push(ca * x - sa * side, y, sa * x + ca * side, ca * x + sa * side, y, sa * x - ca * side); T.push(t, t); } else { P.push(ca * x, y, sa * x); T.push(1); } } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  return { P, T, I };
}
function tufts(body, skeleton, u, quality) {
  const g = body.geometry, P = g.attributes.position.array, M = g.attributes.aMat.array, N = g.attributes.normal, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, I = g.index.array, r = rng(77), n = I.length / 3, cum = new Float32Array(n); let tot = 0;
  const area = (a, b, d) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[a * 3], vy = P[d * 3 + 1] - P[a * 3 + 1], vz = P[d * 3 + 2] - P[a * 3 + 2]; return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; };
  for (let t = 0; t < n; t++) { const a = I[t * 3], b = I[t * 3 + 1], d = I[t * 3 + 2], gr = (M[a * 4] + M[b * 4] + M[d * 4]) / 765, x = (P[a * 3] + P[b * 3] + P[d * 3]) / 3, y = P[a * 3 + 1], z = (P[a * 3 + 2] + P[b * 3 + 2] + P[d * 3 + 2]) / 3, R = backR(x, z); let k = gr < 0.5 ? 0 : 1; if (k) { const edge = Math.exp(-(((gr - 0.6) / 0.1) ** 2)); k = R < 0.93 && y > 0 ? 0.42 * (1 - footprint(x, z)) : 0.8 + 2.6 * edge + (R > 0.93 && R < 1.25 ? 1.6 : 0); if (z < -76) k *= 0.6; } tot += area(a, b, d) * k; cum[t] = tot; }
  const count = COUNT[quality] || COUNT.high, A = { iPos: new Float32Array(count * 4), iRot: new Float32Array(count * 4), normal: new Float32Array(count * 3), si: new Uint8Array(count * 4), sw: new Uint8Array(count * 4) };
  for (let i = 0; i < count; i++) {
    const s = r() * tot; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m + 1; else hi = m; } let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const vs = [I[lo * 3], I[lo * 3 + 1], I[lo * 3 + 2]], ws = [1 - a - b, a, b];
    let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0, gr = 0, he = 0; vs.forEach((k, j) => { x += P[k * 3] * ws[j]; y += P[k * 3 + 1] * ws[j]; z += P[k * 3 + 2] * ws[j]; nx += N.getX(k) * ws[j]; ny += N.getY(k) * ws[j]; nz += N.getZ(k) * ws[j]; gr += M[k * 4] / 255 * ws[j]; he += M[k * 4 + 1] / 255 * ws[j]; });
    const l = Math.hypot(nx, ny, nz) || 1, R = backR(x, z), hill = R < 0.93 && y > 0, near = vs[ws.indexOf(Math.max(...ws))]; let size = hill ? r.range(0.45, 0.95) * (1 - 0.6 * footprint(x, z)) : r.range(1.0, 2.1); if (z < -70) size *= 0.75; if (z > 45) size *= 0.7;
    A.iPos.set([x - nx / l * 0.12, y - ny / l * 0.12, z - nz / l * 0.12, size], i * 4); const an = r() * 6.283; A.iRot.set([Math.cos(an), Math.sin(an), r(), he > 0.35 && r() < 0.8 ? 1 : 0], i * 4); A.normal.set([nx / l, ny / l, nz / l], i * 3); for (let j = 0; j < 4; j++) { A.si[i * 4 + j] = SI[near * 4 + j]; A.sw[i * 4 + j] = SW[near * 4 + j]; }
  }
  const geo = new THREE.InstancedBufferGeometry(), bl = clump(quality === 'low' ? 4 : 5, 5); geo.setAttribute('position', new THREE.Float32BufferAttribute(bl.P, 3)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(bl.T, 1)); geo.setIndex(bl.I);
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(A.iPos, 4)); geo.setAttribute('iRot', new THREE.InstancedBufferAttribute(A.iRot, 4)); geo.setAttribute('normal', new THREE.InstancedBufferAttribute(A.normal, 3)); geo.setAttribute('skinIndex', new THREE.InstancedBufferAttribute(A.si, 4)); geo.setAttribute('skinWeight', new THREE.InstancedBufferAttribute(A.sw, 4, true)); geo.instanceCount = count; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 130);
  const mat = applyLook(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { rim: 0.8, wrap: 0.55, uniforms: { ...u, ...sharedTiles() },
    vertexPars: 'attribute vec4 iPos, iRot; attribute float aT; varying float vT; varying vec4 vI; varying vec3 vP; uniform float uAir;',
    vertex: /* glsl */`{ vec3 nn = normalize(normal), tx = normalize(cross(nn, vec3(0.0, 0.31, 1.0))), tz = cross(tx, nn); vec3 p = position; p.xz = vec2(p.x * iRot.x - p.z * iRot.y, p.x * iRot.y + p.z * iRot.x);
      float gust = sin(uTime * (5.0 + iRot.z * 3.0) + iPos.z * 0.33 + iPos.x * 0.21) * 0.6 + sin(uTime * 2.1 - iPos.z * 0.12) * 0.4, lie = aT * aT * (0.25 + 0.62 * min(uAir, 1.6) + gust * 0.22 * (0.35 + uAir));
      vec3 o = tx * p.x + nn * p.y + tz * p.z; vec3 back = vec3(0.0, 0.0, 1.0) - nn * nn.z; o += back * lie * 0.9 - nn * lie * lie * 0.28; transformed = iPos.xyz + o * iPos.w; vT = aT; vI = iRot; vP = iPos.xyz; }`,
    fragmentPars: 'varying float vT; varying vec4 vI; varying vec3 vP;' + COMMON,
    color: /* glsl */`vec3 g0 = turfColor(vP.xz + vec2(0.0, vP.y * 0.8), vI.w, 1.0, lookN); g0 *= mix(0.8, 1.22, vT) * mix(0.9, 1.1, vI.z); g0 = mix(g0, mix(${c('#9c6a9a')}, ${c('#dba4c6')}, vI.z), vI.w * smoothstep(0.45, 0.8, vT)); g0 = mix(g0, ${c('#d7cf74')}, smoothstep(0.6, 1.0, vT) * 0.4 * (1.0 - vI.w)); diffuseColor.rgb = g0;
      lookN = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz);` });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.bind(skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}

// ---- roots and beard: little ropes in the slipstream
class Strands {
  constructor(body, bones, quality) {
    const r = rng(31), g = body.geometry, P = g.attributes.position.array, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, n = P.length / 3; this.n = 7; this.list = [];
    const add = (x, y, z, len, rad, kind) => { let best = 1e9, k = 0; for (let i = 0; i < n; i++) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < best) { best = d; k = i; } } let bi = 0; for (let j = 1; j < 4; j++) if (SW[k * 4 + j] > SW[k * 4 + bi]) bi = j; const b = SI[k * 4 + bi], o = new THREE.Vector3(P[k * 3], P[k * 3 + 1] + (y < P[k * 3 + 1] ? 0.3 : -0.2), P[k * 3 + 2]); o.sub(new THREE.Vector3(...BONES[b].slice(2))); this.list.push({ bone: bones[b], o, len, rad, kind, seed: r() * 20, p: null }); };
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2; add(a * 3.4, 1.5, -90.5 + Math.abs(a) * 9 + r() * 0.8, (4.6 - 2.2 * Math.abs(a)) * r.range(0.8, 1.15), 0.3, 1); }
    const nR = quality === 'low' ? 8 : 15; for (let i = 0; i < nR; i++) { const s = i % 2 ? 1 : -1, z = lerp(-24, 25, i / (nR - 1)) + r.range(-1.5, 1.5); add(s * r.range(9, 19), r.range(-15, -8), z, r.range(5, 12), r.range(0.24, 0.42), 0); }
    for (let i = 0; i < 4; i++) add(r.range(-2, 2), -14, 33 + i * 6, r.range(3, 6.5), 0.22, 0);
    const R = 5, vc = this.list.length * this.n * R, geo = this.geo = new THREE.BufferGeometry(), col = new Float32Array(vc * 3), I = []; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const A = new THREE.Color('#7a6242'), B = new THREE.Color('#a98f62'), C = new THREE.Color('#7f9a48'), D = new THREE.Color('#b7c069'), t = new THREE.Color(); this.list.forEach((s, l) => { for (let j = 0; j < this.n; j++) for (let i = 0; i < R; i++) { const o = l * this.n * R + j * R + i; t.lerpColors(s.kind ? C : A, s.kind ? D : B, j / (this.n - 1)); if (!s.kind && (j + l) % 3 === 0) t.lerp(C, 0.6); col.set([t.r, t.g, t.b], o * 3); if (j < this.n - 1) { const a = o, b = l * this.n * R + j * R + (i + 1) % R; I.push(a, b, a + R, b, b + R, a + R); } } });
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(I); this.R = R; this.mesh = new THREE.Mesh(geo, applyLook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0.9, wrap: 0.5 })); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  update(dt, flight, dragon) {
    const n = this.n, root = dragon.object3d, inv = q.copy(root.quaternion).invert().clone(), P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array, T = dragon.time, h = Math.min(dt, 1 / 30), vx = flight.vel.x, vy = flight.vel.y, vz = flight.vel.z, floor = dragon.perf && dragon.perf.ground > 0.5 && flight.script ? flight.script.oy - root.position.y + 0.3 : -1e9;
    root.updateMatrixWorld(true); let o = 0; const ax = new THREE.Vector3();
    for (const s of this.list) {
      v.copy(s.o); s.bone.localToWorld(v).sub(root.position); const L = s.len / (n - 1); if (!s.p || flight.jumped) s.p = Array.from({ length: n }, (_, i) => ({ x: v.x, y: v.y - i * L, z: v.z, ox: v.x, oy: v.y - i * L, oz: v.z }));
      const p = s.p; if (dt > 0) { const k = Math.exp(-h * 1.6), dr = 0.95;
        for (let i = 1; i < n; i++) { const e = p[i], gust = 1 + 0.35 * Math.sin(T * 7 + s.seed - i * 0.9) + 0.25 * drift(T * 3, s.seed); const x = e.x + (e.x - e.ox) * k, y = e.y + (e.y - e.oy) * k, z = e.z + (e.z - e.oz) * k; e.ox = e.x; e.oy = e.y; e.oz = e.z; const f = h * h; e.x = x + (-vx * dr * gust + Math.cos(T * 5 + s.seed + i) * 4) * f; e.y = y + (-30 - vy * dr * gust + Math.sin(T * 6 + s.seed - i) * 5) * f; e.z = z + (-vz * dr * gust) * f; }
        for (let it = 0; it < 5; it++) { p[0].x = v.x; p[0].y = v.y; p[0].z = v.z; for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, c0 = (d - L) / d * (i === 1 ? 1 : 0.5); b.x -= dx * c0; b.y -= dy * c0; b.z -= dz * c0; if (i > 1) { a.x += dx * c0; a.y += dy * c0; a.z += dz * c0; } if (b.y < floor) b.y = floor; } } }
      for (let j = 0; j < n; j++) { const a = p[Math.max(0, j - 1)], b = p[Math.min(n - 1, j + 1)]; ax.set(b.x - a.x, b.y - a.y, b.z - a.z).applyQuaternion(inv).normalize(); w.set(p[j].x, p[j].y, p[j].z).applyQuaternion(inv); const rad = s.rad * (j === n - 1 ? 0.12 : 1 - j / n * 0.72); const ux = Math.abs(ax.x) > 0.8 ? 0 : 1, uy = 1 - ux; let sx = ax.y * 0 - ax.z * uy, sy = ax.z * ux, sz = ax.x * uy - ax.y * ux; const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l; const tx = ax.y * sz - ax.z * sy, ty = ax.z * sx - ax.x * sz, tz = ax.x * sy - ax.y * sx;
        for (let i = 0; i < this.R; i++) { const g = i / this.R * 6.283, cs = Math.cos(g), sn = Math.sin(g), nx = sx * cs + tx * sn, ny = sy * cs + ty * sn, nz = sz * cs + tz * sn; N[o] = nx; P[o++] = w.x + nx * rad; N[o] = ny; P[o++] = w.y + ny * rad; N[o] = nz; P[o++] = w.z + nz * rad; } }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

// ---- breath: a few soft puffs, in world space (the owner adds .world to the scene through the dragon's group)
class Breath {
  constructor() {
    const N = this.N = 16, g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = N;
    this.p = Array.from({ length: N }, () => ({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 })); this.i = 0; this.acc = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: lookUniforms(), vertexShader: 'attribute vec4 iA; attribute vec2 iB; varying vec2 vQ; varying vec3 vWp; varying vec2 vB; void main(){ vec4 mv = viewMatrix * vec4(iA.xyz, 1.0); float c=cos(iB.y), s=sin(iB.y); mv.xy += mat2(c,s,-s,c) * position.xy * iA.w; vQ = position.xy; vB = iB; vWp = iA.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: LOOK_GLSL + 'varying vec2 vQ; varying vec3 vWp; varying vec2 vB; void main(){ float r = length(vQ); float n = sin(vQ.x*3.1+vB.y*5.)*sin(vQ.y*2.7+vB.y*3.)*.18; float a = smoothstep(1.0, 0.1, r + n) * vB.x; if (a < .003) discard; vec3 c = mix(uSkyColor, uSunColor, .55) * .85 + .15; gl_FragColor = vec4(lookGrade(lookAir(c, vWp)), a);\n#include <colorspace_fragment>\n}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    this.mesh.matrixAutoUpdate = false; this.mesh.matrixWorldAutoUpdate = false;
  }
  update(dt, flight, dragon) {
    const out = clamp(-Math.cos(dragon.time * lerp(1.9, 1.25, dragon.pose.sleep) + 0.6), 0, 1), air = flight.speed / 45, snort = dragon.perf && dragon.perf.snort || 0, rate = (out > 0.45 ? 3.2 : 0) + snort * 16; this.acc += dt * rate;
    while (this.acc > 1) { this.acc -= 1; const p = this.p[this.i = (this.i + 1) % this.N], s = this.i % 2 ? 1 : -1, h = dragon.bones[HEAD_BONE]; v.set(3.6 * s, 2.2, -24.8); h.localToWorld(v); w.set(1.6 * s, -0.5, -3.4 - snort * 7).transformDirection(h.matrixWorld).multiplyScalar(3.4 + snort * 8); p.x = v.x; p.y = v.y; p.z = v.z; p.vx = flight.vel.x * 0.93 + w.x; p.vy = flight.vel.y * 0.93 + w.y; p.vz = flight.vel.z * 0.93 + w.z; p.t = 0; p.life = lerp(2.4, 1.1, clamp(air, 0, 1)); p.s = 0.7 + snort * 0.6; }
    const A = this.a.array, B = this.b.array; this.p.forEach((p, i) => { p.t += dt; const k = Math.min(1, p.t / p.life), d = Math.exp(-dt * 1.4); p.vx *= d; p.vy = p.vy * d + dt * 0.7; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; A.set([p.x, p.y, p.z, p.s * (0.8 + k * 3.2)], i * 4); B.set([k >= 1 ? 0 : 0.34 * Math.sin(Math.PI * Math.sqrt(k)) * (1 - k * 0.4), i * 1.7 + p.t * 0.5], i * 2); }); this.a.needsUpdate = this.b.needsUpdate = true;
  }
}

// ---- clods of turf that slide off neck, tail and wings as it wakes
class Clods {
  constructor(u) {
    const N = this.N = 110, g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, col = new Float32Array(P.count * 3), a = new THREE.Color('#8aa648'), b = new THREE.Color('#7b5a3c'), r = rng(9); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.22 * Math.sin(x * 5 + z * 3) * Math.cos(y * 4 + x * 2); P.setXYZ(i, x * k, y * (y > 0 ? 0.42 : 0.75) * k, z * k); const t = y > 0.05 ? a : b; col.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, applyLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { wrap: 0.45 }), N); this.lp = {}; this.cols = [new THREE.Color(1, 1, 1), new THREE.Color(3.2, 3.6, 4)]; for (let i = 0; i < N; i++) this.mesh.setColorAt(i, this.cols[0]); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.matrixWorldAutoUpdate = false; this.p = []; this.r = r; this.acc = 0;
  }
  spawn(pos, vel, s, spread = 1, dew = false) { if (this.p.length >= this.N) this.p.shift(); const r = this.r; this.p.push({ x: pos.x, y: pos.y, z: pos.z, vx: vel.x + r.range(-3, 3) * spread, vy: vel.y + r.range(-1, 3) * spread, vz: vel.z + r.range(-3, 3) * spread, dew, s, a: r() * 6, b: r() * 6, w: r.range(-3, 3), t: 0 }); }
  update(dt, flight, dragon) {
    const perf = dragon.perf, r = this.r; if (perf && perf.kind === 'wake' && dt > 0) {
      const t = perf.t, rate = (t > 1.9 && t < 4.6 ? 26 : 0) + (t > 4.9 && t < 6.2 ? 30 : 0); this.acc += rate * dt;
      while (this.acc > 1) { this.acc--; const k = r(); if (k < 0.5 && t < 4.6) { const b = dragon.bones[2 + r.int(1, 7)]; v.set(r.range(-6, 6), r.range(2, 6), r.range(-5, 3)); b.localToWorld(v); w.set(0, 1, 0); } else { const s = r() < 0.5 ? 0 : 1, a = dragon.wings.wrists[s], f = r(), sx = s ? -1 : 1; v.set(lerp(18 * sx, a[0], f), lerp(-3, a[1], f), lerp(-10, a[2], f) + r.range(0, 22)); dragon.object3d.localToWorld(v); w.set(0, 3, 0); } this.spawn(v, w.addScaledVector(flight.vel, 0.6), r.range(0.45, 1.7) * (r() < 0.15 ? 1.6 : 1)); }
    }
    if (perf && perf.crumbs > 0 && dt > 0) { this.acc2 = (this.acc2 || 0) + dt * 46 * perf.crumbs; while (this.acc2 > 1) { this.acc2--; dragon.eyes.lidPoint(r() < 0.7 ? 2 : 3, r.range(0.1, 0.9), r.range(0, 0.25), 0.6, this.lp); v.set(this.lp.x, this.lp.y, this.lp.z); dragon.bones[HEAD_BONE].localToWorld(v); w.set(this.lp.nx, this.lp.ny + 0.3, this.lp.nz).transformDirection(dragon.bones[HEAD_BONE].matrixWorld).multiplyScalar(r.range(0.4, 1.6)); const dew = r() < 0.4; this.spawn(v, w, dew ? r.range(0.05, 0.1) : r.range(0.05, 0.2), 0.12, dew); } }
    const G = flight.script ? flight.script.oy : -1e9; this.p = this.p.filter(p => p.t < 7); let i = 0; const e = new THREE.Euler();
    for (const p of this.p) { p.t += dt; p.vy -= 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < G + p.s * 0.3 && p.vy < 0) { p.y = G + p.s * 0.3; p.vy *= -0.22; p.vx *= 0.55; p.vz *= 0.55; p.w *= 0.5; } p.a += p.w * dt; p.b += p.w * 0.7 * dt; const s = p.s * Math.min(1, (7 - p.t) * 1.2); m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.a, p.b, 0)), w.set(s, s, s)); this.mesh.setColorAt(i, this.cols[p.dew ? 1 : 0]); this.mesh.setMatrixAt(i++, m4); }
    this.mesh.count = i; this.mesh.visible = i > 0; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---- overgrowth on the sleeping head: grass and flowers over lids and snout, and a small tree on each horn. All of it lets go on waking.
class Overgrowth {
  constructor(dragon, quality) {
    const g = dragon.body.geometry, P = g.attributes.position.array, N = g.attributes.normal, r = rng(52), k = { low: 0.45, mid: 0.75, high: 1 }[quality], S = [], F = []; this.eyes = dragon.eyes; const cand = []; for (let i = 0; i < P.length / 3; i++) if (P[i * 3 + 2] < -69 && P[i * 3 + 1] > 7.5 && N.getY(i) > -0.5) cand.push(i);
    const row = (x, y, z, nx, ny, nz, size, kind) => { const a = r() * 6.283; return { p: [x, y, z, size], r: [Math.cos(a), Math.sin(a), r(), kind], n: [nx, ny, nz] }; };
    // lids first, they move
    this.lid = []; for (let i = 0; i < 330 * k; i++) { const l = r() < 0.8 ? r.int(2, 3) : r.int(0, 1), rim = i % 5 < 2; this.lid.push({ l, b: r.range(0.08, 0.92), k: rim ? r.range(0.02, 0.12) : r.range(0.12, 0.85), s: rim ? r.range(0.65, 1.0) : r.range(0.4, 0.75) }); S.push(row(0, 0, 0, 0, 1, 0, 1, r() < 0.12 ? 1 : 0)); }
    this.lidF = []; for (let i = 0; i < 46 * k; i++) { this.lidF.push({ l: r() < 0.8 ? r.int(2, 3) : r.int(0, 1), b: r.range(0.12, 0.88), k: r.range(0.06, 0.8), s: r.range(0.13, 0.24) }); F.push(row(0, 0, 0, 0, 1, 0, 1, r())); }
    for (let i = 0; i < 900 * k; i++) { const v0 = cand[r.int(0, cand.length - 1)], x = P[v0 * 3], y = P[v0 * 3 + 1] - HEAD[0], z = P[v0 * 3 + 2] - HEAD[1], e = Math.hypot(Math.abs(x) - EYE[0], y + HEAD[0] - 11.5, z + HEAD[1] + 79.6); if (e < 3.2) continue; S.push(row(x, y, z, N.getX(v0), N.getY(v0), N.getZ(v0), e < 5.4 ? r.range(0.6, 1.0) : r.range(0.6, 1.25), r() < 0.16 ? 1 : 0)); }
    for (let i = 0; i < 150 * k; i++) { const v0 = cand[r.int(0, cand.length - 1)]; const x = P[v0 * 3], y = P[v0 * 3 + 1] - HEAD[0], z = P[v0 * 3 + 2] - HEAD[1]; if (Math.hypot(Math.abs(x) - EYE[0], y + HEAD[0] - 11.5, z + HEAD[1] + 79.6) < 3.2) continue; F.push(row(x, y, z, N.getX(v0), N.getY(v0), N.getZ(v0), r.range(0.14, 0.28), r())); }
    for (const s of [1, -1]) for (let i = 0; i < 230 * k; i++) { const u = r() * 2 - 1, a = r() * 6.283, q0 = Math.sqrt(1 - u * u), d = [Math.cos(a) * q0, u * 0.9 + 0.1, Math.sin(a) * q0], [cx, cy, cz, cr] = [[11.6, 24.4, -60.2, 3.9], [11.0, 21.6, -62.4, 3.3], [9.4, 19.6, -65.4, 2.5]][i % 7 < 4 ? 0 : i % 7 < 6 ? 1 : 2], R = cr * (0.45 + 0.55 * Math.sqrt(r())); S.push(row(s * (cx + d[0] * R), cy - HEAD[0] + d[1] * R, cz - HEAD[1] + d[2] * R, s * d[0], d[1], d[2], r.range(0.9, 1.6), 2)); }
    const inst = (L, geo) => { const set = (n, k2, c2) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(o => o[k2])), c2); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, at); }; set('iPos', 'p', 4); set('iRot', 'r', 4); set('normal', 'n', 3); geo.instanceCount = L.length; return geo; };
    const bl = clump(7, 12, 0.55), gg = new THREE.InstancedBufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(bl.P, 3)); gg.setAttribute('aT', new THREE.Float32BufferAttribute(bl.T, 1)); gg.setIndex(bl.I);
    const fp = [], ft = [], fi = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, at = (w0, R, y) => fp.push(Math.cos(a + w0) * R, y, Math.sin(a + w0) * R), o = i * 5; at(0, 0.12, 0.95); at(-0.55, 0.62, 1.06); at(0.55, 0.62, 1.06); at(-0.3, 1, 1.12); at(0.3, 1, 1.12); ft.push(0.6, 0.8, 0.8, 1, 1); fi.push(o, o + 2, o + 1, o + 1, o + 2, o + 3, o + 2, o + 4, o + 3); } { const o = fp.length / 3; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; fp.push(Math.cos(a) * 0.3, 1.04, Math.sin(a) * 0.3); ft.push(0); } fi.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 4, o + 3, o, o + 5, o + 4); const q0 = fp.length / 3; fp.push(-0.06, -0.8, 0, 0.06, -0.8, 0, 0, 0.98, 0.03); ft.push(-1, -1, -1); fi.push(q0, q0 + 1, q0 + 2); } const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aT', new THREE.Float32BufferAttribute(ft, 1)); fg.setIndex(fi);
    const basis = /* glsl */`{ vec3 nn = normalize(normal), tx = normalize(cross(nn, vec3(0.0, 0.31, 1.0))), tz = cross(tx, nn); vec3 p = position; p.xz = vec2(p.x * iRot.x - p.z * iRot.y, p.x * iRot.y + p.z * iRot.x); float keep = smoothstep(iRot.z * 0.75, iRot.z * 0.75 + 0.22, uTurf); float crown = step(1.5, iRot.w); keep = mix(keep, smoothstep(0.55 + iRot.z * 0.3, 0.75 + iRot.z * 0.22, uTurf), crown); float w1 = sin(uTime * (1.6 + iRot.z) + iPos.x + iPos.z * 0.6); p.x += max(p.y, 0.0) * p.y * 0.10 * w1; transformed = iPos.xyz + (tx * p.x + nn * p.y + tz * p.z) * iPos.w * keep; transformed.y -= crown * (1.0 - keep) * 5.0; vT = aT; vI = iRot; vP = iPos.xyz; }`;
    const vp = 'attribute vec4 iPos, iRot; attribute float aT; uniform float uTurf; varying float vT; varying vec4 vI; varying vec3 vP;', fp0 = 'varying float vT; varying vec4 vI; varying vec3 vP;' + COMMON, un = { ...dragon.uniforms, ...sharedTiles() };
    this.grass = new THREE.Mesh(inst(S, gg), applyLook(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { rim: 0.8, wrap: 0.6, uniforms: un, vertexPars: vp, vertex: basis, fragmentPars: fp0, color: /* glsl */`vec3 g0 = mix(${c('#5d8a3a')}, ${c('#a3bd50')}, vI.z); g0 = mix(g0, mix(${c('#8d5f92')}, ${c('#cf98c0')}, vI.z), step(0.5, vI.w) * step(vI.w, 1.5) * smoothstep(0.5, 0.75, vT)); g0 *= mix(0.72, 1.25, vT) * mix(0.88, 1.12, vI.z); diffuseColor.rgb = g0; lookN = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz);` }));
    this.flowers = new THREE.Mesh(inst(F, fg), applyLook(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { rim: 0.4, wrap: 0.8, uniforms: un, vertexPars: vp, vertex: basis, fragmentPars: fp0, color: /* glsl */`vec3 pc = vI.w < 0.55 ? ${c('#fff6e2')} : vI.w < 0.8 ? ${c('#f6cf5c')} : ${c('#e79ac0')}; diffuseColor.rgb = vT < -0.5 ? ${c('#7c9a45')} : mix(${c('#f0a92e')}, pc * mix(0.82, 1.05, vT), step(0.3, vT)); lookN = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz);` }));
    for (const m of [this.grass, this.flowers]) { m.frustumCulled = false; m.receiveShadow = true; dragon.bones[HEAD_BONE].add(m); } this.q = {}; this.last = -9;
  }
  update(dragon) {
    const on = dragon.uniforms.uTurf.value > 0.01; this.grass.visible = this.flowers.visible = on; const open = this.eyes.open; if (!on || Math.abs(open - this.last) < 1e-4) return; this.last = open; const q0 = this.q;
    for (const [L, m, lift] of [[this.lid, this.grass, 0.4], [this.lidF, this.flowers, 0.5]]) { const p = m.geometry.attributes.iPos, n = m.geometry.attributes.normal; L.forEach((t, i) => { this.eyes.lidPoint(t.l, t.b, t.k, lift, q0); const cling = 1 - S3(0.1 + (i % 7) * 0.05, 0.42 + (i % 7) * 0.09, open); p.setXYZW(i, q0.x, q0.y, q0.z, t.s * (0.15 * (i % 3 === 0 ? 1 : 0) + 0.85 * cling + 0.0)); const dn = t.l & 1 ? -0.35 : 0.25; n.setXYZ(i, q0.nx, q0.ny + dn, q0.nz); }); p.needsUpdate = n.needsUpdate = true; }
  }
}

// ---- the skirt of meadow that has grown up around the sleeping body. It cracks along the neck first, slumps, and is gone.
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const line = (x, z, L) => { let m = 1e9; for (let i = 0; i < L.length - 1; i++) m = Math.min(m, segD(x, z, L[i], L[i + 1])); return m; };
const N_LINE = [[0, -26], [9, -36], [22, -38], [34, -33], [40, -29]], H_LINE = [[40, -29], [49, -21], [56, -12]], VIEW = [[55, -31], [71, -50]], T_LINE = [[0, 27], [8, 36], [19, 37.5], [31, 35], [39, 29]];
const S3 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, sm2 = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export function moundHeight(x, z) { // above the meadow, dragon at the origin looking down -Z
  const w = 0.5 + 0.25 * Math.sin(x * 0.11 + z * 0.07) + 0.25 * Math.sin(z * 0.13 - x * 0.05 + 2), body = (Math.hypot(x / 25, (z - 2) / 36) - 1) * 28, hand = (Math.hypot((Math.abs(x) - 42) / 20, (z + 1) / 24) - 1) * 21; let d = sm2(sm2(body, hand, 14), sm2(line(x, z, N_LINE) - 7.5, line(x, z, T_LINE) - 6.5, 10), 12); d = sm2(d, line(x, z, H_LINE) - 8.5, 16);
  const clear = S3(3.4, 17, line(x, z, VIEW)), k = 1 - S3(-9, 27 + w * 10, d); return (Math.pow(k, 1.25) * (9.6 + w * 1.6 + 3.6 * (1 - S3(-3, 15, body))) + Math.sin(x * 0.4) * Math.cos(z * 0.37) * 0.25 * k) * (0.03 + 0.97 * clear) - 0.35 * (1 - S3(0, 0.12, k)); }
class Mound {
  constructor(u, quality) {
    const g = this.object3d = new THREE.Group(), A = quality === 'low' ? 60 : 110, B = quality === 'low' ? 14 : 24, P = [], D = [], I = []; const delay = (x, z) => 0.42 * S3(8, 46, Math.min(line(x, z, N_LINE), line(x, z, H_LINE))) + 0.14 * (0.5 + 0.5 * Math.sin(x * 0.5 + 1.3 * Math.sin(z * 0.31)) * Math.cos(z * 0.43));
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.2832, t = j / B, r = lerp(0.17, 1, t), x = Math.sin(a) * 92 * r, z = Math.cos(a) * 88 * r; P.push(x, moundHeight(x, z), z); D.push(delay(x, z)); if (i && j) { const o = j * (A + 1) + i; I.push(o - A - 2, o - 1, o - A - 1, o - A - 1, o - 1, o); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aDelay', new THREE.Float32BufferAttribute(D, 1)); geo.setIndex(I); geo.computeVertexNormals(); this.k = { value: 1 }; const un = { ...u, ...sharedTiles(), uFall: this.k };
    const fall = 'float fk = smoothstep(aDelay, aDelay + 0.42, 1.0 - uFall); float fy = -fk * fk * 24.0 + sin(min(fk * 6.0, 3.14)) * 0.5;';
    this.mesh = new THREE.Mesh(geo, applyLook(new THREE.MeshLambertMaterial(), { rim: 0.7, wrap: 0.42, uniforms: un, vertexPars: 'attribute float aDelay; uniform float uFall; varying float vF; varying vec3 vP;', vertex: fall + ' transformed.y += fy; vF = fk; vP = position;', fragmentPars: 'varying float vF; varying vec3 vP;' + COMMON,
      color: /* glsl */`vec4 b1 = texture2D(tBrush, vP.xz * 0.045); if (vF > 0.97 || vP.y < 0.1 + (b1.b - 0.5) * 0.5) discard; vec3 g1 = turfColor(vP.xz, 0.0, 1.0, lookN); g1 = mix(${c('#8fb457')} * (0.8 + 0.4 * b1.r), g1, smoothstep(0.6, 5.0, vP.y)); vec3 ea = mix(${c('#5e4029')}, ${c('#93704a')}, b1.b); diffuseColor.rgb = mix(g1, ea, smoothstep(0.02, 0.2, vF + (b1.b - 0.6) * 0.12));` }));
    const r = rng(15), n = { low: 220, mid: 600, high: 1100 }[quality], bl = clump(4, 8), ig = new THREE.InstancedBufferGeometry(), ip = [], ir = [], nn = [], dl = []; let guard = 0; while (ip.length < n * 4 && guard++ < 40000) { const a = r() * 6.283, q0 = r.range(0.25, 0.98), x = Math.sin(a) * 92 * q0, z = Math.cos(a) * 88 * q0, h = moundHeight(x, z); if (h < 0.4 || Math.hypot(x / 21, z / 33) < 1) continue; const e = 0.6, nx = -(moundHeight(x + e, z) - h) / e, nz = -(moundHeight(x, z + e) - h) / e, l = Math.hypot(nx, 1, nz); ip.push(x, h - 0.12, z, r.range(0.8, 1.9)); const an = r() * 6.28; ir.push(Math.cos(an), Math.sin(an), r(), r() < 0.12 ? 1 : 0); nn.push(nx / l, 1 / l, nz / l); dl.push(delay(x, z)); }
    ig.setAttribute('position', new THREE.Float32BufferAttribute(bl.P, 3)); ig.setAttribute('aT', new THREE.Float32BufferAttribute(bl.T, 1)); ig.setIndex(bl.I); ig.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(ip), 4)); ig.setAttribute('iRot', new THREE.InstancedBufferAttribute(new Float32Array(ir), 4)); ig.setAttribute('normal', new THREE.InstancedBufferAttribute(new Float32Array(nn), 3)); ig.setAttribute('aDelay', new THREE.InstancedBufferAttribute(new Float32Array(dl), 1)); ig.instanceCount = ip.length / 4;
    this.grass = new THREE.Mesh(ig, applyLook(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { rim: 0.6, wrap: 0.55, uniforms: un, vertexPars: 'attribute vec4 iPos, iRot; attribute float aT, aDelay; uniform float uFall; varying float vT, vF; varying vec4 vI; varying vec3 vP;',
      vertex: fall + /* glsl */` { vec3 p = position; p.xz = vec2(p.x * iRot.x - p.z * iRot.y, p.x * iRot.y + p.z * iRot.x); float w1 = sin(uTime * (1.7 + iRot.z) + iPos.x * 0.2 + iPos.z * 0.15); p.xz += aT * aT * (vec2(0.16, 0.07) * w1 + uWind.xz * 0.02); transformed = iPos.xyz + p * iPos.w * (1.0 - fk * 0.5); transformed.y += fy; vT = aT; vI = iRot; vP = iPos.xyz; vF = fk; }`, fragmentPars: 'varying float vT, vF; varying vec4 vI; varying vec3 vP;' + COMMON,
      color: /* glsl */`if (vF > 0.97) discard; vec3 g0 = turfColor(vP.xz, vI.w, 1.0, lookN); g0 = mix(${c('#8fb457')}, g0, smoothstep(0.6, 5.0, vP.y)) * mix(0.78, 1.22, vT) * mix(0.9, 1.12, vI.z); g0 = mix(g0, mix(${c('#9c6a9a')}, ${c('#dba4c6')}, vI.z), vI.w * smoothstep(0.45, 0.8, vT)); diffuseColor.rgb = g0; lookN = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz);` }));
    for (const m of [this.mesh, this.grass]) { m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; g.add(m); } this.q = new THREE.Quaternion(); this.one = new THREE.Vector3(1, 1, 1); this.at = new THREE.Vector3();
  }
  update(flight, dragon) {
    const k = dragon.perf ? dragon.perf.mound : dragon.pose.sleep, on = k > 0.001; this.object3d.visible = on; if (!on) return; this.k.value = k; const S = flight.script;
    if (S && S.kind === 'settle') { this.at.set(S.ox, S.oy, S.oz); this.h = S.h; } else if (!S || S.kind === 'sleep' || this.h === undefined) { this.at.set(flight.base.x, flight.base.y - (S ? dragon.sleepHeight : 12.5), flight.base.z); this.h = flight.heading; if (S) this.at.y = S.oy; }
    for (const m of [this.mesh, this.grass]) m.matrixWorld.compose(this.at, this.q.setFromAxisAngle(w.set(0, 1, 0), -this.h), this.one);
  }
}

export class Life {
  constructor(dragon) {
    this.tufts = tufts(dragon.body, dragon.skeleton, dragon.uniforms, dragon.quality); dragon.object3d.add(this.tufts); this.strands = new Strands(dragon.body, dragon.bones, dragon.quality); this.breath = new Breath(); this.clods = new Clods(); this.mound = new Mound(dragon.uniforms, dragon.quality); this.over = new Overgrowth(dragon, dragon.quality); dragon.object3d.add(this.mound.object3d, this.strands.mesh, this.breath.mesh, this.clods.mesh);
  }
  update(dt, flight, dragon) { this.strands.update(dt, flight, dragon); this.breath.update(dt, flight, dragon); this.clods.update(dt, flight, dragon); this.mound.update(flight, dragon); this.over.update(dragon); }
}
