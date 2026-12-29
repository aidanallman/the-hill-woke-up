#!/usr/bin/env node
// Reads the score like a strict teacher: parallel fifths and octaves with the bass, sour clashes on strong beats, ranges.
import { STAGES, CUES, parse } from '../../src/audio/score.js';
const N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = m => N[m % 12] + (Math.floor(m / 12) - 1), RANGE = { wh: [69, 91], vn1: [55, 90], vn3: [50, 84], vn2: [55, 81], va: [45, 72], vc: [36, 76], vb: [33, 57], ch: [47, 83], hm: [45, 78], oh: [47, 78], du: [48, 93], hp: [36, 90], bs: [28, 57] };
const at = (ev, t) => ev.filter(e => e.t <= t + 1e-6 && e.t + e.d > t + 0.01); let bad = 0;
const all = Object.entries(STAGES).flatMap(([k, s]) => s.form.map((f, i) => [k + ' ' + i, f])).concat(CUES.trailer.blocks.flatMap(b => b.prog.form.map(f => ['trailer ' + b.at, f])), CUES.liveview.blocks.flatMap(b => b.prog.form.map((f, i) => ['liveview ' + i, f])));
for (const [name, s] of all) {
  const P = {}; for (const [k, v] of Object.entries(s.parts)) if (!['dr', 'bo', 'sw', 'dp', 'be', 'far', 'cb'].includes(k)) { P[k] = parse(v, k).ev; if (RANGE[k]) for (const e of P[k]) for (const m of e.n) if (m < RANGE[k][0] || m > RANGE[k][1]) { console.log(`${name}: ${k} ${nm(m)} out of range, bar ${1 + (e.t / 6 | 0)}`); bad++; } }
  const lead = ['vn1', 'wh', 'du', 'vc'].find(k => P[k]), bass = P.vb ? 'vb' : P.bs ? 'bs' : 'hp';
  for (let t = 0; t < s.bars * 6; t += 3) {
    const now = {}; for (const k in P) { const e = at(P[k], t); if (e.length) now[k] = e.flatMap(q => q.n); } const parts = Object.entries(now);
    for (let i = 0; i < parts.length; i++) for (let j = i; j < parts.length; j++) for (const a of parts[i][1]) for (const b of parts[j][1]) { const d = Math.abs(a - b); if (d === 1 || d === 13) { console.log(`${name} bar ${1 + (t / 6 | 0)}${t % 6 ? 'b' : 'a'}: ${parts[i][0]} ${nm(a)} rubs ${parts[j][0]} ${nm(b)}`); bad++; } }
    for (const k of ['vn2', 'va', 'vc', 'vn3', 'wh', 'vn1']) if (P[k] && P[bass] && k !== bass && t + 3 < s.bars * 6) { const a = at(P[k], t)[0], b = at(P[k], t + 3)[0], c = at(P[bass], t)[0], d = at(P[bass], t + 3)[0]; if (a && b && c && d && a.n.length === 1 && c.n.length === 1) { const i1 = (a.n[0] - c.n[0] + 120) % 12, i2 = (b.n[0] - d.n[0] + 120) % 12, m1 = b.n[0] - a.n[0], m2 = d.n[0] - c.n[0]; if (i1 === i2 && (i1 === 0 || i1 === 7) && m1 && m1 === m2) { console.log(`${name} bar ${1 + (t / 6 | 0)}${t % 6 ? 'b' : 'a'}: parallel ${i1 ? 'fifths' : 'octaves'} ${k} ${nm(a.n[0])}-${nm(b.n[0])} over ${nm(c.n[0])}-${nm(d.n[0])}`); bad++; } } }
  }
}
console.log(bad ? bad + ' things to look at' : 'clean');
