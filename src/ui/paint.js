// Small hand tools shared by everything drawn in 2D: paint colours, cloth, rope, pegs.
import { rng } from '../shared/rng.js';
export { write, measure, wrap } from './hand.js';
export const C = { ink: '#16282f', linen: '#eef3f1', linenShade: '#bccdd4', madder: '#b23a2a', madderDark: '#842619', indigo: '#22466f', indigoDark: '#152d4b', weld: '#e0a526', weldDark: '#b3791a', moss: '#5f7f36', rope: '#5a4630', peg: '#c08a4e', pegDark: '#7d5429', tea: '#a4551c', teaLight: '#d08a3a' };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const shade = { linen: C.linenShade, madder: C.madderDark, indigo: C.indigoDark, weld: C.weldDark };
export function fitCanvas(cv, w, h, max = 2) { const d = Math.min(devicePixelRatio || 1, max), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g; }
// The outline of a hung cloth in its own space: 0,0 is the top left peg, w wide, h tall. `sw` swings the hem, `ph` ripples it.
export function clothPath(g, w, h, sw = 0, ph = 0, seed = 1) {
  const r = rng(seed * 97 + 3), j = () => r.range(-1, 1) * Math.min(3, h * 0.04), sag = Math.min(7, w * 0.035), rip = Math.min(3.5, h * 0.05);
  const bx = sw * h, a = j(), b = j(), c = j();
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w * 0.5, sag * 2, w, a * 0.4);
  g.bezierCurveTo(w + b + bx * 0.15, h * 0.35, w - 2 + bx * 0.55 + Math.sin(ph) * rip * 0.6, h * 0.7, w + c + bx, h + a + Math.sin(ph) * rip);
  g.bezierCurveTo(w * 0.72 + bx, h + rip * Math.sin(ph + 1.4) + 1, w * 0.36 + bx, h + rip * Math.sin(ph + 3) - 1, bx + b, h + c + Math.sin(ph + 4.2) * rip);
  g.bezierCurveTo(2 + bx * 0.55, h * 0.66, -1 + bx * 0.15, h * 0.3, 0, 0); g.closePath();
}
export function drawCloth(g, w, h, { color = C.linen, dark = C.linenShade, sw = 0, ph = 0, seed = 1, folds = 3 } = {}) {
  g.save(); clothPath(g, w, h, sw, ph, seed); g.fillStyle = color; g.fill(); g.clip();
  // folds fall from the pegs and drift with the swing
  g.globalAlpha = 0.5; g.fillStyle = dark; const r = rng(seed * 31 + 7);
  for (let i = 0; i < folds; i++) { const x = w * (0.02 + (i + r() * 0.5) / folds), k = r.range(3, 9) + w * 0.012, bx = sw * h; g.beginPath(); g.moveTo(x, -4); g.quadraticCurveTo(x + bx * 0.4 + 3, h * 0.55, x + bx + Math.sin(ph + i * 2) * 5, h + 8); g.lineTo(x + bx + k, h + 8); g.quadraticCurveTo(x + bx * 0.4 + k * 0.7, h * 0.5, x + 1, -4); g.fill(); }
  g.globalAlpha = 0.6; g.lineWidth = 5; g.strokeStyle = dark; g.beginPath(); g.moveTo(sw * h - 6, h + 1); g.lineTo(w + sw * h + 6, h + 1); g.stroke();
  g.restore();
}
export function drawPeg(g, x, y, a = 0, s = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = C.pegDark; g.beginPath(); g.moveTo(-3.4, -8); g.lineTo(3.6, -8.6); g.lineTo(2.8, 9); g.lineTo(-2.6, 9); g.fill(); g.fillStyle = C.peg; g.beginPath(); g.moveTo(-3.4, -8); g.lineTo(1.4, -8.4); g.lineTo(0.8, 8.4); g.lineTo(-2.6, 9); g.fill(); g.strokeStyle = C.pegDark; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3, -1); g.lineTo(3, -1.4); g.stroke(); g.restore(); }
export const ropeY = (x, x0, y0, x1, y1, sag) => { const t = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * t + sag * 4 * t * (1 - t); };
export function drawRope(g, x0, y0, x1, y1, sag, w = 2.6) { g.lineCap = 'round'; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + sag * 2; g.strokeStyle = C.rope; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,226,170,.55)'; g.lineWidth = w * 0.4; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x0, y0 - w * 0.2); g.quadraticCurveTo(cx, cy - w * 0.2, x1, y1 - w * 0.2); g.stroke(); g.setLineDash([]); }
