// Paints the veined skin of the wing. Runs only when baking (tools/sculpt/bake-wing.mjs), the game loads the finished picture.
import { rng } from '../../src/shared/rng.js';
// Drawn over the wing laid flat. r: veins and thick skin, g: how much sun gets through, b: moss and wear, a: soft blotches
export function paintWing(wings) {
  const W = 1024, Hh = W / 2, r = rng(23), U = p => [(p[0] - 10) / 94 * W, (p[2] + 32) / 74 * Hh], cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; return g; };
  const vein = cv(), thin = cv(), moss = cv(), S = W / 1024; vein.fillStyle = '#000'; vein.fillRect(0, 0, W, Hh); thin.fillStyle = '#fff'; thin.fillRect(0, 0, W, Hh); moss.fillStyle = '#000'; moss.fillRect(0, 0, W, Hh);
  const line = (g, pts, w, col, blur = 0) => { g.filter = blur ? `blur(${blur * S}px)` : 'none'; g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.filter = 'none'; };
  const fin = wings.fin.map(f => f.map(p => U(p.slice()))), arm = wings.arm.map(p => U(p.slice()));
  for (const f of fin) { line(thin, f, 46, 'rgba(0,0,0,.55)', 14); line(thin, f, 20, 'rgba(0,0,0,.7)', 5); } line(thin, arm, 90, 'rgba(0,0,0,.8)', 22); line(moss, arm, 80, 'rgba(255,255,255,.9)', 26); for (const f of fin) line(moss, f.slice(0, 7), 26, 'rgba(255,255,255,.55)', 12);
  // veins grow from the bones and wander to the trailing edge, forking as they go
  const grow = (x, y, a, w, life, depth) => { const pts = [[x, y]]; let bend = r.range(-0.02, 0.02); for (let i = 0; i < life; i++) { a += bend + r.range(-0.09, 0.09); if (r() < 0.05) bend = r.range(-0.03, 0.03); x += Math.cos(a) * 7 * S; y += Math.sin(a) * 7 * S; pts.push([x, y]); if (depth < 3 && r() < 0.085 && i > 3) grow(x, y, a + (r() < 0.5 ? -1 : 1) * r.range(0.35, 0.75), w * 0.62, life - i - 3, depth + 1); } line(vein, pts, w * 2.6, 'rgba(255,255,255,.12)', 3); for (let i = 1; i < pts.length; i++) line(vein, [pts[i - 1], pts[i]], w * (1 - i / pts.length * 0.75), 'rgba(255,255,255,.62)'); };
  for (let i = 2; i < arm.length; i += 2) grow(...arm[i], Math.PI / 2 + r.range(-0.35, 0.25), 3.4, 34, 0);
  for (let j = 0; j < 4; j++) for (let i = 2; i < fin[j].length - 1; i += 2) { const a = Math.atan2(fin[j][i + 1][1] - fin[j][i][1], fin[j][i + 1][0] - fin[j][i][0]); for (const s of [-1, 1]) if (!(j === 0 && s < 0)) grow(...fin[j][i], a + s * r.range(0.4, 0.75), 2.3, 17, 1); }
  // sun-bleached and mended places, and moss creeping in from the shoulder
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * Hh, R = r.range(12, 46) * S; thin.filter = `blur(${8 * S}px)`; thin.fillStyle = r() < 0.55 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.3)'; thin.beginPath(); thin.ellipse(x, y, R * 1.6, R, r() * 3, 0, 7); thin.fill(); thin.filter = 'none'; }
  for (let i = 0; i < 420; i++) { const t = r() ** 2.4, x = t * W * 0.75, y = Hh * r.range(0.1, 0.95), R = r.range(2, 11) * S * (1.2 - t); moss.filter = `blur(${2 * S}px)`; moss.fillStyle = `rgba(255,255,255,${(0.75 - t * 0.8).toFixed(2)})`; moss.beginPath(); moss.ellipse(x, y, R * 1.7, R, r() * 3, 0, 7); moss.fill(); } moss.filter = 'none';
  const v = vein.getImageData(0, 0, W, Hh).data, t = thin.getImageData(0, 0, W, Hh).data, m = moss.getImageData(0, 0, W, Hh).data, out = cv(), im = out.createImageData(W, Hh), o = im.data, q = x => Math.min(255, Math.round(x / 8) * 8);   // 32 steps pack small and the shader never shows them
  for (let i = 0; i < W * Hh * 4; i += 4) { o[i] = q(v[i]); o[i + 1] = q(t[i]); o[i + 2] = q(m[i]); o[i + 3] = 255; }
  out.putImageData(im, 0, 0); return out.canvas;
}
