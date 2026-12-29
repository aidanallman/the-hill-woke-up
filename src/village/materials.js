// Materials for the village. applyLook goes on first, our own vertex tricks are chained after it so neither loses.
import * as THREE from 'three';
import { applyLook, look } from '../shared/look.js';

export const wind = { vgT: { value: 0 }, vgWind: { value: new THREE.Vector3(0, 0, 1) }, vgDown: { value: new THREE.Vector3(0, -1, 0) }, vgLamp: { value: 0 }, vgBunting: { value: 0 } };
export function patched(material, key, fn) {
  applyLook(material); const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey;
  const base = prevKey ? prevKey.call(material) : '';
  material.onBeforeCompile = function (s, r) { if (prev) prev.call(this, s, r); Object.assign(s.uniforms, wind); fn(s); }; material.customProgramCacheKey = () => base + '|bramble-' + key; return material;
}
export function staticMaterial() {
  return patched(new THREE.MeshLambertMaterial({ vertexColors: true }), 'static', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFx; varying float vgGrain; varying float vgGlow; uniform float vgT; uniform vec3 vgWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vgGlow = aFx.x; vgGrain = aFx.z; if (aFx.y > 0.0) { float w = length(vgWind); float ph = position.x * 0.7 + position.z * 0.5; transformed += aFx.y * (vgWind * (0.16 + 0.07 * sin(vgT * 5.0 + ph)) + vec3(sin(vgT * 2.1 + ph), sin(vgT * 1.7 + ph * 1.3) * 0.5, cos(vgT * 1.9 + ph)) * (0.05 + 0.05 * w)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vgGlow, vgGrain; uniform float vgLamp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vgGrain > 1.0) { float g = vgGrain * 11.0, w = fwidth(g), i = floor(g), f = fract(g); f = f * f * (3.0 - 2.0 * f); vec2 h = fract(sin(vec2(i, i + 1.0) * 12.9898) * 43758.5453); diffuseColor.rgb *= 1.0 + (mix(h.x, h.y, f) - 0.5) * 0.5 * clamp(1.4 - w, 0.0, 1.0); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vgGlow * vgLamp * vec3(1.0, 0.56, 0.2) * 1.5;');
  });
}
// the same bodies seen against open sky: warm shade underneath, a soft dark edge, and less air in front so colours stay strong
export function skyMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); applyLook(m, { rim: 0.35, wrap: 0.28, haze: 0.5, shade: `{ float un = smoothstep(0.25, -0.75, lookN.y); outgoingLight = max(outgoingLight, diffuseColor.rgb * vec3(0.86, 0.70, 0.60) * (1.0 - 0.5 * vgLamp)); outgoingLight *= mix(vec3(1.0), vec3(0.80, 0.58, 0.48), un); /* we mostly see their shaded side: keep it warm */
    float ed = smoothstep(0.62, 0.12, clamp(dot(lookN, lookV), 0.0, 1.0)); outgoingLight *= mix(vec3(1.0), vec3(0.50, 0.36, 0.38), ed); }` });
  return patched(m, 'sky', s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float vgLamp;'); });
}
// on the hill: the same, with a floor of warm light on the shaded side so nobody is lost in the shadow of a house
export function castMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); applyLook(m, { shade: 'outgoingLight = max(outgoingLight, diffuseColor.rgb * vec3(0.70, 0.60, 0.56) * (0.86 + 0.14 * lookSh) * (1.0 - 0.55 * vgLamp));' });
  return patched(m, 'cast', s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float vgLamp;'); });
}
export { look };
