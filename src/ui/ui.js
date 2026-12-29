// The interface: a washing line, a cup of tea, a title grown out of turf and a postcard. Everything is drawn, nothing is boxed.
import css from './ui.css?inline'; // travels with the code, so there is no style sheet to lose on the way
{ const s = document.createElement('style'); s.textContent = css; document.head.append(s); }
import { C, clamp, drawCloth, drawPeg, drawRope, fitCanvas, measure, ropeY, shade, smooth, write } from './paint.js';
import { Line } from './line.js';
import { Tea } from './tea.js';
import { Chalk } from './chalk.js';
import { Title, drawHand } from './title.js';
import { CARD, paintCard } from './card.js';
import { WORDS, say } from './words.js';

const el = (tag, cls, parent, attr = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in attr) e.setAttribute(k, attr[k]); parent.appendChild(e); return e; };

class ClothButton {
  constructor(parent, label, color, onClick) {
    this.el = el('button', 'cloth', parent, { type: 'button', 'aria-label': label }); this.cv = el('canvas', '', this.el); this.color = color; this.label = label; this.a = 0; this.v = 0; this.hot = 0; this.seed = label.length * 7 + label.charCodeAt(0);
    this.el.addEventListener('click', e => { e.stopPropagation(); this.v += 5; onClick(this); }); this.el.addEventListener('pointerenter', () => { this.over = true; this.v += 2.4; }); this.el.addEventListener('pointerleave', () => { this.over = false; }); this.time = this.seed;
  }
  say(label) { if (this.label !== label) { this.label = label; this.el.setAttribute('aria-label', label); this.v += 4; } }
  size(s) { this.s = s; this.w = Math.round(measure(this.label, s) + s * 1.35); this.h = Math.round(s * 1.95); return this; }
  // x, y is the left peg on the page. R gives the height of the rope at a page x.
  draw(dt, x, R) {
    this.time += dt; const foc = document.activeElement === this.el && this.el.matches(':focus-visible'); this.hot += (((this.over || foc) ? 1 : 0) - this.hot) * (1 - Math.exp(-dt * 12));
    this.v += (-46 * (this.a - Math.sin(this.time * 1.4) * 0.05) - 3.4 * this.v) * dt; this.a += this.v * dt;
    const pad = 16, W = this.w + pad * 2, H = this.h + pad * 2 + 8, g = fitCanvas(this.cv, W, H), yl = R(x), yr = R(x + this.w), sl = (yr - yl) / this.w, sw = Math.tan(clamp(this.a, -0.6, 0.6)) * 0.6; g.clearRect(0, 0, W, H);
    this.el.style.transform = `translate(${x - pad}px,${yl - pad}px)`; g.save(); g.translate(pad, pad); g.transform(1, sl, 0, 1, 0, 0); drawCloth(g, this.w, this.h, { color: C[this.color], dark: shade[this.color], sw, ph: this.time * 2.2, seed: this.seed });
    const ink = this.color === 'linen' || this.color === 'weld' ? C.ink : '#fff7ea'; g.transform(1, 0, sw, 1, 0, 0); write(g, this.label, this.w / 2, this.h * 0.66, this.s, { align: 'center', color: ink, weight: 11 + this.hot * 2.5 });
    if (this.hot > 0.03) { const l = measure(this.label, this.s) * this.hot; g.strokeStyle = ink; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(this.w / 2 - l / 2, this.h * 0.82); g.quadraticCurveTo(this.w / 2, this.h * 0.86, this.w / 2 + l / 2, this.h * 0.81); g.stroke(); }
    g.restore(); drawPeg(g, pad + 8, pad + 1 + sl * 8, -0.06, 1 + this.hot * 0.15); drawPeg(g, pad + this.w - 8, pad + 1 + sl * (this.w - 8), 0.07, 1 + this.hot * 0.15);
  }
}

export class UI {
  constructor(root, { reduced = false } = {}) {
    this.root = root; this.reduced = reduced; this.on = {}; this.mode = 'none'; this.t = 0; this.modeT = 0; this.muted = false; this.words = 0; this.hintT = -1;
    this.dim = el('div', 'dim', root); this.titleCv = el('canvas', 'title', root, { 'aria-hidden': 'true' }); this.chalkCv = el('canvas', 'chalk', root, { 'aria-hidden': 'true' }); this.lineCv = el('canvas', 'line', root, { 'aria-hidden': 'true' }); this.teaCv = el('canvas', 'tea', root, { 'aria-hidden': 'true' }); this.hintCv = el('canvas', 'hint', root, { 'aria-hidden': 'true' });
    this.hold = el('div', 'cardhold', root); this.hold.hidden = true; this.ropeCv = el('canvas', '', root, { 'aria-hidden': 'true' }); this.wordCv = el('canvas', '', root, { 'aria-hidden': 'true' });
    this.live = el('div', 'sr', root, { 'aria-live': 'polite', role: 'status' }); this.heading = el('h1', 'sr', root); this.heading.textContent = 'The Hill Woke Up';
    this.title = new Title(this.titleCv); this.line = new Line(this.lineCv); this.tea = new Tea(this.teaCv); this.chalk = new Chalk(this.chalkCv);
    const call = k => () => this.on[k] && this.on[k](), b = (k, label, color) => new ClothButton(root, label, color, call(k));
    this.b = { start: b('start', WORDS.poke, 'linen'), resume: b('resume', WORDS.on, 'madder'), restart: b('restart', WORDS.restart, 'linen'), again: b('again', WORDS.again, 'madder'), wake: b('again', WORDS.wake, 'madder'), share: b('share', WORDS.share, 'indigo'), save: b('save', WORDS.save, 'linen'), wander: b('wander', WORDS.wander, 'weld'), land: b('land', WORDS.land, 'weld') };
    this.pauseBtn = el('button', '', root, { type: 'button', 'aria-label': 'Pause' }); this.pauseBtn.addEventListener('click', e => { e.stopPropagation(); this.on.pause && this.on.pause(); });
    this.bell = el('button', '', root, { type: 'button', 'aria-label': 'Sound' }); this.bellCv = el('canvas', '', this.bell); this.bell.addEventListener('click', e => { e.stopPropagation(); this.bv = 9; this.on.sound && this.on.sound(); }); this.ba = 0; this.bv = 0;
    this.probe = el('div', '', root); this.probe.style.cssText = 'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);visibility:hidden';
    this.resize(); this.set('none');
  }
  resize() { const p = getComputedStyle(this.probe); this.w = innerWidth; this.h = innerHeight; this.portrait = this.h > this.w; this.safe = { t: parseFloat(p.paddingTop) || 0, b: parseFloat(p.paddingBottom) || 0, l: parseFloat(p.paddingLeft) || 0, r: parseFloat(p.paddingRight) || 0 }; if (this.card && this.card.portrait !== this.portrait) this.#card(); }
  // modes: none, title, play, landing, paused, lost, card
  set(mode) {
    if (mode === this.mode) return; const was = this.mode; this.mode = mode; this.modeT = 0; const focus = document.activeElement;
    if (mode === 'title') this.title.on(); else if (was === 'title') this.title.leave();
    this.line.want = mode === 'play' || mode === 'paused' || mode === 'landing' ? 1 : 0; this.tea.want = mode === 'play' ? 1 : 0;
    this.pauseBtn.hidden = mode !== 'play'; this.bell.hidden = mode === 'play' || mode === 'none' || mode === 'landing'; for (const k in this.b) this.b[k].el.hidden = true;
    this.row = mode === 'paused' ? ['resume', 'restart'] : mode === 'lost' ? ['wake'] : mode === 'card' ? ['again', 'share', 'save', 'wander'] : []; if (mode === 'paused' && this.canLand) this.row.push('land');
    if (mode === 'card') { this.b.share.say(WORDS.share); } else { this.hold.hidden = true; if (mode !== 'paused') this.card = null; }
    this.ropeCv.hidden = this.wordCv.hidden = !this.row.length; for (const k of this.row) this.b[k].el.hidden = false;
    if (this.row.length && (this.keys || focus && focus !== document.body)) this.b[this.row[0]].el.focus({ preventScroll: true });
    if (mode === 'title') this.live.textContent = 'The Hill Woke Up. Press any key to poke the hill.'; if (mode === 'paused') this.live.textContent = WORDS.paused; if (mode === 'lost') this.live.textContent = WORDS.lost;
  }
  reset(n) { this.chalk.reset(); this.line.reset(n); this.tea.puddle = 0; this.tea.drops.length = 0; }
  count(n) { this.line.set(n); this.pauseBtn.setAttribute('aria-label', 'Pause. ' + n + ' aboard'); }
  event(e) { // a fall or a homecoming
    const back = e.type === 'caught' || e.type === 'home', key = back ? 'wb' : 'wo', i = this[key] = (this[key] ?? -1) + 1, text = back ? say.back(e, i) : say.over(e, i); this.line.note(text, back ? 'back' : 'over', { kind: e.kind, name: e.name, look: e.look }); this.live.textContent = text;
  }
  note(text, tone = 'plain', live = null) { this.line.note(text, tone, null, live); this.live.textContent = text; }
  hint(mode) { this.hintT = 0; this.hintMode = mode; }
  endHint() { if (this.hintT >= 0 && this.hintT < 3.1) this.hintT = Math.max(this.hintT, 3.1); }
  showCard(photo, result) { this.card = { photo, result, portrait: this.portrait, k: 0 }; this.#card(); this.set('card'); this.live.textContent = `${result.aboard} aboard. ${result.verdict}`; }
  #card() { const c = this.card; c.portrait = this.portrait; c.cv = paintCard(c.photo, c.result, this.portrait); c.cv.setAttribute('role', 'img'); c.cv.setAttribute('aria-label', `Postcard. ${c.result.aboard} aboard. ${c.result.verdict} Lost: ${c.result.lost.join(', ') || 'nobody'}. Picked up: ${c.result.found.join(', ') || 'nobody'}.`); this.hold.replaceChildren(c.cv); }
  veil(k) { if (!this.veilEl) { this.veilEl = el("div", "veil", this.root); this.root.prepend(this.veilEl); } this.veilEl.style.opacity = k; this.veilEl.hidden = k < 0.004; }
  setMuted(m) { this.muted = m; this.bell.setAttribute('aria-label', m ? 'Sound is off. Turn it on' : 'Sound is on. Turn it off'); this.bell.setAttribute('aria-pressed', String(!m)); }

  update(dt, s) {
    const { w, h, portrait, safe } = this; this.t += dt; this.modeT += dt; const T = this.modeT;
    const dimTo = this.mode === 'paused' ? 0.46 : this.mode === 'lost' ? 0.3 * smooth(0, 1.5, T) : this.mode === 'card' ? 0.42 * smooth(0.5, 1.6, T) : 0; this.dim.style.opacity = dimTo; this.dim.hidden = dimTo < 0.004;
    this.title.update(dt, { w, h, hand: s.hillAt, handText: WORDS.poke, safeBottom: safe.b });
    this.line.update(dt, { roll: s.roll, rollRate: s.rollRate, portrait, w, safeTop: safe.t, way: s.way ?? null }); this.tea.update(dt, { lean: s.lean, tilt: s.screenTilt, level: s.level, alarm: s.alarm, portrait, reduced: this.reduced, bottom: safe.b });
    if (!this.pauseBtn.hidden) { const k = portrait ? 0.86 : 1; Object.assign(this.pauseBtn.style, { left: '8px', top: safe.t + 24 + 'px', width: 150 * k + 'px', height: 130 * k + 'px' }); }
    this.chalk.update(this.mode === 'paused' ? 0 : dt, w, h, this.mode === 'play' || this.mode === 'landing' || this.mode === 'paused', safe.t); this.#hint(dt, s.catchAt); if (!this.bell.hidden) this.#bell(dt);
    if (this.row.length) this.#row(dt, T);
  }
  #row(dt, T) {
    const { w, h, portrait, safe } = this; let base = h * 0.56, gap = portrait ? 22 : 30; const cardMode = this.mode === 'card', big = portrait ? 25 : 28;
    const btns = this.row.map(k => this.b[k].size(cardMode && portrait ? 23 : big)); let rows = [btns];
    const width = r => r.reduce((a, b) => a + b.w, 0) + gap * (r.length - 1); if (width(btns) > w - 28) rows = [btns.slice(0, Math.ceil(btns.length / 2)), btns.slice(Math.ceil(btns.length / 2))];
    const rh = btns[0].h + (portrait ? 17 : 22), total = rows.length * rh; let enter = smooth(0, 0.45, T);
    if (cardMode) { base = h - safe.b - total - (portrait ? 2 : 4); enter = smooth(1.5, 2.1, T); this.#place(T, base); } else if (this.mode === 'lost') { base = h * 0.4; enter = smooth(0.9, 1.6, T); }
    const g = fitCanvas(this.ropeCv, w, total + 40); this.ropeCv.style.top = base - 20 + 'px'; this.ropeCv.style.left = '0px'; g.clearRect(0, 0, w, total + 40); this.ropeCv.style.opacity = enter;
    rows.forEach((r, i) => { const y0 = base + i * rh, sag = portrait ? 6 : 11, R = x => ropeY(x, -10, y0 - 2, w + 10, y0 + 3, sag) + (1 - enter) * (h - base + 20); drawRope(g, -10, y0 - 2 - base + 20, w + 10, y0 + 3 - base + 20, sag); let x = (w - width(r)) / 2; for (const b of r) { b.draw(dt, x, R); x += b.w + gap; } });
    const cv = this.wordCv; if (cardMode) { cv.hidden = true; return; } cv.hidden = false; const wh = this.mode === 'lost' ? 218 : 170, wg = fitCanvas(cv, w, wh); cv.style.top = base - wh - 14 + 'px'; cv.style.left = '0px'; wg.clearRect(0, 0, w, wh); wg.globalAlpha = enter;
    const lost = this.mode === 'lost', a = lost ? WORDS.lost : WORDS.paused, bt = lost ? this.lostLine || '' : WORDS.pausedLine, sa = Math.min(lost ? 62 : 86, 62 * (w - 36) / measure(a, 62)); const o = { align: 'center', color: '#fff6e0', halo: '#16282f', haloW: 12 };
    write(wg, a, w / 2, 86, sa, { ...o, weight: 12 }); write(wg, bt, w / 2, 134, Math.min(32, 32 * (w - 36) / measure(bt || 'a', 32)), { ...o, weight: 10.5 }); if (lost && this.lostTip) write(wg, this.lostTip, w / 2, 178, Math.min(28, 28 * (w - 36) / measure(this.lostTip, 28)), { ...o, color: C.weld, weight: 11.5 });
  }
  #place(T, base) { // the picture fills the screen, then draws back until it is only a card in your hand
    const c = this.card, L = this.portrait ? CARD.port : CARD.land, { w, h, safe } = this, top = safe.t + (this.portrait ? 12 : 18), availH = base - top - 14, k = Math.min((w - (this.portrait ? 24 : 60)) / L.w, availH / L.h), [px, py, pw, ph] = L.pic;
    const K = Math.max(w / pw, h / ph) * 1.01, e0 = clamp((T - 0.15) / 1.5, 0, 1), e = e0 * e0 * e0 * (e0 * (6 * e0 - 15) + 10), s = Math.exp(Math.log(K) * (1 - e) + Math.log(k) * e);
    const x0 = w / 2 - (px + pw / 2) * K, y0 = h / 2 - (py + ph / 2) * K, x1 = (w - L.w * k) / 2, y1 = top + (availH - L.h * k) / 2, f = (K - s) / (K - k), rot = -0.016 * smooth(0.5, 1, e) + Math.sin(e * Math.PI) * 0.02;
    this.hold.hidden = false; Object.assign(this.hold.style, { width: L.w + 'px', height: L.h + 'px', transform: `translate(${x0 + (x1 - x0) * f}px,${y0 + (y1 - y0) * f}px) scale(${s}) rotate(${rot}rad)`, opacity: smooth(0, 0.12, T) });
  }
  #hint(dt, to) {
    const cv = this.hintCv; if (to && this.mode === 'play') { // reach for whoever is out there
      cv.hidden = false; const { w, h } = this, g = fitCanvas(cv, w, h); g.clearRect(0, 0, w, h); this.ct = (this.ct || 0) + dt; const u = (this.ct % 1.7) / 1.7, e = smooth(0.08, 0.62, u), a = smooth(0, 0.12, u) * (1 - smooth(0.8, 1, u)), x0 = w / 2, y0 = h * (this.portrait ? 0.6 : 0.62), tx = clamp(to.x, 30, w - 60), ty = clamp(to.y + 14, 60, h - 110), X = x0 + (tx - x0) * e, Y = y0 + (ty - y0) * e;
      g.globalAlpha = a * 0.8; g.strokeStyle = '#fff6da'; g.lineCap = 'round'; g.lineWidth = 6; g.setLineDash([2, 13]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(X, Y); g.stroke(); g.setLineDash([]); drawHand(g, X, Y, this.portrait ? 0.8 : 0.95, a); return; }
    this.ct = 0; if (this.hintT < 0) { cv.hidden = true; return; } cv.hidden = false; this.hintT += dt; const { w, h } = this, t = this.hintT, g = fitCanvas(cv, w, h); g.clearRect(0, 0, w, h); if (t > 3.6) { this.hintT = -1; cv.hidden = true; return; }
    // one slow sweep, right then left, with the trail it leaves
    const a = smooth(0, 0.35, t) * (1 - smooth(3.1, 3.6, t)), R = Math.min(w * 0.24, 200), cx = w / 2, cy = h * (this.portrait ? 0.66 : 0.64), at = q => { const u = clamp(q / 3, 0, 1), ph = u * Math.PI * 2; return [cx + Math.sin(ph) * R, cy - Math.sin(ph * 2) * R * 0.13]; };
    g.lineCap = 'round'; if (this.hintMode !== 'keys') for (let i = 0; i < 26; i++) { const q = t - 0.035 * (i + 1); if (q < 0.3) break; const [x, y] = at(q - 0.3), [x2, y2] = at(q - 0.262); g.globalAlpha = a * (1 - i / 26) * 0.85; g.strokeStyle = '#fff6da'; g.lineWidth = 9 * (1 - i / 30); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
    if (this.hintMode === 'keys') return this.#keys(g, w / 2, cy, Math.sin(t * 2.1), a);
    const [x, y] = at(t - 0.3); if (this.hintMode === 'touch') { g.globalAlpha = a * 0.9; g.strokeStyle = '#fff6da'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 21, 0.3, 6.1); g.stroke(); } drawHand(g, x, y, this.portrait ? 0.85 : 1, a);
  }
  // for hands on a keyboard: four painted keys, the one to hold goes down
  #keys(g, x, y, q, a) { const s = this.portrait ? 40 : 52; g.globalAlpha = a; g.lineJoin = g.lineCap = 'round'; for (const [i, j, r, on] of [[-1, 0, Math.PI, q < -0.25], [1, 0, 0, q > 0.25], [0, -1, -Math.PI / 2, false], [0, 0, Math.PI / 2, false]]) { const X = x + i * (s + 8), Y = y + j * (s + 8) + (on ? 5 : 0); g.fillStyle = '#16282f'; g.fillRect(X - s / 2 - 3, Y - s / 2 - 3, s + 6, s + 12 - (on ? 5 : 0)); g.fillStyle = on ? C.weld : C.linen; g.fillRect(X - s / 2, Y - s / 2, s, s); g.save(); g.translate(X, Y); g.rotate(r); g.strokeStyle = '#16282f'; g.lineWidth = 5; g.beginPath(); g.moveTo(-s * 0.24, 0); g.lineTo(s * 0.24, 0); g.moveTo(s * 0.04, -s * 0.2); g.lineTo(s * 0.24, 0); g.lineTo(s * 0.04, s * 0.2); g.stroke(); g.restore(); } g.globalAlpha = 1; }
  #bell(dt) {
    this.bv += (-70 * this.ba - 2.6 * this.bv) * dt; this.ba += this.bv * dt; const g = fitCanvas(this.bellCv, 60, 60); g.clearRect(0, 0, 60, 60); Object.assign(this.bell.style, { right: 10 + this.safe.r + 'px', top: 10 + this.safe.t + 'px' });
    g.save(); g.translate(30, 10); g.rotate(this.ba * 0.5); g.lineJoin = g.lineCap = 'round'; const p = new Path2D('M0 0C-4 0-4 4-2 5C-12 8-10 20-15 30Q0 36 15 30C10 20 12 8 2 5C4 4 4 0 0 0Z'); g.strokeStyle = '#16282f'; g.lineWidth = 6; g.stroke(p); if (!this.muted) { g.beginPath(); g.arc(0 - this.ba * 8, 35, 4.6, 0, 7); g.stroke(); g.fillStyle = '#b3791a'; g.fill(); } g.fillStyle = C.weld; g.fill(p); g.save(); g.clip(p); g.fillStyle = 'rgba(120,70,14,.45)'; g.beginPath(); g.moveTo(3, 0); g.quadraticCurveTo(6, 20, 0, 36); g.lineTo(20, 36); g.lineTo(20, 0); g.fill(); g.restore();
    if (this.muted) { g.strokeStyle = '#16282f'; g.lineWidth = 9; g.beginPath(); g.moveTo(-17, 34); g.lineTo(17, 2); g.stroke(); g.strokeStyle = C.linen; g.lineWidth = 4.5; g.stroke(); } g.restore();
  }
}
