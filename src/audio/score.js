// The score. Written in D, six eighth notes to the bar. docs/score.md explains the choices.
// Notation: NOTE:length in eighths, "+" stacks a chord, "r" rests, "|" is a bar line.
// After the length: ! accent, . light, ' a grace note flicked in front, ~ slide up into it, / rolled chord.
const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = n => { const m = /^([A-G])(#|b)?(-?\d)$/.exec(n); if (!m) throw new Error('bad note ' + n); return S[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
export function parse(str, name = '') {
  const out = []; let t = 0; const bars = str.split('|').map(b => b.trim()).filter(Boolean);
  bars.forEach((b, bi) => { let n = 0; for (const tok of b.split(/\s+/)) { const m = /^([^:]+):([\d.]*\d)([!.'~\/]*)$/.exec(tok); if (!m) throw new Error(`bad token "${tok}" in ${name}`); const d = +m[2]; if (m[1] !== 'r') out.push({ t, d, n: m[1].split('+').map(x => /^\d$/.test(x) ? +x : midi(x)), a: m[3] }); t += d; n += d; } if (Math.abs(n - 6) > 1e-6) throw new Error(`bar ${bi + 1} of ${name} has ${n} eighths: ${b}`); });
  return { ev: out, len: t };
}
const J = (...a) => a.join(' | '), R = 'r:6', rest = n => Array(n).fill(R).join(' | '), times = (s, n) => Array(n).fill(s).join(' | ');
export const oct = (s, k) => s.replace(/([A-G][#b]?)(-?\d)(?=[+:])/g, (_, n, o) => n + (+o + k));

// ------------------------------------------------ the tune
export const T = {
  A1: "D5:2 E5:1 A5:3 | B5:2 A5:1 F#5:3 | G5:2 F#5:1 E5:2 D5:1 | E5:5 r:1",
  A2: "D5:2 E5:1 A5:3 | B5:2 D6:1 A5:3 | G5:2 E5:1 F#5:2 E5:1 | D5:5 r:1",
  B1: "F#5:2 A5:1 D6:3 | C#6:2 B5:1 A5:3 | B5:2 A5:1 G5:2 B5:1 | A5:5 r:1",
  B2: "D6:2 E6:1 F#6:3 | E6:2 D6:1 B5:3 | A5:2 F#5:1 G5:2 E5:1 | D5:5 r:1",
};
// the four-part hymn underneath
export const H = {
  A: { vn2: "F#4:6 | D4:6 | D4:6 | D4:3 C#4:3 | D4:6 | D4:6 | B3:3 C#4:3 | D4:6", va: "A3:6 | B3:3 A3:3 | G3:3 B3:3 | A3:6 | F#3:3 A3:3 | B3:3 A3:3 | G3:6 | F#3:6", vb: "D3:6 | G2:3 F#2:3 | E2:3 G2:3 | A2:6 | B2:6 | G2:3 F#2:3 | E2:3 A2:3 | D3:6" },
  B: { vn2: "D4:6 | C#4:3 F#4:3 | D4:3 E4:3 | E4:2 D4:1 C#4:3 | D4:6 | E4:3 D4:3 | D4:3 C#4:3 | D4:6", va: "A3:6 | A3:6 | B3:6 | A3:6 | B3:6 | A3:3 F#3:3 | F#3:3 G3:3 | F#3:6", vb: "F#2:6 | E2:3 F#2:3 | G2:3 E2:3 | A2:6 | G2:6 | C#3:3 D3:3 | A2:6 | D2:6" },
};
const HP = {
  A: "D3:1 A3:1 D4:1 F#4:3 | G2:1 D3:1 B3:1 F#3+A3+D4:3/ | E3:1 B3:1 D4:1 G3+B3:3/ | A2:1 E3:1 A3:1 C#4:1 E4:2 | B2:1 F#3:1 B3:1 D4:3 | G2:1 D3:1 B3:1 F#3+A3:3/ | E3:1 G3:1 B3:1 A2+G3+C#4:3/ | D3:1 A3:1 D4:1 r:3",
  B: "F#2:1 D3:1 A3:1 D4:3 | E3:1 A3:1 C#4:1 F#3+A3+C#4:3/ | G2:1 D3:1 B3:1 E3+B3:3/ | A2:1 E3:1 A3:1 C#4:1 E4:2 | G2:1 D3:1 B3:1 D4:1 F#4:2 | C#3:1 A3:1 E4:1 D3+F#3+B3:3/ | A2:1 F#3:1 D4:1 A2+G3+C#4:3/ | D3:1 A3:1 D4:1 F#4:1 A4:2",
};
const BS = { A: "D2:3 A2:3. | G2:3 F#2:3. | E2:3 G2:3. | A2:5 r:1 | B2:3 F#2:3. | G2:3 F#2:3. | E2:3 A2:3 | D2:5 r:1", B: "F#2:3 D2:3. | E2:3 F#2:3. | G2:3 E2:3. | A2:5 r:1 | G2:3 D2:3. | C#2:3 D2:3 | A1:3 A2:3 | D2:5 r:1" };
const DESC = "A5:6 | D6:3 A5:3 | G5:3 B5:3 | A5:4 B5:1 C#6:1 | D6:6 | B5:3 A5:3 | G5:3 C#6:3 | D6:5 r:1";
const HORN = "A3:3 D4:3 | D4:2 B3:1 A3:3 | E4:3 B3:3 | E4:3 A3:3 | F#4:6 | G4:2 B4:1 A4:3 | G4:3 E4:3 | F#4:6"; // the inner tune that moves while the big tune holds
const HORNB = "D4:3 A4:3 | E4:3 A3:3 | D4:3 G4:3 | E4:3 C#4:2 E4:1 | D4:3 B4:3 | A4:3 F#4:3 | D4:3 E4:3 | F#4:6";
const CALLS = "r:6 | r:6 | r:6 | A4:2 B4:1 E5:3 | r:6 | r:6 | r:6 | D5:2 E5:1 A5:3"; // other hills answer in the breath after each phrase

// ------------------------------------------------ needles: the same tune as a jig
const JA = "D5:1! D5:1. E5:1 A5:2! A5:1. | B5:1! D6:1 B5:1. A5:1! F#5:1 D5:1. | G5:1! B5:1 G5:1. F#5:1! A5:1 F#5:1. | E5:1! F#5:1 D5:1. E5:2! A4:1. | D5:1! D5:1. E5:1 A5:2! A5:1. | B5:1! A5:1 B5:1. D6:2! A5:1. | B5:1! G5:1 E5:1. F#5:1! E5:1 C#5:1. | D5:3! D5:2 A4:1.";
const JB = "F#5:1! A5:1 F#5:1. D6:2! D6:1. | C#6:1! D6:1 B5:1. A5:2! F#5:1. | G5:1! B5:1 G5:1. D6:1! B5:1 G5:1. | A5:1! B5:1 A5:1. E5:2! C#5:1. | D6:1! D6:1. E6:1 F#6:2! D6:1. | E6:1! D6:1 C#6:1. B5:2! F#5:1. | A5:1! F#5:1 D5:1. G5:1! F#5:1 E5:1. | D5:3! D5:3";
const JC = "E5:2' B4:1 E5:1 F#5:1 G5:1 | F#5:2 E5:1 B4:3 | D5:2' A4:1 D5:1 E5:1 F#5:1 | E5:2 D5:1 A4:3 | C5:2 E5:1 G5:2 E5:1 | D5:2 G5:1 B5:2' G5:1 | A5:2 G5:1 F#5:2 G5:1 | E5:1 F#5:1 G5:1 A5:1 B5:1 C#6:1";
const jb = { A: "D2:3 A2:3. | G2:3 F#2:3. | G2:3 F#2:3. | A2:3 A2:3. | D2:3 A2:3. | G2:3 D3:3. | E2:3 A2:3. | D3:3 D2:3", B: "D2:3 F#2:3. | E2:3 F#2:3. | G2:3 G2:3. | A2:3 A2:3. | B2:3 A2:3. | G2:3 F#2:3. | D2:3 A2:3. | D2:3 D2:3", C: "E2:3 r:3 | E2:3 B2:2 E2:1 | D2:3 r:3 | A2:3 D2:2 A2:1 | C2:3 r:3 | G2:3 D2:2 G2:1 | D2:3 D2:3 | A2:3 A1:3" };
const vamp = c => c.map(b => { const [x, y = x] = b.split(','); return `r:2 ${x}:1. r:2 ${y}:1`; }).join(' | ');
const jv = { A: vamp(["F#3+A3+D4", "G3+B3+D4,F#3+A3+D4", "G3+B3+D4,F#3+A3+D4", "E3+A3+C#4", "F#3+A3+D4", "G3+B3+D4,F#3+A3+D4", "G3+B3+E4,G3+A3+C#4", "F#3+A3+D4"]), B: vamp(["F#3+A3+D4", "E3+A3+C#4,F#3+A3+C#4", "G3+B3+D4", "E3+A3+C#4", "F#3+B3+D4,F#3+A3+D4", "G3+B3+E4,F#3+B3+D4", "F#3+A3+D4,G3+A3+C#4", "F#3+A3+D4"]), C: vamp(["G3+B3+E4", "G3+B3+E4", "F#3+A3+D4", "E3+A3+C#4", "G3+C4+E4", "G3+B3+D4", "F#3+A3+D4", "E3+A3+C#4"]) };
const jcm = "F#4:6 | G4:3 A4:3 | B4:3 A4:3 | C#5:6 | D5:6 | B4:3 F#4:3 | G4:3 E4:3 | F#4:6";
const bod = J("0:1! 3:1. 2:1 1:1 3:1. 2:1.", "0:1! 3:1. 2:1. 1:1 2:1 3:1.", "0:1! 3:1. 2:1 1:1 3:1. 2:1.", "0:1! 2:1. 2:1 1:1! 2:1 2:1"), bod2 = J("0:1! 4:1. 2:1 1:1! 3:1. 2:1", "0:1! 2:1 3:1. 1:1! 4:1. 2:1", "0:1! 4:1. 2:1 1:1! 3:1. 2:1", "0:2! 0:2! 1:2!");

// ------------------------------------------------ weather: the tune in B minor, low and cornered
const WA = "B3:2 C#4:1 F#4:3! | G4:2 F#4:1 D4:3 | E4:2 D4:1 C#4:2 B3:1 | C#4:5 r:1 | B3:2 C#4:1 F#4:3! | G4:2 B4:1 F#4:3 | E4:2 C#4:1 D4:2 C#4:1 | B3:5 r:1";
const wv = { vb: "B2:6 | E2:3 F#2:3 | E2:3 G2:3 | F#2:6 | B2:3 A2:3 | E2:3 D2:3 | G2:3 F#2:3 | B2:6", tr: "F#3+D4:6 | G3+B3:3 F#3+D4:3 | G3+B3:6 | F#3+B3:3 F#3+A#3:3 | F#3+D4:6 | G3+B3:3 F#3+B3:3 | G3+C#4:3 F#3+A#3:3 | F#3+B3:6" };
const WS = "D5:3 B4:3 | C#5:6 | D5:3 F#5:3 | C#5:3 A#4:3 | B4:3 D5:3 | E5:6 | G5:3 E5:3 | C#5:3 A#4:3", WAl = "G4:6 | E4:6 | F#4:6 | F#4:6 | G4:6 | A4:6 | B4:3 G4:3 | F#4:6", WT = "D4:6 | A3:6 | B3:6 | C#4:6 | D4:6 | C#4:6 | E4:6 | C#4:6", WB = "G2:6 | A2:6 | B2:6 | F#2:6 | G2:6 | A2:6 | G2:6 | F#2:6";
const wd = J("2:3! 0:2 0:1", "1:2! 0:2 1:2"), wd2 = J("2:3! 1:2 0:1", "2:2! 1:2! 1:2!"), wb = J("0:1! 2:1. 2:1 1:1 2:1 2:1.", "0:1! 3:1 1:1! 3:1 1:1! 3:1");

// ------------------------------------------------ programmes. mix is in dB per track, dyn 0..1 overall push.
const sec = (bars, dyn, parts, x = {}) => ({ bars, dyn, parts, ...x });
const chorale = (k, o = {}) => ({ vn2: H[k].vn2, va: H[k].va, vb: H[k].vb, ...o });
export const STAGES = {
  meadow: { key: 0, bpm: 45, rubato: 0.09, loop: 0, mix: { wh: -3, hm: -9, hp: -7, cb: -13 }, form: [
    sec(6, 0.5, { wh: J(T.A1.replace('A5:3', "A5:3'"), rest(2)), cb: J(rest(4), "D5:6", R) }),
    sec(6, 0.55, { wh: J(T.A2, rest(2)), hp: J(rest(3), "D3+A3:6/", R, R) }),
    sec(10, 0.55, { wh: J("F#5:2 A5:1 D6:3' | C#6:2 B5:1 A5:3 | B5:2 A5:1 G5:2 B5:1 | A5:5 r:1", "D5:2 E5:1 A5:3 | B5:2 D6:1 A5:3' | G5:2 E5:1 F#5:2 E5:1 | D5:5 r:1", rest(2)), hm: J("D4+A3:6 | C#4+A3:6 | D4+B3:3 E4+B3:3 | C#4+A3:6 | D4+F#3:6 | D4+B3:3 D4+A3:3 | B3+G3:3 C#4+G3:3 | D4+F#3:6", rest(2)), cb: J(rest(8), "D5:6", R) }),
  ] },
  // Timed to the dragon's own waking (src/dragon/performance.js): eye 0.5 s, head 1.9, stands 2.7, wings 3.0, crouch 4.35, launch 5.0, second beat 6.65.
  // One eighth is half a second. Then it climbs on the dominant until the village breaks through the cloud and Audio.js opens the theme.
  waking: { key: 0, trim: -2, bpm: 40, rubato: 0, loop: 1, burst: true, mix: { wh: -3, dp: -4, vb: -4, tr: -3, vc: -2, vn3: -4, vn1: -5, dr: -1, bo: -8, ch: -8, hp: -9 }, form: [ // the shepherd gets three notes out, then looks up. The hill will sing the same three when it leaps
    sec(3, 0.75, { wh: "r:0.2 D5:0.8 E5:0.4 A5:1.5 r:3.1 | r:6 | r:6", dp: "r:1 D2:5 | r:6 | r:6",
      vb: "r:3.8 D2:2.2. | D2:2.7 r:1.3 G2:2! | G2:1.3 A2:4.7!",
      tr: "r:3.8 D3+A3:2.2. | E3+A3+D4:1.2 F#3+B3+D4:1.4 r:1.4 G3+B3+D4:2 | G3+D4:1.3 A3+C#4+E4:2 A3+D4+F#4:2.7",
      vc: "r:6 | r:4 D3:0.8! E3:0.4 A3:0.8 | A3:1.3 E3:0.8! F#3:0.4 B3:1.5 A3:2",
      vn3: "r:6 | r:4 D4:0.8! E4:0.4 A4:0.8 | A4:1.3 E4:0.8! F#4:0.4 B4:1.5 A4:2",
      dr: "r:1 0:5. | 0:1.4. 1:1.3. r:1.3 2:2! | r:1.3 2:2.7! 0:2" }, { flat: true }),
    sec(4, 0.62, { vb: "A2:6 | A2:6 | A2:6 | A2:6", tr: "A3+D4+E4:3 A3+C#4+E4:3 | B3+D4+F#4:3 A3+C#4+E4:3 | A3+D4+G4:3 A3+C#4+E4:3 | B3+D4+F#4:3 A3+C#4+E4:3",
      vn3: "r:1 A4:2 B4:1 E5:2 | D5:2 C#5:1 B4:3 | r:1 A4:2 B4:1 E5:2 | F#5:2 E5:1 D5:1 C#5:2", vc: "A3:6 | F#3:3 E3:3 | D3:3 E3:3 | F#3:3 E3:3", ch: "r:6 | r:6 | A3+E4:6 | A3+E4:6", dr: "0:2 0:2 1:2 | 0:2 1:2 1:2 | 0:2 1:2 1:2 | 0:2 1:2 2:2!" }),
  ] },
  cloud: { key: 0, bpm: 64, rubato: 0.03, loop: 2, burst: true, mix: { wh: -1, vn1: -1, vn3: -4, vn2: -7, va: -8, vb: -8, vc: -9, ch: -7, hm: -9, hp: -5, du: -7, bs: -7, dr: -5, be: -9, far: -10, wh2: -8 }, form: [
    sec(8, 0.95, { wh: J(T.A1, T.A2), vn1: J(T.A1, T.A2), vn3: oct(J(T.A1, T.A2), -1), ...chorale('A'), ch: "A3+D4+F#4:6 | B3+D4+G4:3 A3+D4+F#4:3 | B3+D4+G4:6 | A3+D4+E4:3 A3+C#4+E4:3 | A3+D4+F#4:6 | B3+D4+G4:3 A3+D4+F#4:3 | B3+E4+G4:3 A3+C#4+E4:3 | A3+D4+F#4:6", hp: HP.A, bs: BS.A, dr: J("2:6!", R, "0:6", "0:3 0:2 1:1", "2:6!", R, "0:3 0:3", "1:6"), be: J("D5+A5:6!", R, R, "E5:6", "D5+F#5:6", R, R, "D5:6") }),
    sec(8, 0.6, { wh: J(T.B1, T.B2), hp: HP.B, hm: "D4+A3:6 | C#4+A3:6 | D4+B3:3 E4+B3:3 | C#4+A3:6 | D4+B3:6 | E4+A3:3 D4+F#3:3 | D4+F#3:3 C#4+G3:3 | D4+F#3:6", bs: BS.B, vb: H.B.vb, be: J(rest(4), "F#5:6", rest(3)) }),
    sec(8, 0.68, { vn3: oct(J(T.A1, T.A2), -1), wh: DESC, ...chorale('A'), hp: HP.A, bs: BS.A, du: J(rest(3), "r:3 A4:1 B4:1 E5:1", rest(3), "r:3 D5:1 E5:1 A5:1"), be: J("A5:6.", rest(7)) }),
    sec(8, 0.75, { wh: J(T.B1, T.B2), vn1: oct(J(T.B1, T.B2), -1), ...chorale('B'), vc: oct(HORNB, -1), hp: HP.B, bs: BS.B, far: J(rest(3), "A4:2 B4:1 E5:3", rest(3), "D5:2 E5:1 A5:3"), dr: J("0:6.", rest(3), "1:6", rest(3)) }),
    sec(8, 0.55, { hp: HP.A, hm: "D4+A3:6 | D4+B3:3 D4+A3:3 | D4+B3:6 | D4+A3:3 C#4+A3:3 | D4+F#3:3 D4+A3:3 | D4+B3:3 D4+A3:3 | B3+G3:3 C#4+G3:3 | D4+F#3:6", wh: J(rest(3), "r:3 A5:2 B5:1", "A5:6'", rest(1), "r:3 E5:3", "D5:5 r:1"), du: J(T.A1, T.A2), bs: BS.A }),
    sec(8, 0.7, { wh: J(T.B1, T.B2), vn3: oct(J(T.B1, T.B2), -1), ...chorale('B'), hp: HP.B, bs: BS.B }),
  ] },
  needles: { key: 0, bpm: 104, rubato: 0, loop: 1, swing: 0.03, mix: { du: -2, hp: -10, bs: -6, bo: -5, wh: -4, vn1: -9, vb: -11, be: -12, vn2: -11 }, form: [
    sec(2, 0.7, { bo: J("0:1! 3:1. 2:1 1:1 3:1. 2:1.", "0:1! 2:1. 2:1 1:1! 2:1 2:1"), bs: "D2:3 A2:3. | D2:3 A2:2 A2:1" }),
    sec(8, 0.75, { du: JA, bs: jb.A, hp: jv.A, bo: times(bod, 2) }),
    sec(8, 0.82, { du: JB, bs: jb.B, hp: jv.B, bo: times(bod, 2), vn1: jcm.replace(/^.*?\|/, 'A4:6 |').replace(/D5:6 \| B4:3 F#4:3 \| G4:3 E4:3/, 'D5:6 | B4:3 D5:3 | A4:3 C#5:3') }),
    sec(8, 0.72, { wh: JC, bs: jb.C, hp: jv.C, bo: times(J("0:2! 3:1. r:2 2:1.", "0:2 2:1. 1:2 2:1."), 4), vb: "E2:6 | E2:6 | D2:6 | A2:6 | C2:6 | G2:6 | D2:6 | A2:6" }),
    sec(8, 0.9, { wh: JA, du: JA, bs: jb.A, hp: jv.A, bo: times(bod2, 2), vn1: jcm, vb: "D3:6 | G2:3 F#2:3 | G2:3 F#2:3 | A2:6 | D3:6 | G2:3 D3:3 | E2:3 A2:3 | D3:6" }),
    sec(8, 0.95, { wh: JB, du: JB, bs: jb.B, hp: jv.B, bo: times(bod2, 2), vn1: "A4:6 | A4:6 | B4:3 D5:3 | C#5:6 | D5:6 | B4:3 D5:3 | A4:3 C#5:3 | D5:6", vb: "D3:3 F#2:3 | E2:3 F#2:3 | G2:6 | A2:6 | B2:3 A2:3 | G2:3 F#2:3 | D2:3 A2:3 | D2:6", be: J("A5:6", rest(3), "F#5:6", rest(3)) }),
    sec(8, 0.7, { wh: J("r:6 | r:3 A4:1 D5:1 E5:1", "A5:6'", "r:3 A5:1 G5:1 E5:1", "D5:6", "r:3 B5:1 A5:1 F#5:1", "G5:3 E5:3", "D5:5 r:1"), bs: jb.A, bo: times(bod, 2), hp: jv.A, vb: "D3:6 | G2:3 F#2:3 | G2:3 F#2:3 | A2:6 | D3:6 | G2:3 D3:3 | E2:3 A2:3 | D3:6" }),
  ] },
  weather: { key: 0, bpm: 88, rubato: 0, loop: 1, mix: { vc: -4, vb: -9, tr: -6, dr: -8, bo: -8, oh: -7, ch: -5, hm: -9, wh: -4, vn1: -6, bs: -6, be: -12 }, form: [
    sec(2, 0.7, { dr: wd, bo: wb, tr: "F#3+B3:6. | F#3+C#4:6", vb: "B2:6 | B2:6", bs: "B1:6 | B1:6" }),
    sec(8, 0.8, { vc: WA, vb: wv.vb, tr: wv.tr, dr: times(wd, 4), bo: times(wb, 4) }),
    sec(8, 0.92, { vc: WA, vn1: oct(WA, 1), vb: wv.vb, tr: wv.tr, dr: times(J(wd, wd2), 2), bo: times(wb, 4), oh: "F#3+B3+D4:6 | G3+B3+E4:3 F#3+B3+D4:3 | G3+B3+E4:6 | F#3+B3+C#4:3 F#3+A#3+C#4:3 | F#3+B3+D4:6 | G3+B3+E4:3 F#3+B3+D4:3 | G3+C#4+E4:3 F#3+A#3:3 | F#3+B3+D4:6" }),
    sec(8, 1, { ch: WS, oh: WAl, hm: WT, vb: WB, bs: oct(WB, -1).replace(/E1/g, 'E2'), tr: "G3+D4:6 | A3+C#4:6 | F#3+D4:6 | F#3+C#4:6 | G3+D4:6 | A3+E4:6 | G3+E4:6 | F#3+C#4:6", dr: times(wd2, 4), bo: times(wb, 4), wh: J(R, R, "B5:2~ C#6:1 F#6:3", "F#6:4 r:2", R, R, R, R) }),
  ] },
  herd: { key: 2, bpm: 59, rubato: 0.035, loop: 1, burst: true, mix: { wh: -3, vn1: -1, vn3: -3, vn2: -6, va: -7, vb: -5, vc: -4, ch: -3, hp: -6, bs: -6, dr: -4, be: -7, far: -6, wh2: -9 }, form: [
    sec(2, 0.95, { vn1: "D5:6 | D5:3 C#5:3", vn3: "A4:6 | A4:6", vn2: "F#4:6 | E4:6", va: "A3:6 | A3:6", vb: "D2+D3:6 | A2:6", ch: "D4+A4+D5:6! | E4+A4:6", dr: "2:6! | 0:3 1:2 1:1", be: "D5:2! E5:1 A5:3! | r:6", far: "r:6 | A4:2 B4:1 E5:3", hp: "D3+A3+D4+F#4+A4:6/ | A2+E3+A3+E4:6/" }),
    sec(8, 0.92, { vn1: J(T.A1, T.A2), vn3: oct(J(T.A1, T.A2), -1), wh: J(T.A1, T.A2), ...chorale('A'), vc: HORN, ch: "F#4+A4:6 | G4+B4:3 F#4+A4:3 | E4+G4:3 G4+B4:3 | E4+A4:6 | F#4+B4:6 | G4+B4:3 F#4+A4:3 | E4+G4:3 E4+C#5:3 | F#4+A4:6", hp: HP.A, bs: BS.A, dr: J("2:3! 0:2. 0:1.", "1:6", "0:3 0:3", "0:2 1:2 1:2", "2:3! 0:2. 0:1.", "1:6", "0:3 1:3", "1:6"), be: J("D5+A5:6", R, R, R, "D5+F#5:6", R, R, R), far: CALLS }),
    sec(8, 1, { vn1: J(T.B1, T.B2), vn3: oct(J(T.B1, T.B2), -1), wh: J(T.B1, T.B2), ...chorale('B'), vc: HORNB, ch: "F#4+A4:6 | E4+A4:6 | G4+B4:6 | E4+A4:3 E4+C#5:3 | G4+B4+D5:6 | A4+E5:3 F#4+D5:3 | F#4+D5:3 G4+C#5:3 | F#4+D5:6", hp: HP.B, bs: BS.B, dr: J("2:3! 0:2. 0:1.", "1:6", "0:3 0:3", "0:2 1:2 1:2!", "2:6!", "2:3 1:3", "1:3! 1:2 1:1", "2:6!"), be: J("A5:6", R, R, "E5:6", "D5+F#5+D6:6!", R, R, "D5+A5:6"), far: CALLS.replace("A4:2 B4:1 E5:3", "E5:2 A5:1 B5:3"), sw: J(rest(3), "r:0.3 0:5.7", rest(4)) }),
    sec(8, 0.8, { wh: DESC, vn3: oct(J(T.A1, T.A2), -1), ...chorale('A'), hm: "F#4+A3:6 | G4+B3:3 F#4+A3:3 | G4+B3:6 | E4+A3:6 | F#4+B3:6 | G4+B3:3 F#4+A3:3 | G4+B3:3 E4+C#4:3 | F#4+A3:6", hp: HP.A, bs: BS.A, far: J("r:6 | r:3 A4:3 | r:6", "A4:2 B4:1 E5:3", "r:6 | r:6 | r:6", "D5:2 E5:1 A5:3"), be: J(rest(7), "r:3 D5:3"), dr: J("0:6", rest(3), "0:6", rest(3)) }),
  ] },
  home: { key: 0, bpm: 43, rubato: 0.07, loop: 3, mix: { wh: -3, vn3: -4, vn2: -9, va: -9, vb: -8, hm: -7, hp: -4, cb: -11, be: -12 }, form: [
    sec(8, 0.55, { vn3: oct(J(T.A1, T.A2), -1), ...chorale('A'), hp: "D3+A3+F#4:6/ | G2+D3+B3:3/ F#3+A3+D4:3/ | E3+B3+G4:6/ | A2+E3+A3:3/ C#4:3 | B2+F#3+D4:6/ | G2+D3+B3:3/ F#3+A3:3 | E3+B3:3/ A2+G3+C#4:3/ | D3+A3+D4:6/", hm: "A3+D4:6 | B3+D4:3 A3+D4:3 | B3+D4:6 | A3+E4:6 | F#3+D4:6 | B3+D4:3 A3+D4:3 | G3+B3:3 G3+C#4:3 | F#3+D4:6" }),
    sec(4, 0.45, { wh: "D6:2 E6:1 F#6:3 | E6:2 D6:1 B5:3 | A5:2 F#5:1 G5:2 E5:1 | D5:5 r:1", hm: "D4+B3:6 | E4+A3:3 D4+F#3:3 | D4+F#3:3 C#4+G3:3 | D4+F#3:6", vb: "G2:6 | C#3:3 D3:3 | A2:6 | D3:6", hp: "G2+D3+B3:6/ | C#3+A3+E4:3/ D3+F#3+B3:3/ | A2+F#3+D4:3/ A2+G3+C#4:3/ | D3+A3+F#4:6/" }),
    sec(8, 0.42, { wh: J(rest(1), "D5:2 E5:1 A5:3 | B5:2 A5:1 F#5:3 | G5:2 E5:1 F#5:2 E5:1 | D5:6", rest(3)), hp: J(rest(4), "D3+A3:6/", rest(3)), cb: J(rest(5), "D5:6", rest(2)) }),
    sec(8, 0.4, { hp: J("D3+A3+F#4:6/", R, "G2+D3+B3:6/", R, "D3+A3:3/ E4:1 F#4:2", R, "A2+E3+A3:6/", R), hm: J("A3+D4:6 | A3+D4:6 | B3+D4:6 | B3+D4:6 | A3+D4:6 | A3+D4:6 | A3+E4:6 | A3+C#4:6"), wh: J(rest(5), "r:3 A5:2 B5:1 | A5:5 r:1", R) }),
  ] },
  lonely: { key: 0, bpm: 40, rubato: 0.08, loop: 1, mix: { vc: -2, hm: -10, hp: -8, vb: -10, cb: -14 }, form: [
    sec(8, 0.42, { vc: "B3:2 C#4:1 F#4:3 | E4:2 D4:1 B3:3 | G3:2 A3:1 D4:3 | C#4:5 r:1 | B3:2 C#4:1 F#4:3 | E4:2 C#4:1 D4:2 C#4:1 | B3:6 | r:6", hp: "B2+F#3:6/ | r:6 | G2+D3:6/ | F#2+C#3:6/ | B2+F#3:6/ | E3+G3:6/ | B2+F#3+D4:6/ | r:6" }),
    sec(8, 0.35, { hm: "F#3+B3:6 | F#3+B3:6 | G3+B3:6 | F#3+A#3:6 | F#3+B3:6 | F#3+B3:6 | G3+B3:6 | F#3+C#4:6", hp: J("B2+F#3:6/", R, R, R, "B2+D4:6/", R, R, R) }),
  ] },
};

// ------------------------------------------------ trailer and live-view cues, in real seconds. Each block is a programme with its own bar length.
export const CUES = {
  trailer: { dur: 34, blocks: [
    { at: 0.12, bar: 1.44, prog: { key: 0, mix: { wh: -2, hp: -8, cb: -14 }, form: [sec(2, 0.5, { wh: "D5:2 E5:1 A5:3 | B5:2 A5:1 F#5:3'", hp: "D3+A3:6/ | r:6" })] } },
    { at: 3, bar: 3, prog: { key: 0, mix: { dp: -5, tr: -9, vb: -8, dr: -8 }, form: [sec(1, 0.6, { dp: "D2:6", tr: "r:3 D3+A3:3.", dr: "0:6" })] } },
    { at: 6, bar: 3, prog: { key: 0, mix: { vb: -8, tr: -7, vn1: -3, wh: -4, dr: -5, sw: 0 }, form: [sec(1, 0.9, { vb: "D2:2 G2:2 A2:2!", tr: "A3+D4+F#4:2 B3+D4+G4:2 C#4+E4+A4:2!", vn1: "r:3 E4:0.5 F#4:0.5 G4:0.5 A4:0.5 B4:0.5! C#5:0.5!", wh: "r:4 G5:0.5 A5:0.5 B5:0.5 C#6:0.5", dr: "2:2! 1:2 1:1! 1:1!", sw: "r:1.8 0:4.2" })] } },
    { at: 9, bar: 11 / 8, prog: { key: 0, trim: -2, mix: { ...{ wh: -4, vn1: -2, vn3: -4, vn2: -7, va: -7, vb: -5, ch: -6, hp: -6, bs: -4, dr: -2, be: -8, far: -9, bo: -9, vc: -7 } }, form: [sec(8, 0.92, { wh: J(T.A1, T.A2), vn1: J(T.A1, T.A2), vn3: oct(J(T.A1, T.A2), -1), ...chorale('A'), vc: HORN, ch: "A3+D4+F#4:6 | B3+D4+G4:3 A3+D4+F#4:3 | B3+D4+G4:6 | A3+D4+E4:3 A3+C#4+E4:3 | A3+D4+F#4:6 | B3+D4+G4:3 A3+D4+F#4:3 | B3+E4+G4:3 A3+C#4+E4:3 | A3+D4+F#4:5 r:1", hp: HP.A, bs: BS.A, dr: J("2:6!", "0:6", "0:3 0:3", "0:3 0:2 1:1", "2:6!", "0:6", "1:3 1:3", "2:5! r:1"), bo: J(rest(4), "0:2! 2:1 1:2 2:1 | 0:2 2:1 1:2 2:1 | 0:2 2:1 1:2 2:1 | 0:3! r:3"), be: J("D5+A5:6!", R, R, R, "D5+F#5:6", R, R, R), far: J(rest(3), "A4:2 B4:1 E5:3", rest(4)) })] } },
    { at: 20, bar: 1.0, prog: { key: 2, mix: { bs: 1, hp: -3, wh: -4, sw: 1, vn1: -1, dr: -1, bo: -5, du: -5 }, form: [sec(4, 0.6, { bs: "r:1 A2:2 E3:1 r:2 | A2:2 E3:1 r:3 | A2:1 Bb2:1 B2:1 C3:1 r:2 | r:6", hp: "r:3 G3+C#4:1. r:2 | r:3 G3+C#4:1. r:2 | r:6 | r:6", bo: "r:1 4:1. r:4 | 4:1. r:5 | 4:1 4:1 4:1 4:1! r:2 | r:6", wh: "r:6 | r:4 E5:2~ | r:6 | r:2 G5:1 A5:1 B5:1 C#6:1", vn1: "r:6 | r:6 | r:6 | E4:1 F#4:1 G4:1 A4:1 B4:1! C#5:1!", dr: "r:6 | r:6 | r:6 | r:3 1:1! 2:1! 2:1!", sw: J(R, R, "r:0.6 0:5.4", R) }, { flat: true })] } },
    { at: 24, bar: 1.75, prog: { key: 2, mix: { wh: -4, vn1: 0, vn3: -2, vn2: -5, va: -5, vb: -3, vc: -4, ch: -2, hp: -6, bs: -4, dr: 0, be: -5, far: -5 }, form: [sec(4, 1, { vn1: "D5:2! E5:1 A5:3! | D6:2! E6:1 F#6:3! | E6:2 D6:1 B5:3 | A5:2 F#5:1 G5:2 E5:1", wh: "D5:2 E5:1 A5:3 | D6:2 E6:1 F#6:3 | E6:2 D6:1 B5:3 | A5:2 F#5:1 G5:2 E5:1", vn3: "D4:2 E4:1 A4:3 | D5:2 E5:1 F#5:3 | E5:2 D5:1 B4:3 | A4:2 F#4:1 G4:2 E4:1", vn2: "F#4:6 | D4:3 B4:3 | E4:3 D4:3 | D4:3 C#4:3", va: "A3:6 | B3:6 | A3:3 F#3:3 | F#3:3 G3:3", vb: "D2+D3:6 | G2:6 | C#3:3 D3:3 | A2:6", vc: "A3:3 D4:3 | D4:3 G4:3 | A4:3 F#4:3 | D4:3 E4:3", ch: "D4+F#4+A4:6! | D4+G4+B4:6 | E4+A4+C#5:3 D4+F#4+B4:3 | D4+F#4+A4:3 C#4+G4+A4:3", hp: "D3+A3+D4+F#4+A4:6/ | G2+D3+B3+D4:6/ | C#3+A3+E4:3/ D3+F#3+B3:3/ | A2+F#3+D4:3/ A2+G3+C#4:3/", bs: "D2:6 | G2:6 | C#2:3 D2:3 | A1:3 A2:3", dr: "2:3! 0:2 1:1 | 2:3! 0:3 | 1:3! 1:3 | 1:2 1:1 2:2! 2:1!", be: "D5+A5:6! | D5+F#5+D6:6! | r:6 | r:6", far: "r:3 D5:1 E5:1 A5:1 | r:3 A5:3 | r:3 F#5:3 | r:6" })] } },
    { at: 31, bar: 3, prog: { key: 2, mix: { wh: -1, vn1: -4, vn2: -6, va: -6, vb: -4, ch: -5, hp: -3, be: -4, dr: -2, cb: -10 }, form: [sec(1, 0.8, { vn1: "D5:3.5 r:2.5", vn2: "F#4:3.5 r:2.5", va: "A3:3.5 r:2.5", vb: "D2+D3:3.5 r:2.5", ch: "D4+F#4+A4:3.2 r:2.8", hp: "D3+A3+D4+F#4:6/", be: "D5+A5:6!", dr: "2:6!", wh: "r:1.3 D5:0.7 E5:0.5 A5:2.1 r:1.4" })] } },
  ], sfx: [
    { t: 0.3, name: 'birdsong', gain: 0.8, pan: -0.5, variant: 1 }, { t: 1.7, name: 'birdsong', gain: 0.7, pan: 0.6, variant: 2 }, { t: 2.2, name: 'bleat', gain: 0.5, pan: 0.3, variant: 1 },
    { t: 2.88, name: 'eye', gain: 0.9 }, { t: 5.2, name: 'bleatWorried', gain: 0.55, pan: 0.25, variant: 2 }, { t: 6, name: 'tear', gain: 0.6 }, { t: 6.02, name: 'bump', gain: 0.55 }, { t: 6.5, name: 'birds', gain: 0.7, pan: 0.3 }, { t: 7.24, name: 'wing', gain: 0.75 }, { t: 8.74, name: 'wing', gain: 0.9 },
    { t: 12.9, name: 'wing', gain: 0.45 }, { t: 17.0, name: 'wing', gain: 0.45 },
    { t: 19.98, name: 'skid', gain: 0.8, pan: 0.1 }, { t: 20.75, name: 'bleatPanic', gain: 0.9, pan: 0.2, variant: 1 }, { t: 21.55, name: 'cling', gain: 0.9, pan: 0.35 }, { t: 22.35, name: 'bleatWorried', gain: 0.75, pan: 0.4, variant: 4 },
    { t: 23.74, name: 'wing', gain: 1 }, { t: 25.75, name: 'dragonCall', gain: 0.5, rate: 1.1225, pan: -0.2 }, { t: 32.75, name: 'bleatHappy', gain: 0.55, pan: 0.2, variant: 2 },
  ], hits: [[0, 'quiet meadow whistle'], [3, 'low creak, the eye'], [6, 'the ground tears'], [9, 'the theme opens'], [20, 'the dip, a sheep slides'], [23, 'silence lifts, run up'], [24, 'full peak, up a whole tone'], [31, 'end card, last chord and solo whistle']] },
  liveview: { dur: 26, blocks: [
    { at: 0.2, bar: 2.32, prog: { key: 0, rubato: 0.04, mix: { wh: -4, hp: -3, du: -7, hm: -7, bs: -7, bo: -14, be: -13, vb: -13, vn2: -13 }, form: [
      sec(1, 0.4, { hp: "D3:1 A3:1 D4:1 F#4:3", bo: "r:6" }),
      sec(8, 0.48, { du: J(oct(T.A1, -1), rest(4)), wh: J(rest(4), oct(T.A2, 0)), hp: "D3+A3:6/ | G2+D3+B3:3/ F#3+A3:3 | E3+B3:6/ | A2+E3+A3:3/ C#4:3 | B2:1 F#3:1 D4:4 | G2+D3+B3:3/ F#3+A3:3 | E3+B3:3/ A2+G3+C#4:3/ | D3+A3+D4:6/", hm: J("A3+D4:6 | B3+D4:3 A3+D4:3 | B3+D4:6 | A3+C#4:6 | F#3+D4:6 | B3+D4:3 A3+D4:3 | G3+B3:3 G3+C#4:3 | F#3+D4:6"), bs: BS.A, vb: J(rest(4), "B2:6 | G2:3 F#2:3 | E2:3 A2:3 | D3:6"), be: J(rest(4), "F#5:6.", rest(3)), bo: times("3:3. 3:2. 3:1.", 8) }),
      sec(2, 0.36, { hp: "D3:1 A3:1 E4:1 F#4:3 | D3+A3+D4+F#4:6/", hm: "F#3+D4:6 | F#3+D4:6.", be: "r:6 | A5:6.", wh: "r:3 D5:1 E5:1 A5:1 | A5:4 r:2" }),
    ] } },
  ], sfx: [{ t: 3.1, name: 'tick', gain: 0.3, pan: 0.4 }, { t: 6.9, name: 'bleat', gain: 0.22, pan: -0.5, variant: 3 }, { t: 16.4, name: 'rumble', gain: 0.5 }, { t: 12.2, name: 'tap', gain: 0.25, pan: -0.3 }], hearth: true, hits: [[0.2, 'harp opens'], [2.5, 'dulcimer tune'], [11.8, 'whistle takes over'], [21.1, 'goodnight bar'], [23.4, 'last chord']] },
};

// ------------------------------------------------ turn a programme into timed notes
export function compile(prog, { r, bar = 0, round = 0, from = 0 } = {}) {
  const e0 = bar ? bar / 6 : 60 / prog.bpm / 3, ru = prog.rubato || 0, sw = prog.swing ?? 0.045, ev = [], bars = []; let T = 0; const g = () => (r() + r() + r()) / 1.5 - 1;
  prog.form.forEach((sc, si) => {
    if (si < from) return; const n = sc.bars * 6, at = new Float64Array(n + 1); let t = T;
    for (let i = 0; i < n; i++) { at[i] = t; const q = (i % 24) / 24; t += e0 * (1 + (sc.flat ? 0 : ru) * (0.55 - Math.sin(Math.PI * Math.min(1, q * 1.12)) + (q > 0.86 ? 0.9 : 0))); } at[n] = t;
    if (!ru || sc.flat) for (let i = 0; i <= n; i++) at[i] = T + i * e0;
    const time = x => { const i = Math.min(n - 1, Math.floor(x)), f = x - i, k = i % 3; const s = !sc.flat && f === 0 && k === 2 ? sw * e0 * 3 : 0; return at[i] + (at[i + 1] - at[i]) * f + s; };
    for (let b = 0; b < sc.bars; b++) bars.push(at[b * 6], at[b * 6 + 3]);
    for (const [track, str] of Object.entries(sc.parts)) {
      const { ev: notes, len } = parse(str, `${track} in section ${si}`); if (Math.abs(len - n) > 1e-6) throw new Error(`${track} in section ${si} lasts ${len / 6} bars, wanted ${sc.bars}`);
      const drums = track === 'dr' || track === 'bo', tight = drums || track === 'bs' ? 0.004 : track === 'wh' ? 0.009 : 0.007, top = drums ? 0 : Math.max(...notes.map(q => Math.max(...q.n)), 0), low = drums ? 0 : Math.min(...notes.map(q => Math.min(...q.n)), 127);
      notes.forEach((q, i) => { const beat = q.t % 6, ph = (q.t % 24) / 24; let v = 0.72 + (beat === 0 ? 0.1 : beat === 3 ? 0.05 : -0.03) + 0.1 * Math.sin(Math.PI * Math.min(1, ph * 1.25)); if (top > low) v += 0.12 * (Math.max(...q.n) - low) / (top - low); if (q.a.includes('!')) v += 0.16; if (q.a.includes('.')) v -= 0.24; v *= 0.35 + 0.65 * sc.dyn; v *= 1 + 0.06 * g();
        const t0 = time(q.t) + tight * g(), t1 = q.t + q.d >= n ? at[n] : time(q.t + q.d), nx = notes[i + 1], legato = !!nx && Math.abs(nx.t - q.t - q.d) < 1e-6, pv = notes[i - 1], joined = !!pv && Math.abs(pv.t + pv.d - q.t) < 1e-6;
        q.n.forEach((m, k) => ev.push({ t: Math.max(T ? 0 : 0, t0) + (q.a.includes('/') ? k * 0.034 + 0.004 * g() : q.n.length > 1 ? 0.004 * k : 0), d: Math.max(0.05, t1 - t0), m: drums || track === 'sw' ? m : m + (prog.key || 0), v: Math.max(0.08, Math.min(1.1, v)), track, a: q.a, legato, joined, dyn: sc.dyn })); });
    }
    T = at[n];
  });
  ev.sort((a, b) => a.t - b.t); return { ev, len: T, bars };
}

// The run-up: six seconds' worth of nothing special would spoil it, so it is only a breath long. Times are seconds before the burst.
export const RUNUP = [[-1.02, 'vn1', 'E4'], [-0.85, 'vn1', 'F#4'], [-0.68, 'vn1', 'G4'], [-0.51, 'vn1', 'A4'], [-0.34, 'vn1', 'B4'], [-0.17, 'vn1', 'C#5'], [-0.51, 'wh', 'A5'], [-0.34, 'wh', 'B5'], [-0.17, 'wh', 'C#6'], [-0.75, 'dr', 0], [-0.5, 'dr', 1], [-0.25, 'dr', 2], [-2.1, 'sw', 0]].sort((a, b) => a[0] - b[0]);
