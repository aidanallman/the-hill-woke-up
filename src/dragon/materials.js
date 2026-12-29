// Hide, turf, stone and horn from the sculpted masks; wing skin that lets the sun through; arm and finger bones.
import * as THREE from 'three';
import { applyLook } from '../shared/look.js';
import { paintTiles, wingTexture } from './paint.js';
export const srgb = h => { const k = new THREE.Color(h); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
const c = srgb;
export const sharedTiles = () => { const t = paintTiles(); return { tScale: { value: t.scales }, tBrush: { value: t.brush } }; };
export const COMMON = /* glsl */`
uniform sampler2D tScale, tBrush; uniform float uTurf, uAir;
vec3 turfColor(vec2 p, float heather, float ao, vec3 n){
  vec4 b = texture2D(tBrush, p * 0.031), L = texture2D(tBrush, p * 0.0075 + 0.21), f = texture2D(tBrush, p * 0.13 + 0.37);
  vec3 g = mix(${c('#74963e')}, ${c('#a9ba4e')}, smoothstep(0.3, 0.68, b.r));
  g = mix(g, ${c('#c9c863')}, smoothstep(0.52, 0.85, f.g) * 0.42 * ao);
  g = mix(g, ${c('#5b7d3d')}, smoothstep(0.62, 0.3, f.b) * 0.38);
  g = mix(g, ${c('#b3a552')}, smoothstep(0.52, 0.66, L.r) * 0.7);            // dry sunny slopes
  g = mix(g, ${c('#557f48')}, smoothstep(0.47, 0.36, L.r) * 0.6);            // damp hollows
  g = mix(g, ${c('#a08257')}, smoothstep(0.64, 0.74, b.r * 0.6 + L.b * 0.5) * 0.45);   // worn earth
  float fl = smoothstep(0.35, 0.75, f.a);
  vec3 he = mix(${c('#8d5a86')}, ${c('#cf8fb4')}, smoothstep(0.3, 0.7, f.b));
  g = mix(g, he, clamp(heather * (0.35 + 0.65 * smoothstep(0.35, 0.6, b.r + f.b * 0.4)) , 0.0, 1.0) * 0.85);
  g = mix(g, f.b > 0.5 ? ${c('#fbf2d6')} : ${c('#f4c65a')}, fl * (1.0 - heather) * 0.8);
  return g;
}
vec3 hideColor(float up, float belly, float id, float blotch){
  vec3 h = mix(${c('#a99a72')}, ${c('#7f8a62')}, smoothstep(-0.2, 0.8, up));
  h = mix(h, ${c('#e6cf9f')}, belly * 0.85);
  h *= mix(0.86, 1.13, id) * mix(0.84, 1.12, blotch);
  return mix(h, h * vec3(1.1, 0.98, 0.86), smoothstep(0.55, 0.9, id));
}
`;
export function hideMaterial(u, { quality = 'high', lids = false } = {}) {
  const t = paintTiles(), low = quality === 'low';
  return applyLook(new THREE.MeshLambertMaterial({ side: lids ? THREE.DoubleSide : THREE.FrontSide }), { rim: 1.15, wrap: 0.42, uniforms: { ...u, tScale: { value: t.scales }, tBrush: { value: t.brush } },
    vertexPars: 'attribute vec4 aMat, aAux; varying vec4 vMat, vAux; varying vec3 vBind, vBindN;', vertex: 'vMat = aMat; vAux = aAux; vBind = position; vBindN = normal;',
    fragmentPars: 'varying vec4 vMat, vAux; varying vec3 vBind, vBindN;' + COMMON,
    color: /* glsl */`
      vec3 bn = normalize(vBindN); float ao = vAux.x, up = bn.y; vec2 pt = vBind.xz, ps = vec2(vBind.y * 1.05 + 40.0, abs(bn.z) > 0.75 ? vBind.x : vBind.z);
      float side = max(smoothstep(0.35, 0.75, abs(bn.x)), step(0.75, abs(bn.z))); vec4 s1 = texture2D(tScale, pt * 0.085);
      ${low ? 'vec4 s2 = texture2D(tScale, ps * 0.085); vec4 sc = side > 0.5 ? s2 : s1;' : 'vec4 s2 = texture2D(tScale, ps * 0.085); vec4 sc = mix(s1, s2, side);'}
      vec4 br = mix(texture2D(tBrush, pt * 0.021), texture2D(tBrush, ps * 0.021), side);
      float turfN = br.r * 0.62 + br.b * 0.38 + ao * 0.12;
      float wild = uTurf > 0.001 ? smoothstep(1.02, 0.94, turfN + (1.0 - uTurf) * 1.05) : 0.0;
      wild *= ${lids ? '1.0' : 'smoothstep(-1.1, -0.6, up)'};
      float grass = smoothstep(0.47, 0.56, max(vMat.x, wild) + (br.b - 0.5) * 0.34 + (br.g - 0.3) * 0.1), stone = smoothstep(0.45, 0.6, vMat.z + (br.b - 0.5) * 0.2), horn = smoothstep(0.46, 0.56, vMat.w), gum = smoothstep(0.42, 0.62, vAux.y); grass *= (1.0 - stone * 0.9) * (1.0 - horn * (1.0 - wild));
      float bare = (1.0 - grass) * (1.0 - stone) * (1.0 - horn) * (1.0 - gum);
      // scales catch the light one by one; broad plates under the throat and belly
      float band = vBind.z * 0.62 + abs(vBind.x) * 0.05, bw = abs(fract(band) - 0.5) * 2.0, plates = vAux.z * step(vBind.z, ${lids ? '-999.0' : '900.0'});
      vec2 sn = (sc.xy * 2.0 - 1.0) * bare * (1.0 - plates) * 0.75 * (1.0 - smoothstep(68.0, 72.0, vBind.z) * 0.85);
      vec3 bump = mix(vec3(sn.x, 0.0, sn.y), vec3(0.0, sn.x, sn.y), side); lookN = normalize(lookN + (abs(bn.x) > 0.02 ? bump * vec3(1.0) : bump) * smoothstep(420.0, 60.0, length(cameraPosition - lookW)));
      vec3 hide = hideColor(up, max(plates, smoothstep(-0.2, -0.85, up) * 0.6), sc.w, br.r);
      hide *= mix(1.0, mix(0.76, 1.06, smoothstep(0.0, 0.5, sc.z)), 1.0 - plates); hide *= mix(1.0, mix(0.72, 1.04, smoothstep(0.0, 0.32, 1.0 - bw)), plates);
      hide = mix(hide, ${c('#7f9447')}, smoothstep(0.45, 0.8, vAux.w * 0.55 + br.r * 0.5) * 0.55 * (1.0 - plates));
      vec3 col = mix(hide, turfColor(side > 0.5 ? ps + 7.0 : pt, clamp(vMat.y * 1.5 + wild * smoothstep(0.6, 0.7, br.r) * 0.35, 0.0, 1.0), ao, bn), grass);
      vec3 rock = mix(${c('#8f8a80')}, ${c('#c4b8a4')}, smoothstep(0.3, 0.7, br.b * 0.5 + up * 0.35 + 0.1)); rock = mix(rock, ${c('#cfa24a')}, smoothstep(0.6, 0.74, br.r) * 0.6); rock = mix(rock, ${c('#6f8f3e')}, smoothstep(0.55, 0.85, vAux.w * 0.75 + br.r * 0.35) * 0.8);
      col = mix(col, rock, stone);
      vec3 hornC = mix(${c('#a08a5c')}, ${c('#efdfb6')}, clamp(smoothstep(14.0, 25.0, vBind.y) * 0.75 + (br.b - 0.5) * 0.5 + 0.15, 0.0, 1.0)) ; hornC = mix(hornC, ${c('#74923f')}, smoothstep(0.62, 0.88, vAux.w * 0.7 + br.r * 0.45) * 0.75); col = mix(col, hornC, horn * (1.0 - wild));
      col = mix(col, ${lids ? c('#c4917c') : c('#a9504a')}, gum);
      col *= mix(vec3(0.34, 0.27, 0.36), vec3(1.0), smoothstep(0.05, 0.9, ao));
      // the leaf at the end of the tail
      float leaf = smoothstep(69.0, 74.0, vBind.z) * (1.0 - gum); if (leaf > 0.0) { float lx = abs(vBind.x), rib = smoothstep(0.55, 0.1, lx), v = abs(fract((lx * 0.9 - (vBind.z - 69.0)) / 3.4) - 0.5) * 2.0;
        vec3 lf = mix(${c('#8fa544')}, ${c('#d8b04c')}, smoothstep(0.35, 0.7, br.r + (vBind.z - 82.0) * 0.012)); lf = mix(lf, ${c('#c9713a')}, smoothstep(0.55, 0.9, lx / 8.0 + (vBind.z - 80.0) * 0.03) * 0.7); lf = mix(lf, lf * 1.35, max(rib, smoothstep(0.16, 0.0, v) * 0.7)); col = mix(col, lf, leaf); }
      // turf edge throws a small dark lip on the hide
      col *= 1.0 - 0.34 * smoothstep(0.3, 0.5, vMat.x) * (1.0 - grass) * step(uTurf, 0.5);
      diffuseColor.rgb = col;` });
}
export function membraneMaterial(u) {
  const t = paintTiles(), skin = wingTexture();
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.userData.ready = skin.userData.ready;
  return applyLook(mat, { rim: 0.7, wrap: 0.5, uniforms: { ...u, tScale: { value: t.scales }, tBrush: { value: t.brush }, tWing: { value: skin } },
    vertexPars: 'attribute vec4 aW; varying vec4 vW; varying vec2 vWuv; varying vec3 vLoc;', vertex: 'vW = aW; vWuv = uv; vLoc = position;',
    fragmentPars: 'varying vec4 vW; varying vec2 vWuv; varying vec3 vLoc; uniform sampler2D tWing;' + COMMON,
    color: /* glsl */`
      vec4 w = texture2D(tWing, vWuv); float edge = smoothstep(0.93, 1.0, vW.y); vec4 bw = texture2D(tBrush, vWuv * vec2(3.0, 2.4));
      float thin = w.g * mix(0.72, 1.1, bw.r) * (1.0 - 0.5 * w.r);
      vec3 col = mix(${c('#a5714a')}, ${c('#d9a05c')}, smoothstep(0.25, 0.75, bw.r)); col = mix(col, ${c('#8f6a4e')}, (1.0 - w.g) * 0.7);
      col = mix(col, ${c('#6b3b34')}, w.r * 0.62); col = mix(col, ${c('#e8c07a')}, edge * 0.45);
      float moss = smoothstep(0.42, 0.75, w.b * 0.75 + bw.b * 0.35) * (gl_FrontFacing ? 1.0 : 0.35);
      float tn = bw.r * 0.55 + bw.b * 0.45, wild = uTurf > 0.001 ? smoothstep(1.0, 0.93, tn + (1.0 - uTurf) * 1.05) : 0.0;
      float cover = max(moss * 0.85, wild); col = mix(col, turfColor(vLoc.xz, 0.4 * wild * smoothstep(0.6, 0.72, bw.r), 0.9, vec3(0.0, 1.0, 0.0)), cover); thin *= 1.0 - cover * 0.9;
      diffuseColor.rgb = col;`,
    shade: /* glsl */`{ float thr = clamp(-lookNdl * 0.8 + 0.42, 0.0, 1.0) * (0.5 + 0.9 * toSun * toSun) * thin;
      vec3 glow = mix(${c('#ff9a3c')}, ${c('#ffd27a')}, thin * 0.7) * mix(1.0, 0.45, w.r); outgoingLight += glow * uSunColor * thr * 0.62 * mix(0.55, 1.0, lookSh); }` });
}
export function armMaterial(u) {
  const t = paintTiles();
  return applyLook(new THREE.MeshLambertMaterial(), { rim: 1.1, wrap: 0.4, uniforms: { ...u, tScale: { value: t.scales }, tBrush: { value: t.brush } },
    vertexPars: 'attribute vec4 aW; varying vec4 vW; varying vec2 vWuv; varying vec3 vLoc;', vertex: 'vW = aW; vWuv = uv; vLoc = position;',
    fragmentPars: 'varying vec4 vW; varying vec2 vWuv; varying vec3 vLoc;' + COMMON,
    color: /* glsl */`
      float finger = step(0.1, vW.y), claw = step(2.9, vW.y); vec2 p = vec2(vW.x * 52.0 + vW.y * 40.0, vW.z * mix(18.0, 6.0, finger)); vec4 sc = texture2D(tScale, p.yx * 0.075), br = texture2D(tBrush, p * 0.024);
      float up = lookN.y; vec3 col = hideColor(vW.w, smoothstep(-0.2, -0.8, vW.w) * 0.6, sc.w, br.r) * mix(0.66, 1.08, smoothstep(0.05, 0.5, sc.z)); lookN = normalize(lookN + vec3(sc.x - 0.5, 0.0, sc.y - 0.5) * 0.8 * (1.0 - finger));
      col = mix(col, ${c('#a98a5e')}, finger * 0.55);
      float mossy = smoothstep(0.35, 0.65, vW.w * 0.62 + br.r * 0.7 - vW.x * 0.42 - finger * 0.3), wild = uTurf > 0.001 ? smoothstep(1.0, 0.93, br.r * 0.6 + br.b * 0.4 + (1.0 - uTurf) * 1.05) : 0.0;
      col = mix(col, turfColor(vLoc.xz, smoothstep(0.55, 0.7, br.r) * 0.7, 1.0, lookN), max(mossy, wild) * (1.0 - claw));
      col = mix(col, ${c('#e6d2a4')}, claw * 0.9); col *= mix(0.72, 1.0, smoothstep(0.0, 0.12, vW.x)); diffuseColor.rgb = col;` });
}
