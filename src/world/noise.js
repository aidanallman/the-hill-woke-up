// Noise for shapes (JS, seeded) and for paint (textures made once on the GPU / CPU, nothing downloaded).
import * as THREE from 'three';
import { rng } from '../shared/rng.js';
import { q, mix } from './noisecore.js';
export * from './noisecore.js';

function pass(renderer, size, frag, uniforms = {}, type = THREE.HalfFloatType) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 4 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 u;\n' + frag }));
  m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); const prev = renderer.getRenderTarget(), au = renderer.autoClear; renderer.autoClear = true;
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(prev); renderer.autoClear = au; m.geometry.dispose(); m.material.dispose(); return rt.texture;
}
const TILE = /* glsl */`
vec3 h3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float smx(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
// round heads of cloud, tiling every n cells
float heads(vec2 p, float n, float seed){ vec2 c = floor(p), f = fract(p); float h = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j); vec3 r = h3(mod(c + o, n) + seed); vec2 d = o + r.xy - f; float R = 0.55 + 0.45 * r.z; float s = R * R - dot(d, d); h = smx(h, s > 0.0 ? sqrt(s) * (0.55 + 0.45 * r.z) : 0.0, 0.16); }
  return h; }
float vn(vec2 p, float n){ vec2 c = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h3(mod(c, n)).x, h3(mod(c + vec2(1, 0), n)).x, f.x), mix(h3(mod(c + vec2(0, 1), n)).x, h3(mod(c + 1.0, n)).x, f.x), f.y); }
float vn2(vec2 p, vec2 n){ vec2 c = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h3(mod(c, n)).x, h3(mod(c + vec2(1, 0), n)).x, f.x), mix(h3(mod(c + vec2(0, 1), n)).x, h3(mod(c + 1.0, n)).x, f.x), f.y); }
float vf(vec2 p, float n){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p, n); p *= 2.0; n *= 2.0; a *= 0.5; } return s; }
`;
// billow map: r height 0..1, g b slope, a hollow (0 deep between heads .. 1 on top)
export function makeBillow(renderer, size = 1024) {
  const H = TILE + `uniform float N; float height(vec2 u){ vec2 w = (vec2(vn(u * 7.0, 7.0), vn(u * 7.0 + 3.0, 7.0)) - 0.5) * 0.05; vec2 p = u + w;
    float a = heads(p * 5.0, 5.0, 1.0), b = heads(p * 13.0 + 0.3, 13.0, 7.0), c = heads(p * 31.0 + 0.7, 31.0, 19.0), d = heads(p * 67.0, 67.0, 31.0);
    return a * 0.50 + b * 0.30 * (0.5 + 0.8 * a) + c * 0.15 * (0.4 + b) + d * 0.05; }`;
  const raw = pass(renderer, size, H + `void main(){ float e = 1.0 / ${size}.0; float h = height(u); gl_FragColor = vec4(h, (height(u + vec2(e, 0.0)) - height(u - vec2(e, 0.0))) / (2.0 * e), (height(u + vec2(0.0, e)) - height(u - vec2(0.0, e))) / (2.0 * e), 1.0); }`);
  return pass(renderer, size, `uniform sampler2D t; void main(){ vec4 c = texture2D(t, u); float b = textureLod(t, u, 4.5).r, b2 = textureLod(t, u, 6.0).r; gl_FragColor = vec4(c.rgb, clamp(0.5 + (c.r - b) * 2.2 + (c.r - b2) * 1.2, 0.0, 1.0)); }`, { t: { value: raw } });
}
// brush map: r soft fbm, g long strokes, b dabs, a fine grain. Tiles.
export function makeBrush(renderer, size = 512) {
  return pass(renderer, size, TILE + `void main(){ vec2 w = vec2(vf(u * 4.0, 4.0), vf(u * 4.0 + 5.0, 4.0)) - 0.5;
    float a = vf(u * 5.0 + w * 0.6, 5.0); vec2 s = vec2(u.x * 5.0, u.y * 26.0) + w * vec2(0.5, 1.8); float g = vn2(s, vec2(5.0, 26.0)) * 0.6 + vn2(s * vec2(3.0, 2.0), vec2(15.0, 52.0)) * 0.4;
    float b = heads(u * 24.0 + w, 24.0, 3.0); gl_FragColor = vec4(a, g, b, vn(u * 128.0, 128.0)); }`, {}, THREE.UnsignedByteType);
}
// 3D detail: r round little heads, g soft noise. Tiles in all directions.
export function make3D(n = 40) {
  const d = new Uint8Array(n * n * n * 2), cells = 5, pts = []; const r = rng(5); for (let i = 0; i < cells ** 3; i++) pts.push([r(), r(), r(), 0.55 + 0.45 * r()]);
  const g2 = 8, gr = []; for (let i = 0; i < g2 ** 3; i++) gr.push(r());
  const G = (x, y, z) => gr[((z % g2) * g2 + (y % g2)) * g2 + (x % g2)];
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o += 2) {
    const px = x / n * cells, py = y / n * cells, pz = z / n * cells, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz); let h = 0;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const p = pts[(((cz + k + cells) % cells) * cells + ((cy + j + cells) % cells)) * cells + ((cx + i + cells) % cells)];
      const dx = cx + i + p[0] - px, dy = cy + j + p[1] - py, dz = cz + k + p[2] - pz, s = p[3] * p[3] - dx * dx - dy * dy - dz * dz; if (s > 0) h = Math.max(h, Math.sqrt(s)); }
    d[o] = Math.min(255, h * 255);
    const qx = x / n * g2, qy = y / n * g2, qz = z / n * g2, xi = Math.floor(qx), yi = Math.floor(qy), zi = Math.floor(qz), u = q(qx - xi), v = q(qy - yi), w = q(qz - zi);
    const f = k => mix(mix(G(xi, yi, k), G(xi + 1, yi, k), u), mix(G(xi, yi + 1, k), G(xi + 1, yi + 1, k), u), v);
    d[o + 1] = mix(f(zi), f(zi + 1), w) * 255;
  }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
