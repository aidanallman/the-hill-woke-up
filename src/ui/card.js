// The postcard. One canvas, painted once from the real picture in front of you, used on screen and when it is saved.
import { C, clamp, measure, wrap, write } from './paint.js';
import { digitsWidth, paintDigits } from './glyphs.js';
import { rng } from '../shared/rng.js';
export const CARD = { land: { w: 1800, h: 1170, pic: [44, 44, 1150, 1082] }, port: { w: 1000, h: 1640, pic: [30, 30, 940, 780] } };
const PAPER = '#d5e3e4';
function rough(g, x, y, w, h, amp, r) { g.beginPath(); const n = 26; for (let i = 0; i <= n; i++) g.lineTo(x + w * i / n, y + r.range(-amp, amp)); for (let i = 1; i <= n; i++) g.lineTo(x + w + r.range(-amp, amp), y + h * i / n); for (let i = 1; i <= n; i++) g.lineTo(x + w - w * i / n, y + h + r.range(-amp, amp)); for (let i = 1; i < n; i++) g.lineTo(x + r.range(-amp, amp), y + h - h * i / n); g.closePath(); }
function stamp(g, x, y, s, r) {
  g.save(); g.translate(x, y); g.rotate(0.035); const w = 190 * s, h = 226 * s, n = 9, m = 11, rad = w / n / 2.9;
  g.fillStyle = '#f7faf6'; g.fillRect(0, 0, w, h); g.fillStyle = PAPER; for (let i = 0; i <= n; i++) for (const yy of [0, h]) { g.beginPath(); g.arc(w * i / n, yy, rad, 0, 7); g.fill(); } for (let i = 0; i <= m; i++) for (const xx of [0, w]) { g.beginPath(); g.arc(xx, h * i / m, rad, 0, 7); g.fill(); }
  g.save(); g.beginPath(); g.rect(17 * s, 17 * s, w - 34 * s, h - 34 * s); g.clip(); g.fillStyle = C.moss; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = r.pick(['#4d6b2b', '#76953f', '#58763a']); const a = r.range(12, 26) * s; g.beginPath(); g.ellipse(r.range(0, w), r.range(0, h), a, a * 0.5, r.range(-0.7, 0.7), 0, 7); g.fill(); }
  // the eye, half awake
  const cx = w / 2, cy = h * 0.49, ex = 67 * s, ey = 43 * s; g.beginPath(); g.moveTo(cx - ex, cy + 5 * s); g.quadraticCurveTo(cx, cy - ey * 1.6, cx + ex, cy); g.quadraticCurveTo(cx, cy + ey * 1.4, cx - ex, cy + 5 * s); g.save(); g.fillStyle = '#efb02c'; g.fill(); g.clip(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.strokeStyle = i % 2 ? '#c97a18' : '#f7d566'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(cx + Math.cos(a) * 12 * s, cy + Math.sin(a) * 12 * s); g.lineTo(cx + Math.cos(a) * 60 * s, cy + Math.sin(a) * 60 * s); g.stroke(); } g.fillStyle = '#1a2320'; g.beginPath(); g.ellipse(cx, cy, 9 * s, 38 * s, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 15 * s, cy - 14 * s, 6 * s, 0, 7); g.fill(); g.restore(); g.strokeStyle = '#2b3b1d'; g.lineWidth = 7 * s; g.stroke();
  write(g, 'one hill', cx, h - 32 * s, 34 * s, { align: 'center', color: '#fff7dc', weight: 12 }); g.restore(); g.restore();
}
function postmark(g, x, y, s, date) {
  g.save(); g.translate(x, y); g.rotate(-0.2); g.globalAlpha = 0.72; g.strokeStyle = C.ink; g.lineWidth = 5 * s; for (const r of [92, 64]) { g.beginPath(); g.arc(0, 0, r * s, 0.15, 6.2); g.stroke(); }
  const [a, b] = date; write(g, a, 0, 2 * s, 33 * s, { align: 'center', color: C.ink, weight: 11 }); write(g, b, 0, 36 * s, 31 * s, { align: 'center', color: C.ink, weight: 11 });
  g.lineWidth = 4.5 * s; for (let i = 0; i < 4; i++) { g.beginPath(); for (let j = 0; j <= 20; j++) { const px = -(100 + j * 9.5) * s, py = (-42 + i * 27 + Math.sin(j * 0.9) * 6) * s; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } g.restore();
}
// whoever painted the card also drew a sheep, because of course they did
function doodle(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 5; for (const [a, b] of [[-26, 38], [-12, 41], [14, 41], [28, 37]]) { g.beginPath(); g.moveTo(a, 24); g.lineTo(a + 1, b + 12); g.stroke(); }
  g.beginPath(); const n = 11; for (let i = 0; i <= n; i++) { const a = i / n * 6.283 + 0.3, px = Math.cos(a) * 46, py = Math.sin(a) * 29, b = (i - 0.5) / n * 6.283 + 0.3; i ? g.quadraticCurveTo(Math.cos(b) * 64, Math.sin(b) * 43, px, py) : g.moveTo(px, py); } g.closePath(); g.fillStyle = '#f7faf6'; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(-52, -14, 17, 22, 0.25, 0, 7); g.fillStyle = C.ink; g.fill(); g.lineWidth = 9; g.beginPath(); g.moveTo(-40, -30); g.lineTo(-24, -26); g.moveTo(-64, -30); g.lineTo(-79, -25); g.stroke(); g.fillStyle = '#fff'; for (const q of [-59, -46]) { g.beginPath(); g.arc(q, -18, 5, 0, 7); g.fill(); } g.fillStyle = C.ink; for (const q of [-60, -47]) { g.beginPath(); g.arc(q, -17, 2.3, 0, 7); g.fill(); }
  g.strokeStyle = C.moss; g.lineWidth = 4; for (let i = 0; i < 15; i++) { const q = -92 + i * 13.5; g.beginPath(); g.moveTo(q, 57); g.lineTo(q + (i % 3 - 1) * 5, 43 + (i % 2) * 5); g.stroke(); } g.restore();
}
const list = (names, n) => names.length <= n ? names.join(', ') : names.slice(0, n).join(', ') + ' and ' + (names.length - n) + ' more';
// what they did, and what they have to beat
function tally(res) {
  const b = res.best || {}, L = [], best = (now, was) => now > (was || 0) ? (was ? 'your best yet' : '') : 'best is ' + was;
  if (res.lost.length === 0) L.push(['Everybody!', '']); else if (b.best) L.push([res.aboard > b.best ? 'Fullest hill so far' : 'Fullest hill was ' + b.best, '']);
  if (res.row > 1) L.push([res.row + ' caught in a row', best(res.row, b.row)]); if (res.near) L.push([res.near + (res.near === 1 ? ' near miss' : ' near misses'), best(res.near, b.near)]); return L;
}
export function paintCard(photo, res, portrait) {
  const deeds = tally(res), L = portrait ? CARD.port : CARD.land, cv = document.createElement('canvas'); cv.width = L.w; cv.height = L.h; const g = cv.getContext('2d'), r = rng(77);
  rough(g, 5, 5, L.w - 10, L.h - 10, 2.4, r); g.fillStyle = PAPER; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(70,104,116,.10)'; g.fillRect(r.range(0, L.w), r.range(0, L.h), r.range(1, 14), r.range(1, 2.4)); } g.restore();
  const [px, py, pw, ph] = L.pic; g.save(); rough(g, px, py, pw, ph, 5, r); g.clip(); const k = Math.max(pw / photo.width, ph / photo.height), sw = pw / k, sh = ph / k; g.drawImage(photo, (photo.width - sw) / 2, clamp((photo.height - sh) * 0.5, 0, photo.height), sw, sh, px, py, pw, ph); g.restore();
  g.strokeStyle = PAPER; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const t = r(), top = r() < 0.5; g.beginPath(); const x = px + t * pw, y = top ? py + 1 : py + ph - 1; g.moveTo(x, y); g.lineTo(x + r.range(20, 80), y + r.range(-2, 2)); g.stroke(); }
  const now = new Date(), months = 'January February March April May June July August September October November December'.split(' '), date = [now.getDate() + ' ' + months[now.getMonth()].slice(0, 3), String(now.getFullYear())];
  const num = String(res.aboard), col = res.aboard >= res.start ? C.indigo : res.aboard < 14 ? C.madder : C.indigo;
  const section = (title, names, x, y, w, s, color, n) => { write(g, title, x, y, s, { color, weight: 13.5 }); const lines = wrap(list(names, n), s * 0.94, w).slice(0, 2); lines.forEach((l, i) => write(g, l, x, y + s * 1.08 * (i + 1), s * 0.94, { color: C.ink, weight: 10.5 })); return y + s * 1.08 * (lines.length + 1) + s * 0.55; };
  if (!portrait) {
    const x = px + pw + 52, w = L.w - x - 50; stamp(g, L.w - 254, 52, 1.02, r); postmark(g, L.w - 296, 236, 1.02, date);
    paintDigits(g, num, x, 74, 168, col, 17); write(g, 'aboard', x + 4, 312, 64, { color: C.ink, weight: 12 });
    let y = 424; const vs = 50, v = wrap(res.verdict, vs, w); v.forEach((l, i) => write(g, l, x, y + i * vs * 1.1, vs, { color: C.madder, weight: 12 })); y += v.length * vs * 1.1 + 34;
    g.strokeStyle = 'rgba(34,70,111,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 36); g.quadraticCurveTo(x + w / 2, y - 41, x + w, y - 35); g.stroke(); y += 14;
    for (const [a, b] of deeds) { write(g, a, x, y, 40, { color: C.indigo, weight: 13.5 }); if (b) write(g, b, x + measure(a, 40) + 18, y, 36, { color: C.madder, weight: 11 }); y += 50; } y += 14;
    if (res.lost.length) y = section(res.lost.length + ' still up there', res.lost, x, y, w, 40, C.indigo, 6);
    if (res.found.length) y = section(res.found.length + ' picked up on the way', res.found, x, y, w, 40, C.indigo, 7);
    if (y < L.h - 290) doodle(g, x + w * 0.62, L.h - 190, 1.5);
    write(g, res.tip, x, L.h - 62, Math.min(40, 40 * w / measure(res.tip, 40)), { color: C.madder, weight: 12 });
  } else {
    const x = 50, top = py + ph, w = L.w - 100; stamp(g, L.w - 218, top - 60, 0.92, r); postmark(g, L.w - 262, top + 116, 0.9, date);
    paintDigits(g, num, x, top + 40, 128, col, 17); write(g, 'aboard', x + digitsWidth(num, 128) + 26, top + 164, 60, { color: C.ink, weight: 12 });
    let y = top + 258; const vs = 56, v = wrap(res.verdict, vs, w); v.forEach((l, i) => write(g, l, x, y + i * vs * 1.08, vs, { color: C.madder, weight: 12 })); y += v.length * vs * 1.08 + 32;
    for (const [a, b] of deeds) { write(g, a, x, y, 41, { color: C.indigo, weight: 13.5 }); if (b) write(g, b, x + measure(a, 41) + 18, y, 37, { color: C.madder, weight: 11 }); y += 48; } y += 10;
    if (res.lost.length) y = section(res.lost.length + ' still up there', res.lost, x, y, w, 41, C.indigo, 4);
    if (res.found.length) y = section(res.found.length + ' picked up on the way', res.found, x, y, w, 41, C.indigo, 4);
    write(g, res.tip, x, L.h - 44, Math.min(46, 46 * w / measure(res.tip, 46)), { color: C.madder, weight: 12.5 }); if (y < L.h - 230) doodle(g, L.w * 0.8, L.h - 150, 0.95);
  }
  return cv;
}
