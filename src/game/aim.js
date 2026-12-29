// The one person you are best placed to fetch, and where on the hill they would come down if you let go now.
// The interface lays a ring on the grass at that spot. Lean and the ring slides; on the grass it is gold, and gold keeps its word.
import { clamp } from './camera.js';
import { SKY } from '../village/Drifters.js';
export const SPOT = { z: 18, k: 0.68 }; // the ring lies on the near green, and this much of the way out from the middle

export class Aim {
  constructor(run, course) { this.run = run; this.course = course; this.reset(); }
  reset() { this.now = null; this.last = null; this.only = null; this.quiet = 0; }
  // seconds until they pass over the hill, and how many metres right of its middle, with nobody steering from here on
  look(d) {
    const f = this.run.flight, c = Math.cos(f.heading), v = Math.max(20, f.speed * c), hop = Math.sin(f.roll) * 0.2; let T, x, y = d.y - f.base.y;
    if (d.wild) { const A = f.base.z - d.z; T = A / v; x = d.x - this.course.drift(Math.max(0, A), hop); }
    else { // one of ours, floating along with us: they come over the hill near the end of their float
      const n = d.lane; if (!n) return null; const t = d.state === 'fall' ? d.t - SKY.fall : d.t, R = SKY.stay * 0.9 - t, u = 0.9, e = clamp((u - 0.08) / 0.92, 0, 1), la = d.sd * (n.l + (SKY.cross - n.l) * e * e * (3 - 2 * e)); T = R; const go = f.speed * Math.max(0, R); x = n.x + Math.sin(n.h) * go + Math.cos(n.h) * la - this.course.drift(go * c, hop); }
    return { d, T, L: x * c, y };
  }
  update(dt) {
    const { run } = this, D = run.drifters, C = D.reach.x; this.quiet -= dt; let best = null, bs = 1e9, cur = null;
    for (const d of D.list) {
      if (this.only && d !== this.only) continue;
      if (!(d.state === 'float' || d.state === 'rise' || d.state === 'fall' && !d.wild)) continue; const q = this.look(d); if (!q || q.T < -0.25 || q.T > 9 || run.homing > 0.1 && Math.abs(q.y - 4) > 13) continue; const mine = this.now && this.now.d === d; if (mine) cur = q;
      const t = Math.max(0, q.T - 0.35), room = C + Math.min(8 * t * t, 22 * t); if (!this.only && Math.abs(q.L) > room + (mine ? 8 : 0)) continue; // too late for that one
      const s = q.T + Math.abs(q.L) / 40 - (d.wild ? 0 : 2.2) - (mine ? 1.3 : 0); if (s < bs) { bs = s; best = q; }
    }
    const was = this.now; if (was && (!cur || best && best.d !== was.d || !best)) { // done with this one: landed, slipped by, or somebody better
      const st = was.d.state; if (st !== 'sweep' && was.T < 1.6 && !D.list.some(d => d.state === 'sweep') && !best) this.#missed(was); this.now = null; }
    if (best) {
      if (!this.now) this.now = { d: best.d, t: 0, x: was && was.t > 0.1 ? was.x : this.#place(best.L, C), gold: 0, lined: false, had: 0 };
      const n = this.now; n.t += dt; n.T = best.T; n.L = best.L; const hi = run.s < 900 ? 0 : best.y - 4; /* the first climb is the hill's own business */ n.up = hi > 16 ? 1 : hi < -12 ? -1 : 0;
      n.lined = Math.abs(best.L) < (n.lined ? C - 1 : C - 5) && !n.up; if (n.lined) n.had = run.t; n.x += (this.#place(best.L, C) - n.x) * (1 - Math.exp(-dt / 0.11)); n.gold += ((n.lined ? 1 : 0) - n.gold) * (1 - Math.exp(-dt / 0.09));
    }
  }
  #place(L, C) { const a = Math.abs(L); return Math.sign(L) * (a < C ? a * SPOT.k : C * SPOT.k + 5 + Math.min(11, (a - C) * 0.4)); }
  #missed(n) { if (this.quiet > 0 || this.only || this.run.homing > 0.1) return; this.quiet = 4; const C = this.run.drifters.reach.x, gap = Math.abs(n.L) - C; this.last = { x: n.x, t: 0 }; this.run.pop(n.up ? (n.up > 0 ? 'Too low' : 'Too high') : this.run.t - n.had < 2.5 ? 'Flew past!' : gap < 12 ? 'So close!' : 'Lean sooner', null, false, '#fff6e0'); }
  // the catch lands them exactly where the ring was
  swept(id) { const { run } = this, d = run.drifters.list.find(q => q.id === id), v = run.village; if (!d || !d.to) return; const n = this.now && this.now.d === d ? this.now : null, x = clamp(n ? n.x : d.from[0] * SPOT.k, -14, 14), [tx, tz] = v.slide.nearestFree(x, SPOT.z + (n ? 0 : (id % 5) - 2), d.kind === 'cow' ? 1.4 : 0.9); d.to[1] += run.backAt(tx, tz) - run.backAt(d.to[0], d.to[2]); d.to[0] = tx; d.to[2] = tz; }
}
