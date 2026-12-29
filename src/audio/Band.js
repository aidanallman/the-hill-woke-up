// Plays the score. Sampled players come from the bank, the whistle is played live so it can slur and bend.
import { rng } from '../shared/rng.js';
import { STAGES, compile } from './score.js';
import { ZONES } from './bank.js';

const dB = d => 10 ** (d / 20), hz = m => 440 * 2 ** ((m - 69) / 12);
// kind: sus sustained and looped, hit struck once. lp is the darkest and brightest the track gets.
export const TRACKS = {
  wh: { live: true, g: 0.16, pan: -0.06, rev: 0.34, echo: 0.10 }, wh2: { live: true, g: 0.11, pan: 0.25, rev: 0.4, echo: 0.1 },
  vn1: { i: 'violin', g: 0.36, pan: -0.38, rev: 0.34, lp: [2200, 6500] }, vn3: { i: 'violin', lowTo: 'cello', g: 0.34, pan: -0.12, rev: 0.32, lp: [1800, 5200] }, vn2: { i: 'violin', lowTo: 'cello', g: 0.34, pan: -0.2, rev: 0.34, lp: [1500, 4200] }, va: { i: 'cello', g: 0.34, pan: 0.18, rev: 0.32, lp: [1300, 3600] }, vc: { i: 'cello', g: 0.42, pan: 0.36, rev: 0.28, lp: [1500, 3800] }, vb: { i: 'cello', g: 0.42, pan: 0.12, rev: 0.16, lp: [900, 2200] }, tr: { i: 'trem', g: 0.34, pan: 0, rev: 0.3, lp: [1400, 4200], spread: 0.5 },
  ch: { i: 'ah', g: 0.30, pan: 0, rev: 0.5, lp: [2000, 5000], slow: 1, spread: 0.45 }, oh: { i: 'oh', alt: 'mm', g: 0.32, pan: 0, rev: 0.5, lp: [1800, 4200], slow: 1, spread: 0.45 }, hm: { i: 'mm', g: 0.34, pan: 0, rev: 0.42, lp: [1400, 3000], slow: 1, spread: 0.4 },
  du: { i: 'dulcimer', hit: 1, g: 0.42, pan: 0.32, rev: 0.22, ring: 0.6 }, hp: { i: 'harp', hit: 1, g: 0.42, pan: -0.3, rev: 0.24, ring: 1.2, spread: 0.2 }, bs: { i: 'pizz', hit: 1, g: 0.52, pan: 0.05, rev: 0.08, ring: 0.3 },
  dr: { i: 'lowDrum', hit: 1, drum: 1, g: 0.62, pan: -0.05, rev: 0.16 }, bo: { i: 'bodhran', hit: 1, drum: 1, g: 0.5, pan: 0.2, rev: 0.12 }, sw: { i: 'swell', hit: 1, drum: 1, end: 1, g: 0.42, pan: 0, rev: 0.2 },
  be: { i: 'hand', hit: 1, g: 0.3, pan: 0.42, rev: 0.4, ring: 9 }, cb: { i: 'chapel', hit: 1, g: 0.42, pan: 0.5, rev: 0.6, ring: 9, echo: 0.2, cut: 1800 }, far: { i: 'hand', hit: 1, g: 0.3, pan: 0, rev: 0.85, ring: 9, echo: 0.4, cut: 2400, sides: 1 }, dp: { i: 'deep', hit: 1, g: 0.8, pan: 0, rev: 0.05, ring: 9 },
};
const EXTRA = new Set(['hp', 'hm', 'vn2', 'far', 'vc', 'oh']); // first to be left out when a phone runs short of voices

class Whistle {
  constructor(ctx, out, white, t = {}) {
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, o = () => { const n = ctx.createOscillator(); n.frequency.value = 587; return n; }; this.ctx = ctx;
    this.a = o(); this.b = o(); this.b.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(8), Float32Array.from([0, 0, 1, 0.5, 0.16, 0.09, 0.04, 0.02]))); this.lfo = o(); this.lfo.frequency.value = 5.1; this.vib = g(0); this.trm = g(0);
    this.ga = g(1); this.gb = g(0); this.gn = g(0); this.amp = g(0); this.trem = g(1); this.bp = ctx.createBiquadFilter(); this.bp.type = 'bandpass'; this.bp.Q.value = 2.2; this.src = [this.a, this.b, this.lfo];
    this.lfo.connect(this.vib); this.vib.connect(this.a.detune); this.vib.connect(this.b.detune); this.lfo.connect(this.trm); this.trm.connect(this.trem.gain);
    if (white) { const n = ctx.createBufferSource(); n.buffer = white; n.loop = true; n.connect(this.bp); this.bp.connect(this.gn); this.gn.connect(this.trem); this.src.push(n); }
    this.a.connect(this.ga); this.b.connect(this.gb); this.ga.connect(this.amp); this.gb.connect(this.amp); this.amp.connect(this.trem); this.trem.connect(out); for (const s of this.src) s.start();
  }
  play(t, e) {
    const f = hz(e.m), f0 = this.last || f, P = (p, v, at, tc) => p.setTargetAtTime(v, at, tc), v = e.v * (e.m > 86 ? 0.86 : 1), { a, b, amp, gb, gn, bp, vib, trm } = this, end = t + e.d; const freq = (v, at, tc) => { P(a.frequency, v, at, tc); P(b.frequency, v, at, tc); };
    let at = t; if (e.a.includes("'")) { freq(f * 2 ** (2 / 12), t, 0.004); at = t + 0.055; freq(f, at, 0.005); } else if (e.a.includes('~')) { freq(f * 2 ** (-1.6 / 12), t, 0.004); freq(f, t + 0.04, 0.055); } else if (e.joined) freq(f, t, 0.007); else { freq(f * 0.982, t - 0.02, 0.003); freq(f, t + 0.004, 0.018); }
    P(bp.frequency, Math.min(9000, f * 1.5), t, 0.01);
    if (!e.joined || Math.abs(f - f0) < 0.5) { P(amp.gain, 0.02, t - 0.028, 0.008); P(gn.gain, 0.09 * v, t - 0.012, 0.004); } else P(amp.gain, v * 0.62, t - 0.012, 0.007); // tongue, or slur
    P(amp.gain, v, t + 0.006, e.joined ? 0.016 : 0.024); P(gb.gain, 0.10 + 0.13 * v * v, t, 0.03); P(gn.gain, 0.02 + 0.016 * v, t + 0.035, 0.03);
    P(vib.gain, 0, t, 0.02); P(trm.gain, 0, t, 0.02); if (e.d > 0.5) { const on = t + Math.min(0.42, e.d * 0.4); P(vib.gain, 11, on, 0.28); P(trm.gain, 0.09, on, 0.3); P(amp.gain, v * 0.86, t + e.d * 0.6, e.d * 0.3); }
    if (!e.legato) { P(amp.gain, 0, end - 0.03, 0.045); P(gn.gain, 0, end - 0.02, 0.04); P(b.frequency, f * 0.985, end, 0.05); P(a.frequency, f * 0.985, end, 0.05); } this.last = f;
  }
  hush(t, tc = 0.05) { for (const p of [this.amp.gain, this.gn.gain, this.vib.gain, this.trm.gain, this.a.frequency, this.b.frequency, this.gb.gain]) p.cancelScheduledValues(t); this.amp.gain.setTargetAtTime(0, t, tc); this.gn.gain.setTargetAtTime(0, t, tc); }
}

export class Band {
  constructor(ctx, bank, { out, rev, echo, maxVoices = 64, seed = 7 }) { Object.assign(this, { ctx, bank, out, rev, echo, maxVoices }); this.r = rng(seed); this.tracks = {}; this.voices = []; this.stage = null; this.key = 0; this.cur = null; this.level = 1; }
  track(name) {
    let k = this.tracks[name]; if (k) return k; const d = TRACKS[name], c = this.ctx; k = this.tracks[name] = { d, in: c.createGain(), mix: c.createGain(), pan: c.createStereoPanner() }; k.pan.pan.value = d.pan; k.mix.gain.value = 0; let n = k.in;
    if (d.lp || d.cut) { k.lp = c.createBiquadFilter(); k.lp.type = 'lowpass'; k.lp.frequency.value = d.cut || d.lp[0]; k.lp.Q.value = 0.4; n.connect(k.lp); n = k.lp; }
    n.connect(k.mix); k.mix.connect(k.pan); k.pan.connect(this.out); const s = c.createGain(); s.gain.value = d.rev; k.pan.connect(s); s.connect(this.rev); if (d.echo && this.echo) { const e = c.createGain(); e.gain.value = d.echo; k.pan.connect(e); e.connect(this.echo); }
    if (d.live) { k.in.gain.value = d.g; k.w = new Whistle(c, k.in, this.bank.get('bed:white')?.buffer); if (this.bank.ready && !this.bank.ready('bed:white')) k.thin = true; } return k;
  }
  zone(inst, m) { let b = null, bd = 99; for (const z of ZONES[inst]) if (this.bank.ready(inst + ':' + z)) { const d = Math.abs(z - m); if (d < bd) { bd = d; b = z; } } return b === null ? null : { s: this.bank.get(inst + ':' + b), rate: 2 ** ((m - b) / 12) }; }
  prune(now) { this.voices = this.voices.filter(v => v.end > now); }
  note(e, t) {
    const k = this.track(e.track), d = k.d; if (d.live) { k.w.play(Math.max(t, this.ctx.currentTime + 0.03), e); return; }
    if (this.voices.length >= this.maxVoices && EXTRA.has(e.track)) return; if (this.voices.length >= this.maxVoices * 1.35) return;
    let inst = d.i; if (d.lowTo && e.m < 55) inst = d.lowTo; if (d.alt && !this.bank.ready(inst + ':' + ZONES[inst][1])) inst = d.alt;
    let z = d.drum ? { s: this.bank.ready(inst + ':' + e.m) && this.bank.get(inst + ':' + e.m), rate: 1 } : this.zone(inst, e.m); if (!z || !z.s) return; const c = this.ctx, src = c.createBufferSource(), g = c.createGain(); src.buffer = z.s.buffer; src.connect(g); g.connect(k.in); let end;
    const v = e.v ** 1.35 * d.g, G = g.gain; let rate = z.rate; if (d.drum) rate = 1 + (this.r() - 0.5) * 0.05;
    if (d.hit) { const L = z.s.buffer.duration / rate; if (d.end) { t = t + e.d - 2.1; if (t < c.currentTime) { rate = Math.max(1, 2.1 / Math.max(0.3, t + 2.1 - c.currentTime)); t = c.currentTime; } } src.playbackRate.value = rate; G.setValueAtTime(v, t); end = t + L; if (d.ring && d.ring < 9) { const off = t + Math.max(e.d, 0.12) + d.ring * 0.5; if (off < end) { G.setTargetAtTime(0, off, d.ring * 0.35); end = Math.min(end, off + d.ring * 1.8); } } src.start(t); }
    else { // bowed or sung: lean in, swell a little, let go
      src.loop = true; src.loopStart = z.s.loop[0]; src.loopEnd = z.s.loop[1]; src.playbackRate.value = rate; const lead = d.slow ? 0.07 : e.joined ? 0.055 : 0.035, rel = d.slow ? 0.17 : e.legato ? 0.075 : 0.13, t0 = Math.max(c.currentTime, t - lead), off = t + e.d - (e.legato ? 0 : 0.03);
      const skip = e.joined && !d.slow ? 0.04 : 0; G.setValueAtTime(0, t0); G.linearRampToValueAtTime(v * (e.d > 0.9 ? 0.8 : 0.95), t0 + (d.slow ? 0.1 : 0.05)); if (e.d > 0.9) { G.linearRampToValueAtTime(v * 1.06, t + e.d * 0.55); G.linearRampToValueAtTime(v * 0.84, off); } G.setTargetAtTime(0, off, rel); end = off + rel * 7; src.start(t0, skip);
    }
    src.stop(end); this.voices.push({ src, g, t, end, track: e.track });
  }
  setMix(prog, t, dyn = 0.7, tc = 0.25) { const m = prog.mix || {}; for (const n of new Set([...Object.keys(this.tracks), ...Object.keys(m)])) { const k = this.track(n), v = n in m ? dB(m[n] + (prog.trim || 0)) : prog.form.some(s => n in s.parts) ? dB(-8) : 0; k.mix.gain.setTargetAtTime(v, t, v ? 0.02 : tc); } this.bright(dyn, t); }
  bright(dyn, t) { for (const n in this.tracks) { const k = this.tracks[n]; if (k.d.lp) k.lp.frequency.setTargetAtTime(k.d.lp[0] * (k.d.lp[1] / k.d.lp[0]) ** dyn, t, 0.4); } }
  fade(t, tc) { for (const v of this.voices) { if (v.t > t + 0.01) { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(0, t); v.src.stop(t + 0.01); } catch { } v.end = t; } else if (v.end > t && TRACKS[v.track].ring !== 9) { const p = v.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(0, t, tc); try { v.src.stop(t + tc * 7); } catch { } v.end = Math.min(v.end, t + tc * 7); } } for (const n in this.tracks) this.tracks[n].w?.hush(t, tc * 0.5); }
  // play any programme at a time: used for the trailer and live-view cues
  cue(prog, at, bar) { const c = compile(prog, { r: this.r, bar }); this.setMix(prog, Math.max(0, at - 0.12), prog.form[0].dyn); for (const e of c.ev) this.note(e, at + e.t); return c.len; }
  go(name, now, { when, at, scale = 1, offset = 0 } = {}) {
    const p = STAGES[name]; if (!p || name === this.stage) return; let T = now + 0.05; const o = this.cur, mode = when || (p.burst || !o ? 'now' : 'bar');
    if (mode === 'bar' && o) { const b = o.bars.map(x => o.t0 + x).find(x => x > now + 0.12); T = b !== undefined ? Math.min(b, now + 1.7) : now + 0.3; if (T === now + 1.7) T = now + 0.4; }
    if (at) T = at; if (o) { while (o.i < o.ev.length && o.t0 + o.ev[o.i].t < T - 0.05) { const e = o.ev[o.i++], t = o.t0 + e.t; if (t > now - 0.05) this.note(e, t); } this.fade(T - 0.02, mode === 'now' ? 0.09 : 0.22); } this.stage = name; this.start(p, T, 0, scale, offset);
  }
  start(p, T, from, scale = 1, offset = 0) { const q = scale === 1 ? p : { ...p, bpm: p.bpm / scale }; const c = scale === 1 && this.ready?.[p.id + from] || compile(q, { r: this.r, from }); this.cur = { p: q, t0: T - offset, i: 0, ...c }; if (offset) while (this.cur.i < c.ev.length && c.ev[this.cur.i].t < offset) this.cur.i++; this.key = p.key; this.dyn = -1; this.setMix(p, Math.max(0, T - 0.03), p.form[from].dyn, 0.3); }
  pre(name, from) { const p = STAGES[name]; p.id = name; (this.ready ||= {})[name + from] = compile(p, { r: this.r, from }); } // worked out ahead, so a change of scene costs nothing
  stop(now, tc = 0.4) { this.fade(now, tc); this.cur = null; this.stage = null; }
  update(now, ahead = 0.28) {
    const c = this.cur; if (!c) return; this.prune(now);
    while (c.i < c.ev.length && c.t0 + c.ev[c.i].t < now + ahead) { const e = c.ev[c.i++], t = c.t0 + e.t; if (t < now - 0.12) continue; if (Math.abs(e.dyn - this.dyn) > 0.04) { this.dyn = e.dyn; this.bright(e.dyn, t); } this.note(e, Math.max(t, now + 0.002)); }
    if (c.i >= c.ev.length && now + ahead > c.t0 + c.len - 0.3) { const at = c.t0 + c.len; this.start(c.p, at < now ? now + 0.05 : at, c.p.loop); }
  }
}
