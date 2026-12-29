// The title: letters cut out of hillside, turf on every upward face, birds that land on them, and a finger that pokes the hill.
import { C, clamp, fitCanvas, measure, smooth, write } from './paint.js';
import { LETTERS, path } from './glyphs.js';
import { rng } from '../shared/rng.js';
const GAP = 7, SPACE = 34;
const lineW = s => { let w = 0; for (const c of s) w += c === ' ' ? SPACE : LETTERS[c].w + GAP; return w - GAP; };

function cutLetter(ch, px, seed) { // px = letter height. Returns the body sprite and the places grass may grow.
  const L = LETTERS[ch], s = px / 100, pad = Math.ceil(px * 0.3), W = Math.ceil(L.w * s) + pad * 2, H = Math.ceil(px * 1.06) + pad * 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(seed); g.translate(pad, pad); g.scale(s, s);
  const p = path(L.d), gr = g.createLinearGradient(0, 0, 0, 104); gr.addColorStop(0, '#6f8a3a'); gr.addColorStop(0.13, '#5a6e33'); gr.addColorStop(0.2, '#5c4630'); gr.addColorStop(0.62, '#4a3830'); gr.addColorStop(1, '#3b3036');
  g.fillStyle = gr; g.fill(p, 'evenodd');
  const mask = g.getImageData(0, 0, W, H).data, at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[(y * W + x) * 4 + 3] > 128;
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 7; i++) { const y = 26 + i * 12 + r.range(-3, 3); g.strokeStyle = r() < 0.5 ? 'rgba(168,126,84,.42)' : 'rgba(32,24,32,.32)'; g.lineWidth = r.range(1.6, 4.6); g.beginPath(); g.moveTo(-6, y); g.bezierCurveTo(L.w * 0.3, y + r.range(-6, 6), L.w * 0.7, y + r.range(-6, 6), L.w + 6, y + r.range(-4, 4)); g.stroke(); }
  for (let i = 0; i < 16; i++) { const x = r.range(0, L.w), y = r.range(34, 102), a = r.range(1.6, 4.6); g.fillStyle = r.pick(['#a79a8c', '#8a7f7c', '#c3b49c', '#756a6c']); g.beginPath(); g.ellipse(x, y, a, a * 0.7, r.range(-0.6, 0.6), 0, 7); g.fill(); g.fillStyle = 'rgba(255,232,196,.5)'; g.beginPath(); g.ellipse(x - a * 0.25, y - a * 0.25, a * 0.5, a * 0.25, 0, 0, 7); g.fill(); }
  // warm light from the left where the sun is coming up, cool shade under the right
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,206,138,.6)'; g.save(); g.translate(2.6, 1.6); g.stroke(p); g.restore(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(24,28,56,.42)'; g.lineWidth = 7; g.save(); g.translate(-3.4, -1.4); g.stroke(p); g.restore();
  g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);
  const tufts = [], hang = [], step = Math.max(1, px / 60);
  for (let fx = 0; fx < W; fx += step) { const x = Math.round(fx); let was = false; for (let y = 0; y < H; y++) { const on = at(x, y); if (on && !was) tufts.push([x - pad, y - pad]); if (!on && was && y > pad + 20 * s) hang.push([x - pad, y - pad]); was = on; } }
  // a mat of turf laid over each top edge, thicker in places
  for (const [x, y] of tufts) { const h = px * (0.05 + 0.05 * r()); g.fillStyle = r.pick(['#7f9c3f', '#6b8a37', '#8fae48', '#567530']); g.beginPath(); g.ellipse(x + pad, y + pad + h * 0.3, step * 1.7, h, 0, 0, 7); g.fill(); }
  g.lineCap = 'round'; for (const [x, y] of hang) if (r() < 0.16) { g.strokeStyle = '#6b513a'; g.lineWidth = px * 0.009; const l = px * r.range(0.04, 0.15); g.beginPath(); g.moveTo(x + pad, y + pad - 2); g.quadraticCurveTo(x + pad + r.range(-5, 5), y + pad + l * 0.5, x + pad + r.range(-6, 6), y + pad + l); g.stroke(); }
  const blades = []; for (const [x, y] of tufts) for (let i = 0; i < 3; i++) if (r() < 0.86) blades.push({ x: x + r.range(-1, 1) * step, y: y + px * 0.02, h: px * r.range(0.05, 0.15) * (r() < 0.12 ? 1.5 : 1), l: r.range(-0.5, 0.5), c: r.int(0, 3), f: r() < 0.035 ? r.pick(['#fff4d8', '#e05a48', '#f1b73a', '#b48ad0']) : 0 });
  return { cv, pad, blades, w: L.w * s, h: px, tops: tufts.filter(t => t[1] < px * 0.12) };
}

export class Title {
  constructor(cv) { this.cv = cv; this.t = 0; this.state = 'off'; this.key = ''; this.birds = []; this.alpha = 0; this.wake = 0; }
  on() { this.state = 'on'; this.wake = 0; this.cv.style.display = 'block'; }
  leave() { if (this.state === 'on') { this.state = 'leaving'; this.wake = 0; for (const b of this.birds) { b.s = 'gone'; b.vx = b.r.range(60, 190) * (b.r() < 0.5 ? -1 : 1); b.vy = -b.r.range(90, 200); } } }
  off() { this.state = 'off'; this.cv.style.display = 'none'; }
  #layout(w, h) {
    const portrait = h > w, key = w + 'x' + h; if (key === this.key) return; this.key = key;
    const lines = ['THE HILL', 'WOKE UP'], full = Math.max(...lines.map(lineW)), target = portrait ? w * 0.87 : Math.min(w * 0.6, h * 0.98), px = target / full * 100, d = Math.min(devicePixelRatio || 1, 2);
    this.px = px; this.letters = []; let seed = 11; const x0 = portrait ? w / 2 : w * 0.5, y0 = portrait ? h * 0.115 : h * 0.075;
    lines.forEach((ln, i) => { let x = x0 - lineW(ln) * px / 200 + (i ? px * 0.05 : -px * 0.03); const r = rng(seed + i); for (const c of ln) { if (c === ' ') { x += SPACE * px / 100; continue; } const cut = cutLetter(c, px * d, seed += 13); this.letters.push({ cut, d, x, y: y0 + i * px * 1.27 + r.range(-1, 1) * px * 0.03, rot: r.range(-1, 1) * 0.028, vr: r.range(-1, 1) * 1.6, delay: r.range(0, 0.16), vx: r.range(-30, 30) }); x += (LETTERS[c].w + GAP) * px / 100; } });
    const r = rng(5); this.birds = []; const spots = this.letters.filter((_, i) => [1, 5, 8, 12].includes(i)); spots.forEach((l, i) => { const t = l.cut.tops[Math.floor(l.cut.tops.length * r.range(0.3, 0.75))] || [0, 0]; this.birds.push({ l, tx: l.x + t[0] / d, ty: l.y + t[1] / d, x: r() < 0.5 ? -40 : w + 40, y: r.range(0.05, 0.3) * h, at: 1.2 + i * 1.5, s: 'wait', r: rng(50 + i), hop: 0, dir: 1, p: r() * 6 }); });
  }
  update(dt, { w, h, hand, handText, safeBottom = 0 }) {
    if (this.state === 'off') return; this.t += dt; if (this.state === 'leaving') { this.wake += dt; if (this.wake > 1.5) return this.off(); }
    this.#layout(w, h); const g = fitCanvas(this.cv, w, h); g.clearRect(0, 0, w, h); this.alpha = Math.min(1, this.alpha + dt * 1.6);
    const cols = ['#4f6d2b', '#6f8f38', '#93b24c', '#b9c765'], go = this.state === 'leaving' ? this.wake : 0;
    for (const L of this.letters) {
      const f = Math.max(0, go - L.delay), y = L.y + (go ? Math.sin(go * 60 + L.delay * 40) * 2.4 * Math.min(1, go * 4) : 0) + f * f * h * 2.3, k = 1 / L.d; if (y > h + 60) continue;
      g.save(); g.globalAlpha = this.alpha; g.translate(L.x + L.cut.w * k / 2 + L.vx * f, y + this.px / 2); g.rotate(L.rot + L.vr * f * f * 1.5); g.scale(k, k); g.translate(-L.cut.w / 2, -L.cut.h / 2);
      g.drawImage(L.cut.cv, -L.cut.pad, -L.cut.pad); g.lineCap = 'round';
      for (let c = 0; c < 4; c++) { g.strokeStyle = cols[c]; g.lineWidth = L.cut.h * (0.011 + c * 0.0015); g.beginPath(); for (const b of L.cut.blades) if (b.c === c) { const s = (b.l + 0.28 * Math.sin(this.t * 1.5 + (L.x + b.x * k) * 0.012 + b.l) + 0.12 * Math.sin(this.t * 3.7 + b.x)) * b.h; g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + s * 0.2, b.y - b.h * 0.6, b.x + s, b.y - b.h); } g.stroke(); }
      for (const b of L.cut.blades) if (b.f) { const s = (b.l + 0.28 * Math.sin(this.t * 1.5 + (L.x + b.x * k) * 0.012 + b.l)) * b.h; g.fillStyle = b.f; g.beginPath(); g.arc(b.x + s, b.y - b.h, L.cut.h * 0.017, 0, 7); g.fill(); }
      g.restore();
    }
    for (const b of this.birds) this.#bird(g, b, dt);
    if (hand && this.state === 'on') this.#poke(g, hand, handText, w, h, safeBottom);
  }
  #bird(g, b, dt) {
    const S = this.px * 0.0026; b.p += dt;
    if (b.s === 'wait') { if (this.t < b.at) return; b.s = 'fly'; b.x0 = b.x; b.y0 = b.y; b.k = 0; }
    let flap = 0; if (b.s === 'fly') { b.k = Math.min(1, b.k + dt / 2.1); const e = 1 - (1 - b.k) ** 2.2, px = b.x; b.x = b.x0 + (b.tx - b.x0) * e; b.y = b.y0 + (b.ty - b.y0) * e - Math.sin(e * Math.PI) * 46; b.dir = b.x >= px ? 1 : -1; flap = 1; if (b.k >= 1) { b.s = 'sit'; b.next = b.r.range(1, 3); } }
    else if (b.s === 'sit') { b.next -= dt; if (b.next < 0) { b.next = b.r.range(0.7, 3.4); if (b.r() < 0.5) b.dir *= -1; else b.hop = 0.22; } b.hop = Math.max(0, b.hop - dt); }
    else if (b.s === 'gone') { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 60 * dt; b.dir = Math.sign(b.vx); flap = 1; }
    g.save(); g.globalAlpha = this.alpha; g.translate(b.x, b.y - Math.sin(b.hop / 0.22 * Math.PI) * 6); g.scale(b.dir * S * 3.2, S * 3.2); g.fillStyle = '#22303c';
    g.beginPath(); g.moveTo(-15, -6); g.quadraticCurveTo(-6, -14, 3, -14); g.quadraticCurveTo(5, -21, 11, -20); g.quadraticCurveTo(15, -19, 15, -16); g.lineTo(20, -14.5); g.lineTo(14.5, -13); g.quadraticCurveTo(12, -4, 3, -3); g.quadraticCurveTo(-4, -3, -8, -6); g.closePath(); g.fill();
    g.fillStyle = '#c9583e'; g.beginPath(); g.moveTo(13, -13); g.quadraticCurveTo(11, -5, 4, -4); g.quadraticCurveTo(6, -11, 13, -13); g.fill();
    if (flap) { const u = Math.sin(b.p * 26); g.fillStyle = '#33485a'; g.beginPath(); g.moveTo(-6, -11); g.quadraticCurveTo(-6, -14 - u * 22, 0 - 8, -14 - u * 26); g.quadraticCurveTo(4, -16 - u * 9, 5, -11); g.fill(); } else { g.strokeStyle = '#22303c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(1, -4); g.lineTo(0, 1); g.moveTo(5, -4); g.lineTo(5, 1); g.stroke(); }
    g.restore();
  }
  #poke(g, at, text, w, h, sb) {
    const c = (this.t % 2.6) / 2.6, poke = c < 0.5 ? smooth(0.12, 0.24, c) * (1 - smooth(0.24, 0.4, c)) : 0, k = clamp(this.px / 118, 0.62, 1.05), a = smooth(0.9, 1.6, this.t), x = clamp(at.x, 90, w - 90), y = Math.min(at.y, h - (98 * k + 34 * k + 34) - sb);
    if (poke > 0.4) { g.strokeStyle = 'rgba(255,248,226,.85)'; g.lineWidth = 3 * k; for (let i = 0; i < 5; i++) { const q = -2.6 + i * 0.52; g.beginPath(); g.moveTo(x + Math.cos(q) * 13 * k, y + Math.sin(q) * 13 * k); g.lineTo(x + Math.cos(q) * 25 * k, y + Math.sin(q) * 25 * k); g.stroke(); } }
    drawHand(g, x + (1 - poke) * 13 * k, y + (1 - poke) * 13 * k, k, a);
    g.globalAlpha = a; const s = 34 * k + 4; write(g, text, clamp(x, measure(text, s) / 2 + 14, w - measure(text, s) / 2 - 14), y + 98 * k + s * 0.72, s, { align: 'center', color: '#fff8e6', weight: 11, halo: '#1b2d33', haloW: 15 }); g.globalAlpha = 1;
  }
}
// A small hand with one finger out. The fingertip is at x, y and points up and to the left.
export function drawHand(g, x, y, k = 1, alpha = 1, rot = -0.42) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const p = new Path2D('M0 0C5-1 9 3 9 8L10 27C14 22 21 23 22 29C27 26 33 29 33 34C38 32 43 36 42 42C42 58 38 70 27 73C12 77 0 71-6 60L-18 42C-22 35-14 30-9 35L-5 40L-7 8C-7 3-4 0 0 0Z');
  g.strokeStyle = '#1b2d33'; g.lineWidth = 6; g.stroke(p); g.fillStyle = '#f0b88c'; g.fill(p); g.save(); g.clip(p); g.fillStyle = 'rgba(176,92,74,.42)'; g.beginPath(); g.moveTo(44, 20); g.bezierCurveTo(28, 44, 26, 62, 0, 78); g.lineTo(50, 90); g.fill(); g.restore();
  g.strokeStyle = 'rgba(96,44,40,.7)'; g.lineWidth = 2; for (const [a, b] of [[10, 28], [22, 31], [33, 36]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(a + 0.5, b + 11); g.stroke(); }
  g.fillStyle = C.madder; g.beginPath(); g.moveTo(-9, 64); g.quadraticCurveTo(12, 78, 36, 62); g.lineTo(41, 82); g.quadraticCurveTo(14, 97, -11, 82); g.closePath(); g.strokeStyle = '#1b2d33'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
}
