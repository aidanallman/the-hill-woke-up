// The count, painted on a bedsheet hung across the corner of the sky, and little pennants for whoever just fell or came home.
import { C, clamp, drawCloth, drawPeg, drawRope, fitCanvas, measure, ropeY, shade, smooth, wrap, write } from './paint.js';
import { digitsWidth, paintDigits } from './glyphs.js';
import { drawFace, drawRoute } from './faces.js';

export class Line {
  constructor(cv) { this.cv = cv; this.t = 0; this.shown = 40; this.count = 40; this.flip = 0; this.a = 0; this.v = 0; this.notes = []; this.queue = []; this.show = 0; this.want = 0; this.seed = 1; }
  reset(n) { this.shown = this.count = n; this.flip = 0; this.notes.length = this.queue.length = 0; }
  set(n) { if (n === this.count) return; const d = n - this.count; this.count = n; this.v += d < 0 ? -5 : 4; if (this.flip <= 0) this.flip = 1; this.bump = d; }
  // One note at a time, always in the same place, with the face of whoever it is about. Several at once share one.
  note(text, tone, who = null, live = null) { // tone: over | back | plain | loud. live: says it afresh from the number on the sheet, so the two always agree
    if (tone === 'loud') { this.queue.length = 0; for (const n of this.notes) if (!n.off) n.off = 1e-3; this.queue.push({ text, tone, who, n: 1, live }); return; }
    const now = this.notes.find(q => !q.off), same = this.queue.find(q => q.tone === tone && who) || (now && who && now.tone === tone && now.t < 0.9 ? now : null);
    if (same) { same.n++; same.text = same.who.name + ' and ' + (same.n - 1) + ' more ' + (tone === 'over' ? 'are over the side' : 'are aboard'); return; }
    this.queue.push({ text, tone, who, n: 1 }); if (this.queue.length > 2) this.queue.splice(this.queue.findIndex(q => q.tone !== 'loud'), 1);
  }
  update(dt, { roll = 0, rollRate = 0, portrait, w, safeTop = 0, way = null }) {
    this.t += dt; this.show += (this.want - this.show) * (1 - Math.exp(-dt * 5));
    const wind = Math.sin(this.t * 1.7) * 0.5 + Math.sin(this.t * 2.9 + 1) * 0.3;
    const step = (o, k = 26, c = 3.1) => { o.v += (-k * (o.a - (0.1 + wind * 0.05 - roll * 0.32)) - c * o.v - rollRate * 1.6) * dt; o.a = clamp(o.a + o.v * dt, -0.8, 0.8); };
    step(this);
    if (this.flip > 0) { const was = this.flip; this.flip -= dt * 3.2; if (was > 0.5 && this.flip <= 0.5) this.shown = this.count; if (this.flip <= 0 && this.shown !== this.count) this.flip = 1; }
    const cur = this.notes.find(n => !n.off), hold = cur && ({ loud: 4.6, plain: 3.8 }[cur.tone] || 3); if (cur && cur.t > (this.queue.length ? Math.min(hold, 2.2) : hold) && !(cur.tone === 'loud' && cur.t < hold)) cur.off = 1e-3;
    if (this.queue.length && !this.notes.length) this.notes.push({ ...this.queue.shift(), t: 0, a: -0.22, v: 1.2, off: 0, seed: ++this.seed });
    for (const n of this.notes) { if (n.live) { if (this.shown < 10) n.off = n.off || 1e-3; else n.text = n.live(this.shown); } n.t += dt; step(n, 30, 2.8); if (n.off) n.off += dt; } this.notes = this.notes.filter(n => n.off < 0.2); this.way = way;
    this.#draw(portrait, w, safeTop);
  }
  #draw(portrait, sw, top) {
    const W = portrait ? sw : Math.min(700, sw * 0.6), H = (portrait ? 250 : 300) + top, g = fitCanvas(this.cv, W, H);
    g.clearRect(0, 0, W, H); if (this.show < 0.01) return;
    g.save(); g.translate(0, top - (1 - this.show) * 190);
    const k = portrait ? 0.86 : 1, x1 = portrait ? W + 8 : W - 8, y0 = portrait ? 38 : 46, y1 = portrait ? 38 : 40, sag = portrait ? 7 : 9, R = x => ropeY(x, -8, y0, x1, y1, sag);
    drawRope(g, -8, y0, x1, y1, sag);
    // the sheet
    const x = portrait ? 18 : 30, w = 112 * k, h = 96 * k, yL = R(x), yR = R(x + w), f = this.flip > 0 ? Math.abs(Math.cos(this.flip * Math.PI)) : 1;
    g.save(); g.translate(x, yL); g.transform(1, (yR - yL) / w, 0, 1, 0, 0); g.scale(1, Math.max(0.04, f));
    drawCloth(g, w, h, { color: C.linen, dark: C.linenShade, sw: Math.tan(this.a * 0.55), ph: this.t * 2.1, seed: 5 });
    g.transform(1, 0, Math.tan(this.a * 0.55), 1, 0, 0);
    const num = String(this.shown), dh = 47 * k, dw = digitsWidth(num, dh); paintDigits(g, num, (w - dw) / 2, 13 * k, dh, this.shown < 14 ? C.madder : C.indigo, 17);
    write(g, 'aboard', w / 2, 83 * k, 24 * k, { align: 'center', color: C.ink, weight: 11 });
    if (this.shown < 14) { g.strokeStyle = C.madder; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.2, 66 * k); g.quadraticCurveTo(w * 0.5, 62 * k, w * 0.82, 66 * k); g.stroke(); }
    g.restore();
    drawPeg(g, x + 9, R(x + 9) + 1, -0.05, k); drawPeg(g, x + w - 9, R(x + w - 9) + 1, 0.07, k);
    if (this.way !== null) drawRoute(g, R, x + w + 26, W - 22, clamp(this.way, 0, 1), this.t, portrait ? 0.8 : 1);
    for (const n of this.notes) {
      const size = (n.tone === 'loud' ? 27 : 24) * (portrait ? 0.92 : 1.04), pic = n.who ? 27 * k : 0, room = pic ? pic * 2 + 10 : 0, maxW = (portrait ? W - x - w - 48 : 300) - room, col = n.tone === 'over' || n.tone === 'loud' ? 'madder' : n.tone === 'back' ? 'weld' : 'indigo', ink = n.tone === 'back' ? C.ink : '#fff7ea';
      const lines = wrap(n.text, size, maxW), tw = Math.max(...lines.map(l => measure(l, size))), cw = tw + 26 + room, lh = size * 1.02, ch = Math.max(lines.length * lh + 20, pic ? pic * 2 + 14 : 0);
      const nx = x + w + 18, ny = R(nx), slope = (R(nx + cw) - ny) / cw, pop = smooth(0, 0.18, n.t), open = n.off ? 1 - smooth(0, 0.18, n.off) : pop, throb = n.tone === 'loud' ? 1 + 0.035 * Math.sin(n.t * 9) * Math.exp(-n.t * 0.7) : 1; // it unrolls from the rope and rolls up again, and never leaves it
      g.save(); g.translate(nx, ny); g.transform(1, slope, 0, 1, 0, 0); g.scale(throb, Math.max(0.03, open) * throb); const s = Math.tan(clamp(n.a, -0.22, 0.3) * 0.45);
      drawCloth(g, cw, ch, { color: C[col], dark: shade[col], sw: s, ph: this.t * 2.6 + n.seed, seed: n.seed }); g.transform(1, 0, s, 1, 0, 0); if (pic) drawFace(g, n.who, 9 + pic, ch / 2 + 1, pic); const top0 = (ch - lines.length * lh) / 2 + 1;
      lines.forEach((l, i) => write(g, l, 13 + room, top0 + lh * (i + 0.76), size, { color: ink, weight: 11.8 })); g.restore(); drawPeg(g, nx + 7, R(nx + 7) + 1, -0.08, k * open); drawPeg(g, nx + cw - 7, R(nx + cw - 7) + 1, 0.06, k * open);
    }
    g.restore();
  }
}
