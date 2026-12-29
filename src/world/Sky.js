// The painted sky: gradient (from look), sun, long brushed cirrus, far cloud banks, stars.
import * as THREE from 'three';
import { cloudU, CLOUD_GLSL } from './cloudlook.js';
export class Sky {
  constructor() {
    this.u = { ...cloudU, uCirrus: { value: 1 }, uStars: { value: 0 }, uBank: { value: 1 }, uAurora: { value: 0 }, uSunK: { value: 1 } };
    const m = this.object3d = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.u, depthWrite: false,
      vertexShader: `varying vec3 vD; void main(){ vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); vD = (vec4(v.xyz / v.w, 0.0) * viewMatrix).xyz; gl_Position = vec4(position.xy, 0.99999, 1.0); }`,
      fragmentShader: CLOUD_GLSL + /* glsl */`
      varying vec3 vD; uniform float uCirrus, uStars, uBank, uAurora, uSunK;
      float st(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec3 d = normalize(vD); vec3 c = lookSky(d); float sd = dot(d, uSunDir);
        // the sun sits in a soft bloom, with a barely uneven painted rim
        float br = texture2D(uBrush, d.xy * 1.7).r;
        float disc = smoothstep(0.99895, 0.99945, sd + (br - 0.5) * 0.00012);
        float halo = 0.30 * pow(max(sd, 0.0), 260.0) + 0.16 * pow(max(sd, 0.0), 40.0);
        if (uStars > 0.01 && d.y > 0.05) { vec2 g = vec2(atan(d.x, -d.z) * 60.0, d.y * 95.0); vec2 id = floor(g); float r = st(id); vec2 o = fract(g) - 0.5 - (vec2(st(id + 3.1), st(id + 7.7)) - 0.5) * 0.7;
          float tw = 0.75 + 0.25 * sin(uTime * 1.7 + r * 40.0); c += vec3(1.0, 0.95, 0.85) * step(0.86, r) * smoothstep(0.10, 0.02, length(o)) * tw * uStars * smoothstep(0.12, 0.5, d.y) * (0.35 + r * 0.6); }
        // cirrus: two brushed sheets high up, combed by the wind
        if (uCirrus > 0.01 && d.y > 0.0) {
          vec2 p = d.xz / (d.y + 0.16); vec2 q = mat2(0.88, 0.47, -0.47, 0.88) * p;
          vec2 wv = texture2D(uBrush, q * 0.06 + 0.1).rg - 0.5;
          float a = texture2D(uBrush, q * vec2(0.045, 0.085) + wv * 0.05 + uTime * 0.0004).r;
          float s = texture2D(uBrush, q * vec2(0.07, 0.16) + wv * 0.13 + uTime * 0.0007).g;
          float a2 = texture2D(uBrush, p * vec2(0.10, 0.05) + 0.37 + wv * 0.08).r;
          float k = smoothstep(0.47, 0.74, a) * (0.35 + 0.65 * smoothstep(0.25, 0.75, s)) + 0.5 * smoothstep(0.55, 0.8, a2) * smoothstep(0.35, 0.8, s);
          k *= smoothstep(0.02, 0.22, d.y) * uCirrus;
          vec3 cc = mix(mix(uCloudMid, uCloudLit, 0.55), uSilver, 0.35 + 0.5 * pow(max(sd, 0.0), 6.0));
          c = mix(c, cc, clamp(k * 0.72, 0.0, 0.85));
        }
        c += uSunColor * (disc * 1.2 + halo) * uSunK;
        // far banks: three paper layers of cloud along the horizon
        if (uBank > 0.01 && abs(d.y) < 0.25) {
          float az = atan(d.x, -d.z) / 6.2831853;
          for (int i = 0; i < 3; i++) { float f = float(i);
            float u = az * (4.0 - f) + f * 0.37 + uTime * 0.00012 * (f + 1.0);
            vec4 b = texture2D(uBillow, vec2(u, 0.21 + f * 0.27)); vec2 sv = vec2(az * 6.2831853, d.y * 1.25) * (1.5 + f * 0.5) + f * 0.31; vec4 b2 = texture2D(uBillow, sv), b3 = texture2D(uBillow, sv * 2.3 + 0.2);
            float big = texture2D(uBrush, vec2(az * 2.0 + f * 0.3, 0.3 + f * 0.2)).r;
            float top = (0.085 - f * 0.024) * uBank * (0.10 + smoothstep(0.38, 0.72, big) * 1.2) * (0.35 + b.r * 0.9) + (b2.r - 0.4) * 0.016 + (b3.r - 0.4) * 0.006;
            float e = (top - d.y) / 0.0022; float m = clamp(e, 0.0, 1.0); if (m <= 0.0) continue;
            float hgt = clamp(d.y / max(top, 1e-3), 0.0, 1.0); vec2 sl = b2.gb * 0.035 + b3.gb * 0.022; float sx = clamp((atan(uSunDir.x, -uSunDir.z) - az * 6.2831853) * 2.0, -1.0, 1.0);
            float l = clamp(0.34 + dot(-sl, vec2(sx * 0.7, 0.7)) + hgt * 0.34 + (b2.a - 0.5) * 0.35, 0.0, 1.0);
            vec3 cc = mix(uCloudDark, uCloudMid, smoothstep(0.30, 0.62, l)); cc = mix(cc, uCloudLit, smoothstep(0.58, 0.9, l));
            cc = mix(cc, uSilver * 1.1, smoothstep(2.4, 0.0, e) * (0.2 + 0.9 * pow(max(sd, 0.0), 8.0)));
            cc = mix(lookSky(normalize(vec3(d.x, max(d.y, 0.0), d.z))), cc, (0.30 + 0.14 * f) * smoothstep(-0.1, 0.75, hgt));
            c = mix(c, cc, m); }
        }
        if (uAurora > 0.01 && d.y > 0.06) { float x = d.x * 3.0 + texture2D(uBrush, vec2(d.x * 0.6 + uTime * 0.004, 0.2)).r * 2.6; float cu = exp(-pow((d.y - 0.34 - 0.10 * sin(x * 1.7) - 0.05 * sin(x * 3.9 + uTime * 0.13)) * 7.0, 2.0)); float ry = 0.6 + 0.4 * texture2D(uBrush, vec2(x * 0.35 + uTime * 0.006, d.y * 0.05)).g; c += mix(vec3(0.25, 0.75, 0.62), vec3(0.55, 0.45, 0.8), smoothstep(0.25, 0.6, d.y)) * cu * ry * uAurora * 0.35; }
        gl_FragColor = vec4(lookGrade(c), 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (st(gl_FragCoord.xy) - 0.5) / 255.0;
      }` }));
    m.frustumCulled = false; m.renderOrder = -1000;
  }
  update(dt, mood) { this.u.uCirrus.value = mood.cirrus; this.u.uStars.value = mood.stars; this.u.uSunK.value = 1 - 0.85 * (mood.w.weather || 0); }
}
