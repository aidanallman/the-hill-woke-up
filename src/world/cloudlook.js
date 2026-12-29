// How every cloud in the game is painted: three soft tones, a brush edge between them, silver toward the sun.
import * as THREE from 'three';
import { look, LOOK_GLSL } from '../shared/look.js';
import { mood, SCRIPT } from './script.js';
export const cloudU = {
  ...look, uCloudLit: { value: mood.cloudLit }, uCloudMid: { value: mood.cloudMid }, uCloudDark: { value: mood.cloudDark }, uSilver: { value: mood.silver },
  uBillow: { value: null }, uBrush: { value: null }, uVox: { value: null }, uDrift: { value: new THREE.Vector2() }, uBelow: { value: 0 }, uStorm: { value: 0 }, uStZ: { value: new THREE.Vector2(1e6, 2e6) }, uStLit: { value: SCRIPT.weather.cloudLit }, uStMid: { value: SCRIPT.weather.cloudMid }, uStDark: { value: SCRIPT.weather.cloudDark }, uStSil: { value: SCRIPT.weather.silver },
};
// frayed edges through MSAA coverage, while the canvas itself stays opaque
export const COVER = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const CLOUD_GLSL = LOOK_GLSL + /* glsl */`
uniform vec3 uCloudLit, uCloudMid, uCloudDark, uSilver; uniform float uStorm; uniform vec2 uStZ; uniform vec3 uStLit, uStMid, uStDark, uStSil; uniform sampler2D uBillow, uBrush; uniform mediump sampler3D uVox;
vec3 cloudShade(vec3 w, vec3 n, vec3 v, float ao, float nv){
  // clouds that belong to the storm are dark from wherever you look at them
  float st = smoothstep(uStZ.x - 60.0, uStZ.x + 240.0, -w.z) * (1.0 - smoothstep(uStZ.y - 260.0, uStZ.y + 120.0, -w.z));
  vec3 cL = mix(uCloudLit, uStLit, st), cM = mix(uCloudMid, uStMid, st), cD = mix(uCloudDark, uStDark, st), cS = mix(uSilver, uStSil, st);
  float ndl = dot(n, uSunDir), toSun = max(-dot(v, uSunDir), 0.0);
  float br = texture2D(uBrush, w.xz * 0.0031 + w.y * vec2(0.0023, 0.0047)).r - 0.5;
  float l = (ndl * 0.5 + 0.5) * mix(0.62, 1.04, ao) + br * 0.22 + n.y * 0.06;
  vec3 c = mix(cD, cM, smoothstep(0.24, 0.56, l));
  c = mix(c, cL, smoothstep(0.50, 0.80, l));
  c = mix(c, uSkyMid, 0.18 * (1.0 - smoothstep(0.2, 0.6, l)) * max(n.y, 0.0));
  c *= mix(0.80, 1.0, smoothstep(-0.9, 0.1, n.y));
  c = mix(c, cL * 1.04, pow(toSun, 7.0) * 0.4 * ao);
  float s = pow(1.0 - nv, 2.6) * (0.16 + 1.7 * pow(toSun, 2.5)) * smoothstep(-0.9, 0.2, ndl) * mix(0.4, 1.0, ao);
  c = mix(c, cS * 1.18, clamp(s, 0.0, 1.0));
  if (uFlash > 0.001) { vec3 tf = uFlashPos - w; float d = length(tf); tf /= d; float face = max(dot(n, tf), 0.0), back = max(-dot(v, tf), 0.0);
    c *= 1.0 - 0.35 * uFlash * exp(-d / 700.0) * back; vec3 li = uFlashColor * uFlash * (exp(-d / 240.0) * (0.10 + 1.1 * face) + exp(-d / 900.0) * (0.10 * face + 0.75 * back * back * pow(1.0 - nv, 2.0))) * mix(0.4, 1.0, ao);
    c += li / (1.0 + 1.9 * max(li.g, li.b)); } // a strike close by lights the cloud up to a point, it never burns the picture out
  return c;
}
`;
