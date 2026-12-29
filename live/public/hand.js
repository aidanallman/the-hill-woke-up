// Hilltop Hand: lettering drawn for this window, stroke by stroke, so it can also be written live.
// Every glyph sits on a grid: baseline y=0, x-height 46, cap height 70, descender -20 (y up).
const G = {
  a: [38, 'M32 36C26 48 6 48 5 24C4 2 24 -4 32 14M33 45L32 12C32 3 35 0 39 2'],
  b: [36, 'M5 72L6 2M6 28C12 48 34 48 34 23C34 -3 12 -5 6 12'],
  c: [31, 'M30 37C22 50 4 46 4 22C4 -2 22 -5 31 8'],
  d: [38, 'M32 32C24 50 5 47 5 22C5 -4 26 -4 32 14M34 72L32 12C32 3 35 0 39 2'],
  e: [34, 'M6 25C16 24 30 27 30 34C29 49 5 48 5 22C5 -4 25 -3 33 9'],
  f: [25, 'M27 67C18 76 11 70 11 56L11 1M2 43L24 45'],
  g: [37, 'M32 36C26 49 5 48 5 24C5 1 25 -1 32 16M33 45L32 -6C31 -24 11 -25 5 -14'],
  h: [36, 'M5 72L6 1M6 26C12 47 31 51 31 28L31 2'],
  i: [13, 'M6 45L7 2M7 62L7.5 63'],
  j: [16, 'M10 45L10 -8C9 -20 0 -21 -3 -15M10 62L10.5 63'],
  k: [33, 'M5 72L6 1M29 45L7 20M14 26L32 1'],
  l: [15, 'M6 72L6 12C6 3 10 0 15 3'],
  m: [54, 'M5 45L6 1M6 28C10 48 28 50 28 28L28 2M28 28C32 48 49 50 49 28L49 2'],
  n: [36, 'M5 45L6 1M6 27C12 48 31 50 31 28L31 2'],
  o: [36, 'M20 46C-1 47 0 -1 18 -1C38 -1 38 45 18 46'],
  p: [36, 'M5 45L6 -22M6 28C12 48 34 48 34 23C34 -3 12 -5 6 12'],
  q: [38, 'M32 34C26 49 5 48 5 23C5 -2 25 -3 32 14M33 45L33 -22L39 -17'],
  r: [26, 'M5 45L6 1M6 26C9 42 17 49 26 43'],
  s: [29, 'M26 39C18 50 4 46 6 35C8 23 27 26 26 12C25 -3 7 -3 3 8'],
  t: [25, 'M11 62L11 13C11 1 19 -1 25 6M2 44L23 45'],
  u: [36, 'M5 45L5 18C5 -4 26 -4 31 16M31 45L31 11C31 3 34 1 38 3'],
  v: [32, 'M3 45L16 1L30 46'],
  w: [47, 'M3 45L13 1L24 35L34 1L45 46'],
  x: [32, 'M4 45L29 1M29 45L3 1'],
  y: [33, 'M4 45L18 6M31 46L15 -4C11 -18 6 -22 0 -18'],
  z: [31, 'M4 44L28 45L4 2L30 2'],
  A: [48, 'M3 0L24 71L45 0M11 24L38 25'],
  B: [42, 'M6 70L7 1M5 69C40 78 38 40 9 39C48 41 46 -6 6 1'],
  C: [44, 'M41 58C30 80 4 70 4 34C4 -6 32 -8 43 12'],
  D: [46, 'M6 70L7 1M4 69C54 78 56 -8 5 1'],
  E: [38, 'M35 70L7 69L7 1L37 2M7 38L30 39'],
  F: [35, 'M35 70L7 69L7 0M7 37L29 38'],
  G: [47, 'M41 59C30 80 4 70 4 34C4 -7 40 -8 42 30L25 30'],
  H: [46, 'M6 70L7 0M40 71L40 0M7 36L40 37'],
  I: [15, 'M7 70L8 0'],
  J: [30, 'M24 70L24 18C23 -5 5 -5 2 14'],
  K: [42, 'M6 70L7 0M38 70L8 31M17 39L40 0'],
  L: [36, 'M7 70L7 1L35 2'],
  M: [57, 'M5 0L8 70L29 22L49 71L52 0'],
  N: [47, 'M6 0L7 70L40 2L41 71'],
  O: [50, 'M27 71C-4 72 -2 -1 24 -1C54 -1 52 70 24 71'],
  P: [40, 'M7 0L7 69C48 78 46 28 8 34'],
  Q: [50, 'M27 71C-4 72 -2 -1 24 -1C54 -1 52 70 24 71M30 18L48 -6'],
  R: [43, 'M7 0L7 69C46 78 44 34 8 36M20 36L41 0'],
  S: [39, 'M35 60C27 78 4 72 6 53C8 36 37 40 36 18C35 -6 7 -4 3 13'],
  T: [42, 'M2 69L40 70M21 69L21 0'],
  U: [45, 'M6 70L6 24C7 -8 38 -8 39 24L39 71'],
  V: [44, 'M3 70L22 0L42 71'],
  W: [62, 'M3 70L16 0L31 54L46 0L59 71'],
  X: [42, 'M4 70L38 0M38 71L3 0'],
  Y: [41, 'M3 70L20 36L38 71M20 36L20 0'],
  Z: [41, 'M4 69L37 70L4 1L38 2'],
  0: [40, 'M22 70C-2 71 0 -1 20 -1C42 -1 42 70 19 70'],
  1: [24, 'M4 56L15 70L15 0'],
  2: [38, 'M5 54C8 77 36 74 33 50C31 34 12 18 4 2L36 2'],
  3: [37, 'M5 63C16 78 34 68 30 52C28 42 20 39 14 39C36 41 38 18 30 6C22 -5 7 -2 3 10'],
  4: [40, 'M27 0L28 70L3 22L38 23'],
  5: [37, 'M33 69L9 69L7 41C20 50 35 40 33 21C31 -4 9 -5 3 9'],
  6: [38, 'M30 66C14 68 4 42 5 22C6 -7 35 -5 34 20C33 42 10 42 6 22'],
  7: [36, 'M3 69L34 69L14 0'],
  8: [38, 'M20 37C2 44 4 70 20 70C36 70 36 46 20 37C0 30 0 -1 19 -1C39 -1 39 28 20 37'],
  9: [38, 'M33 50C30 28 5 28 5 50C5 76 34 76 33 48C32 24 26 8 18 -1'],
  '.': [12, 'M6 2L6.6 2.6'], ',': [13, 'M7 4L3 -9'], '!': [14, 'M8 70L7 22M7 2L7.6 2.6'], '?': [32, 'M4 56C8 76 32 72 28 52C26 40 15 38 15 21M15 2L15.6 2.6'],
  ':': [13, 'M6 34L6.6 34.6M6 5L6.6 5.6'], ';': [13, 'M7 34L7.6 34.6M7 5L3 -8'], "'": [10, 'M6 72L4 58'], '"': [20, 'M6 72L5 58M15 72L14 58'], '-': [26, 'M4 25L22 26'], '_': [36, 'M2 -5L34 -5'],
  '(': [20, 'M17 76C2 58 2 14 16 -8'], ')': [20, 'M4 76C19 58 19 14 4 -8'], '/': [28, 'M3 -6L26 74'], '+': [34, 'M17 42L17 8M3 25L31 25'], '=': [34, 'M4 33L30 34M4 17L30 18'], '%': [48, 'M42 70L6 0M14 70C2 70 2 48 13 48C24 48 24 70 13 70M36 22C25 22 25 0 36 0C47 0 47 22 35 22'],
  '&': [46, 'M42 4C30 14 12 44 12 56C13 74 31 72 28 55C25 40 4 36 5 16C7 -6 34 -4 40 26'], '#': [42, 'M16 66L10 4M32 66L26 4M4 46L40 47M3 24L38 25'], '…': [36, 'M6 2L6.6 2.6M18 2L18.6 2.6M30 2L30.6 2.6'], '*': [28, 'M14 66L14 40M3 60L25 46M25 60L3 46'],
};
const S = {}; for (const k in G) S[k] = { w: G[k][0], strokes: parse(G[k][1]) };
S[' '] = { w: 19, strokes: [] };
function parse(d) { // to polylines, y down
  const out = []; let cur, x, y; for (const m of d.matchAll(/([MLC])([^MLC]*)/g)) { const n = m[2].trim().split(/[\s,]+|(?<=\d)(?=-)/).map(Number);
    if (m[1] === 'M') { cur = [[n[0], -n[1]]]; out.push(cur); } else if (m[1] === 'L') for (let i = 0; i < n.length; i += 2) cur.push([n[i], -n[i + 1]]);
    else for (let i = 0; i < n.length; i += 6) { [x, y] = cur[cur.length - 1]; for (let j = 1; j <= 9; j++) { const t = j / 9, u = 1 - t; cur.push([u * u * u * x + 3 * u * u * t * n[i] + 3 * u * t * t * n[i + 2] + t * t * t * n[i + 4], u * u * u * y - 3 * u * u * t * n[i + 1] - 3 * u * t * t * n[i + 3] - t * t * t * n[i + 5]]); } } }
  return out;
}
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5; };
const LS = 7; // letter gap
export function measure(txt, size) { let w = 0; for (const c of txt) w += (S[c] || S['?']).w + LS; return (w - LS) * size / 100; }
export function wrap(txt, size, max) {
  const words = txt.split(' '), lines = []; let l = ''; for (const w of words) { const n = l ? l + ' ' + w : w; if (l && measure(n, size) > max) { lines.push(l); l = w; } else l = n; } if (l) lines.push(l);
  if (lines.length > 1) { const last = lines[lines.length - 1], prev = lines[lines.length - 2].split(' '); if (!last.includes(' ') && prev.length > 2) { const mv = prev.pop(); lines[lines.length - 2] = prev.join(' '); lines[lines.length - 1] = mv + ' ' + last; } }
  return lines;
}
// Draw one line. upto = how many letters are already written (fractions draw part of a letter).
export function write(ctx, txt, x, y, size, { color = '#2b2418', weight = 11, align = 'left', upto = 1e9, wobble = 1, halo, haloW = 26 } = {}) {
  const k = size / 100; if (align !== 'left') x -= measure(txt, size) * (align === 'center' ? 0.5 : 1);
  ctx.lineCap = ctx.lineJoin = 'round';
  const path = (w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * k; ctx.beginPath(); let cx = x, i = 0;
    for (const c of txt) { if (i >= upto) break; const g = S[c] || S['?'], dy = hash(i, c.charCodeAt(0)) * 3.4 * wobble, rot = hash(c.charCodeAt(0), i * 7) * 0.07 * wobble, part = Math.min(1, upto - i); let total = 0, used = 0; if (part < 1) for (const s of g.strokes) total += s.length;
      for (const s of g.strokes) { for (let j = 0; j < s.length; j++) { if (part < 1 && used++ > total * part) break; const px = s[j][0], py = s[j][1] + dy, X = cx + (px - rot * py) * k, Y = y + (py + rot * (px - 20)) * k; j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } }
      cx += (g.w + LS) * k; i++; }
    ctx.stroke(); };
  if (halo) path(weight + haloW, halo); path(weight, color);
}
