// Two big gold eyes. Asleep, moss, grass and tiny flowers grow right over the lids. Then the seam splits, crumbs fall,
// a milky inner lid slides back, and the slit finds something small to look at.
import * as THREE from 'three';
import { applyLook } from '../shared/look.js';
import { EYE, EYE_R, HEAD } from './rig.js';
import { srgb as c, sharedTiles } from './materials.js';
import { clamp, lerp, ease, drift, spring } from './flight.js';
const NB = 34, ROWS = [[-0.14, -0.05], [-0.05, 0.1], [0.0, 0.36], [0.05, 0.56], [0.13, 0.62], [0.24, 0.48], [0.38, 0.43], [0.52, 0.4], [0.68, 0.46], [0.86, 0.6], [1.0, 1.0]];    // [along the lid, how proud of the ball]
const DEG = Math.PI / 180;
export class Eyes {
  constructor(uniforms, hide) {
    this.object3d = new THREE.Group(); this.balls = []; this.look = [{ x: 0, v: 0 }, { x: 0, v: 0 }]; this.open = 1; this.sink = 0; this.done = -9; this.nextBlink = 2.6; this.blink = 0; this.dart = [0, 0]; this.nextDart = 1; this.inner = { value: 0 };
    const mat = applyLook(new THREE.MeshLambertMaterial(), { rim: 0.2, wrap: 0.7, uniforms: { ...uniforms, uInner: this.inner, tBrush: sharedTiles().tBrush }, vertexPars: 'varying vec3 vE, vEx, vEy, vEz;', vertex: 'vE = position; vEx = normalize((modelMatrix * vec4(1.,0.,0.,0.)).xyz); vEy = normalize((modelMatrix * vec4(0.,1.,0.,0.)).xyz); vEz = normalize((modelMatrix * vec4(0.,0.,1.,0.)).xyz);', fragmentPars: 'varying vec3 vE, vEx, vEy, vEz; uniform float uPupil, uInner; uniform sampler2D tBrush;',
      color: /* glsl */`
        vec3 e = normalize(vE); vec3 vl = vec3(dot(lookV, vEx), dot(lookV, vEy), dot(lookV, vEz)), sl = vec3(dot(uSunDir, vEx), dot(uSunDir, vEy), dot(uSunDir, vEz));
        float a = acos(clamp(-e.z, -1.0, 1.0)); vec2 q0 = e.xy / max(length(e.xy), 1e-4) * a, q = q0;
        q -= (vl.xy / max(0.35, -vl.z)) * 0.13 * smoothstep(1.3, 0.4, a);                // the iris sits deep behind a clear dome
        float th = atan(q.y, q.x) / 6.28318, R = 1.13, r = length(q) / R;
        float wide = mix(0.07, 0.62, uPupil), tall = mix(0.86, 0.80, uPupil), yy = clamp(q.y / tall, -1.0, 1.0), slit = wide * pow(max(0.0, 1.0 - yy * yy), mix(0.95, 0.5, uPupil)), pd = abs(q.x) - slit;
        float n1 = texture2D(tBrush, vec2(th * 5.0, r * 0.12 + 0.2)).b, n2 = texture2D(tBrush, vec2(th * 11.0, r * 0.22)).b, n3 = texture2D(tBrush, vec2(th * 2.0, r * 0.4 + 0.6)).r;
        float fib = smoothstep(0.32, 0.68, n1 * 0.55 + n2 * 0.45), ring = 0.52 + (n3 - 0.5) * 0.3;
        vec3 iris = mix(${c('#ffe58c')}, ${c('#f2ac27')}, smoothstep(0.15, 0.62, r)); iris = mix(iris, ${c('#c56f14')}, smoothstep(0.62, 0.92, r)); iris = mix(iris, ${c('#5a2c0c')}, smoothstep(0.88, 1.02, r));
        iris *= mix(0.52, 1.24, fib); iris = mix(iris, ${c('#fff0b0')}, smoothstep(0.62, 0.9, fib) * smoothstep(0.95, 0.4, r) * 0.45);
        iris = mix(iris, iris * ${c('#ffd9a0')} * 0.72, smoothstep(0.05, 0.0, abs(r - ring) - 0.012) * 0.55); iris += ${c('#8db14e')} * 0.16 * smoothstep(0.25, 0.0, abs(pd - 0.12));
        float cup = clamp(0.55 - dot(q, sl.xy) * 0.75, 0.0, 1.0); iris *= mix(0.72, 1.45, cup);   // light pools on the far side of the bowl
        iris *= mix(0.55, 1.0, smoothstep(0.0, 0.16, pd));                                            // the edge of the slit is folded inward
        vec3 white = mix(${c('#a07b4e')}, ${c('#4a3020')}, smoothstep(1.02, 1.5, r)); vec3 col = mix(iris, white, smoothstep(0.985, 1.045, r)); float pupil = smoothstep(0.018, -0.012, pd) * step(abs(q.y), tall); col = mix(col, vec3(0.010, 0.008, 0.016), pupil);
        // the inner lid: moist, milky, drawn back toward the nose
        float edgeX = mix(1.75, -1.75, uInner) , ex = -q0.x + 0.28 * q0.y * q0.y, over = smoothstep(edgeX - 0.05, edgeX + 0.02, ex), lip = smoothstep(0.10, 0.0, abs(ex - edgeX - 0.05));
        vec3 milk = mix(${c('#d9b98e')}, ${c('#b98a72')}, smoothstep(0.35, 0.7, texture2D(tBrush, q0 * 0.18).r)); col = mix(col, mix(col, milk, 0.86), over); col = mix(col, ${c('#f3dcc0')}, lip * over * 0.7);
        float gold = (1.0 - pupil) * smoothstep(1.05, 0.9, r) * (1.0 - over); diffuseColor.rgb = col;`,
      shade: /* glsl */`
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.12, 0.42); outgoingLight += diffuseColor.rgb * 0.22 * gold;
        vec3 rf = reflect(-lookV, lookN); float fres = 0.05 + 0.75 * pow(1.0 - lookNv, 3.5);
        vec3 env = mix(lookSky(normalize(vec3(rf.x, abs(rf.y) + 0.02, rf.z))), uGroundColor * vec3(0.55, 0.62, 0.35), smoothstep(0.03, -0.05, rf.y)); outgoingLight = mix(outgoingLight, env, fres);
        // a bright window of morning sky with a soft lower edge, broken by the horizon
        vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), lookV)), uv1 = cross(lookV, rt); vec2 hp = vec2(dot(lookN, rt), dot(lookN, uv1)); float sg = sign(dot(uSunDir, rt) + 1e-3); hp.x *= sg; float wob = (texture2D(tBrush, e.xy * 0.35).r - 0.5) * 0.35;
        vec2 h1 = (hp - vec2(0.27, 0.36)); h1 = vec2(h1.x * 0.88 + h1.y * 0.48, h1.y * 0.88 - h1.x * 0.48) / vec2(0.19, 0.115); float hi = smoothstep(1.12, 0.86, length(h1) + wob * 0.6);
        vec2 h2 = (hp - vec2(0.02, 0.47)) / vec2(0.055, 0.042); hi = max(hi, 0.85 * smoothstep(1.2, 0.8, length(h2)));
        outgoingLight = mix(outgoingLight, mix(vec3(1.0, 0.98, 0.94), lookSky(vec3(0.0, 0.35, -0.94)) + 0.25, 0.25), hi * 0.95);
        outgoingLight += lookSky(vec3(0.0, 0.5, -0.86)) * 0.15 * smoothstep(0.62, 0.1, length(hp - vec2(0.2, 0.4))); outgoingLight += uSunColor * 0.045 * smoothstep(0.5, 0.0, length(hp - vec2(-0.38, -0.42)));
        // the tear line along the lower lid
        outgoingLight += vec3(1.0, 0.95, 0.85) * 0.28 * smoothstep(0.035, 0.0, abs(hp.y + 0.70 + hp.x * hp.x * 0.1)) * smoothstep(0.5, 0.0, abs(hp.x));` });
    const ball = new THREE.SphereGeometry(EYE_R, 48, 34); this.base = [];
    for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(EYE[0] * s, EYE[1] - HEAD[0], EYE[2] - HEAD[1]); const m = new THREE.Mesh(ball, mat); m.scale.x = s; g.add(m); this.object3d.add(g); this.balls.push(m); }
    // lids: one little mesh for all four
    const per = this.per = (NB + 1) * ROWS.length, n = per * 4, geo = this.geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const M = new Float32Array(n * 4), A = new Float32Array(n * 4), I = []; for (let l = 0; l < 4; l++) for (let j = 0; j < ROWS.length; j++) for (let i = 0; i <= NB; i++) { const o = l * per + j * (NB + 1) + i; A[o * 4] = [0.5, 0.7, 0.9, 1, 1, 0.72, 0.98, 0.8, 0.95, 0.7, 0.4][j]; A[o * 4 + 1] = j === 0 ? 1 : j === 1 ? 0.62 : 0; A[o * 4 + 3] = l % 2 ? 0.2 : 0.55; if (j < ROWS.length - 1 && i < NB) { const a = o, b = o + 1, c2 = o + NB + 1, d = c2 + 1, flip = (l % 2 === 1) !== (l >= 2); flip ? I.push(a, c2, b, b, c2, d) : I.push(a, b, c2, b, d, c2); } }
    geo.setAttribute('aMat', new THREE.BufferAttribute(M, 4)); geo.setAttribute('aAux', new THREE.BufferAttribute(A, 4)); geo.setIndex(I); this.lids = new THREE.Mesh(geo, hide); this.lids.frustumCulled = false; this.object3d.add(this.lids); this.fr = [this._frame(1), this._frame(-1)]; this._lids(1);
  }
  // frame of one eye: G gaze outward, A along the lid line toward the nose, U up
  _frame(s) { const g = new THREE.Vector3(0.86 * s, 0.06, -0.5).normalize(), a = new THREE.Vector3(-0.5 * s, -0.10, -0.86).normalize(); a.addScaledVector(g, -a.dot(g)).normalize(); const u = new THREE.Vector3().crossVectors(a, g).normalize(); if (u.y < 0) u.negate(); return [g, a, u]; }
  // A point on a lid. l: 0 right upper, 1 right lower, 2 left upper, 3 left lower. b 0..1 back corner to front, k 0 edge .. 1 fold
  lidPoint(l, b01, k, proud, out) {
    const e = l >> 1, s = e ? -1 : 1, lower = l & 1, [G, A, U] = this.fr[e], open = this.open, b = Math.PI * b01, sb = Math.sin(b), cb = Math.cos(b), edge = lower ? lerp(-7, -58, open) : lerp(-5, 72, open), back = lower ? -116 : 122;
    const seam = Math.sin(b * 7) * 1.3 + Math.sin(b * 17 + 1) * 0.8, th = ((k < 0 ? edge - k * 60 * (lower ? 1 : -1) : lerp(edge, back, k)) + seam * (1 - open) * (k < 0.2 ? 1 : 0)) * DEG + cb * 0.05, lump = k > 0.08 ? (Math.sin(b * 5 + k * 9 + l) * 0.10 + Math.sin(b * 11 - k * 14) * 0.05) * (1 - open * 0.6) : 0;
    const r = EYE_R + 0.05 + (proud + lump + (k > 0 ? 0.3 * (1 - open) * Math.sin(Math.PI * Math.min(1, k * 1.1)) : 0)) * (0.72 + 0.28 * sb) * (lower ? 0.85 : 1), g = sb * Math.cos(th), u = sb * Math.sin(th);
    out.x = G.x * g + U.x * u + A.x * cb; out.y = G.y * g + U.y * u + A.y * cb; out.z = G.z * g + U.z * u + A.z * cb; out.nx = out.x; out.ny = out.y; out.nz = out.z; const f = 1 - 0.16 * this.sink * Math.max(0, g), in0 = -1.15 * this.sink - 0.3 * (1 - this.sink); out.x = out.x * r * f + EYE[0] * s + G.x * in0; out.y = out.y * r * f + EYE[1] - HEAD[0] + G.y * in0; out.z = out.z * r * f + EYE[2] - HEAD[1] + G.z * in0; return out;
  }
  _lids(open, sink = 0) {
    if (Math.abs(open - this.done) < 0.004 && Math.abs(sink - this.sink) < 2e-4) return; this.done = this.open = open; this.sink = sink; const P = this.geo.attributes.position.array, q = {}; let o = 0;
    for (let l = 0; l < 4; l++) for (const [k, proud] of ROWS) for (let i = 0; i <= NB; i++) { this.lidPoint(l, i / NB, k, proud, q); P[o++] = q.x; P[o++] = q.y; P[o++] = q.z; }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.attributes.normal.needsUpdate = true;
  }
  update(dt, dragon, flight) {
    const t = dragon.time, P = dragon.pose, free = !dragon.perf;
    // blinks come at odd moments, sometimes twice
    this.nextBlink -= dt; if (this.nextBlink < 0) { if (free) this.blink = 1e-3; this.nextBlink = 2.2 + 4.5 * (0.5 + 0.5 * Math.sin(t * 5.7)) * (Math.sin(t * 3.1) > 0.75 ? 0.08 : 1); } if (this.blink > 0) { this.blink += dt / 0.3; if (this.blink >= 1) this.blink = 0; }
    const lid = this.blink > 0 && P.eye > 0.3 ? 1 - Math.sin(Math.min(1, this.blink) * Math.PI) ** 0.7 : 1, speed = flight.speed / 45, narrow = 1 - clamp((speed - 1.05) * 0.5, 0, 0.34) - flight.load * 0.02;
    const want = clamp(P.eye * (free ? 0.84 * narrow * (0.97 + drift(t * 0.5, 3) * 0.05) : 1), 0, 1.15) * lid; this._lids(this.open + (want - this.open) * ease(0.028, dt || 1e-3), dragon.perf ? dragon.perf.sink || 0 : 0); this.inner.value = P.inner || 0;
    this.nextDart -= dt; if (this.nextDart < 0) { this.nextDart = 0.8 + 2.2 * (0.5 + 0.5 * Math.sin(t * 9.1)); this.dart = [Math.sin(t * 17.3) * 0.13, Math.sin(t * 11.9) * 0.08]; } const dart = free ? 1 : 0.15;
    const ix = flight.intent ? flight.intent.x : 0, iy = flight.intent ? flight.intent.y : 0, gz = P.gaze || (P.gaze = { x: 0, y: 0 });
    const x = spring(this.look[0], clamp(ix * 0.6 + P.look.x * 0.8 + this.dart[0] * dart, -0.7, 0.7), 26, 0.85, dt), y = spring(this.look[1], clamp(iy * 0.35 + P.look.y * 0.5 + this.dart[1] * dart + gz.y, -0.6, 0.6), 26, 0.85, dt), nose = gz.x;
    this.balls.forEach((b, i) => { const s = i ? -1 : 1, [G] = this.fr[i], k = -1.15 * this.sink - 0.3 * (1 - this.sink); b.position.set(G.x * k, G.y * k, G.z * k); b.scale.set(s * (1 - 0.1 * this.sink), 1 - 0.1 * this.sink, 1 - 0.1 * this.sink); b.rotation.set(Math.asin(G.y) + y, -Math.atan2(G.x, -G.z) - x * 0.8 + nose * s, 0, 'YXZ'); });
  }
}
