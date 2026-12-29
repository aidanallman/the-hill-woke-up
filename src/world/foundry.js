// The workshop. Meshes start with a stub, a crew of workers makes the real shapes, and each is swapped in as it lands. No download.
// fine() one sculpted shape, land() one ground, raw() a promise of plain arrays. Asked first, made first.
import * as THREE from 'three';
import { make } from './shapes.js';
import { land } from './fields.js';
import { groundFrom } from './Land.js';
const all = { ...make, ...land };
export function toGeo(r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.n, 3)); g.setAttribute('ao', new THREE.BufferAttribute(r.ao, 1)); g.setIndex(new THREE.BufferAttribute(r.i, 1)); g.computeBoundingSphere(); return g; }
export const stubArrays = ex => ({ p: new Float32Array(9), n: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), ao: new Float32Array(3), ex: ex ? new Float32Array(3 * ex) : null, i: new Uint16Array([0, 1, 2]) });
export const stub = () => toGeo(stubArrays());
const breath = () => new Promise(ok => setTimeout(ok, 0));
const hire = () => { try { return Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)) }, () => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onerror = () => { w.broken = true; }; return w; }); } catch { return null; } };
let early = hire(); // the crew clocks in while the rest of the game is still loading
const PATIENCE = 6000; // ms a worker may keep one job before the page makes it itself
export class Foundry {
  constructor({ patience = PATIENCE } = {}) { Object.assign(this, { queue: [], out: new Map(), id: 0, left: 0, line: Promise.resolve(), patience, late: 0 }); this.done = new Promise(ok => { this.ok = ok; });
    this.crew = early || hire() || []; early = null; this.free = [...this.crew];
    for (const w of [...this.crew]) { w.onmessage = e => { const j = this.out.get(e.data.id); if (!j || j.w !== w) return; this.out.delete(j.id); clearTimeout(j.t); this.free.push(w); this._next(); j.ok(e.data.r); }; w.onerror = w.onmessageerror = () => this._sack(w); if (w.broken) this._sack(w); } }
  tell(f, ...a) { all[f](...a); for (const w of this.crew) w.postMessage({ f, a }); }
  // every job is counted from the asking until its answer is used up. The crew goes home when the count is nought, never before
  raw(f, ...a) { this.left++; const p = new Promise((ok, no) => { this.queue.push({ id: this.id++, f, a, ok, no }); this._next(); }); const off = () => this._off(); p.then(off, off); return p; }
  // one shape handed over per breath, so the page never stalls
  fine(cb, f, ...a) { this._later(r => cb(toGeo(r)), f, a); }
  land(mesh, f, ...a) { this._later(r => { const old = mesh.geometry; mesh.geometry = groundFrom(r, 0, 0, null).geometry; old.dispose(); }, f, a); }
  _later(cb, f, a) { this.left++; const bad = e => console.error('workshop', f, e), off = () => this._off(); this.raw(f, ...a).then(r => { this.line = this.line.then(() => cb(r)).catch(bad).then(breath).then(off); }, e => { bad(e); off(); }); }
  close() { this.closed = true; if (!this.left) this._end(); }
  _off() { if (!--this.left && this.closed) this._end(); }
  _end() { for (const w of this.crew) w.terminate(); this.crew = []; this.free = []; this.ok(); }
  _next() { while (this.free.length && this.queue.length) { const j = this.queue.shift(), w = j.w = this.free.pop(); this.out.set(j.id, j); j.t = setTimeout(() => this._sack(w), this.patience); w.postMessage({ id: j.id, f: j.f, a: j.a }); } if (!this.crew.length) this._solo(); }
  // a worker that broke or went quiet is let go. The page makes what it was holding, the others carry on
  _sack(w) { if (!this.crew.includes(w)) return; w.terminate(); this.crew = this.crew.filter(x => x !== w); this.free = this.free.filter(x => x !== w);
    for (const j of [...this.out.values()]) if (j.w === w) { this.out.delete(j.id); clearTimeout(j.t); this.late++; this._make(j); } this._next(); }
  _alone() { for (const w of [...this.crew]) this._sack(w); if (!this.crew.length) this._next(); }
  _make(j) { try { j.ok(all[j.f](...j.a)); } catch (e) { j.no(e); } }
  // no workers left: one job at a time on the page, with pauses
  async _solo() { if (this.solo) return; this.solo = true; await breath(); while (this.queue.length) { this._make(this.queue.shift()); await new Promise(ok => setTimeout(ok, 30)); } this.solo = false; }
}
