// A cup of tea, the only gauge. The cup leans with the hill, the tea stays level, and when it reaches the rim things are about to slide.
import { C, clamp, fitCanvas, smooth } from './paint.js';
import { rng } from '../shared/rng.js';
export class Tea {
  constructor(cv) { this.cv = cv; this.t = 0; this.a = 0; this.v = 0; this.w2 = 0; this.w2v = 0; this.show = 0; this.want = 0; this.drops = []; this.puddle = 0; this.r = rng(12); this.sp = 0; }
  jolt(k = 1) { this.v += (this.r() - 0.5) * 6 * k; this.w2v += 5 * k; this.pop = 0.35 * k; }
  // Which way the cup steps aside: out of the way of a landing patch, or of the rescue picture. avoid: { x, half, y } on the page, or { side }
  #aside(dt, avoid, portrait, bottom) { const w = innerWidth, k = portrait ? 0.78 : clamp(innerHeight / 980, 0.6, 0.94), half = 88 * k, far = w / 2 - half - 6; let to = null; if (avoid && avoid.side) to = avoid.side * far; else if (avoid && avoid.y > innerHeight - bottom - 128 * k && Math.abs(avoid.x - w / 2) < half + avoid.half + 10) { const d = this.asideT > 0 && this.to ? Math.sign(this.to) : avoid.x < w / 2 ? 1 : -1; to = clamp(avoid.x + d * (avoid.half + half + 14) - w / 2, -far, far); } if (to !== null) { this.to = to; this.asideT = 0.9; } else if ((this.asideT = (this.asideT || 0) - dt) <= 0) this.to = 0; this.x = (this.x || 0) + ((this.to || 0) - (this.x || 0)) * (1 - Math.exp(-dt / 0.14)); this.cv.style.transform = `translateX(calc(-50% + ${this.x.toFixed(1)}px))`; }
  // lean: signed, 1 means the tea is at the rim. tilt: cup rotation on screen in radians. alarm 0..1
  update(dt, { lean = 0, tilt = 0, level = 0, alarm = 0, portrait, reduced, bottom = 0, avoid = null }) {
    this.#aside(dt, avoid, portrait, bottom);
    this.t += dt; this.show += (this.want - this.show) * (1 - Math.exp(-dt * 4.5));
    this.v += ((lean - this.a) * 95 - this.v * 6.2) * dt; this.a = clamp(this.a + this.v * dt, -1.8, 1.8);
    this.w2v += (-this.w2 * 190 - this.w2v * 3 + this.v * 2.2 * Math.sin(this.t * 9)) * dt; this.w2 = clamp(this.w2 + this.w2v * dt, -1, 1); this.pop = Math.max(0, (this.pop || 0) - dt);
    const over = Math.abs(this.a) - 0.92;
    if (over > 0) { this.sp += dt * (8 + over * 60); while (this.sp > 1) { this.sp -= 1; const s = Math.sign(this.a); this.drops.push({ x: s * 53, y: -57, vx: s * (18 + this.r() * 46), vy: -26 - this.r() * 50 * (0.4 + over), r: 1.8 + this.r() * 3, t: 0 }); } }
    for (const d of this.drops) { d.t += dt; d.vy += 520 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > 2 && !d.hit && Math.abs(d.x) < 76) { d.hit = 1; d.t = 9; this.puddle = Math.min(1, this.puddle + 0.035); } }
    this.drops = this.drops.filter(d => d.t < 0.9); if (this.drops.length > 60) this.drops.splice(0, 20); this.puddle = Math.max(0, this.puddle - dt * 0.035);
    this.#draw(tilt, level, alarm, portrait, reduced, bottom);
  }
  #draw(tilt, level, alarm, portrait, reduced, bottom) {
    const k = portrait ? 0.78 : clamp(innerHeight / 980, 0.6, 0.94), W = 230 * k, H = 184 * k + bottom, g = fitCanvas(this.cv, W, H); g.clearRect(0, 0, W, H); if (this.show < 0.01) return;
    const rattle = reduced ? 0 : smooth(0.62, 1, alarm) * 1.6 + (this.pop || 0) * 5, rx = Math.sin(this.t * 71) * rattle, ra = Math.sin(this.t * 57 + 1) * rattle * 0.012;
    g.save(); g.translate(W / 2 + rx, H - 38 * k - bottom + (1 - this.show) * 180); g.scale(k, k); g.rotate(clamp(tilt, -0.5, 0.5) + ra); g.lineJoin = g.lineCap = 'round';
    // saucer
    const el = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); };
    g.fillStyle = 'rgba(16,32,44,.28)'; el(0, 9, 80, 12); g.fill();
    g.fillStyle = '#9fb4c2'; el(0, 5, 77, 14); g.fill(); g.fillStyle = C.linen; el(0, 1.5, 77, 13.5); g.fill(); g.strokeStyle = C.indigo; g.lineWidth = 3; el(0, 1.5, 70, 11.4); g.stroke(); g.fillStyle = '#c6d5dc'; el(0, 2, 44, 7); g.fill();
    if (this.puddle > 0.02) { g.fillStyle = C.tea; g.globalAlpha = 0.85; el(4 * Math.sign(this.a), 3, 34 + 30 * this.puddle, 5 + 5 * this.puddle); g.fill(); g.globalAlpha = 1; }
    // handle
    g.strokeStyle = '#8fa6b5'; g.lineWidth = 11; g.beginPath(); g.moveTo(47, -46); g.bezierCurveTo(82, -54, 80, -14, 34, -15); g.stroke(); g.strokeStyle = C.linen; g.lineWidth = 7.5; g.beginPath(); g.moveTo(47, -47); g.bezierCurveTo(80, -55, 78, -16, 34, -17); g.stroke();
    // bowl
    const body = () => { g.beginPath(); g.moveTo(-54, -58); g.bezierCurveTo(-52, -24, -40, -4, -24, 0); g.quadraticCurveTo(0, 7, 24, 0); g.bezierCurveTo(40, -4, 52, -24, 54, -58); g.closePath(); };
    g.save(); body(); g.fillStyle = C.linen; g.fill(); g.clip(); g.fillStyle = '#b4c6d1'; g.beginPath(); g.moveTo(14, -60); g.bezierCurveTo(34, -30, 20, -8, 6, 8); g.lineTo(60, 8); g.lineTo(60, -60); g.fill();
    // a small painted hill goes round the cup, with a house on it
    g.fillStyle = C.moss; g.beginPath(); g.moveTo(-56, -14); g.quadraticCurveTo(-38, -20, -24, -26); g.quadraticCurveTo(-6, -38, 14, -27); g.quadraticCurveTo(32, -18, 56, -16); g.lineTo(56, 10); g.lineTo(-56, 10); g.fill(); g.fillStyle = 'rgba(21,45,75,.28)'; g.beginPath(); g.moveTo(8, -32); g.quadraticCurveTo(32, -20, 56, -16); g.lineTo(56, 10); g.lineTo(0, 10); g.fill();
    g.fillStyle = C.madder; g.beginPath(); g.moveTo(-9, -39); g.lineTo(-2, -45); g.lineTo(6, -38); g.fill(); g.fillStyle = C.linen; g.fillRect(-7, -39, 11, 7); g.fillStyle = C.indigo; g.fillRect(-3, -37, 3, 5); g.restore();
    // the inside, then the tea lying level in it
    g.fillStyle = '#c9d6db'; el(0, -58, 54, 13); g.fill(); g.save(); el(0, -58, 51.5, 11.4); g.clip(); g.fillStyle = '#93aab8'; g.fillRect(-60, -80, 120, 40);
    const d = 9 - clamp(level, -1, 1) * 3, slope = this.a * 0.165; g.save(); g.translate(0, -58 + d); g.transform(1, -slope, 0, 1, 0, 0);
    g.beginPath(); g.moveTo(-60, 26); for (let i = 0; i <= 20; i++) { const x = -56 + i * 5.6, q = Math.sqrt(Math.max(0, 1 - (x / 54) ** 2)); g.lineTo(x, -12 * q + Math.sin(x * 0.115 + 1.57) * this.w2 * 3.4); } g.lineTo(60, 26); g.closePath(); g.fillStyle = C.tea; g.fill(); g.strokeStyle = C.teaLight; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = 'rgba(255,214,140,.5)'; g.beginPath(); g.ellipse(-20 + this.a * 12, -5, 13, 2.4, 0.05, 0, 7); g.fill(); g.restore(); g.restore();
    g.strokeStyle = C.linen; g.lineWidth = 3.2; el(0, -58, 53, 12.4); g.stroke(); g.strokeStyle = C.indigo; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -57, 54.5, 13.4, 0, 0.12, Math.PI - 0.12); g.stroke();
    // a tongue of tea over the low side
    if (Math.abs(this.a) > 0.9) { const s = Math.sign(this.a), l = clamp((Math.abs(this.a) - 0.9) * 90, 0, 34); g.strokeStyle = C.tea; g.lineWidth = 6; g.beginPath(); g.moveTo(s * 49, -57); g.quadraticCurveTo(s * 56, -55, s * 53.5, -50 + l * 0.8); g.stroke(); }
    g.fillStyle = C.tea; for (const p of this.drops) if (!p.hit) { g.beginPath(); g.ellipse(p.x, p.y, p.r * 0.85, p.r * 1.25, -p.vx * 0.004, 0, 7); g.fill(); }
    // steam says calm: it stands up straight when nothing is wrong
    const st = 1 - smooth(0.35, 0.85, alarm); if (st > 0.02) { g.lineWidth = 5; for (let i = 0; i < 3; i++) { const p = (this.t * 0.35 + i / 3) % 1, x0 = -20 + i * 19; g.strokeStyle = `rgba(255,255,255,${0.5 * st * Math.sin(p * Math.PI)})`; g.beginPath(); for (let j = 0; j <= 7; j++) { const y = -64 - p * 26 - j * 4.4; const x = x0 + Math.sin(j * 0.8 + this.t * 2 + i * 2) * 3.6 - this.a * j * 2; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
    g.restore();
  }
}
