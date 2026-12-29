// Small painting helpers shared by everything in the window.
export const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, mix = lerp;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;
export const back = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
export function rng(seed = 1) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; f.int = (a, b) => Math.floor(f.range(a, b + 1)); return f; }
export const seedOf = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const memo = new Map();
export function rgb(hex) { let v = memo.get(hex); if (!v) { const n = parseInt(hex.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; memo.set(hex, v); } return v; }
const hx = v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
const mm = new Map();
export function shade(hex, k) { // k<0 cooler and darker, k>0 warmer and lighter
  const key = hex + k; let r = mm.get(key); if (r) return r; const c = rgb(hex), to = k < 0 ? [24, 34, 74] : [255, 236, 190], a = Math.abs(k);
  r = '#' + c.map((v, i) => hx(lerp(v, to[i], a))).join(''); mm.set(key, r); return r; }
export function blend(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => hx(lerp(v, y[i], t))).join(''); }
export const rgba = (hex, a) => { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export function lit(ctx, col, x0, y0, x1, y1, a = .2, b = -.3) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, shade(col, a)); g.addColorStop(.45, col); g.addColorStop(1, shade(col, b)); return g; }
export function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, 0, TAU); }
export function dot(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, Math.max(.01, r), 0, TAU); ctx.fill(); }
export function blob(ctx, pts, closed = true) { // smooth curve through points
  ctx.beginPath(); const n = pts.length; if (closed) { const m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2]; const s = m(n - 1); ctx.moveTo(...s); for (let i = 0; i < n; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], ...m(i)); ctx.closePath(); }
  else { ctx.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); ctx.lineTo(...pts[n - 1]); } }
export function line(ctx, pts, w, col) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
export function curve(ctx, pts, w, col) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = ctx.lineJoin = 'round'; blob(ctx, pts, false); ctx.stroke(); }
export function board(ctx, x, y, w, h, col, r = 0, wob = 2) { // a cut plank with uneven corners
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(-w / 2 + wob, -h / 2); ctx.lineTo(w / 2, -h / 2 + wob * .6); ctx.lineTo(w / 2 - wob * .8, h / 2); ctx.lineTo(-w / 2, h / 2 - wob * .7); ctx.closePath(); ctx.fillStyle = lit(ctx, col, 0, -h / 2, 0, h / 2, .22, -.28); ctx.fill(); ctx.restore(); }
// two-bone reach: returns elbow
export function elbow(sx, sy, hx_, hy, l, bend = 1) { const dx = hx_ - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), l * 1.98) || .01, h = Math.sqrt(Math.max(0, l * l - d * d / 4)); const mx = sx + dx / 2, my = sy + dy / 2; return [mx - dy / d * h * bend, my + dx / d * h * bend]; }
