// Reads the sculpted body written by tools/sculpt.
import * as THREE from 'three';
export async function loadBody(name) {
  const base = (import.meta.env && import.meta.env.BASE_URL) || './', res = await fetch(new URL(`${base}dragon-${name}.bin`, document.baseURI)); if (!res.ok) throw new Error('dragon body missing: ' + res.status);
  const buf = await res.arrayBuffer(), len = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))); let o = 4 + len; const n = h.n, take = (T, k) => { const a = new T(buf, o, k); o += a.byteLength; return a; };
  const Q = take(Uint16Array, n * 4), N = take(Int8Array, n * 4), M = take(Uint8Array, n * 4), A = take(Uint8Array, n * 4), SI = take(Uint8Array, n * 4), SW = take(Uint8Array, n * 4), I = take(h.wide ? Uint32Array : Uint16Array, h.i);
  const P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = h.lo[k] + Q[i * 4 + k] / 65535 * (h.hi[k] - h.lo[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); g.setAttribute('aAux', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 130); return g;
}
