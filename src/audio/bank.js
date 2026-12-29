// What to build and in which order. The title screen's sounds come first, so a quick tap still has music.
import { rng } from '../shared/rng.js';
import { filter } from './dsp.js';
import * as I from './instruments.js';
import { FOLEY, BEDS, HALF } from './foley.js';

const range = (a, b, s) => { const o = []; for (let m = a; m <= b; m += s) o.push(m); return o; };
export const ZONES = { // recorded pitches for each instrument; anything between is a small speed change
  dulcimer: range(50, 92, 4), harp: range(38, 87, 4), pizz: range(28, 58, 5), violin: range(56, 88, 4), cello: range(35, 63, 4), trem: range(37, 77, 5),
  mm: range(47, 77, 5), ah: range(47, 82, 5), oh: range(47, 77, 5), hand: [69, 77, 84, 91], chapel: [62, 74], lowDrum: [0, 1, 2], bodhran: [0, 1, 2, 3, 4], swell: [0], deep: [38],
};
const MAKE = {
  dulcimer: (m, r) => I.dulcimer(m, r), harp: (m, r) => I.harp(m, r), pizz: (m, r) => I.pizz(m, r),
  violin: (m, r, o) => I.bowed(m, r, o), cello: (m, r, o) => I.bowed(m, r, { ...o, low: true, sr: 16000 }), trem: (m, r) => I.bowed(m, r, { low: m < 57, trem: true, stereo: false, sr: m < 57 ? 16000 : 24000 }),
  mm: (m, r, o) => I.choir(m, r, 'mm', o), ah: (m, r, o) => I.choir(m, r, 'ah', o), oh: (m, r, o) => I.choir(m, r, 'oh', o),
  hand: (m, r) => I.bell(440 * 2 ** ((m - 69) / 12), r, 'hand', 3.2), chapel: (m, r) => I.bell(440 * 2 ** ((m - 69) / 12), r, 'chapel', 4.5, 24000),
  lowDrum: (v, r) => I.lowDrum(r, v), bodhran: (v, r) => I.bodhran(r, v), swell: (v, r) => I.swell(r), deep: (m, r) => I.deep(m, r),
};
const seedOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const halve = s => { const n = s.chs[0].length >> 1; return { ...s, sr: s.sr / 2, chs: s.chs.map(c => { filter(c, ['lp', s.sr * 0.2, 0.54, s.sr], ['lp', s.sr * 0.2, 1.3, s.sr]); const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = c[i * 2]; return o; }) }; };
const mono = s => s.chs.length < 2 ? s : { ...s, chs: [s.chs[0].map((v, i) => (v + s.chs[1][i]) * 0.62)] };

const FIRST = ['bed:white', 'bed:wind', 'chapel', 'birdsong', 'tap', 'bleat', 'breath', 'hand', 'harp', 'deep', 'eye', 'tear', 'rumble', 'birds', 'trem', 'cello', 'pizz', 'lowDrum', 'swell', 'violin', 'ah', 'wing', 'wingUp', 'bodhran', 'dragonCall', 'gasp', 'dulcimer'];
// phones get fewer variations of each noise, one hummed vowel fewer, and everything in mono
export const variants = (n, quality) => quality !== 'high' ? Math.ceil(FOLEY[n][0] * 0.6) : FOLEY[n][0];
const THIN = new Set(['dulcimer', 'harp', 'trem', 'hand']), DULL = new Set(['lowDrum', 'hand', 'dulcimer', 'over', 'overCart', 'gust', 'tear', 'bump', 'wing', 'bed:sea', 'bed:wind', 'piano', 'bleat']);
export function plan({ quality = 'high' } = {}) {
  const jobs = []; const push = n => { if (n.startsWith('bed:')) jobs.push({ key: n }); else if (n === 'oh' && quality !== 'high') return; else if (ZONES[n]) ZONES[n].forEach((m, i) => { if (quality === 'high' || !THIN.has(n) || i % 2 === 0) jobs.push({ key: n + ':' + m }); }); else if (FOLEY[n]) for (let i = 0; i < variants(n, quality); i++) jobs.push({ key: n + '#' + i }); };
  const seen = new Set(FIRST); FIRST.forEach(push); for (const n of [...Object.keys(BEDS).map(b => 'bed:' + b), ...Object.keys(ZONES), ...Object.keys(FOLEY)]) if (!seen.has(n)) push(n); return jobs;
}
export function build(key, { quality = 'high' } = {}) {
  const r = rng(seedOf(key)), small = quality !== 'high'; let s;
  if (key.startsWith('bed:')) s = BEDS[key.slice(4)](r);
  else if (key.includes(':')) { const [n, m] = key.split(':'); s = MAKE[n](+m, r, { stereo: !small }); }
  else { const [n, i] = key.split('#'); s = FOLEY[n][1](r, +i); if (HALF.has(n)) s = halve(s); }
  if (small) { s = mono(s); if (DULL.has(key.startsWith('bed:') ? key : key.split(/[:#]/)[0])) s = halve(s); }
  // 16 bit while it waits: half the memory, turned into real buffers only when played
  return { ...s, chs: s.chs.map(c => { const o = new Int16Array(c.length); for (let i = 0; i < c.length; i++) o[i] = Math.max(-32767, Math.min(32767, Math.round(c[i] * 32767))); return o; }) };
}
