// Every big letter in the game is drawn here by hand, on a grid 100 tall. No font involved.
export const LETTERS = {
  T: { w: 74, d: 'M0 6Q18-3 38 0Q58-4 74 4L71 29Q61 25 51 28L55 100Q38 106 22 100L25 28Q13 25 2 31Z' },
  H: { w: 82, d: 'M7 100L2 5Q15-3 28 3L31 38Q41 42 53 37L54 2Q67-4 80 5L78 99Q65 105 53 100L51 62Q41 58 31 63L33 101Q19 106 7 100Z' },
  E: { w: 66, d: 'M4 4Q34-4 63 3L61 26Q45 22 31 26L31 39Q43 36 56 40L54 60Q42 57 32 61L33 76Q48 73 66 75L64 99Q34 106 6 100Z' },
  I: { w: 37, d: 'M3 4Q18-4 33 3L36 100Q18 106 1 100Z' },
  L: { w: 65, d: 'M3 4Q17-4 31 4L33 74Q48 70 65 74L63 99Q33 106 3 100Z' },
  W: { w: 112, d: 'M0 4Q13-4 28 3L36 56Q40 40 44 25Q56 18 67 25L77 57L83 3Q98-4 112 5L95 99Q80 105 68 99L56 67L43 100Q30 106 16 99Z' },
  O: { w: 94, d: 'M47-3Q94-1 94 51Q93 104 46 104Q0 103 0 50Q1-1 47-3ZM47 27Q28 29 29 51Q30 77 47 77Q66 76 66 50Q65 27 47 27Z' },
  K: { w: 88, d: 'M4 4Q17-4 30 3L31 37L52 2Q68-4 85 5L57 47L88 98Q71 105 54 100L32 63L33 100Q18 106 3 100Z' },
  U: { w: 85, d: 'M2 4Q16-4 30 3L30 62Q31 77 43 77Q55 77 55 62L55 3Q69-4 84 5L83 64Q80 104 42 104Q3 103 3 64Z' },
  P: { w: 80, d: 'M3 4Q24-4 44-2Q81 1 80 36Q77 71 44 71L32 71L34 100Q18 106 2 100ZM31 23Q51 20 52 35Q51 50 31 49Z' },
};
// Digits are brush strokes, painted on the count sheet and the postcard.
export const DIGITS = {
  0: { w: 66, d: 'M36 6Q8 8 9 52Q11 95 34 95Q58 94 57 48Q55 5 34 6' },
  1: { w: 44, d: 'M8 24Q22 16 28 5Q30 50 28 96' },
  2: { w: 66, d: 'M9 26Q14 5 36 6Q60 9 56 33Q50 58 9 93Q32 88 60 93' },
  3: { w: 64, d: 'M10 14Q32 0 48 13Q58 34 27 47Q60 48 55 74Q44 102 8 87' },
  4: { w: 68, d: 'M43 5Q26 40 7 66Q34 64 62 66M46 40Q47 70 45 97' },
  5: { w: 64, d: 'M56 7Q36 9 18 8Q16 26 13 45Q38 33 53 53Q60 80 38 92Q22 97 8 87' },
  6: { w: 64, d: 'M50 6Q14 18 10 66Q13 96 34 95Q58 92 55 68Q49 46 28 51Q14 56 11 70' },
  7: { w: 62, d: 'M7 9Q32 6 57 8Q34 46 26 96' },
  8: { w: 66, d: 'M35 47Q10 39 14 22Q20 5 36 6Q56 8 53 25Q50 38 33 48Q8 60 10 77Q16 95 35 95Q60 92 57 73Q53 56 35 47' },
  9: { w: 64, d: 'M54 34Q46 52 30 50Q9 46 10 28Q14 6 33 6Q54 8 54 34Q52 78 26 96' },
};
const cache = new Map();
export const path = d => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
export function digitsWidth(str, h, gap = 10) { let w = 0; for (const c of String(str)) w += (DIGITS[c].w + gap); return (w - gap) * h / 100; }
// Paint a number with its top left at x, y. Two passes of the brush so the paint looks thick and a little dry.
export function paintDigits(g, str, x, y, h, color, weight = 17) {
  const s = h / 100; g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color;
  for (const c of String(str)) { const D = DIGITS[c], p = path(D.d); g.lineWidth = weight; g.stroke(p); g.globalAlpha *= 0.55; g.lineWidth = weight * 0.55; g.translate(1.6, 1.2); g.stroke(p); g.translate(-1.6, -1.2); g.globalAlpha /= 0.55; g.translate(D.w + 10, 0); }
  g.restore();
}
