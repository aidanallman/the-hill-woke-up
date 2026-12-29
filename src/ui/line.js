// The count, painted on a bedsheet hung across the corner of the sky, and little pennants for whoever just fell or came home.
import { C, clamp, drawCloth, drawPeg, drawRope, fitCanvas, measure, ropeY, shade, smooth, wrap, write } from './paint.js';
import { digitsWidth, paintDigits } from './glyphs.js';
import { drawFace, drawLight, drawRoute } from './faces.js';

const TEN = [['sheep'], ['villager', 'baker'], ['sheep', 'black'], ['sheep'], ['cow'], ['villager'], ['sheep', 'ginger'], ['dog'], ['villager', 'mayor'], ['sheep']].map(([kind, look = ''], i) => ({ kind, look, name: 'ten' + i }));
export class Line {
  constructor(cv) { this.cv = cv; this.t = 0; this.shown = 40; this.count = 40; this.flip = 0; this.a = 0; this.v = 0; this.notes = []; this.queue = []; this.show = 0; this.want = 0; this.seed = 1; this.turn = true; }
  reset(n) { this.shown = this.count = n; this.flip = this.bump = 0; this.notes.length = this.queue.length = 0; }
  set(n) { if (n === this.count) return; if (this.show < 0.9) { this.shown = this.count = n; return; } /* still dropping in: it arrives with the right number, and nothing has fallen yet */ const d = n - this.count; this.count = n; this.v += d < 0 ? -5 : 4; this.bump = d; this.wait = d > 0 ? 0.6 : 0; }
  // One note at a time, always in the same place, with the face of whoever it is about. Several at once share one.
  note(text, tone, who = null, live = null) { // tone: over | back | plain | loud. live: says it afresh from the number on the sheet, so the two always agree
    if (tone === 'goal') { this.queue.unshift({ text, tone, who, n: 1, age: 0 }); return; } // what it is all about, said before anything else
    if (tone === 'loud') { this.queue = this.queue.filter(q => q.tone === 'loud'); for (const n of this.notes) if (!n.off) n.off = 1e-3; this.queue.push({ text, tone, who, n: 1, live, age: 0 }); return; }
    if (tone === 'over') { this.queue = this.queue.filter(q => q.tone !== 'back' && q.tone !== 'plain'); for (const n of this.notes) if (!n.off && n.tone === 'back') n.off = 1e-3; } // somebody lost is always the news
    const now = this.notes.find(q => !q.off), same = this.queue.find(q => q.tone === tone && who) || (now && who && now.tone === tone && now.t < 0.9 ? now : null);
    if (same) { same.n++; same.text = same.who.name + ' and ' + (same.n - 1) + ' more ' + (tone === 'over' ? 'are over the side' : 'are aboard'); return; }
    this.queue.push({ text, tone, who, n: 1, age: 0 }); if (this.queue.length > 2) this.queue.splice(Math.max(0, this.queue.findIndex(q => q.tone === 'back' || q.tone === 'plain')), 1);
  }
  update(dt, { roll = 0, rollRate = 0, portrait, w, safeTop = 0, way = null }) {
    this.t += dt; this.show += (this.want - this.show) * (1 - Math.exp(-dt * 5));
    const wind = Math.sin(this.t * 1.7) * 0.5 + Math.sin(this.t * 2.9 + 1) * 0.3;
    const step = (o, k = 26, c = 3.1) => { o.v += (-k * (o.a - (0.1 + wind * 0.05 - roll * 0.32)) - c * o.v - rollRate * 1.6) * dt; o.a = clamp(o.a + o.v * dt, -0.8, 0.8); };
    step(this);
    this.flip = Math.max(0, this.flip - dt * 1.7); if (this.shown !== this.count && (this.wait -= dt) <= 0) { this.shown = this.count; this.flip = 1; } // a gain waits for the gold one to arrive. The sheet swells and never turns away
    for (const q of this.queue) q.age += dt; this.queue = this.queue.filter(q => q.age < ({ loud: 6, plain: 8 }[q.tone] || 3.5)); // old news is no news
    if (!this.turn) for (const n of this.notes) if (!n.off) { n.off = 1e-3; if (n.t < 1.8 && !/over|back|goal/.test(n.tone)) this.queue.unshift({ text: n.text, tone: n.tone, who: n.who, n: n.n, live: n.live, age: 2 }); } // somebody else is speaking
    const cur = this.notes.find(n => !n.off), hold = cur && ({ loud: 5.6, plain: 4.8, goal: 3.7 }[cur.tone] || 4); if (cur && cur.t > (this.queue.length && cur.tone !== 'goal' ? Math.min(hold, 2.9) : hold) && !(cur.tone === 'loud' && cur.t < hold)) cur.off = 1e-3;
    if (this.turn && this.queue.length && !this.notes.length) this.notes.push({ ...this.queue.shift(), t: 0, a: -0.22, v: 1.2, off: 0, seed: ++this.seed });
    for (const n of this.notes) { if (n.live) { if (this.shown < 10) n.off = n.off || 1e-3; else n.text = n.live(this.shown); } n.t += dt; step(n, 30, 2.8); if (n.off) n.off += dt; } this.notes = this.notes.filter(n => n.off < 0.2); this.way = way;
    this.#draw(portrait, w, safeTop);
  }
  #draw(portrait, sw, top) {
    const W = portrait ? sw : Math.min(860, sw * 0.68), H = (portrait ? 250 : 300) + top, g = fitCanvas(this.cv, W, H);
    g.clearRect(0, 0, W, H); if (this.show < 0.01) return;
    g.save(); g.translate(0, top - (1 - this.show) * 190);
    const k = portrait ? 0.86 : 1, x1 = portrait ? W + 8 : W - 8, y0 = portrait ? 38 : 46, y1 = portrait ? 38 : 40, sag = portrait ? 7 : 9, R = x => ropeY(x, -8, y0, x1, y1, sag);
    drawRope(g, -8, y0, x1, y1, sag);
    // the sheet
    const x = portrait ? 18 : 30, w = 112 * k, h = 96 * k, yL = R(x), yR = R(x + w), f = 1 + (this.bump < 0 ? 0.34 : 0.24) * Math.abs(Math.sin(this.flip * Math.PI * (this.bump < 0 ? 2 : 1))) * Math.min(1, this.flip * 1.5), hot = this.flip > 0.25;
    const skew = Math.tan(this.a * 0.55), out = Math.max(0, 7 - (x - w * (f - 1) / 2 + Math.min(0, skew * h * f))); /* however hard it swings and swells, it stays in the picture */
    g.save(); g.translate(x + out, yL); g.transform(1, (yR - yL) / w, 0, 1, 0, 0); g.translate(w / 2, 0); g.scale(f, f); g.translate(-w / 2, 0);
    drawCloth(g, w, h, { color: C.linen, dark: C.linenShade, sw: Math.tan(this.a * 0.55), ph: this.t * 2.1, seed: 5 });
    g.transform(1, 0, Math.tan(this.a * 0.55), 1, 0, 0);
    const num = String(this.shown), dh = 47 * k, dw = digitsWidth(num, dh); paintDigits(g, num, (w - dw) / 2, 13 * k, dh, hot ? (this.bump < 0 ? C.madder : '#b3791a') : this.shown <= 14 ? C.madder : C.indigo, 17);
    write(g, this.shown <= 14 ? 'need ten' : 'aboard', w / 2, 83 * k, 24 * k, { align: 'center', color: C.ink, weight: 11 });
    if (this.shown <= 14) { g.strokeStyle = C.madder; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.2, 66 * k); g.quadraticCurveTo(w * 0.5, 62 * k, w * 0.82, 66 * k); g.stroke(); }
    g.restore();
    drawPeg(g, x + out + 9, R(x + 9) + 1, -0.05, k); drawPeg(g, x + out + w - 9, R(x + w - 9) + 1, 0.07, k);
    if (this.way !== null) drawRoute(g, R, x + w + 26, W - 22, clamp(this.way, 0, 1), this.t, portrait ? 0.8 : 1);
    for (const n of this.notes) {
      const size = (n.tone === 'loud' ? 28 : 25) * (portrait ? 0.95 : 1.34), pic = n.who ? (portrait ? 24 : 36) : 0, room = pic ? pic * 2 + 10 : 0, maxW = (portrait ? W - x - w - 48 : 430) - room, col = n.tone === 'over' || n.tone === 'loud' ? 'madder' : n.tone === 'back' ? 'weld' : 'indigo', ink = n.tone === 'back' ? C.ink : '#fff7ea';
      const lines = wrap(n.text, size, maxW), tw = Math.max(...lines.map(l => measure(l, size))), cw = tw + 26 + room, lh = size * 1.02, heads = n.tone === 'goal' ? Math.min(16, (tw - 22) / 20.8) : 0, textH = lines.length * lh, ch = Math.max(textH + 20 + (heads ? heads * 2 + 20 : 0), pic ? pic * 2 + 14 : 0);
      const nx = x + w + 18, ny = R(nx), slope = (R(nx + cw) - ny) / cw, pop = smooth(0, 0.18, n.t), open = n.off ? 1 - smooth(0, 0.18, n.off) : pop, throb = n.tone === 'loud' ? 1 + 0.035 * Math.sin(n.t * 9) * Math.exp(-n.t * 0.7) : 1; // it drops from the rope at its full size, always readable
      g.save(); g.translate(nx, ny); g.transform(1, slope, 0, 1, 0, 0); g.globalAlpha = open; g.translate(0, -14 * (1 - open)); g.scale(throb, throb); const s = Math.tan(clamp(n.a, -0.22, 0.3) * 0.45);
      drawCloth(g, cw, ch, { color: C[col], dark: shade[col], sw: s, ph: this.t * 2.6 + n.seed, seed: n.seed }); g.transform(1, 0, s, 1, 0, 0); if (pic) drawFace(g, n.who, 9 + pic, ch / 2 + 1, pic); const top0 = heads ? 11 : (ch - textH) / 2 + 1; if (heads) { const y = top0 + textH + 12 + heads; for (let i = 0; i < 10; i++) drawFace(g, TEN[i], 13 + heads + i * heads * 2.03, y, heads); drawLight(g, 13 + tw - 8, y + heads, this.t, heads / 15); } // ten of them, and where to
      lines.forEach((l, i) => write(g, l, 13 + room, top0 + lh * (i + 0.76), size, { color: ink, weight: 11.8 })); g.restore(); drawPeg(g, nx + 7, R(nx + 7) + 1, -0.08, k * open); drawPeg(g, nx + cw - 7, R(nx + cw - 7) + 1, 0.06, k * open);
    }
    g.restore();
  }
}
