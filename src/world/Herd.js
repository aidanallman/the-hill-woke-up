// The Herd: other hills on the wing, each with a village. One shape, a dozen lives. All motion is in the vertex shader.
//   the five nearest are the real Dragon in its light version (this.kin), recoloured, each with its own roofs. The rest are simple.
//   herd.near        closest one now { pos, d }, for bells
import * as THREE from 'three';
import { applyLook, lookUniforms } from '../shared/look.js';
import { backHeight, backR } from '../shared/back.js';
import { rng } from '../shared/rng.js';
import { vnoise, fbm3 } from './noise.js';
import { stub } from './foundry.js';
import { hamlet, cottage } from './hamlet.js';
import { cloudU } from './cloudlook.js';
import { merge, treeGeo, lamps } from './Land.js';
import { BEATS, FLY_Y, pathX, pathY, smooth } from './route.js';

function wingGeo(lo) { // grid in (span, chord): shape and beat come from the shader
  const U = lo ? 20 : 30, V = lo ? 3 : 6, P = [], W = [], I = []; for (const s of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { P.push(0, 0, 0); W.push(s, i / U, j / V); } for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = o + i * (V + 1) + j, b = a + V + 1; s > 0 ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('wg', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); return g;
}
const BEND = /* glsl */`attribute vec4 iv; // phase, beat rate, hue, sleepy
  vec3 herdBend(vec3 p){ float t = uTime * iv.y * 6.2832 + iv.x * 6.2832; float n = smoothstep(-20.0, -85.0, p.z), tl = smoothstep(20.0, 95.0, p.z); p.x += sin(uTime * 0.33 + iv.x * 9.0 + p.z * 0.02) * 9.0 * n * n + sin(uTime * 0.5 + iv.x * 5.0 - p.z * 0.045) * 11.0 * tl * tl; p.y += sin(t - 0.9 - p.z * 0.012) * (1.3 + 3.0 * n * n) + sin(t - 1.6 - p.z * 0.035) * 4.5 * tl * tl; return p; }`;
const WING = /* glsl */`attribute vec3 wg; varying float vMem;
  vec3 herdWing(float s, float u, float v){ float t = uTime * iv.y * 6.2832 + iv.x * 6.2832; float gl = 0.45 + 0.55 * smoothstep(-0.3, 0.5, sin(uTime * 0.21 + iv.x * 17.0));
    float span = 96.0 * u; float lead = u < 0.4 ? mix(-8.0, -27.0, smoothstep(0.0, 0.4, u)) : -27.0 + 46.0 * pow((u - 0.4) / 0.6, 1.7);
    // trailing edge: each finger reaches out, the skin hangs in a curve between them
    float f0 = u < 0.2 ? 0.0 : u < 0.4 ? 0.2 : u < 0.6 ? 0.4 : u < 0.8 ? 0.6 : 0.8, q = (u - f0) / 0.2; float t0 = f0 < 0.1 ? 30.0 : f0 < 0.3 ? 33.0 : f0 < 0.5 ? 40.0 : f0 < 0.7 ? 41.0 : 34.0, t1 = f0 < 0.1 ? 33.0 : f0 < 0.3 ? 40.0 : f0 < 0.5 ? 41.0 : f0 < 0.7 ? 34.0 : 20.0; float ch = mix(t0, t1, q) - 4.0 * q * (1.0 - q) * (u < 0.4 ? 7.0 : 13.0) - lead; ch = max(ch, 0.6);
    float beat = sin(t - u * 1.5); float up = (0.18 + 0.52 * gl * beat) * span * (0.55 + 0.45 * u) - 9.0 * u * u * max(-beat, 0.0); float fold = 0.16 * gl * max(cos(t - u * 1.2), 0.0); span *= 1.0 - fold * smoothstep(0.4, 1.0, u);
    return vec3(s * (12.0 + span), -4.0 + up - 5.0 * sin(3.14159 * v) * (1.0 - u) * 0.6 + sin(t - 2.2 - u) * 3.5 * v * v, lead + ch * v); }`;
// who crosses our line, how far into the stretch, and which way they are going
const CROSS = { 0: { u: 380, side: -1 }, 3: { u: 850, side: 1 } };
export class Herd {
  constructor({ quality, foundry }) {
    const g = this.object3d = new THREE.Group(), B = BEATS[4]; this.S0 = B.from; this.S1 = B.to; const r = rng(314), lo = quality === 'low'; this.hidden = new Set();
    // where they fly: along = metres ahead of the start, they drift back past us because we are a little faster
    const F = this.flock = []; const add = (a, x, y, k, o = {}) => F.push({ a, x, y, k, ph: r(), rate: 0.30 / Math.sqrt(k) * r.range(0.9, 1.1), hue: r(), v: r.range(0.72, 0.82), sway: r() * 6, ...o });
    add(330, 215, 30, 1.0, { v: 0.86 }); add(270, 330, 4, 0.34, { v: 0.86, hue: 0.7 }); // a mother and her little one, close on the right
    add(640, -250, -14, 1.12, { v: 0.84 }); add(980, 330, 95, 1.3); add(1150, -470, 60, 1.0); add(1500, 130, 150, 1.5, { v: 0.78 }); add(1380, -210, 30, 0.85); add(1850, 480, 20, 1.1); add(1980, -640, 120, 1.35);
    add(2450, -120, 110, 1.2); add(2500, 760, 170, 1.5); add(2900, 320, 60, 1.0); add(2950, -900, 70, 1.2); add(3500, 60, 210, 1.7); add(3600, -420, 140, 1.1); add(3700, 1050, 110, 1.3); add(820, 800, 150, 1.1); add(600, -900, 100, 1.2); add(4300, 420, 190, 1.4); add(4400, -760, 230, 1.6);
    const n = F.length, ivB = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), ivN = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.iv = [ivN, ivB]; this.M = Array.from({ length: n }, () => new THREE.Matrix4());
    const col = { uBrush: cloudU.uBrush }, turf = `float br = texture2D(uBrush, vP.xz * 0.018 + vHue).r, b2 = texture2D(uBrush, vP.xz * 0.07 + vP.y * 0.03).b; vec3 gA = mix(vec3(0.33, 0.45, 0.13), vec3(0.50, 0.42, 0.13), vHue), gB = mix(vec3(0.16, 0.30, 0.13), vec3(0.34, 0.24, 0.12), vHue); vec3 gr = mix(gB, gA, smoothstep(0.3, 0.7, br)); gr = mix(gr, vec3(0.44, 0.26, 0.42), smoothstep(0.56, 0.7, br) * smoothstep(0.35, 0.7, b2) * 0.7); vec3 hide = mix(vec3(0.34, 0.33, 0.25), vec3(0.20, 0.23, 0.19), b2); float top = smoothstep(-0.05, 0.45, lookN.y + (br - 0.5) * 0.7) * smoothstep(95.0, 30.0, abs(vP.z)); diffuseColor.rgb = mix(hide, gr, max(top, 0.0)) * mix(0.45, 1.0, vAo);`;
    const vary = 'varying vec3 vP; varying float vHue, vAo;';
    const bm = applyLook(new THREE.MeshLambertMaterial({ color: '#fff' }), { rim: 1.5, wrap: 0.4, uniforms: col, vertexPars: 'attribute float ao;' + BEND + vary, vertex: 'vP = position; vHue = iv.z; vAo = ao; transformed = herdBend(transformed);', fragmentPars: vary + 'uniform sampler2D uBrush;', color: turf });
    const wm = applyLook(new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide }), { rim: 0.8, wrap: 0.5, trans: 0.95, transColor: new THREE.Color('#e08a3c'), uniforms: col, vertexPars: BEND + WING + vary, vertex: 'transformed = herdWing(wg.x, wg.y, wg.z); vP = vec3(wg.y * 90.0, 0.0, wg.z * 40.0); vHue = iv.z; vAo = 1.0; vMem = wg.y;', fragmentPars: vary + 'varying float vMem; uniform sampler2D uBrush;', color: `float br = texture2D(uBrush, vP.xz * 0.016 + vHue).r; float fg = smoothstep(0.90, 0.99, abs(fract(vMem * 5.0) - 0.5) * 2.0) * smoothstep(0.36, 0.42, vMem); float ld = smoothstep(0.14, 0.02, vP.z / 40.0); diffuseColor.rgb = mix(mix(vec3(0.30, 0.26, 0.15), vec3(0.26, 0.33, 0.13), smoothstep(0.45, 0.65, br) * smoothstep(0.75, 0.2, vMem)), vec3(0.16, 0.15, 0.10), max(fg * 0.8, ld));` });
    const prev = wm.onBeforeCompile; wm.onBeforeCompile = (s, x) => { prev(s, x); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 hA = herdWing(wg.x, wg.y, wg.z), hU = herdWing(wg.x, wg.y + 0.03, wg.z) - hA, hV = herdWing(wg.x, wg.y, wg.z + 0.08) - hA; vec3 objectNormal = normalize(cross(hV, hU)) * wg.x;`); };
    // villages: three kinds, one merged mesh each, planted on the same back the hero has
    const vill = k => { const q = rng(60 + k), L = [], roofs = [['#b4553c', '#c8764a'], ['#4f6f93', '#6f8fb0'], ['#a8894a', '#8b5a4a']][k], N = lo ? 9 : 15; for (let i = 0; i < N; i++) { const a = i * 2.4 + k, d = 2.5 + i * (k === 1 ? 1.0 : 0.85), x = Math.cos(a) * d, z = Math.sin(a) * d * 1.75, y = backHeight(x, z), w = q.range(3.6, 5.4), h = q.range(3, 4.4), ro = q() * 3; const R = new THREE.CylinderGeometry(0.05, w * 0.72, 3.4, 4).rotateY(0.785); L.push([new THREE.BoxGeometry(w, h + 1, w * 0.85).translate(0, h / 2 - 0.5, 0).rotateY(ro).translate(x, y, z), '#efe0c4'], [R.translate(0, h + 1.6, 0).rotateY(ro).translate(x, y, z), roofs[i % 2]]); }
      const y = backHeight(0, -2); if (k === 0) L.push([new THREE.BoxGeometry(4, 15, 4).translate(0, y + 7, -2), '#dfd3ba'], [new THREE.ConeGeometry(3.6, 9, 4).rotateY(0.785).translate(0, y + 19, -2), '#5f7486']); if (k === 1) L.push([new THREE.CylinderGeometry(2.3, 3.6, 13, 9).translate(2, y + 6, 0), '#f0e6d2'], [new THREE.ConeGeometry(3, 4, 9).translate(2, y + 14.5, 0), '#8a4b3b'], [new THREE.BoxGeometry(17, 1.3, 0.3).rotateZ(0.6).translate(2, y + 13, -3.4), '#e9dcc0'], [new THREE.BoxGeometry(17, 1.3, 0.3).rotateZ(2.17).translate(2, y + 13, -3.4), '#e9dcc0']); if (k === 2) { L.push([new THREE.SphereGeometry(7.5, 10, 7).scale(1.2, 0.8, 1).translate(1, y + 14, 2), '#3d6a45', '#9fb653'], [new THREE.CylinderGeometry(0.9, 1.6, 12, 6).translate(1, y + 5, 2), '#5d4a3f']); }
      for (let i = 0; i < (lo ? 7 : 12); i++) { const a = q() * 6.28, d = q.range(0.62, 0.92), x = Math.cos(a) * 19 * d, z = Math.sin(a) * 31 * d; L.push([new THREE.SphereGeometry(q.range(1.3, 2.4), lo ? 5 : 7, lo ? 3 : 5).translate(x, backHeight(x, z) + 1.8, z), '#33604a', '#8fae52']); } return merge(L); };
    const vm = applyLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 1.3, vertexPars: BEND, vertex: 'transformed = herdBend(transformed);' });
    const inst = (geo, mat, buf) => { geo.setAttribute('iv', buf); const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; g.add(m); return m; };
    const LO = { low: 26, mid: 32, high: 46 }[quality], bg = [stub(), stub()], wg = [wingGeo(lo), wingGeo(true)]; this.body = bg.map((q, i) => inst(q, bm, this.iv[i])); this.wing = wg.map((q, i) => inst(q, wm, this.iv[i])); this.vill = [0, 1, 2].map(k => { const iv = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); const m = inst(vill(k), vm, iv); m.userData.iv = iv; return m; });
    // --- family: the real dragon, light version
    this.kin = []; this.passers = []; const KN = 4; this.family = warm => this._family(KN, vill, quality, warm).catch(e => console.warn('herd family stays simple', e.message));
    this.tail = quality === 'low' ? 700 : 1500; [LO, { low: 44, mid: 64, high: 130 }[quality]].forEach((res, j) => foundry.fine(q => { q.setAttribute('iv', this.iv[1 - j]); this.body[1 - j].geometry = q; }, 'body', res));
    this.nearD = { low: 260, mid: 420, high: 700 }[quality]; this.slots = F.map((f, i) => { f.i = i; return { pos: new THREE.Vector3(), heading: 0, roll: 0, scale: f.k, phase: f.ph, f, d: 1e9 }; }); this.tmp = [new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3()]; this.sm = 0;
  }
  async _family(count, vill, quality, warm) { const rest = () => warm && new Promise(ok => setTimeout(ok, 120));
    const { Dragon } = await import('../dragon/Dragon.js'); const { HEAD_BONE } = await import('../dragon/rig.js'); const vm = applyLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 1.3 });
    // tint, how much, roofs, what grows on the head
    const K = [['#c9a441', 0, 'pine'], ['#9fce6a', 'hut', 'none'], ['#5f9a8a', 1, 'blossom'], ['#b9794a', 2, 'pine'], ['#8f8ac0', 0, 'blossom']];
    for (let i = 0; i < count; i++) { const [tint, roofs, crown] = K[i], d = new Dragon({ quality: 'low', seed: 11 + i }); await d.ready; const u = { value: new THREE.Color(tint) }, done = new Set();
      d.object3d.traverse(o => { if (!o.isMesh) return; o.castShadow = i === 2; const m = o.material; if (!m || !m.userData.look || done.has(m)) return; done.add(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uKin = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uKin;').replace('float lookNdl = dot(lookN, uSunDir);', 'float lookNdl = dot(lookN, uSunDir); { float kl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); float kg = clamp((diffuseColor.g - max(diffuseColor.r * 0.82, diffuseColor.b)) * 7.0, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, kl * uKin * 2.4, 0.18 + 0.62 * kg); }'); }; m.customProgramCacheKey = () => k + 'kin'; m.needsUpdate = true; });
      if (quality !== 'high' && d.life) for (const x of [d.life.tufts, d.life.strands && d.life.strands.object3d]) if (x) x.visible = false; // turf blades nobody can count from there
      const v = new THREE.Mesh(roofs === 'hut' ? cottage(quality !== 'high') : hamlet(roofs, quality !== 'high'), vm); v.receiveShadow = true; v.castShadow = i === 2; d.back.add(v); await rest();
      if (crown !== 'none') { const r = rng(i + 3), L = []; for (let j = 0; j < 5; j++) { const x = r.range(-3.4, 3.4), z = r.range(-3, 5), h = r.range(3, 6); if (crown === 'pine') L.push([new THREE.ConeGeometry(h * 0.33, h, 7).translate(x, 6 + h * 0.5, z), '#2c5a45', '#7f9f4c']); else L.push([new THREE.SphereGeometry(h * 0.36, 8, 6).translate(x, 6.5 + h * 0.5, z), '#a86a86', '#f3c4c8'], [new THREE.CylinderGeometry(0.16, 0.3, h * 0.6, 5).translate(x, 6 + h * 0.15, z), '#5d4a3f']); } d.bones[HEAD_BONE].add(new THREE.Mesh(merge(L), vm)); }
      if (i === 1) d.bones[HEAD_BONE].scale.setScalar(1.35); // big head, little body
      const fl = { pos: new THREE.Vector3(), base: new THREE.Vector3(), quat: new THREE.Quaternion(), vel: new THREE.Vector3(), heading: 0, pitch: 0, roll: 0, speed: 46, rollRate: 0, yawRate: 0, pitchRate: 0, heave: 0, heaveVel: 0, jolt: new THREE.Vector3(), load: 1, intent: { x: 0, y: 0 }, flap: { phase: i * 0.37, amp: 0.8, rate: 0.4 }, tuck: 0, flare: 0, time: i * 7 };
      d.object3d.scale.setScalar([1, 0.36, 1.25, 1.1, 1.3][i]); d.object3d.visible = false; this.object3d.add(d.object3d); if (warm) { await warm.renderer.compileAsync(d.object3d, this.cam ||= new THREE.PerspectiveCamera(), warm.scene).catch(() => {}); await rest(); } this.kin.push({ d, fl, k: [1, 0.36, 1.25, 1.1, 1.3][i], i, p: new THREE.Vector3(), pv: new THREE.Vector3(), at: new THREE.Vector3(), first: true }); { const q = this.kin[this.kin.length - 1]; q.pass = { pos: q.at, vel: q.pv, r: 25 * q.k }; } }
    // their simple doubles step aside
    [0, 1, null, 2, 3].slice(0, count).forEach(j => { if (j !== null) this.hidden.add(j); });
  }
  _flyFamily(dt, camera, world, u, T) {
    const c = camera.position, E = this.tmp[1]; if (!this.me) this.me = world.pos.clone(); this.me.lerp(world.pos, 1 - Math.exp(-dt / 1.6)); this.me.z = world.pos.z; const me = this.me, S0 = this.S0; this.passers.length = 0;
    for (const q of this.kin) { const { fl, i, k } = q, o = q.p; let on = true, call = 0; const w = Math.sin(T * 0.17 + i * 2.1), w2 = Math.sin(T * 0.23 + i * 4.3);
      const X = CROSS[i]; let cross = 9e9;
      // these cut straight across our bows at our own height. Aimed where a hill that does nothing will be, settled five seconds before
      if (X) { cross = (u - X.u) / 45; if (cross < -8.2) { q.aimed = false; q.pass.said = 0; }
        if (cross < 3.5) { const v = world.vel, go = Math.max(0, X.u - u), at = pathX(S0 + X.u), tx = at + Math.max(-150, Math.min(150, world.pos.x + v.x / Math.max(20, -v.z) * go - at)), ty = world.pos.y; if (!q.aimed) { q.cx = tx; q.cy = ty; q.aimed = true; } else if (cross < -5.2) { const e = 1 - Math.exp(-dt / 0.9); q.cx += (tx - q.cx) * e; q.cy += (ty - q.cy) * e; } }
        // the body that counts stays level. What we see folds its wings as it goes by and drops, so it never flies between the camera and our village
        q.at.set(q.cx + X.side * 300 * Math.tanh(cross * 17 / 300), q.cy + 2 + w2 * 2, -(S0 + X.u) - 14 * cross); o.copy(q.at); o.y -= 100 * smooth(-1.6, 0.35, cross); { const off = o.x - world.pos.x; if (!q.out || cross < -1.7) q.out = Math.sign(off) || X.side; o.x += q.out * 46 * smooth(-1.5, -0.3, cross); } on = cross < 5; }
      else if (i === 1) { const x = smooth(260, 900, u); o.set(Math.max(me.x + 300 - x * 150 + w * 11, world.pos.x + 132), me.y + 10 + w2 * 6, world.pos.z - 150 + 92 * x + Math.sin(T * 0.31) * 14); call = 1; } // starts by its mother, comes closer to have a look at us, then keeps up. Its wing stays clear of ours
      else if (i === 2) { const a = (u - 117) / 900; on = a > -0.35 && a < 3.2; const z = 330 - a * 700; o.set(Math.min(me.x - 205 + w * 5, world.pos.x - 200), me.y + 72 + Math.max(0, -z - 200) * 0.06, world.pos.z + z); } // overtakes high on the left, never over our heads
      if (X && on && cross > -7 && cross < 2.5) { q.pv.set(X.side * 17, 0, -14); this.passers.push(q.pass); }
      const ahead = o.z < c.z + 190 && (i === 2 || world.seen(o, 115 * k)); q.d.object3d.visible = on && ahead && u > -60; if (!q.d.object3d.visible) { q.first = true; continue; }
      if (q.first) { fl.base.copy(o); q.first = false; fl.vel.set(0, 0, -44); } const inv = dt > 0 ? 1 / dt : 0; const vx = (o.x - fl.base.x) * inv, vy = (o.y - fl.base.y) * inv, vz = (o.z - fl.base.z) * inv, e = 1 - Math.exp(-dt / 0.8); if (dt > 0) { fl.vel.x += (vx - fl.vel.x) * e; fl.vel.y += (vy - fl.vel.y) * e; fl.vel.z += (Math.min(vz, X ? -8 : -20) - fl.vel.z) * e; }
      const yaw = Math.atan2(-fl.vel.x, -fl.vel.z), rl = Math.max(-0.5, Math.min(0.5, (vx - fl.vel.x) * 0.055 + w * 0.07)); const pr = fl.roll; fl.roll += (rl - fl.roll) * (1 - Math.exp(-dt / 0.6)); fl.rollRate = dt ? (fl.roll - pr) * inv : 0; fl.pitch = Math.atan2(fl.vel.y, 46) * 0.8; fl.heading = -yaw; fl.time += dt; const rate = 0.34 / Math.pow(k, 0.6); fl.flap.rate = rate; fl.flap.phase += dt * rate; fl.flap.amp = Math.max(0, Math.min(1, 0.55 + 0.75 * Math.sin(fl.time * 0.42 + i * 1.7))); fl.heave = Math.sin(fl.flap.phase * 6.283) * fl.flap.amp * 1.4 * k; fl.base.copy(o); fl.pos.copy(o); fl.pos.y += fl.heave; fl.quat.setFromEuler(E.set(fl.pitch, yaw, -fl.roll)); q.d.pose.look.x = i === 1 ? 0.7 : i === 0 ? -0.35 : 0; if (dt > 0) q.d.update(dt, fl, { x: 0, y: 0 }); }
  }
  hide(slot, on) { if (on) this.hidden.add(slot.f.i); else this.hidden.delete(slot.f.i); }
  update(dt, camera, world, s) {
    const on = -camera.position.z > this.S0 - 25 && s < this.S1 + this.tail && world.t >= 0; this.object3d.visible = on; if (!on) return; const c = camera.position, [Q, E, S] = this.tmp, u = s - this.S0, T = world.t;
    if (this.kin.length) this._flyFamily(dt, camera, world, u, T);
    const all = [...this.body, ...this.wing, ...this.vill]; for (const m of all) m.count = 0;
    for (const o of this.slots) { const f = o.f, a = f.a + u * f.v, z = -(this.S0 + a), wob = Math.sin(T * 0.13 + f.sway), wd = Math.cos(T * 0.13 + f.sway); o.pos.set(pathX(this.S0 + Math.min(a, 2600)) * 0.6 + f.x + wob * 22, FLY_Y + f.y + Math.sin(T * 0.19 + f.sway * 2) * 9 + 18, z); o.heading = -wd * 0.09; o.roll = -Math.sin(T * 0.13 + f.sway) * 0.13; o.d = o.pos.distanceTo(c);
      if (this.hidden.has(f.i) || !world.seen(o.pos, 110 * f.k) || o.pos.z > c.z + 160 || o.d > 5200) continue; const M = this.M[f.i].compose(o.pos, Q.setFromEuler(E.set(0.03 * wd, o.heading, -o.roll)), S.setScalar(f.k)); const L = o.d < this.nearD ? 0 : 1, put = (m, iv) => { const k = m.count++; m.setMatrixAt(k, M); if (iv) iv.setXYZW(k, f.ph, f.rate, f.hue, 0); }; put(this.body[L], this.iv[L]); put(this.wing[L]); const vm = this.vill[f.i % 3]; put(vm, vm.userData.iv);
    }
    for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } this.iv[0].needsUpdate = this.iv[1].needsUpdate = true; for (const m of this.vill) m.userData.iv.needsUpdate = true;
    this.near = this.kin.length ? this.kin.map(q => ({ pos: q.p, d: q.p.distanceTo(c) })).reduce((a, b) => a.d < b.d ? a : b) : this.slots.reduce((a, b) => a.d < b.d ? a : b);
  }
}
