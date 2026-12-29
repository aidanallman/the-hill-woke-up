// The band. Each function plays one note into a buffer.
import { TAU, mtof, db, clamp, lerp, smooth, Biquad, filter, buf, noise, add, norm, finish, table, read, wander, bakeLoop, sweep, shape, drive, peak } from './dsp.js';

// ---------- plucked and hammered strings (Karplus-Strong with an exact tuning filter) ----------
export function ks(f, { sr, dur, t60, soft, pos, r, grit = 0.12, round = 0.12 }) {
  const N = Math.ceil(dur * sr), y = new Float32Array(N), w = TAU * f / sr;
  // loop filter (1-s) + s z^-1: its delay at f0 is worked out so the note lands in tune
  const s = soft, pd = Math.atan2(s * Math.sin(w), 1 - s + s * Math.cos(w)) / w;
  const mag = Math.hypot(1 - s + s * Math.cos(w), s * Math.sin(w)), rho = Math.min(0.99995, 10 ** (-3 / (t60 * f)) / mag);
  let total = sr / f - pd, D = Math.floor(total - 0.35), fr = total - D; const c = Math.sin((1 - fr) * w / 2) / Math.sin((1 + fr) * w / 2);
  const line = new Float32Array(D); // the plucked shape: a bent string, corner rounded by a finger or felt
  for (let i = 0; i < D; i++) { const u = i / D; const tri = u < pos ? u / pos : (1 - u) / (1 - pos); line[i] = tri; }
  const k = Math.max(1, round * D | 0); const soft1 = new Float32Array(D); let m = 0;
  for (let i = 0; i < D; i++) { let a = 0; for (let j = -k; j <= k; j++) a += line[(i + j + D) % D]; soft1[i] = a / (2 * k + 1); m += soft1[i]; }
  m /= D; let lpn = 0; for (let i = 0; i < D; i++) { lpn += ((r() * 2 - 1) - lpn) * 0.5; line[i] = soft1[i] - m + lpn * grit; }
  // force at the bridge is the slope of the shape, so brighten once
  let prev = line[D - 1]; const ex = new Float32Array(D); for (let i = 0; i < D; i++) { ex[i] = line[i] * 0.35 + (line[i] - prev) * Math.min(D * 0.16, 9); prev = line[i]; }
  let p = 0, x1 = 0, a1 = 0, b1 = 0;
  for (let i = 0; i < N; i++) { const x = ex[p]; const l = rho * ((1 - s) * x + s * x1); x1 = x; const o = c * l + a1 - c * b1; a1 = l; b1 = o; ex[p] = o; p = p + 1 === D ? 0 : p + 1; y[i] = x; }
  return y;
}
function box(y, sr, modes, g) { // the wooden body answering
  const out = new Float32Array(y.length); for (const [f, q, a] of modes) { const b = new Biquad('bp', f, q, sr); for (let i = 0; i < y.length; i++) out[i] += b.run(y[i]) * a * g; }
  for (let i = 0; i < y.length; i++) y[i] += out[i]; return y;
}
export function dulcimer(midi, r, sr = 32000) { // hammered: two strings a hair apart, felt on the hammer
  const f = mtof(midi), dur = clamp(2.8 * (300 / f) ** 0.35, 1.3, 2.9), t60 = 4.2 * (260 / f) ** 0.5;
  const a = ks(f * 2 ** (-1.1 / 1200), { sr, dur, t60, soft: 0.09, pos: 0.11, r, grit: 0.07, round: 0.02 }), b = ks(f * 2 ** (1.3 / 1200), { sr, dur, t60: t60 * 0.8, soft: 0.13, pos: 0.14, r, grit: 0.06, round: 0.03 });
  add(a, b, 0.0012, 0.8, sr); const kn = shape(noise(0.03, sr, r), sr, t => Math.exp(-t * 240)); filter(kn, ['bp', 1500, 1, sr]); add(a, kn, 0, peak(a) * 0.4, sr);
  box(a, sr, [[180, 5, 0.6], [340, 6, 0.5], [610, 6, 0.4]], 0.7); filter(a, ['lp', 6000, 0.6, sr], ['pk', 3300, 0.9, sr, -3]);
  shape(a, sr, t => t > dur - 0.4 ? (dur - t) / 0.4 : 1); return { sr, chs: finish([a], sr, { to: 0.8 }) };
}
export function harp(midi, r, sr = 24000) { // soft finger, middle of a gut string
  const f = mtof(midi), dur = clamp(2.7 * (200 / f) ** 0.3, 1.4, 2.9);
  const a = ks(f, { sr, dur, t60: 3.4 * (220 / f) ** 0.55, soft: 0.24, pos: 0.36, r, grit: 0.05, round: 0.1 }); box(a, sr, [[140, 5, 0.6], [260, 6, 0.5], [430, 6, 0.35]], 0.8);
  filter(a, ['lp', 4600, 0.6, sr]); shape(a, sr, t => t > dur - 0.4 ? (dur - t) / 0.4 : 1); return { sr, chs: finish([a], sr, { to: 0.8, fin: 0.003 }) };
}
export function pizz(midi, r, sr = 16000) { // plucked cello and bass: short, round, woody
  const f = mtof(midi), dur = 1.5; const a = ks(f, { sr, dur, t60: 1.5 * (90 / f) ** 0.4, soft: 0.3, pos: 0.27, r, grit: 0.08, round: 0.12 });
  box(a, sr, [[98, 4, 0.5], [190, 5, 0.7], [390, 5, 0.5]], 0.9); filter(a, ['lp', 2100, 0.7, sr], ['hp', 42, 0.7, sr]); shape(a, sr, t => t > dur - 0.35 ? (dur - t) / 0.35 : 1);
  return { sr, chs: finish([a], sr, { to: 0.85, fin: 0.003 }) };
}

// ---------- bowed strings: a few real players, each a little different ----------
export function bowed(midi, r, { sr = 24000, low = false, trem = false, stereo = true } = {}) {
  const f = mtof(midi), P = trem ? 5 : low ? 3 : 4, S = 0.95, X = 0.5, E = 2.65, N = Math.ceil(E * sr), L = new Float32Array(N), R = stereo ? new Float32Array(N) : null;
  const nh = Math.floor(sr * 0.42 / f), beta = low ? 0.13 : 0.11, air = low ? 3000 : 4200;
  const bright = table(nh, n => (1 / n) * (0.4 + 0.6 * Math.abs(Math.sin(Math.PI * n * beta))) * Math.exp(-((n * f / air) ** 1.2)));
  const dark = table(nh, n => (1 / n ** 1.5) * Math.exp(-((n * f / (air * 0.45)) ** 1.4)));
  for (let p = 0; p < P; p++) {
    const det = (r() * 2 - 1) * 5, vr = (low ? 4.9 : 5.3) + r() * 0.8, vd = (low ? 9 : 11) + r() * 5, von = 0.32 + r() * 0.22, off = r() * 0.03, pan = P > 1 ? (p / (P - 1) - 0.5) * 1.3 + (r() - 0.5) * 0.2 : 0;
    const gl = Math.cos((pan * 0.5 + 0.5) * Math.PI / 2), gr = Math.sin((pan * 0.5 + 0.5) * Math.PI / 2), drift = wander(r, 1.7, sr), sway = wander(r, 2.6, sr), fast = wander(r, 26, sr), nb = new Biquad('bp', low ? 1500 : 2600, 0.8, sr), atk = trem ? 0.03 : (low ? 0.085 : 0.07) * (0.85 + r() * 0.4), trR = 10.5 + r() * 2.2, trP = r();
    let ph = r(), vp = r(), step = f / sr, a = 0, br = 0, ta = 0, tb = 0;
    for (let i = 0; i < N; i++) {
      if ((i & 31) === 0) {
        const t = i / sr - off; vp += vr * 32 / sr; const vib = trem ? 3 : vd * smooth(von, von + 0.55, t);
        const scoop = t < 0.09 ? -9 * (1 - clamp(t / 0.09)) : 0; step = f * 2 ** ((det + drift(32) * 4 + scoop + vib * Math.sin(TAU * vp)) / 1200) / sr;
        ta = t < 0 ? 0 : (1 - Math.exp(-t / atk)) * (1 + 0.09 * sway(32) + 0.05 * fast(32)); tb = 0.3 + 0.55 * smooth(0, 0.35, t) + 0.12 * sway(0);
        if (trem) { const q = (t * trR + trP) % 1; ta *= 0.35 + 0.65 * Math.sin(Math.PI * clamp(q * 1.15)) ** 0.7; }
      }
      a += (ta - a) * 0.01; br += (tb - br) * 0.004; ph += step; if (ph >= 1) ph -= 1;
      const s = read(dark, ph) * (1 - br) + read(bright, ph) * br, nz = nb.run(r() * 2 - 1) * (0.05 + 0.10 * Math.exp(-i / sr * 16)) * (0.5 + 0.5 * (ph < 0.5));
      const y = (s + nz * (trem ? 1.6 : 1)) * a; L[i] += y * (stereo ? gl : 0.7); if (R) R[i] += y * gr;
    }
  }
  const body = low ? [['pk', 120, 1.4, sr, 2], ['pk', 220, 2, sr, 3], ['pk', 420, 2, sr, 2.5], ['pk', 1500, 1.2, sr, 1], ['lp', 3600, 0.6, sr]] : [['hp', 170, 0.7, sr], ['pk', 285, 3, sr, 3], ['pk', 480, 2.5, sr, 4], ['pk', 950, 2, sr, 2], ['pk', 3200, 1, sr, -3], ['lp', 5200, 0.6, sr]];
  const chs = R ? [L, R] : [L]; for (const c of chs) filter(c, ...body); const b = bakeLoop(chs, sr, S, E, X); norm(b.chs, 0.7);
  for (const c of b.chs) for (let i = 0; i < 64; i++) c[i] *= i / 64; return { sr, ...b };
}

// ---------- the village choir, mouths closed or just open ----------
export function choir(midi, r, vowel = 'mm', { sr = vowel === 'ah' ? 20000 : 16000, stereo = true } = {}) {
  const f = mtof(midi), P = 5, S = 1.05, X = 0.6, E = 2.95, N = Math.ceil(E * sr), nh = Math.floor(7000 / f);
  const tb = table(nh, n => n ** -1.35), hi = midi > 62, sh = hi ? 1.13 : 1;
  const F = { mm: [[260, 70, 1], [1050, 180, 0.07], [2250, 260, 0.035]], oh: [[430, 80, 1], [820, 100, 0.42], [2600, 220, 0.07], [3300, 260, 0.03]], ah: [[690, 100, 1], [1120, 120, 0.55], [2700, 220, 0.12], [3400, 260, 0.05]] }[vowel];
  const G = [new Float32Array(N), new Float32Array(N)];
  for (let p = 0; p < P; p++) {
    const det = (r() * 2 - 1) * 8, vr = 4.7 + r() * 1.0, vd = 12 + r() * 11, von = 0.4 + r() * 0.4, off = r() * 0.07, drift = wander(r, 2.2, sr), sway = wander(r, 3, sr), g = G[p & 1]; let ph = r(), vp = r(), step = 0, a = 0, ta = 0;
    for (let i = 0; i < N; i++) {
      if ((i & 31) === 0) { const t = i / sr - off; vp += vr * 32 / sr; step = f * 2 ** ((det + drift(32) * 7 - 28 * Math.exp(-Math.max(0, t) * 14) + vd * smooth(von, von + 0.6, t) * Math.sin(TAU * vp)) / 1200) / sr; ta = t < 0 ? 0 : (1 - Math.exp(-t / 0.13)) * (1 + 0.1 * sway(32)); }
      a += (ta - a) * 0.01; ph += step; if (ph >= 1) ph -= 1; g[i] += (read(tb, ph) + (r() * 2 - 1) * (vowel === 'mm' ? 0.012 : 0.03)) * a;
    }
  }
  const sing = (x, k) => { const o = new Float32Array(N); F.forEach(([ff, bw, g], j) => { const b = new Biquad('bp', ff * sh * k, ff * sh * k / bw * 0.8, sr); const s = j & 1 ? -g : g; for (let i = 0; i < N; i++) o[i] += b.run(x[i]) * s; }); for (let i = 0; i < N; i++) o[i] += x[i] * 0.05; return o; };
  const A = sing(G[0], 0.97), B = sing(G[1], 1.03), L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) { L[i] = A[i] * 0.85 + B[i] * 0.4; R[i] = B[i] * 0.85 + A[i] * 0.4; }
  const chs = stereo ? [L, R] : [L]; const b = bakeLoop(chs, sr, S, E, X); norm(b.chs, 0.7); for (const c of b.chs) for (let i = 0; i < 64; i++) c[i] *= i / 64; return { sr, ...b };
}

// ---------- bells ----------
const HAND = [[1, 1, 3.4], [2.0, 0.1, 1.8], [3.0, 0.34, 1.3], [4.17, 0.07, 0.8], [5.41, 0.09, 0.5], [6.8, 0.04, 0.35]];
const CHAPEL = [[0.5, 0.42, 5.2], [1, 1, 3.8], [1.25, 0.12, 2.4], [1.5, 0.14, 2.2], [2, 0.62, 2.1], [2.52, 0.13, 1.2], [3.01, 0.24, 0.95], [4.1, 0.14, 0.6], [5.4, 0.07, 0.35]];
export function bell(f, r, kind = 'hand', dur = 3, sr = 32000) {
  const N = Math.ceil(dur * sr), y = new Float32Array(N), k = clamp((900 / f) ** 0.4, 0.55, 1.5);
  for (const [q, a, t] of kind === 'hand' ? HAND : CHAPEL) { const ff = f * q; if (ff > 11000) continue; const d = 6.9 / (t * k), beat = 0.25 + r() * 0.5;
    for (const [df, ag] of [[0, 0.62], [beat, 0.38]]) { const w = TAU * (ff + df - beat * 0.38) / sr; let p = 0; for (let i = 0; i < N; i++) { p += w; y[i] += Math.sin(p) * a * ag * Math.exp(-d * i / sr); } } }
  const c = shape(noise(0.02, sr, r), sr, t => Math.exp(-t * 420)); filter(c, ['bp', Math.min(4200, f * 3.2), 1.2, sr]); add(y, c, 0, 0.35, sr);
  for (let i = 0; i < 90; i++) y[i] *= i / 90; shape(y, sr, t => t > dur - 0.3 ? (dur - t) / 0.3 : 1); return { sr, chs: finish([y], sr, { to: 0.75, fin: 0.0015 }) };
}

// ---------- skins ----------
export function drum(r, { f, bend = 0.25, decay = 0.5, slap = 0.2, snap = 2200, tone = 1, dur = 1, sr = 44100, warm = 0.5 }) {
  const N = Math.ceil(dur * sr), y = new Float32Array(N), M = [[1, 1, 1], [1.594, 0.5 * tone, 0.55], [2.136, 0.28 * tone, 0.4], [2.296, 0.22 * tone, 0.35], [2.65, 0.14 * tone, 0.28], [2.92, 0.1 * tone, 0.22]];
  for (const [q, a, k] of M) { let p = 0; const m = q * (1 + (r() - 0.5) * 0.02); for (let i = 0; i < N; i++) { const t = i / sr; p += TAU * f * m * (1 + bend * Math.exp(-t * 26)) / sr; y[i] += Math.sin(p) * a * Math.exp(-t * 5.2 / (decay * k)); } }
  drive(y, 0.6 + warm); const n = shape(noise(0.12, sr, r), sr, t => Math.exp(-t * 85)); filter(n, ['bp', snap, 0.8, sr]); add(y, n, 0, slap * 2, sr);
  const th = shape(noise(0.2, sr, r), sr, t => Math.exp(-t * 30)); filter(th, ['lp', f * 3, 0.8, sr]); add(y, th, 0, 0.7, sr);
  return { sr, chs: finish([y], sr, { to: 0.85, fin: 0.0012, fout: 0.08, hp: 30 }) };
}
export const lowDrum = (r, v) => drum(r, { f: 52 + v * 2.5, bend: 0.4, decay: 1.25, slap: 0.05 + v * 0.05, snap: 900, tone: 1.1, dur: 1.7, warm: 1.7 });
export const bodhran = (r, v) => [() => drum(r, { f: 88, decay: 0.5, slap: 0.14, snap: 1500, dur: 0.7 }), () => drum(r, { f: 91, decay: 0.4, slap: 0.2, snap: 1900, dur: 0.6, bend: 0.32 }), () => drum(r, { f: 128, decay: 0.2, slap: 0.3, snap: 2100, dur: 0.4, bend: 0.2 }), () => drum(r, { f: 150, decay: 0.12, slap: 0.42, snap: 2500, dur: 0.3, bend: 0.1, tone: 1.4 }), () => drum(r, { f: 330, decay: 0.05, slap: 0.75, snap: 2600, dur: 0.18, bend: 0.05, tone: 1.6 })][v]();
export function swell(r, sr = 32000) { // a soft rush of air and metal before a big moment
  const dur = 2.6, mk = () => { const n = noise(dur, sr, r); filter(n, ['hp', 900, 0.7, sr]); sweep(n, 'lp', t => 900 + 6500 * smooth(0, 2.1, t), 0.7, sr); return shape(n, sr, t => t < 2.1 ? (t / 2.1) ** 3.2 : Math.exp(-(t - 2.1) * 7)); };
  return { sr, chs: finish([mk(), mk()], sr, { to: 0.6, fout: 0.1 }) };
}
export function reverb(r, sr, dur = 2.6, hall = 1) { // a valley with a stone chapel in it
  const N = Math.ceil(dur * sr), mk = () => {
    const y = new Float32Array(N), pre = 0.016 * sr | 0; let lp = 0, lp2 = 0;
    for (let i = pre; i < N; i++) { const t = (i - pre) / sr, k = 0.05 + 0.33 * Math.exp(-t * 2.6); lp += ((r() * 2 - 1) - lp) * k; lp2 += (lp - lp2) * Math.min(1, k * 2.2); y[i] = lp2 / Math.sqrt(k) * Math.exp(-t * 6.9 / (dur * 0.86)) * Math.min(1, t / 0.03 + 0.15); }
    for (let j = 0; j < 9; j++) { const at = pre + (0.004 + r() * 0.07) * sr | 0; y[at] += (r() < 0.5 ? -1 : 1) * (0.5 - j * 0.035) * hall; }
    filter(y, ['hp', 210, 0.7, sr], ['hp', 210, 0.7, sr], ['pk', 2800, 0.7, sr, -3]); return y; };
  const chs = [mk(), mk()]; for (const c of chs) { let e = 0; for (let i = 0; i < N; i++) e += c[i] * c[i]; e = Math.sqrt(e / 1); for (let i = 0; i < N; i++) c[i] /= e; } return { sr, chs };
}
export function deep(midi, r, sr = 22050) { // the hill's own note: felt first, heard second
  const dur = 8, y = buf(dur, sr), f = mtof(midi); for (const [q, a, d] of [[0.5, 0.75, 0], [1, 1, 0.11], [1.003, 0.6, 0.3], [2, 0.42, 0.5], [3.004, 0.2, 0.9], [4, 0.11, 1.2], [5.01, 0.06, 1.5]]) { let p = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; p += TAU * f * q / sr; y[i] += Math.sin(p) * a * smooth(d, d + 1.8, t) * (1 + 0.12 * Math.sin(TAU * (0.35 + q * 0.13) * t)); } }
  shape(y, sr, t => 1 - smooth(4.2, dur, t)); drive(norm([y], 1)[0], 1.3); return { sr, chs: finish([y], sr, { to: 0.8, fin: 0.05, fout: 0.3 }) };
}
