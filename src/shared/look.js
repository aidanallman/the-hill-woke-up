// Shared light and air for the whole game (owned by the world artist).
//
//   import { applyLook, look, wind, setupRenderer, makeSkyDome } from '../shared/look.js'
//
//   setupRenderer(renderer)             once: colour space, no tone mapping (the grade is in the shaders), soft shadows
//   applyLook(material, opts)           any Lambert / Standard / Phong / Toon (lit) or Basic / Points / Sprite / Line (haze only)
//   scene.add(makeSkyDome())            the plain painted sky for labs. The real World adds its own, richer one.
//
// opts, all optional:
//   rim      0..2   warm edge light toward the sun, default 1
//   trans    0..1   thin things glow when the sun is behind them: wing membrane, leaves, sheets. Use side: DoubleSide
//   transColor      THREE.Color the light picks up on its way through (default: the surface colour, warmed)
//   gloss    0..1   one soft painted highlight: wet scales, eye, water
//   wrap     0..1   how far light creeps round the form, default 0.35 (higher is softer, good for wool and grass)
//   sway     metres vertices above local y = 0 lean with the wind, more the higher they are
//   haze     0..1   how much air sits in front of it, default 1
//   ink      0..1   darkens and saturates the turning edge a little, a paper cut-out line. Default 0
//   uniforms, vertexPars, vertex, fragmentPars, color, shade    extra GLSL if you need it, so nobody has to fight over onBeforeCompile:
//       vertex: may change `transformed` (local). `lookOrigin` is the instance origin in the world.
//       color:  may change `diffuseColor`. `lookW` is the world position, `lookN` the world normal, `lookV` direction to camera.
//       shadow: may darken `lookSh`, the sun shadow, before lighting (baked shade for example).
//       clear:  [a, b] melts where it stands between camera and hill (lane width at each end). Needs transparent: true.
//       shade:  may change `outgoingLight` after lighting and before air. `lookSh` is the shadow 0..1, `lookNdl` the sun term.
//
// Vertex colours, instancing, skinning, morphs, flatShading and shadow maps all work as normal.
// Point lights still work and add on top. Directional, ambient and hemisphere lights do not add light: sun and sky come
// from `look`. (A DirectionalLight is still what casts the shadow map, the World owns it.)
// Own ShaderMaterial? uniforms: lookUniforms({ mine }), put LOOK_GLSL at the top of the fragment shader and finish with
//       col = lookAir(col, worldPos); gl_FragColor = vec4(lookGrade(col), a);  #include <colorspace_fragment>
import * as THREE from 'three';

const C = h => new THREE.Color(h);
export const look = {
  uTime: { value: 0 },
  // sun and bounce
  uSunDir: { value: new THREE.Vector3(-0.42, 0.2, -0.88).normalize() },
  uSunColor: { value: C('#ffd9a0').multiplyScalar(1.5) },
  uSkyColor: { value: C('#8fa6d8') },       // colour of light on upward faces in shadow
  uGroundColor: { value: C('#b58f96') },    // colour of light bounced up from below
  uRimColor: { value: C('#ffd29a').multiplyScalar(1.3) },
  uTermColor: { value: C('#f08a5a') },      // warm band where light turns into shadow
  // sky gradient, also what the air fades to
  uSkyZenith: { value: C('#5f8fc4') },
  uSkyMid: { value: C('#a9c6dc') },
  uSkyHorizon: { value: C('#f6d9bd') },
  uSkyLow: { value: C('#d9bfc4') },
  uSkyGlow: { value: C('#fff0cf') },
  uSkyAnti: { value: C('#b9b4d4') },
  uSkyShape: { value: new THREE.Vector4(0.2, 0.75, 1, 0.6) }, // mid height, zenith height, glow amount, anti-sun amount
  // air
  uHazeDensity: { value: 0.00055 },
  uHazeTint: { value: new THREE.Vector3(0.86, 1.0, 1.2) },    // which colours the air takes first
  uCloudY: { value: 0 },                                      // top of the cloud sea
  uCloudHaze: { value: new THREE.Vector2(0.0022, 14) },        // extra density at the cloud top, how fast it thins upward
  // weather
  uFlash: { value: 0 }, uFlashPos: { value: new THREE.Vector3(0, 200, -600) }, uFlashColor: { value: C('#cfe6ff').multiplyScalar(2.2) },
  uShade: { value: 0 },                                       // drifting cloud shadows on the land
  uWind: { value: new THREE.Vector3(3, 0, 1) },
  // the hill, for anything that must not stand between it and the camera: xyz, and how much (0 off)
  uHill: { value: new THREE.Vector4(0, 0, 0, 0) },
  // grade
  uGrade: { value: new THREE.Vector4(1, 1, 1, 0) },           // exposure, saturation, contrast, lift
  uLift: { value: C('#6a78a8') },
};
// where the wind goes, metres a second. The World moves it, everybody may read it.
export const wind = look.uWind.value;
export const lookTime = () => look.uTime.value;
export const lookUniforms = (extra = {}) => ({ ...look, ...extra });
// Labs without a World can call this each step so wind and time still run.
export function tickLook(dt) { look.uTime.value += dt; }

export function setupRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

export const LOOK_GLSL = /* glsl */`
#ifndef LOOK_PARS
#define LOOK_PARS
uniform float uTime; uniform vec3 uSunDir, uSunColor, uSkyColor, uGroundColor, uRimColor, uTermColor;
uniform vec3 uSkyZenith, uSkyMid, uSkyHorizon, uSkyLow, uSkyGlow, uSkyAnti; uniform vec4 uSkyShape;
uniform float uHazeDensity, uCloudY; uniform vec3 uHazeTint; uniform vec2 uCloudHaze;
uniform float uFlash, uShade; uniform vec3 uFlashPos, uFlashColor, uWind; uniform vec4 uGrade; uniform vec3 uLift; uniform vec4 uHill;
// the painted sky, without sun disc or clouds. Everything far away turns into this.
vec3 lookSky(vec3 d){
  float up = max(d.y, 0.0);
  vec3 c = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, uSkyShape.x, up));
  c = mix(c, uSkyZenith, smoothstep(uSkyShape.x * 0.55, uSkyShape.y, up));
  c = mix(c, uSkyLow, smoothstep(0.01, -0.3, d.y));
  vec2 f = d.xz / max(length(d.xz), 1e-4), s = uSunDir.xz / max(length(uSunDir.xz), 1e-4);
  float az = dot(f, s) * 0.5 + 0.5;
  float low = exp(-abs(d.y) * 4.5);
  c = mix(c, uSkyAnti, (1.0 - az) * (1.0 - az) * low * uSkyShape.w);
  float sd = max(dot(d, uSunDir), 0.0);
  float g = pow(sd, 5.0) * 0.38 + pow(sd, 28.0) * 0.42 + az * az * az * low * 0.22;
  c = mix(c, uSkyGlow, clamp(g * uSkyShape.z, 0.0, 1.0));
  if (uFlash > 0.001) { vec3 fd = normalize(uFlashPos - cameraPosition); c += uFlashColor * uFlash * (0.05 + 0.13 * pow(max(dot(d, fd), 0.0), 14.0)); }
  return c;
}
// air between the camera and a point: thin up high, thick near the cloud sea
vec3 lookAirAmount(vec3 w){
  vec3 r = w - cameraPosition; float d = length(r);
  float a = max(cameraPosition.y - uCloudY, -uCloudHaze.y) / uCloudHaze.y, b = max(w.y - uCloudY, -uCloudHaze.y) / uCloudHaze.y;
  float k = b - a; float low = abs(k) < 0.02 ? exp(-a) : (exp(-a) - exp(-b)) / k;
  float od = d * uHazeDensity + (1.0 - exp(-d * uCloudHaze.x * low));
  od += pow(d * uHazeDensity * 0.55, 3.0);
  return 1.0 - exp(-od * uHazeTint);
}
vec3 lookAirK(vec3 col, vec3 w, float k){ return mix(col, lookSky(normalize(w - cameraPosition)), lookAirAmount(w) * k); }
vec3 lookAir(vec3 col, vec3 w){ return lookAirK(col, w, 1.0); }
float lookCloudShade(vec3 w){
  vec2 p = w.xz * 0.0042 - uTime * 0.012 + w.y * 0.003;
  float n = sin(p.x * 1.7 + sin(p.y * 1.3) * 1.4) + sin(p.y * 2.1 + sin(p.x * 0.9 + 2.0) * 1.7) * 0.8 + sin(p.x * 3.7 - p.y * 2.9) * 0.35;
  return 1.0 - uShade * smoothstep(0.1, 0.9, n);
}
// soft painted ramp: a broad half light with a slightly firmer edge inside it
float lookRamp(float ndl, float wrap){
  float soft = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
  return soft * soft * 0.35 + smoothstep(-wrap * 0.45, 0.42 + wrap * 0.35, ndl) * 0.65;
}
// 1 = keep, 0 = gone: things near the line from camera to hill melt away. a, b: how wide the clear lane is at the camera and at the hill
// past: metres beyond the hill's middle where it stops. Stone stops short of the hill (0), so you still see what you hit. Cloud lets go of the whole village (40)
float lookClearTo(vec3 w, float a, float b, float past){
  if (uHill.w < 0.01) return 1.0;
  vec3 h = uHill.xyz - cameraPosition, r = w - cameraPosition; float L = max(length(h), 1.0); h /= L; float t = dot(r, h), k = clamp(t / L, 0.0, 1.0), R = mix(a, b, k);
  float gone = (1.0 - smoothstep(R * 0.75, R * 1.9, length(r - h * t))) * smoothstep(L + 6.0 + past, L - 34.0 + past, t) * smoothstep(-a * 1.5, 0.0, t);
  return 1.0 - max(gone, 1.0 - smoothstep(7.0, 30.0, length(r))) * uHill.w;
}
float lookClear(vec3 w, float a, float b){ return lookClearTo(w, a, b, 0.0); }
float lookGrain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 lookGrade(vec3 c){
  c *= uGrade.x;
  float l = dot(c, vec3(0.25, 0.65, 0.10));
  c = max(mix(vec3(l), c, uGrade.y), 0.0);
  c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), (uGrade.z - 1.0));
  c += uLift * uGrade.w * exp(-l * 7.0);
  vec3 h = max(c - 0.72, 0.0);
  return mix(c, 0.72 + 0.28 * (1.0 - exp(-h / 0.28)), step(0.72, c));
}
#endif
`;

const VERT_PARS = /* glsl */`
varying vec3 vLookV; uniform float uTime; uniform vec3 uWind;
`;
let patchedLights = null;
function lightsChunk() {
  // keep point and spot lights, drop directional: the sun is painted by lookRamp
  if (!patchedLights) patchedLights = THREE.ShaderChunk.lights_fragment_begin
    .replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0')
    .replace('#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0');
  return patchedLights;
}
const f = x => { const s = String(+x); return /[.e]/.test(s) ? s : s + '.0'; };

// Give any three.js material the painted light, rim, haze and lightning. Returns the same material.
export function applyLook(material, opts = {}) {
  if (material.userData.look) return material;
  if (material.isShaderMaterial) { Object.assign(material.uniforms, look); return material; }
  const o = { rim: 1, trans: 0, transColor: null, gloss: 0, wrap: 0.35, sway: 0, haze: 1, ink: 0, ...opts };
  material.userData.look = o;
  material.fog = false;
  const lit = !!(material.isMeshLambertMaterial || material.isMeshStandardMaterial || material.isMeshPhongMaterial || material.isMeshToonMaterial);
  const before = material.onBeforeCompile;
  const extra = { ...(o.uniforms || {}) };
  if (o.transColor) extra.uTransColor = { value: o.transColor };
  const key = JSON.stringify([lit, o.rim, o.trans, !!o.transColor, o.gloss, o.wrap, o.sway, o.haze, o.ink, o.vertexPars, o.vertex, o.fragmentPars, o.color, o.shade, o.shadow, o.clear]);
  material.onBeforeCompile = (s, r) => {
    if (before) before.call(material, s, r);
    Object.assign(s.uniforms, look, extra);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS + (o.vertexPars || ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 lookO4 = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          lookO4 = instanceMatrix * lookO4;
        #endif
        vec3 lookOrigin = (modelMatrix * lookO4).xyz;
        ${o.sway ? `{ float sk = max(transformed.y, 0.0) * ${f(o.sway)}; float ws = min(length(uWind), 30.0) * 0.12;
          float ph = uTime * (1.6 + ws * 0.5) + dot(lookOrigin.xz, vec2(0.21, 0.17)) + transformed.y * 0.35;
          transformed.xz += normalize(uWind.xz + 1e-4) * sk * ws * (0.55 + 0.45 * sin(ph)) + vec2(sin(ph * 1.7), cos(ph * 1.3)) * sk * 0.12; }` : ''}
        ${o.vertex || ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n vLookV = mvPosition.xyz;');
    let fs = s.fragmentShader;
    if (!/varying vec3 vLookV/.test(fs)) fs = fs.replace('#include <common>', '#include <common>\nvarying vec3 vLookV;\n' + LOOK_GLSL + (o.transColor ? 'uniform vec3 uTransColor;\n' : '') + (o.fragmentPars || ''));
    const pre = `vec3 lookW = (vec4(vLookV, 0.0) * viewMatrix).xyz + cameraPosition; vec3 lookV = normalize(cameraPosition - lookW);`;
    if (lit) {
      fs = fs.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
        float lookShadow(){
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          if (!receiveShadow) return 1.0; DirectionalLightShadow dl = directionalLightShadows[0];
          return getShadow(directionalShadowMap[0], dl.shadowMapSize, dl.shadowIntensity, dl.shadowBias, dl.shadowRadius, vDirectionalShadowCoord[0]);
        #else
          return 1.0;
        #endif
        }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${pre} vec3 lookN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          ${o.clear ? `{ float cl = lookClear(lookW, ${f(o.clear[0])}, ${f(o.clear[1])}); cl = clamp(cl * 1.25 - 0.12, 0.0, 1.0); if (cl < 0.004) discard; diffuseColor.a = cl; }` : ''}
          ${o.color || ''}`)
        .replace('#include <lights_fragment_begin>', lightsChunk())
        .replace('#include <opaque_fragment>', `
          float lookNdl = dot(lookN, uSunDir);
          float lookSh = lookShadow() * lookCloudShade(lookW); ${o.shadow || ''}
          vec3 lookAlb = diffuseColor.rgb;
          float lk = lookRamp(lookNdl, ${f(o.wrap)});
          float lit1 = lk * mix(1.0, lookSh, smoothstep(-0.25, 0.1, lookNdl));
          vec3 sky = mix(uGroundColor, uSkyColor, smoothstep(-0.75, 0.75, lookN.y));
          vec3 sun = uSunColor * lit1;
          float term = lk * (1.0 - lk) * 4.0 * mix(0.35, 1.0, lookSh);
          sun += uTermColor * term * 0.16;
          outgoingLight = lookAlb * (sky + sun);
          // the shadow side keeps its own colour, a little richer than the lit side
          outgoingLight = mix(outgoingLight, outgoingLight * mix(vec3(1.0), lookAlb / max(max(lookAlb.r, max(lookAlb.g, lookAlb.b)), 1e-3), 0.35), 1.0 - lit1);
          float lookNv = clamp(dot(lookN, lookV), 0.0, 1.0);
          float toSun = clamp(-dot(lookV, uSunDir), 0.0, 1.0);
          ${o.trans ? `{ float thr = clamp(-lookNdl * 0.75 + 0.35, 0.0, 1.0) * (0.45 + 0.75 * toSun * toSun);
            vec3 tc = ${o.transColor ? 'uTransColor' : 'lookAlb * vec3(1.25, 1.0, 0.55)'};
            outgoingLight += tc * uSunColor * thr * ${f(o.trans)} * mix(0.45, 1.0, lookSh); }` : ''}
          ${o.ink ? `outgoingLight *= mix(vec3(1.0), lookAlb * 0.5 + 0.18, smoothstep(0.42, 0.08, lookNv) * ${f(o.ink)});` : ''}
          ${o.rim ? `{ float fr = pow(1.0 - lookNv, 3.0); float side = smoothstep(-0.35, 0.55, lookNdl + 0.25 * toSun);
            outgoingLight += uRimColor * (lookAlb * 0.6 + 0.22) * fr * side * (0.35 + 1.5 * toSun * toSun) * mix(0.3, 1.0, lookSh) * ${f(o.rim)}; }` : ''}
          ${o.gloss ? `{ vec3 hv = normalize(uSunDir + lookV); float sp = pow(max(dot(lookN, hv), 0.0), ${f(8 + 90 * o.gloss)});
            outgoingLight += uSunColor * smoothstep(0.15, 0.75, sp) * ${f(o.gloss * 0.8)} * lookSh;
            outgoingLight += lookSky(reflect(-lookV, lookN)) * ${f(o.gloss * 0.35)} * pow(1.0 - lookNv, 3.0); }` : ''}
          if (uFlash > 0.001) { vec3 fl = uFlashPos - lookW; outgoingLight += lookAlb * uFlashColor * uFlash * clamp(dot(lookN, normalize(fl)) * 0.6 + 0.4, 0.0, 1.0); }
          outgoingLight += reflectedLight.directDiffuse + totalEmissiveRadiance;
          ${o.shade || ''}
          outgoingLight = lookGrade(lookAirK(outgoingLight, lookW, ${f(o.haze)}));
          #include <opaque_fragment>`);
    } else {
      fs = fs.replace('#include <opaque_fragment>', `
          ${pre} float lookSh = 1.0, lookNdl = 1.0; vec3 lookN = lookV;
          ${o.color ? o.color + '\n outgoingLight = diffuseColor.rgb;' : ''}
          ${o.shade || ''}
          outgoingLight = lookGrade(lookAirK(outgoingLight, lookW, ${f(o.haze)}));
          #include <opaque_fragment>`);
    }
    s.fragmentShader = fs;
  };
  material.customProgramCacheKey = () => 'look:' + key;
  material.needsUpdate = true;
  return material;
}

// Plain painted sky for labs. Follows whichever camera draws it, never clips, costs one draw call.
export function makeSkyDome() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: lookUniforms(), depthWrite: false, depthTest: true,
    vertexShader: `varying vec3 vD; void main(){ vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); vD = (vec4(v.xyz / v.w, 0.0) * viewMatrix).xyz; gl_Position = vec4(position.xy, 0.99999, 1.0); }`,
    fragmentShader: LOOK_GLSL + `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = lookSky(d);
      float s = dot(d, uSunDir); c += uSunColor * (smoothstep(0.9993, 0.99965, s) + 0.18 * pow(max(s, 0.0), 420.0));
      gl_FragColor = vec4(lookGrade(c), 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1000; return m;
}
