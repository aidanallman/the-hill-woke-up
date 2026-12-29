// Big sculpted clouds. Real meshes, so they cost no overdraw, have true volume and a crisp painted outline that frays at the edge.
import * as THREE from 'three';
import { cloudU, CLOUD_GLSL, COVER } from './cloudlook.js';
import { KINDS } from './shapes.js';
import { stub } from './foundry.js';

export const K = { tower: [0, 1, 2], heap: [3, 4], long: [5, 6], puff: [7] };
export class Cumulus {
  constructor({ quality, foundry, max = 260 }) {
    this.u = { ...cloudU, uAlt: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, alphaToCoverage: true, ...COVER,
      vertexShader: /* glsl */`attribute float ao; varying vec3 vW, vN; varying float vAo, vH, vS; void main(){ mat3 m = mat3(instanceMatrix); vec3 s2 = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); vN = normalize(m * (normal / s2)); vAo = ao; vH = position.y; vS = sqrt(s2.x);
        vec4 w = instanceMatrix * vec4(position, 1.0); vec2 r = w.xz - cameraPosition.xz; w.y -= dot(r, r) * 0.0000009; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: CLOUD_GLSL + /* glsl */`varying vec3 vW, vN; varying float vAo, vH, vS;
        void main(){ vec3 v = cameraPosition - vW; float dist = length(v); v /= dist; vec3 n = normalize(vN);
          float sc = clamp(vS * 0.62, 70.0, 240.0); vec3 q = vW / sc; float e = 0.035; vec2 t0 = texture(uVox, q).rg, a1 = texture(uVox, q + vec3(e, 0, 0)).rg, a2 = texture(uVox, q + vec3(0, e, 0)).rg, a3 = texture(uVox, q + vec3(0, 0, e)).rg;
          vec3 g = vec3(a1.r - t0.r, a2.r - t0.r, a3.r - t0.r) / e; vec3 q2 = q * 2.7 + 0.4; float b0 = texture(uVox, q2).r; vec3 g2 = vec3(texture(uVox, q2 + vec3(e, 0, 0)).r - b0, texture(uVox, q2 + vec3(0, e, 0)).r - b0, texture(uVox, q2 + vec3(0, 0, e)).r - b0) / e;
          vec3 dn = (g * 0.055 + g2 * 0.028) * smoothstep(10.0, 130.0, vS); dn -= n * dot(dn, n); vec3 n2 = normalize(n - dn);
          float nv = clamp(dot(n2, v), 0.0, 1.0), nv0 = clamp(dot(n, v), 0.0, 1.0);
          float ao = clamp(vAo * (0.72 + t0.r * 0.42) * mix(mix(0.80, 0.55, smoothstep(110.0, 240.0, vS)), 1.0, smoothstep(-0.05, 0.5, vH)) + 0.04, 0.0, 1.0);
          vec3 c = cloudShade(vW, n2, v, ao, nv);
          // underside melts into the air it sits in
          float foot = smoothstep(-0.08, 0.34, vH + (t0.g - 0.5) * 0.45);
          float a = smoothstep(0.02, 0.30, nv0 + (t0.r - 0.42) * 0.30 + (b0 - 0.4) * 0.14) * foot * smoothstep(25.0, 90.0, dist) * lookClearTo(vW, 44.0, 95.0, 40.0);
          if (a < 0.06) discard;
          c = lookAir(c, vW); gl_FragColor = vec4(lookGrade(c), a);
          #include <colorspace_fragment>
        }` });
    const R = { low: [23, 14, 9], mid: [30, 18, 11], high: [48, 28, 16] }[quality];
    this.far = { low: [1.5, 3.4], mid: [1.9, 4.6], high: [3.4, 9] }[quality];
    this.object3d = new THREE.Group(); this.sets = [];
    const none = stub(); KINDS.forEach(() => { this.sets.push(R.map((res, l) => { const m = new THREE.InstancedMesh(none, mat, max); m.frustumCulled = false; m.count = 0; m.renderOrder = -4; this.object3d.add(m); return m; })); });
    for (const l of [2, 1, 0]) KINDS.forEach((_, k) => foundry.fine(g => { for (const m of this.sets[k]) if (m.geometry === none || m === this.sets[k][l]) m.geometry = g; }, 'cloud', k, R[l])); // far ones first, they stand in for the rest
    this.reach = { low: 4200, mid: 5200, high: 7200 }[quality]; this.list = []; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.Y = new THREE.Vector3(0, 1, 0); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sp = new THREE.Sphere();
  }
  // list of {k kind index, x, y, z, w width, h height, r turn}
  update(camera) {
    for (const s of this.sets) for (const m of s) m.count = 0;
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); const c = camera.position, sh = [];
    for (const o of this.list) { if (o.g < 0.02) continue; const d = Math.hypot(o.x - c.x, o.z - c.z); if (d - o.w > this.reach) continue; this.sp.center.set(o.x, o.y + o.h * 0.6, o.z); this.sp.radius = Math.max(o.w * 1.6, o.h * 1.5); if (!this.fr.intersectsSphere(this.sp)) continue; sh.push([d, o]); }
    sh.sort((a, b) => a[0] - b[0]);
    for (const [d, o] of sh) { const q = d / o.w; const m = this.sets[o.k][q < this.far[0] ? 0 : q < this.far[1] ? 1 : 2]; if (m.count >= m.instanceMatrix.count) continue;
      this.M.compose(this.P.set(o.x, o.y, o.z), this.Q.setFromAxisAngle(this.Y, o.r), this.S.set(o.w, o.h, o.w)); m.setMatrixAt(m.count++, this.M); }
    for (const s of this.sets) for (const m of s) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
  }
}
