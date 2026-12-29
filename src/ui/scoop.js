// How a rescue works, without a word: a sheep comes down on an umbrella, the hill slides across underneath, and up go the hats.
import { C, drawCloth, drawPeg, fitCanvas, smooth } from './paint.js';
import { drawFace } from './faces.js';
const INK = '#16282f';
export const SCOOP = 4.6; // seconds on screen
export function drawScoop(g, x, y, s, t, a, side) {
  const W = 250, H = 178, u = (t % 2.6) / 2.6, k = smooth(0.12, 0.6, u), got = smooth(0.62, 0.7, u), hx = -62 + 100 * k, sx = 38, sy = -34 + 30 * smooth(0, 0.62, u) - Math.sin(got * Math.PI) * 12;
  g.save(); g.translate(x, y); g.scale(s * (0.92 + 0.08 * a), s * (0.92 + 0.08 * a)); g.globalAlpha = a; g.save(); g.translate(-W / 2, -H / 2); drawCloth(g, W, H, { color: C.linen, dark: '#dbe6e6', sw: Math.sin(t * 1.6) * 0.02, ph: t * 2, seed: 9, folds: 2 }); drawPeg(g, 12, 1, -0.05, 1.1); drawPeg(g, W - 12, 1, 0.06, 1.1); g.restore();
  g.scale(side, 1); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 4;
  g.save(); g.translate(hx, 44); // the hill, wings and all
  g.fillStyle = '#d97a2b'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 24, 2); g.quadraticCurveTo(d * 46, -20 - Math.sin(t * 7) * 6, d * 62, -6 - Math.sin(t * 7) * 9); g.quadraticCurveTo(d * 44, 0, d * 24, 14); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = '#6f9440'; g.beginPath(); g.moveTo(-34, 14); g.quadraticCurveTo(-30, -17, 0, -17); g.quadraticCurveTo(30, -17, 34, 14); g.quadraticCurveTo(0, 26, -34, 14); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff7ea'; g.fillRect(-20, -26, 13, 12); g.strokeRect(-20, -26, 13, 12); g.fillStyle = C.madder; g.beginPath(); g.moveTo(-24, -25); g.lineTo(-13.5, -36); g.lineTo(-3, -25); g.closePath(); g.fill(); g.stroke(); g.restore();
  // which way to go
  g.globalAlpha = a * (1 - got) * 0.9; g.strokeStyle = C.indigo; g.lineWidth = 7; g.beginPath(); g.moveTo(-58, 76); g.lineTo(30, 76); g.moveTo(16, 65); g.lineTo(31, 76); g.lineTo(16, 87); g.stroke();
  g.globalAlpha = a * (1 - got); g.fillStyle = INK; for (let i = 0; i < 4; i++) { const yy = sy + 24 + i * 11; if (yy < 30) { g.beginPath(); g.arc(sx, yy, 2.4, 0, 7); g.fill(); } }
  g.globalAlpha = a; if (got > 0.02) { g.strokeStyle = C.weld; g.lineWidth = 5; const q = smooth(0.62, 0.95, u); g.globalAlpha = a * (1 - q * 0.6); g.beginPath(); for (let i = 0; i < 9; i++) { const n = -Math.PI + i / 8 * Math.PI; g.moveTo(sx + Math.cos(n) * (28 + q * 8), sy + 4 + Math.sin(n) * (28 + q * 8)); g.lineTo(sx + Math.cos(n) * (38 + q * 14), sy + 4 + Math.sin(n) * (38 + q * 14)); } g.stroke(); g.globalAlpha = a; }
  else { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(sx - 24, sy - 21); g.lineTo(sx - 8, sy - 4); g.moveTo(sx + 24, sy - 21); g.lineTo(sx + 8, sy - 4); g.stroke(); g.fillStyle = C.madder; g.lineWidth = 3.6; g.beginPath(); g.moveTo(sx - 26, sy - 20); g.quadraticCurveTo(sx - 20, sy - 44, sx, sy - 44); g.quadraticCurveTo(sx + 20, sy - 44, sx + 26, sy - 20); g.quadraticCurveTo(sx + 13, sy - 27, sx, sy - 20); g.quadraticCurveTo(sx - 13, sy - 27, sx - 26, sy - 20); g.fill(); g.stroke(); }
  drawFace(g, { kind: 'sheep', name: 'Kevin', look: '' }, sx, sy + 6, 15); g.restore(); g.globalAlpha = 1;
}
