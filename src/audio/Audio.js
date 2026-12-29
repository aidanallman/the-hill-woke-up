// The sound of the hill. One object for the whole game:
//   const audio = new GameAudio({ quality });           starts building instruments in a worker, makes no noise
//   audio.unlock()                                      call from the first press, tap or key
//   audio.setStage('meadow' | 'waking' | 'cloud' | 'needles' | 'weather' | 'herd' | 'home' | 'lonely')
//   audio.update(dt, { flight, stage, stageT, aboard, tilt, light, airspeed })   every frame, stage may live here too
//   audio.play('bleat', { pan, gain, dist (0..1, or metres), rate, when, variant, panic })          returns nothing, never throws
//   audio.event(villageEvent, { pan, dist })            turns a village event into the right noises
//   audio.setMuted(true)   audio.duck(amount, seconds)   audio.burst() to open the theme by hand
// Wing beats: call play('wing', { gain }) as the downstroke starts. The thump lands 0.26 s later.
// Everything also works with sound blocked or missing: calls are simply remembered or ignored.
// new GameAudio({ record: true }) keeps audio.log, which tools/audio/render.mjs can turn into a WAV for video.
import { rng } from '../shared/rng.js';
import { Band, TRACKS } from './Band.js';
import { CUES, STAGES, RUNUP, midi } from './score.js';
import { FOLEY } from './foley.js';
import { plan, build, variants } from './bank.js';
import { reverb } from './instruments.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ALIAS = { title: 'meadow', wake: 'waking', clouds: 'cloud', cloudsea: 'cloud', 'cloud-sea': 'cloud', cloudSea: 'cloud', needle: 'needles', storm: 'weather', landing: 'home', postcard: 'home', lost: 'lonely', sleep: 'lonely' };
const NAMES = { wingbeat: 'wing', wingBeat: 'wing', call: 'dragonCall', dragon: 'dragonCall', sheep: 'bleat', baa: 'bleat', moo: 'cow', rattle: 'cart', squeak: 'cling', parachute: 'poof', umbrella: 'poof', stone: 'bump', eyeOpen: 'eye', click: 'tap', ui: 'tap', gulls: 'gull' };
const FOLK = /villag|person|man|woman|child|post/, CARTS = /cart|chim|bell|chapel|prop|bath|piano|barrel|crate/, VOICE = { cow: 'cow', goat: 'goat', dog: 'dog', pig: 'pig', piano: 'piano', bell: 'bell', bath: 'clank' };
const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // each catch in a row rings one step higher
const GAP = { eye: 2.5, tear: 3, birds: 1, land: 3, bleat: 0.12, bleatWorried: 0.12, bleatPanic: 0.1, skid: 0.16, cart: 0.25, cling: 0.18, murmur: 1.2, gasp: 0.7, bump: 0.22, wing: 0.3, thunderNear: 0.5, poof: 0.08, cheer: 0.8, hover: 0.05, tick: 0.03, crash: 0.2 };
const FIRST_HEARD = ['bed:white', 'bed:wind', 'deep', 'eye', 'tear', 'trem', 'cello', 'lowDrum', 'bleatWorried', 'breath', 'murmur', 'birds#', 'yawn', 'wing', 'violin', 'ah:', 'harp', 'pizz', 'swell', 'chapel', 'hand', 'tap'];
const CLOUD_TOP = 205; // the village is clear of the cloud a little above its surface
const WAKE = [ // what the waking sounds like, in the dragon's own time
  [0.02, 'eye'], [1.05, 'murmur', { gain: 0.5, dist: 0.3 }], [1.72, 'bleatWorried', { pan: 0.35, variant: 2 }], [1.95, 'breath', { gain: 1.2, variant: 1 }], [2.15, 'tear'], [2.72, 'bleatPanic', { pan: 0.4, variant: 1 }], [2.8, 'birds'], [2.85, 'skid', { pan: 0.45, gain: 0.8 }], [2.92, 'yawn', { variant: 0 }], [3.02, 'wingUp', { gain: 1.6, rate: 0.7 }], [3.4, 'wingUp', { gain: 1.6, rate: 0.8 }], [3.95, 'crash', { gain: 0.5 }], [4.1, 'gasp'], [4.4, 'cart', { gain: 0.5 }], [5.03, 'bump', { gain: 0.8 }], [5.1, 'snort'], [6.1, 'gasp', { gain: 0.7 }],
];
const DUCKS = { thunderNear: [0.45, 0.9], bump: [0.6, 0.35], dragonCall: [0.62, 2.4], land: [0.5, 0.9], tear: [0.75, 2] };
const MOOD = { // how loud the air, rain and sea are in each part, and which small lives can be heard
  meadow: { wind: 0.12, birds: 3.4, sheep: 9, breath: 8 }, waking: { wind: 0.25 }, cloud: { wind: 0.8, sheep: 14 }, needles: { wind: 0.85, sheep: 16 }, weather: { wind: 1.25, rain: 1, thunder: 6.5 }, herd: { wind: 0.55, sheep: 13 }, home: { wind: 0.3, sea: 0.8, gulls: 7, sheep: 12, breath: 11 }, lonely: { wind: 0.5 },
};

export class Bank {
  constructor(limit = Infinity) { this.raw = new Map(); this.buf = new Map(); this.ctx = null; this.limit = limit; this.bytes = 0; }
  put(s) { this.raw.set(s.key, s); } ready(k) { return this.raw.has(k) || this.buf.has(k); }
  get(k) { // makes a playable buffer on first use; phones forget the ones not heard for a while (still playing notes keep theirs)
    let b = this.buf.get(k); if (b) { if (this.limit < Infinity) { this.buf.delete(k); this.buf.set(k, b); } return b; } const s = this.raw.get(k); if (!s || typeof AudioBuffer === 'undefined') return null;
    const n = s.chs[0].length, buffer = new AudioBuffer({ numberOfChannels: s.chs.length, length: n, sampleRate: s.sr }); s.chs.forEach((c, i) => { const d = buffer.getChannelData(i); for (let j = 0; j < n; j++) d[j] = c[j] / 32767; }); b = { buffer, loop: s.loop, size: n * s.chs.length * 4 }; this.buf.set(k, b); this.bytes += b.size; if (this.limit === Infinity) this.raw.delete(k);
    if (this.bytes > this.limit) for (const [q, v] of this.buf) { if (this.bytes <= this.limit * 0.9 || q === k) break; this.buf.delete(q); this.bytes -= v.size; } return b;
  }
  fill(opts, onDone, onRoom) { // off the main thread where possible, otherwise in small sips
    const sips = () => { onRoom?.(reverb(rng(5), opts.sr, 1.5)); const jobs = plan(opts).filter(j => !this.ready(j.key)); const go = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 6) { const { key } = jobs.shift(); this.put({ key, ...build(key, opts) }); } if (jobs.length) setTimeout(go, 12); else onDone?.(); }; go(); };
    try { const w = new Worker(new URL('./bank.worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (e.data.done) { w.terminate(); onDone?.(); } else if (e.data.ir) onRoom?.(e.data.ir); else this.put(e.data); }; w.onerror = e => { e.preventDefault?.(); w.terminate(); sips(); }; w.postMessage(opts); } catch { sips(); }
  }
}

export class GameAudio {
  constructor({ quality = 'high', record, offline = null, bank = null, seed = 11, volume = 1, bare = false } = {}) {
    const step = typeof location !== 'undefined' && new URLSearchParams(location.search).has('step');
    this.quality = quality; this.muted = false; this.volume = volume; this.r = rng(seed); this.time = 0; this.stage = null; this.wanted = null; this.stress = 0; this.speed = 0; this.roll = 0; this.chain = 0; this.lastCatch = -99; this.last = {}; this.live = []; this.bags = {}; this.timers = {}; this.log = record || step ? [] : null; this.offline = offline; this.noMusic = bare === 'fx'; this.noAir = bare === 'music'; // for listening to one half at a time
    this.catches = 0;
    this.maxFx = quality === 'low' ? 14 : quality === 'mid' ? 22 : 32; this.bank = bank || new Bank(quality === 'low' ? 9e6 : quality === 'mid' ? 14e6 : Infinity); this.ok = !!offline;
    if (offline) { this.ctx = offline; this.bank.ctx = offline; this.graph(); }
    else { const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); this.AC = step ? null : AC; if (this.AC) this.prepare(); if (this.AC) for (const k of ['pointerup', 'touchend', 'keydown', 'click']) window.addEventListener(k, () => { if (!this.ctx || this.ctx.state !== 'running') this.unlock(); }, { passive: true }); // Safari only opens sound inside a real press
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!this.ctx || !this.unlocked) return; if (document.hidden) this.ctx.suspend?.().catch(() => {}); else this.ctx.resume?.().catch(() => {}); }); }
  }
  get now() { return this.offline ? this.time : this.ctx ? this.ctx.currentTime : this.time; }
  get running() { return this.ok && (this.offline || this.ctx.state === 'running'); }
  // Everything heavy happens while the title is up: a sleeping context, the room, the first buffers, in slices of a few milliseconds.
  prepare() {
    const later = typeof requestIdleCallback === 'function' ? f => requestIdleCallback(f, { timeout: 400 }) : f => setTimeout(f, 24), jobs = this.jobs = [];
    const go = () => { const t = performance.now(); do { const j = jobs.shift(); if (j) try { j(); } catch { /* the next job may still work */ } } while (jobs.length && performance.now() - t < 5); if (jobs.length) later(go); else this.idle = true; };
    const add = (...f) => { jobs.push(...f); if (this.idle) { this.idle = false; later(go); } }; this.idle = true;
    const warm = keys => add(...keys.map(k => () => this.bank.get(k)));
    add(() => { this.open(); this.bank.fill({ quality: this.quality, sr: this.ctx ? this.ctx.sampleRate : 48000 }, () => { this.complete = true; if (this.quality === 'high') warm([...this.bank.raw.keys()]); }, ir => add(() => this.room(ir)));
      let had = 0; const first = () => { const keys = FIRST_HEARD.flatMap(n => [...this.bank.raw.keys()].filter(k => k.startsWith(n))); if (keys.length > had) { had = keys.length; warm(keys); } if (!this.complete) setTimeout(first, 250); }; setTimeout(first, 200);
    }, ...Object.keys(TRACKS).filter(n => !TRACKS[n].live).map(n => () => this.band?.track(n)), ...Object.keys(STAGES).flatMap(n => [() => this.band?.pre(n, 0), () => this.band?.pre(n, STAGES[n].loop)]));
  }
  open() { if (this.ctx || !this.AC) return; try { this.ctx = new this.AC({ latencyHint: 'interactive' }); this.bank.ctx = this.ctx; this.graph(); this.ok = true; } catch { this.ok = false; this.AC = null; } }
  room(ir) { if (!this.con) return; const b = new AudioBuffer({ numberOfChannels: 2, length: ir.chs[0].length, sampleRate: ir.sr }); ir.chs.forEach((x, i) => b.copyToChannel(x, i)); this.con.buffer = b; }
  unlock() { // must run inside a press. By then the context is already waiting, so this only opens the door
    if (this.offline || !this.AC) return false; this.open(); if (!this.ctx) return false; const first = !this.unlocked; this.unlocked = true;
    try { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); if (first) { const b = this.ctx.createBufferSource(); b.buffer = new AudioBuffer({ length: 1, sampleRate: 22050 }); b.connect(this.ctx.destination); b.start(); } return true; } catch { return false; }
  }
  graph() {
    const c = this.ctx, g = v => { const n = c.createGain(); n.gain.value = v; return n; }, f = (type, fr, q = 0.7, ga = 0) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = fr; n.Q.value = q; n.gain.value = ga; return n; };
    this.sum = g(1); this.music = g(1.5); this.duckG = g(1); this.fx = g(1); this.air = g(1); this.rev = g(1); this.echo = g(0.6); this.master = g(this.muted ? 0 : this.volume);
    const sheen = f('highshelf', 2600, 0.7, 4.5), low = f('peaking', 95, 0.7, -2); this.music.connect(sheen); sheen.connect(low); low.connect(this.duckG); this.duckG.connect(this.sum); this.fx.connect(this.sum); this.air.connect(this.sum);
    const con = this.con = c.createConvolver(); con.normalize = false; if (this.offline) this.room(reverb(rng(5), c.sampleRate, this.quality === 'low' ? 1.5 : 2.6)); const rg = g(0.42); this.rev.connect(con); con.connect(rg); rg.connect(this.sum);
    const dl = c.createDelay(1), fb = g(0.34), lp = f('lowpass', 1700); dl.delayTime.value = 0.43; this.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.rev); const ep = c.createStereoPanner(); ep.pan.value = 0.5; const eg = g(0.5); lp.connect(eg); eg.connect(ep); ep.connect(this.sum); // the far side of the valley
    const hp = f('highpass', 28), mud = f('peaking', 260, 0.8, -1.5), air = f('highshelf', 7000, 0.7, 1.5); const lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.18;
    const trim = g(0.64), clip = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.17 * Math.tanh((a - 0.8) / 0.17)); } clip.curve = cv;
    this.sum.connect(hp); hp.connect(mud); mud.connect(air); air.connect(lim); lim.connect(trim); trim.connect(clip); clip.connect(this.master); this.master.connect(c.destination);
    this.band = new Band(c, this.bank, { out: this.music, rev: this.rev, echo: this.echo, maxVoices: this.quality === 'low' ? 26 : this.quality === 'mid' ? 40 : 72 }); this.beds = {};
  }
  bed(name) { // one endless loop per kind of weather, started the first time it is needed
    if (this.beds[name] !== undefined) return this.beds[name]; const s = this.bank.get('bed:' + name); if (!s) return null; const c = this.ctx, src = c.createBufferSource(); src.buffer = s.buffer; src.loop = true; src.loopStart = s.loop[0]; src.loopEnd = s.loop[1]; const o = { src, g: c.createGain() }; o.g.gain.value = 0;
    if (name === 'wind') { o.lo = c.createBiquadFilter(); o.lo.type = 'lowpass'; o.lo.frequency.value = 220; o.hi = c.createBiquadFilter(); o.hi.type = 'bandpass'; o.hi.Q.value = 0.9; o.hi.frequency.value = 500; o.hg = c.createGain(); o.hg.gain.value = 0.5; o.pan = c.createStereoPanner(); src.connect(o.lo); src.connect(o.hi); o.lo.connect(o.g); o.hi.connect(o.hg); o.hg.connect(o.g); o.g.connect(o.pan); o.pan.connect(this.air); } else { src.connect(o.g); o.g.connect(this.air); }
    src.start(this.offline ? 0 : undefined); return this.beds[name] = o;
  }
  setStage(name, opts = {}) { name = ALIAS[name] || name; if (!STAGES[name] || name === this.stage) return;
    if (name === 'meadow' && this.speed > 0.15 && (this.stage === 'waking' || this.stage === 'cloud')) return; // still climbing out of the valley
    if (name === 'waking') this.woke = this.time; else if (name !== 'cloud') this.woke = undefined; this.stage = name; this.stageAt = this.time; this.opts = opts; if (this.log) this.log.push({ t: +this.time.toFixed(4), m: 'stage', name, opts }); this.wanted = name; this.start(); }
  start() { // begins the music as soon as there is something to play it with
    if (!this.wanted || !this.running || this.noMusic) return; const need = { meadow: 'bed:white', waking: 'deep:38' }[this.wanted] || 'violin:56'; if (!this.bank.ready(need)) return;
    const late = this.time - this.stageAt, o = { ...this.opts }; if (this.wanted === 'waking' && o.burstAt) o.scale = o.burstAt / 9; if (late > 0.4 && this.wanted === 'waking') o.offset = late; this.band.go(this.wanted, this.now, o); this.wanted = null;
  }
  // open the theme in this many seconds, with a run up into it. update() does this by itself when it can see the height
  burst(inSec = 0) {
    if (this.stage === 'cloud') return; if (this.log) this.log.push({ t: +this.time.toFixed(4), m: 'burst', in: inSec }); const from = this.stage; this.stage = 'cloud'; this.stageAt = this.time; this.opts = {}; this.wanted = 'cloud'; this.climbed = true; if (!this.running || this.noMusic || !this.bank.ready('violin:56')) return; this.wanted = null;
    const T = this.now + Math.max(0.05, inSec); if (from) for (const [dt, track, n] of RUNUP) if (T + dt > this.now + 0.02 || track === 'sw') this.band.note({ t: 0, d: track === 'sw' ? 2.1 : 0.17, m: typeof n === 'string' ? midi(n) : n, v: 0.62 + 0.35 * (1 + dt), track, a: '', legato: dt < -0.18, joined: true, dyn: 0.9 }, track === 'sw' ? T - 2.1 : T + dt); this.band.go('cloud', this.now, { at: T });
  }
  setMuted(m) { this.muted = !!m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.now, 0.03); }
  setVolume(v) { this.volume = clamp(v); this.setMuted(this.muted); }
  duck(to = 0.5, dur = 0.8, t = this.now) { if (!this.running) return; const g = this.duckG.gain; g.setTargetAtTime(to, t, 0.03); g.setTargetAtTime(1, t + dur, 0.35); }

  play(name, o = {}) {
    if (this.log) this.log.push({ t: +this.time.toFixed(4), m: 'play', name, o }); if (o.dist > 1) o = { ...o, dist: clamp((o.dist - 25) / 260) }; // metres are fine too
    if (!this.running) return; name = NAMES[name] || name; const t = o.when !== undefined ? this.now + o.when : this.now;
    switch (name) {
      case 'bleat': { const p = o.panic ?? 0; return this.fire(o.happy ? 'bleatHappy' : p > 0.7 ? 'bleatPanic' : p > 0.25 ? 'bleatWorried' : 'bleat', t, { ...o, rate: (o.rate || 1) * (o.pitch || 1) }); }
      case 'thunder': return this.fire((o.dist ?? 0.7) < 0.45 || o.near ? 'thunderNear' : 'thunderFar', t, { ...o, dist: (o.dist ?? 0) * 0.5 });
      case 'over': { const k = o.kind || 'sheep'; return this.fire(FOLK.test(k) ? 'overPerson' : CARTS.test(k) ? 'overCart' : 'over', t, o); }
      case 'caught': { if (o.chain !== undefined) this.chain = o.chain; else this.chain = this.time - this.lastCatch < 6 ? this.chain + 1 : 0; this.lastCatch = this.time; const n = CLIMB[Math.min(CLIMB.length - 1, Math.max(0, this.chain))], k = o.kind || 'sheep'; this.fire('bounce', t, o); if (FOLK.test(k)) this.fire('cheer', t + 0.12, { ...o, gain: (o.gain ?? 1) * 0.6 }); else if (VOICE[k]) this.play(VOICE[k], { ...o, when: 0.14 }); else if (!CARTS.test(k)) this.fire('bleatHappy', t + 0.13, o); this.bell(74 + n, t + 0.07, { gain: 0.55 * (o.gain ?? 1), pan: (o.pan ?? 0) * 0.5 }); if (this.chain >= 3) this.bell(74 + n - 5, t + 0.16, { gain: 0.24 }); return; }
      case 'bell': case 'chapelBell': return this.bell(o.note ?? 74, t, { kind: 'chapel', gain: 0.8, ...o });
      case 'handBell': return this.bell(o.note ?? 86, t, { gain: 0.6, ...o });
      case 'answerBells': [[-0.85, 0, 0], [0.8, -5, 1.9], [-0.35, 7, 3.6]].forEach(([pan, up, at], h) => [0, 2, 7].forEach((iv, i) => this.bell(74 + up + iv, t + at + i * (0.42 + h * 0.03) + (i === 2 ? 0.08 : 0), { kind: h === 1 ? 'chapel' : 'hand', gain: 0.34 * (o.gain ?? 1), pan, dist: 0.6 + h * 0.12 }))); return;
      case 'dragonCall': return this.fire('dragonCall', t, { ...o, rate: (o.rate || 1) * 2 ** ((this.band?.key || 0) / 12) });
      case 'answerCall': return this.fire('dragonCall', t, { dist: 0.75, gain: 0.7, ...o, rate: (o.rate || 1.18) * 2 ** ((this.band?.key || 0) / 12) });
      default: return this.fire(name, t, o);
    }
  }
  pick(name, n, v) { if (v !== undefined) return ((v | 0) % n + n) % n; let b = this.bags[name]; if (!b || !b.length) { b = this.bags[name] = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; } if (n > 1 && b[n - 1] === this.last['v' + name]) b.reverse(); } return this.last['v' + name] = b.pop(); }
  fire(name, t, { pan = 0, gain = 1, dist = 0, rate = 1, variant, wobble = 0.05 } = {}) {
    const spec = FOLEY[name]; if (!spec) { if (!this.last['?' + name]) { this.last['?' + name] = 1; console.warn('audio: no sound called', name); } return; }
    if (t - (this.last[name] ?? -9) < (GAP[name] ?? 0.02) && t >= (this.last[name] ?? -9)) return; this.live = this.live.filter(x => x.end > this.now); if (this.live.length >= this.maxFx) { const q = this.live.reduce((a, b) => b.g < a.g ? b : a); if (q.g > gain * spec[2]) return; try { q.n.gain.setTargetAtTime(0, this.now, 0.02); q.s.stop(this.now + 0.12); } catch { } q.end = 0; }
    const [, , base, send] = spec, n = variants(name, this.quality), i = this.pick(name, n, variant); let s = this.bank.get(name + '#' + i); if (!s) { for (let j = 0; j < n && !s; j++) s = this.bank.get(name + '#' + j); if (!s) return; } this.last[name] = t;
    const r = rate * (name === 'dragonCall' ? 1 : 1 + (this.r() - 0.5) * 2 * wobble), v = base * gain * (1 - 0.72 * clamp(dist)); this.live.push({ ...this.voice(s.buffer, t, { r, v, pan, send: send + clamp(dist) * 0.45, cut: dist > 0.05 ? 9000 * (1 - clamp(dist)) ** 1.6 + 500 : 0 }), g: v }); const d = DUCKS[name]; if (d && gain * (1 - dist) > 0.35) this.duck(d[0], d[1], t + (name === 'dragonCall' ? 0.3 : 0));
  }
  voice(buffer, t, { r, v, pan, send, cut }) { const c = this.ctx, s = c.createBufferSource(); s.buffer = buffer; s.playbackRate.value = r; const n = c.createGain(); n.gain.value = v; const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); let o = s; if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.5; o.connect(f); o = f; } o.connect(n); n.connect(p); p.connect(this.fx); if (send > 0.01) { const e = c.createGain(); e.gain.value = send; p.connect(e); e.connect(this.rev); } s.start(Math.max(0, t)); return { s, n, end: t + buffer.duration / r }; }
  bell(m, t, { gain = 0.6, pan = 0, dist = 0, kind = 'hand' } = {}) { if (!this.running) return; m += this.band.key; const z = this.band.zone(kind, m); if (!z) return; this.live.push({ ...this.voice(z.s.buffer, t, { r: z.rate, v: gain * 0.5 * (1 - 0.5 * dist), pan, send: 0.3 + dist * 0.6, cut: dist > 0.05 ? 7000 * (1 - clamp(dist, 0, 0.9)) + 700 : 0 }), g: gain }); }

  // village event -> noises. A full slide sends dozens of events a second, so each kind waits its turn and the ear can follow the story
  free(what, gap) { const k = 'ev' + what; if (this.time - (this.last[k] ?? -9) < gap) return false; this.last[k] = this.time; return true; }
  event(e, o = {}) {
    const k = (e.kind || '').toLowerCase(), sheep = /sheep|lamb|ram/.test(k), cart = CARTS.test(k), folk = FOLK.test(k), v = VOICE[k];
    const call = (panic, x = {}) => { if (folk || !this.free(sheep ? 'baa' : k, sheep ? 0.75 - panic * 0.3 : 1.6)) return; if (sheep) this.play('bleat', { panic, ...x, ...o }); else if (v) this.play(v, { rate: 1 + panic * 0.15, gain: 0.8, ...x, ...o }); };
    switch (e.type) {
      case 'worried': if (folk) { if (this.r() < 0.4 && this.free('gasp', 4)) this.play('gasp', { gain: 0.5, ...o }); } else if (this.r() < 0.5) call(0.45, { gain: 0.75 }); break;
      case 'skid': if (this.free(cart ? 'roll' : 'skid', cart ? 0.9 : 0.42)) this.play(cart ? 'cart' : 'skid', { gain: cart ? 0.7 : 0.8, ...o }); call(0.9, { when: 0.12 }); break;
      case 'cling': if (this.free('cling', 0.5)) this.play('cling', o); call(1, { when: 0.2 }); break;
      case 'over': this.play('over', { kind: k, ...o }); if (this.free('gasp', 1.5)) this.play('gasp', { gain: 0.8, when: 0.1 }); break;
      case 'caught': this.play('caught', { kind: k, ...o }); break;
      case 'bell': if (this.free('toll', 1.1)) this.play('bell', { gain: 0.5, ...o }); break;
      case 'home': if (sheep && this.free('happy', 1.5)) this.play('bleat', { happy: true, gain: 0.55, ...o }); break;
      case 'crash': if (this.free('crash', 0.5)) this.play(cart ? 'crash' : 'bounce', { gain: cart ? 0.55 : 0.4, ...o }); break; // a woolly bump against a wall
    }
  }

  every(name, gap, fn) { const t = this.timers[name]; if (t === undefined || t > this.time + gap * 2) { this.timers[name] = this.time + gap * (0.25 + this.r() * 0.6); return; } if (this.time >= t) { this.timers[name] = this.time + gap * (0.6 + this.r() * 0.9); fn(); } }
  update(dt, s = {}) {
    this.time += dt; const fl = s.flight; if (s.stage) this.setStage(s.stage); const sp = s.airspeed ?? fl?.speed ?? 0, roll = fl?.roll ?? 0, tl = s.tilt; const tilt = tl === undefined ? Math.abs(roll) : typeof tl === 'number' ? Math.abs(tl) : Math.hypot(tl.x || 0, tl.z || 0);
    if (this.log && this.log.length < 200000 && (this.lt === undefined || this.time - this.lt >= 0.05)) { this.lt = this.time; this.log.push({ t: +this.time.toFixed(4), m: 'air', v: [+sp.toFixed(2), +roll.toFixed(3), +tilt.toFixed(3), s.aboard ?? 40, +(fl?.rollRate ?? 0).toFixed(3), +(fl?.pos?.y ?? 0).toFixed(1), +(fl?.vel?.y ?? 0).toFixed(1), fl?.script?.kind || 0, +(fl?.scriptTime ?? 0).toFixed(2)] }); }
    this.speed += (clamp(sp / 60, 0, 1.6) - this.speed) * (1 - Math.exp(-dt * 4)); this.script(fl);
    if (!this.running) return; this.start(); const now = this.now, k = 1 - Math.exp(-dt * 4); this.roll += (roll - this.roll) * k; this.stress += (clamp((tilt - 0.12) / 0.4) - this.stress) * k;
    this.band.update(now, this.offline ? 0.1 : 0.28); const m = MOOD[this.stage] || { wind: 0.4 };
    if ((this.tick = (this.tick || 0) + dt) >= 0.05 || this.offline) { // slow controls, twenty times a second
      const d = this.tick; this.tick = 0; const w = this.bed('wind'); if (w && !this.noAir) { const e = clamp(this.speed * 0.8 + Math.abs(fl?.rollRate ?? 0) * 0.15 + Math.abs(this.roll) * 0.35, 0, 1.5), T = (p, v) => p.setTargetAtTime(v, now, 0.12); T(w.g.gain, (0.05 + 0.24 * e) * m.wind); T(w.lo.frequency, 130 + 200 * e); T(w.hi.frequency, 330 + 520 * e + 260 * Math.abs(this.roll)); T(w.hg.gain, 0.25 + 0.75 * e); T(w.pan.pan, clamp(this.roll * 0.7, -0.6, 0.6)); }
      for (const b of ['rain', 'sea']) { const v = this.noAir ? 0 : m[b] || 0; if (v || this.beds[b]) { const q = this.bed(b); if (q) q.g.gain.setTargetAtTime(v * (b === 'rain' ? 0.3 : 0.24), now, v ? 1.6 : 0.8); } } void d;
    }
    if (this.noAir) return; const pan = () => this.r() * 1.6 - 0.8;
    if (m.birds) this.every('birds', m.birds, () => this.fire('birdsong', now, { pan: pan(), dist: this.r() * 0.6 })); if (m.sheep) this.every('sheep', m.sheep, () => this.fire('bleat', now, { pan: pan(), gain: 0.4, dist: 0.35 })); if (m.breath) this.every('breath', m.breath, () => this.fire(this.r() < 0.4 ? 'rumble' : 'breath', now, { gain: 0.45 })); if (m.gulls) this.every('gulls', m.gulls, () => this.fire('gull', now, { pan: pan(), dist: 0.4 }));
    if (m.thunder) this.every('thunder', m.thunder, () => { if (now - Math.max(this.last.thunderNear ?? -9, this.last.thunderFar ?? -9) > 4) this.fire('thunderFar', now, { pan: pan(), gain: 0.5, dist: 0.3 }); });
  }
  // moments that belong to the dragon's scripted scenes: waking, breaking through the cloud, lying down
  script(fl) {
    const fire = (name, o) => { if (!this.noAir) this.fire(name, this.now, o); };
    if (this.stage === 'waking') {
      const t = this.time - this.woke; this.wi ??= 0; while (this.wi < WAKE.length && WAKE[this.wi][0] <= t) { const [at, name, o] = WAKE[this.wi++]; if (t - at < 0.3) fire(name, o); }
      const y = fl?.pos?.y, vy = fl?.vel?.y; if (y !== undefined && t > 8) { const left = (CLOUD_TOP - y) / Math.max(1, vy ?? 0); if (left < 1.15) this.burst(Math.max(0, left)); }
    } else this.wi = 0;
    if (fl?.script?.kind === 'settle') { const t = fl.scriptTime; this.si ??= 0; const S = [[4.2, 'land'], [4.5, 'gasp', { gain: 0.6 }], [5.4, 'cheer'], [6.0, 'breath', { variant: 1 }], [6.9, 'yawn', { variant: 1, gain: 0.8 }], [8.1, 'rumble', { gain: 0.9 }], [9.4, 'bleatHappy', { gain: 0.6, pan: 0.2 }]]; while (this.si < S.length && S[this.si][0] <= t) { const [at, name, o] = S[this.si++]; if (t - at < 0.3) fire(name, o); } } else this.si = 0;
    if (this.stage === 'herd') { const t = this.time - this.stageAt; this.hi ??= 0; const S = [[4.4, 'dragonCall', { variant: 0 }], [9.2, 'answerCall', { pan: -0.7 }], [12.6, 'answerCall', { pan: 0.75, rate: 0.94, dist: 0.85 }], [30, 'dragonCall', { variant: 2 }], [34.5, 'answerCall', { pan: 0.5, rate: 1.33 }]]; while (this.hi < S.length && S[this.hi][0] <= t) { const [at, name, o] = S[this.hi++]; if (t - at < 0.5 && !this.noAir) this.quiet(name, o); } } else this.hi = 0;
  }
  quiet(name, o) { const l = this.log; this.log = null; this.play(name, o); this.log = l; } // sounds we add ourselves stay out of the log, a replay adds them again
  // finished cues for film: 'trailer' or 'liveview'
  cue(name, { sfx = true, at = 0 } = {}) { const q = CUES[name]; if (this.offline) { this.music.gain.value *= 0.62; this.fx.gain.value *= 0.7; const g = this.master.gain; g.setValueAtTime(1, at + q.dur - 1); g.linearRampToValueAtTime(0, at + q.dur - 0.02); } const bands = q.blocks.map(b => { const n = new Band(this.ctx, this.bank, { out: this.music, rev: this.rev, echo: this.echo, maxVoices: 400, seed: 3 + b.at }); n.cue(b.prog, at + b.at, b.bar); return n; }); if (sfx) for (const s of q.sfx) this.fire(s.name, at + s.t, { ...s, wobble: 0 }); if (q.hearth) for (let t = 0.4; t < q.dur - 1.5; t += 0.12 + this.r() ** 2 * 1.4) { this.last.tick = -9; this.fire('tick', at + t, { gain: 0.05 + this.r() * 0.1, rate: 1.5 + this.r() * 2.2, pan: 0.55 + this.r() * 0.3 }); } return { dur: q.dur, bands }; }
}
export const SOUNDS = [...Object.keys(FOLEY), 'caught', 'thunder', 'chapelBell', 'handBell', 'answerBells', 'answerCall'];
