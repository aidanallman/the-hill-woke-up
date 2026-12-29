// The valley the hill has been asleep in: patchwork fields, hedges, dry stone walls, a stream, a road that climbs to a village
// that is about to leave. When it goes: a hill-shaped hole, torn turf, falling clods and every bird in the county.
import * as THREE from 'three';
import { applyLook, look, lookUniforms, LOOK_GLSL } from '../shared/look.js';
import { rng } from '../shared/rng.js';
import { vnoise } from './noise.js';
import { cloudU } from './cloudlook.js';
import { SCRIPT } from './script.js';
import { groundFrom, treeGeo, leafyTreeGeo, leafyHedgeGeo, hedgeGeo, wallGeo, houseGeo, plantMat, scatter, birds, merge, Grove, tinyTree, tinyHedge, tinyWall } from './Land.js';
import { MAP, MZ, sm, setLand, meadowHeight, crater } from './fields.js';
export { meadowHeight };
const roadPts = [[-47, 8], [-70, -6], [-86, -44], [-78, -96], [-46, -150], [-30, -220], [-58, -310], [-96, -420], [-80, -560], [-20, -700], [10, -880], [-40, -1100]];
const roadCurve = new THREE.CatmullRomCurve3(roadPts.map(p => new THREE.Vector3(p[0], 0, p[1]))), roadS = roadCurve.getSpacedPoints(420);
const ROAD = roadS.map(q => ({ x: q.x, z: q.z })), SUN = SCRIPT.meadow.sun; setLand(ROAD, SUN);
export class Meadow {
  // the numbers come from the workshop: the map, the ground and where things grow. Ready once they are planted
  constructor({ quality, foundry }) {
    this.object3d = new THREE.Group(); this.mist = []; this.groves = []; this.wakeU = { value: 0 }; this.k = 0; this.bt = -1; this.r = rng(5); this.tmp = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()]; this.vel = new THREE.Vector3();
    const N = quality === 'low' ? 512 : 1024, R = { low: [62, 104, 5], mid: [86, 144, 3.4], high: [140, 250, 2.5] }[quality], sun = { x: SUN.x, y: SUN.y, z: SUN.z };
    foundry.tell('setLand', ROAD, sun); this.ready = Promise.all([foundry.raw('meadowGround', ...R), foundry.raw('planting', N, quality), ...Array.from({ length: 6 }, (_, i) => foundry.raw('fieldMap', N, Math.round(i * N / 6), Math.round((i + 1) * N / 6)))]).then(([a, b, ...m]) => { const px = new Uint8Array(N * N * 4); let o = 0; for (const s of m) { px.set(s.px, o); o += s.px.length; } this._build(quality, N, a, px, b); });
  }
  _build(quality, N, ground, px, { sh, hedge, wall, tree, far, mist, hs, grass }) {
    const g = this.object3d, Q = { low: 0.4, mid: 0.58, high: 1 }[quality]; this.mist.push(...mist);
    const tex = new THREE.DataTexture(px, N, N); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 8; tex.needsUpdate = true;
    // long tree and hedge shadows are painted too, they reach far past the live shadow map
    const shTex = new THREE.DataTexture(sh, N, N, THREE.RedFormat); shTex.unpackAlignment = 1; shTex.minFilter = THREE.LinearMipmapLinearFilter; shTex.magFilter = THREE.LinearFilter; shTex.generateMipmaps = true; shTex.needsUpdate = true;
    const mat = applyLook(new THREE.MeshLambertMaterial({ color: '#fff' }), { wrap: 0.42, rim: 0.7, uniforms: { uMap: { value: tex }, uShad: { value: shTex }, uBrush: cloudU.uBrush, uWakeK: this.wakeU }, vertexPars: 'attribute vec3 ex; uniform float uWakeK; varying float vEarth; varying float vCr; varying float vLit;', vertex: 'transformed.y += ex.x * uWakeK; vEarth = ex.y; vCr = ex.x; vLit = ex.z;', shadow: 'lookSh *= vLit * mix(1.0, bsh, 0.88);',
      fragmentPars: 'uniform sampler2D uMap, uBrush, uShad; uniform float uWakeK; varying float vEarth; varying float vCr; varying float vLit;',
      color: `vec2 muv = vec2(lookW.x, lookW.z - ${MZ}.0) / ${MAP}.0 + 0.5; vec4 mp = texture2D(uMap, muv); float bsh = texture2D(uShad, muv).r; float inb = step(abs(muv.x - 0.5), 0.5) * step(abs(muv.y - 0.5), 0.5); float ed = smoothstep(0.5, 0.42, max(abs(muv.x - 0.5), abs(muv.y - 0.5)));
        vec4 bA = texture2D(uBrush, lookW.xz * 0.0045), bB = texture2D(uBrush, lookW.zx * 0.021 + 0.3), bC = texture2D(uBrush, lookW.xz * vec2(0.13, 0.05));
        float dN = length(vLookV); vec3 gc = mix(vec3(0.26, 0.40, 0.12), mp.rgb, inb * ed); float nearK = smoothstep(420.0, 60.0, dN);
        gc *= 0.86 + 0.30 * bA.r; gc = mix(gc, gc * vec3(1.16, 1.06, 0.72), smoothstep(0.5, 0.75, bB.r) * 0.5); gc *= 1.0 + (bB.b - 0.5) * 0.30 * nearK; gc *= 1.0 + (bC.g - 0.5) * 0.42 * nearK;
        float fw = smoothstep(0.80, 0.93, texture2D(uBrush, lookW.xz * 0.11).b) * smoothstep(0.52, 0.66, bA.r) * nearK; gc = mix(gc, mix(vec3(0.95, 0.86, 0.62), vec3(0.86, 0.44, 0.36), step(0.5, fract(bB.r * 7.0))), fw * 0.8 * mp.a);
        vec3 ea = mix(vec3(0.17, 0.095, 0.055), vec3(0.36, 0.215, 0.125), bB.r * 0.6 + bC.g * 0.5); ea = mix(ea, vec3(0.42, 0.37, 0.30), smoothstep(0.72, 0.86, bB.b) * 0.55); ea *= clamp(1.0 + vCr * 0.045, 0.5, 1.05);
        float er = vEarth * smoothstep(0.05, 0.4, uWakeK) ; er = smoothstep(0.35, 0.62, er + (bB.r - 0.5) * 0.5 * step(0.01, vEarth)); diffuseColor.rgb = mix(gc, ea, er); float wtr = (1.0 - mp.a) * inb * (1.0 - er);`,
      shade: `if (wtr > 0.01) { vec3 wn = normalize(vec3((bC.r - 0.5) * 0.25, 1.0, (bC.g - 0.5) * 0.25)); vec3 rf = reflect(-lookV, wn); rf.y = abs(rf.y); vec3 wc = lookSky(normalize(rf)) * 0.92 + uSunColor * smoothstep(0.97, 0.995, dot(rf, uSunDir)) * 0.7; outgoingLight = mix(outgoingLight, wc, wtr); }
        float dew = smoothstep(0.86, 0.97, texture2D(uBrush, lookW.xz * 0.37).a) * nearK * pow(max(dot(reflect(-lookV, lookN), uSunDir), 0.0), 3.0); outgoingLight += uSunColor * dew * 0.35 * lookSh;` });
    this.ground = groundFrom(ground, 0, 0, mat); g.add(this.ground);
    // near things have real leaves, far things a few dozen triangles. Their shadows are painted on the ground already
    const pm = plantMat(), st = plantMat({ trans: 0, sway: 0 }); const hiQ = quality === 'high', D = { low: [95, 260, 900], mid: [140, 340, 1150], high: [235, 620, 1800] }[quality], LT = { low: 150, mid: 330, high: 760 }[quality], LH = { low: 46, mid: 110, high: 230 }[quality], [d0, d1, d2] = D;
    const grow = (geoN, geoM, geoF, list, size, to = d2) => new Grove(g, pm, [{ geo: geoN, to: d0, shadow: hiQ }, { geo: geoM, to: d1 }, { geo: geoF, to }], list, size);
    this.groves = [grow(leafyHedgeGeo(1, LH), hedgeGeo(2), tinyHedge(2), [...hedge[0], ...hedge[1]], 4, d2 * 0.8), grow(leafyTreeGeo(4, LT), treeGeo(4, true), tinyTree(4), tree[0], 9), grow(leafyTreeGeo(9, LT), treeGeo(9, true), tinyTree(9), tree[1], 9),
      new Grove(g, pm, [{ geo: treeGeo(6, true), to: d1 }, { geo: tinyTree(6), to: d2 * 1.1 }], far, 9), new Grove(g, st, [{ geo: wallGeo(3), to: d0 * 1.15, shadow: hiQ }, { geo: tinyWall(), to: d2 * 0.6 }], wall, 3)];
    // neighbours: three farms, a spire down the valley
    g.add(scatter(houseGeo(1), st, hs[0]), scatter(houseGeo(2, { roof: '#8d6a55', w: 8 }), st, hs[1])); const sx = -128, sz = -655; g.add(scatter(merge([[new THREE.BoxGeometry(5, 15, 5).translate(0, 7.5, 0), '#cfc4ad'], [new THREE.ConeGeometry(4, 17, 4).rotateY(Math.PI / 4).translate(0, 23.5, 0), '#6d7a80'], [new THREE.BoxGeometry(7, 7, 13).translate(0, 3.5, 8), '#d8cdb6']]), st, [[sx, meadowHeight(sx, sz) - 0.5, sz, 1.25, 0.5]]));
    // grass close to the hill
    { const L = grass, b = new THREE.BufferGeometry(), v = [], nn = [], ix = []; for (let k = 0; k < 5; k++) { const a = k * 1.26, o = v.length / 3, c0 = Math.cos(a), s0 = Math.sin(a), h = 0.8 + 0.35 * ((k * 7) % 3) / 2; v.push(c0 * 0.16 - s0 * 0.05, 0, s0 * 0.16 + c0 * 0.05, c0 * 0.16 + s0 * 0.05, 0, s0 * 0.16 - c0 * 0.05, c0 * 0.5, h, s0 * 0.5); nn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); ix.push(o, o + 1, o + 2); } b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); b.setIndex(ix);
      const m = applyLook(new THREE.MeshLambertMaterial({ color: '#8fb14c', side: THREE.DoubleSide }), { wrap: 0.6, trans: 0.9, sway: 0.16, rim: 0, uniforms: { uBrush: cloudU.uBrush }, fragmentPars: 'uniform sampler2D uBrush;', color: 'diffuseColor.rgb *= mix(vec3(0.62, 0.80, 0.70), vec3(1.25, 1.08, 0.72), texture2D(uBrush, lookW.xz * 0.012).r * 1.3 - 0.15);' }); this.groves.push(new Grove(g, m, [{ geo: b, to: 1e5 }], L, 2)); this.groves.at(-1).l[0].m.receiveShadow = true; }
    // clods of turf that hang on, then let go
    { const n = Math.floor(110 * Q), geo = merge([[(() => { const s = new THREE.IcosahedronGeometry(1, 1), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.35 * vnoise(p.getX(i) * 2, p.getY(i) * 2 + p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.75 * k, p.getZ(i) * k); } s.computeVertexNormals(); return s; })(), '#6b4630', '#7a5338'], [new THREE.SphereGeometry(0.98, 9, 4, 0, 6.3, 0, 1.2).scale(1.08, 0.82, 1.08), '#7f9f45', '#8fb457']]); this.clods = scatter(geo, applyLook(new THREE.MeshLambertMaterial({ vertexColors: true })), Array.from({ length: n }, () => [0, -99, 0, 0.001]), true); this.clods.frustumCulled = false; this.clods.visible = false; g.add(this.clods); this.cl = Array.from({ length: n }, () => null); this.cn = 0; }
    this.flock = birds(Math.floor(52 * Q) + 10, 3, { size: 1.75, color: '#4a4640' }); this.flock.userData.u.uBurst.value = 1; this.flock.userData.u.uCtr.value.set(0, 6, 0, 58); this.flock.visible = false; this.sky = birds(16, 6, { size: 1.9, color: '#4a4640' }); this.sky.userData.u.uCtr.value.set(-60, 74, -190, 80); g.add(this.flock, this.sky);
  }
  // asleep again, for a fresh title
  reset() { this.k = 0; this.bt = -1; this.cl.fill(null); this.flock.visible = this.clods.visible = false; this.wakeU.value = 0; }
  wake(k) { if (k < 0.001 && this.k > 0.001) this.reset(); this.k = k; }
  update(dt, camera, world, s) {
    if (!this.ground) return; const on = s < 1250 && camera.position.y < 262; this.object3d.visible = on; if (!on) return; const k = this.k; this.wakeU.value = sm(0.02, 0.85, k); const r = this.r;
    this.sky.userData.u.uClock.value += dt; for (const q of this.groves) q.update(camera, world.planes);
    if (k > 0.10 && this.bt < 0) this.bt = 0; if (this.bt >= 0) { this.bt += dt; this.flock.visible = this.bt < 16; this.flock.userData.u.uT.value = this.bt; }
    if (this.bt >= 0 && this.bt < 9 && dt > 0) { // shedding: round the edge first, then from under the body as it climbs
      const p = world.pos, rate = (this.bt < 2.6 ? 26 : 46 * Math.exp(-(this.bt - 2.6) * 0.5)) * this.cl.length / 110; this.cn += rate * dt; while (this.cn > 1) { this.cn--; const i = this.cl.findIndex(c => !c); if (i < 0) break; const a = r() * 6.283, e = r.range(0.5, 1.0), up = p.y - 16.5; this.cl[i] = { x: p.x + Math.sin(a) * 46 * e, y: Math.max(1, p.y - 14 + r.range(0, 6)), z: p.z + Math.cos(a) * 54 * e, vx: Math.sin(a) * r.range(2, 9), vy: up > 3 ? r.range(-4, 6) : r.range(6, 15), vz: Math.cos(a) * r.range(2, 9) - (up > 3 ? 4 : 0), s: r.range(0.35, 0.95) * (r() < 0.12 ? 2 : 1), a: r() * 6, b: r() * 6, w: r.range(-4, 4), g: 0 }; }
      if (this.bt < 4.4 && r() < dt * 11) { const a = r() * 6.283; world.puffs.dust(p.x * 0.5 + Math.sin(a) * 50, r.range(0, 6), p.z * 0.5 + Math.cos(a) * 58, Math.sin(a) * r.range(6, 17), r.range(1, 4.5), Math.cos(a) * r.range(6, 17), r.range(8, 17), r.range(2.6, 4.6)); } }
    if (this.bt >= 0) { this.clods.visible = this.bt < 24; const [M, Q, E, P, S] = this.tmp; this.cl.forEach((c, i) => { if (!c) return; if (!c.g) { c.vy -= 16 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * 0.7 * dt; const y = this.groundAt(c.x, c.z) + c.s * 0.3; if (c.y < y && c.vy < 0) { c.y = y; if (c.vy < -9 && c.s > 0.8) world.puffs.dust(c.x, y, c.z, c.vx * 0.3, 2.5, c.vz * 0.3, 2.5 * c.s, 1.6); c.vy *= -0.22; c.vx *= 0.5; c.vz *= 0.5; c.w *= 0.4; if (Math.abs(c.vy) < 2) c.g = 1; } } this.clods.setMatrixAt(i, M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.a, c.b, 0)), S.setScalar(c.s))); }); this.clods.instanceMatrix.needsUpdate = true; }
  }
  groundAt(x, z) { return meadowHeight(x, z) + crater(x, z)[0] * this.wakeU.value; }
}
