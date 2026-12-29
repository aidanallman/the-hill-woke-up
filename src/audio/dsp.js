// Small signal toolbox. Pure maths on Float32Arrays: no Web Audio in here, so it runs in a worker,
// in the page or in Node, and always gives the same result for the same seed.
export const TAU = Math.PI * 2;
export const mtof = m => 440 * 2 ** ((m - 69) / 12);
export const db = d => 10 ** (d / 20);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// piecewise curve through [t, value] points, eased
export function curve(pts) {
  return t => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], smooth(pts[i - 1][0], pts[i][0], t));
    return pts[pts.length - 1][1];
  };
}
export class Biquad {
  constructor(type, f, q, sr, g = 0) { this.z1 = 0; this.z2 = 0; this.type = type; this.sr = sr; this.set(f, q, g); }
  set(f, q, g = 0) {
    const w = TAU * clamp(f, 5, this.sr * 0.48) / this.sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (g / 40);
    let b0, b1, b2, a0, a1, a2;
    switch (this.type) {
      case 'lp': b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case 'hp': b1 = -(1 + c); b0 = b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case 'pk': b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break;
      case 'hs': { const k = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + k); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - k); a0 = A + 1 - (A - 1) * c + k; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - k; break; }
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  run(x) { const y = this.b0 * x + this.z1; this.z1 = this.b1 * x - this.a1 * y + this.z2; this.z2 = this.b2 * x - this.a2 * y; return y; }
}
export function filter(x, ...specs) { // specs: [type, f, q, gain, sr]
  for (const [type, f, q, sr, g] of specs) { const b = new Biquad(type, f, q, sr, g); for (let i = 0; i < x.length; i++) x[i] = b.run(x[i]); }
  return x;
}
export function sweep(x, type, fFn, q, sr) { // time-varying filter, coefficients every 32 samples
  const b = new Biquad(type, fFn(0), q, sr);
  for (let i = 0; i < x.length; i++) { if ((i & 31) === 0) b.set(fFn(i / sr), typeof q === 'function' ? q(i / sr) : q); x[i] = b.run(x[i]); }
  return x;
}
export const buf = (dur, sr) => new Float32Array(Math.ceil(dur * sr));
export function noise(dur, sr, r) { const x = buf(dur, sr); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; }
export function brown(dur, sr, r) { const x = buf(dur, sr); let y = 0; for (let i = 0; i < x.length; i++) { y = y * 0.996 + (r() * 2 - 1) * 0.09; x[i] = y; } return x; }
export function shape(x, sr, env) { for (let i = 0; i < x.length; i++) x[i] *= env(i / sr); return x; }
export function add(out, x, at = 0, g = 1, sr = 44100) { const o = Math.max(0, Math.round(at * sr)); const n = Math.min(x.length, out.length - o); for (let i = 0; i < n; i++) out[o + i] += x[i] * g; return out; }
export function peak(...chs) { let p = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > p) p = a; } return p; }
export function rms(x) { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length); }
export function norm(chs, to = 0.9) { const p = peak(...chs) || 1; for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= to / p; return chs; }
// no clicks: remove DC and round off both ends
export function finish(chs, sr, { to = 0.9, fin = 0.002, fout = 0.02, hp = 22 } = {}) {
  for (const c of chs) { filter(c, ['hp', hp, 0.7, sr]); const a = Math.max(1, fin * sr | 0), z = Math.min(c.length, Math.max(1, fout * sr | 0)); for (let i = 0; i < a; i++) c[i] *= i / a; for (let i = 0; i < z; i++) c[c.length - 1 - i] *= i / z; }
  return norm(chs, to);
}
export const drive = (x, k) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / Math.tanh(k); return x; };
// one cycle of a band-limited wave from a list of harmonic levels
const TN = 2048;
export function table(nh, amp) {
  const t = new Float32Array(TN + 1); nh = Math.min(nh, 200);
  for (let n = 1; n <= nh; n++) { const a = amp(n); if (Math.abs(a) < 1e-5) continue; const w = TAU * n / TN; for (let i = 0; i < TN; i++) t[i] += a * Math.sin(w * i); }
  t[TN] = t[0]; return t;
}
export const read = (t, ph) => { const x = ph * TN, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); };
// slow wandering value, for things made by hands and lungs
export function wander(r, rate, sr) { let a = r() * 2 - 1, b = r() * 2 - 1, p = r(); const st = rate / sr; return n => { p += st * n; if (p >= 1) { p -= 1; a = b; b = r() * 2 - 1; } return lerp(a, b, p * p * (3 - 2 * p)); }; }
// bake a seamless loop: the last xf seconds slide back into the sound just before the loop start
export function bakeLoop(chs, sr, start, end, xf) {
  const S = Math.round(start * sr), E = Math.round(end * sr), X = Math.round(xf * sr);
  const out = chs.map(c => { const o = c.slice(0, E); for (let i = 0; i < X; i++) { const u = (i + 0.5) / X * Math.PI / 2; o[E - X + i] = c[E - X + i] * Math.cos(u) + c[S - X + i] * Math.sin(u); } return o; });
  return { chs: out, loop: [S / sr, E / sr] };
}
// A throat: buzzing source, moving resonances, breath. Sheep, people, hills. Everything alive uses this.
export function voice({ dur, sr, r, f0, amp, formants, tilt = 1.1, breath = 0.05, jitter = 0.006, trem = null, top = 0, rough = 0 }) {
  const N = Math.ceil(dur * sr), out = new Float32Array(N); let fmax = 0;
  for (let i = 0; i <= 60; i++) fmax = Math.max(fmax, f0(dur * i / 60)); fmax *= 1.25;
  const lim = top || sr * 0.45, tb = table(Math.floor(lim / fmax), n => n ** -tilt * (n % 2 ? 1 : 0.86));
  const K = formants(0).length, bank = Array.from({ length: K }, () => new Biquad('bp', 500, 5, sr)), g = new Float32Array(K);
  const wj = wander(r, 38, sr), wa = wander(r, 9, sr), wr = wander(r, 70, sr); let ph = r(), step = 0, a = 0, na = 0, ta = amp(0) , rg = 1;
  for (let i = 0; i < N; i++) {
    if ((i & 31) === 0) {
      const t = i / sr, tr = trem ? trem(t) : null; let f = f0(t) * (1 + jitter * wj(32));
      if (tr) f *= 1 + tr.fm; step = f / sr; na = amp(t) * (1 + 0.06 * wa(32)) * (tr ? tr.am : 1); rg = 1 + rough * wr(32);
      const F = formants(t); for (let k = 0; k < K; k++) { bank[k].set(F[k][0], F[k][0] / F[k][1]); g[k] = F[k][2] * (k & 1 ? -1 : 1); }
    }
    a += (na - a) * 0.02; ph += step; if (ph >= 1) ph -= 1;
    const op = 0.4 + 0.6 * (ph < 0.6 ? 1 : 0); // breath comes in puffs with the voice
    const s = (read(tb, ph) * rg + (r() * 2 - 1) * breath * 2.2 * op) * a; let y = 0;
    for (let k = 0; k < K; k++) y += g[k] * bank[k].run(s);
    out[i] = y;
  }
  return out;
}
