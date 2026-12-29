// One idea everywhere: the dragon flies toward your finger. x is right, y is up, both -1..1.
const clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v));
// soft near the middle so small corrections stay small, full at the edge
const curve = v => { const a = Math.abs(v), d = 0.045; if (a < d) return 0; const n = (a - d) / (1 - d); return Math.sign(v) * (0.62 * n + 0.38 * n * n * n); };
// the mouse has a whole desk to move on, so it answers sooner: a third of the way across already tips the sheep
const firm = v => { const a = Math.abs(v), d = 0.045; if (a < d) return 0; return Math.sign(v) * (1 - Math.pow(1 - (a - d) / (1 - d), 1.2)); };
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };

export class Input {
  constructor(el) {
    this.x = 0; this.y = 0;        // what the dragon reads
    this.mode = 'none';            // mouse | touch | keys | pad
    this.used = 0;                 // seconds of real steering so far, so the pointer hint knows when to go
    this.done = { l: 0, r: 0, u: 0, d: 0 }; this.idle = 0; this.taps = 0; // seconds of real leaning each way, seconds since the last one, and taps that went nowhere
    this.held = { l: 0, r: 0, u: 0, d: 0 };
    this.kx = 0; this.ky = 0;
    this.aim = { x: 0, y: 0 };     // raw target from pointer
    this.touch = null;             // { id, ox, oy, x, y }
    this.inside = false; this.live = true;
    this.on = { press: [], pause: [], restart: [], sound: [] };
    const fire = (k, e) => { for (const f of this.on[k]) f(e); };
    const ui = e => e.target && e.target.closest && e.target.closest('button,a,input,[data-ui]');
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') { const t = this.touch; if (t && t.id === e.pointerId) this.#drag(e.clientX, e.clientY); return; }
      if (this.mode === 'keys' && Math.abs(e.movementX) + Math.abs(e.movementY) < 3) return; // a nudged desk is no reason to grab the reins
      this.mode = 'mouse'; this.inside = true; this.#point(e.clientX, e.clientY);
    }, { passive: true });
    addEventListener('pointerdown', e => {
      if (ui(e)) return;
      if (e.pointerType === 'touch') { if (!this.touch) { this.mode = 'touch'; this.touch = { id: e.pointerId, ox: e.clientX, oy: e.clientY, far: 0 }; this.aim.x = this.aim.y = 0; } }
      else { this.mode = 'mouse'; this.inside = true; this.taps++; this.#point(e.clientX, e.clientY); }
      fire('press', e);
    });
    const up = e => { if (this.touch && this.touch.id === e.pointerId) { if (this.touch.far < 14) this.taps++; this.touch = null; this.aim.x = this.aim.y = 0; } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    document.addEventListener('pointerleave', () => { this.inside = false; });
    document.addEventListener('mouseleave', () => { this.inside = false; });
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = KEYS[e.code];
      if (k) { this.held[k] = 1; this.mode = 'keys'; if (e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) fire('press', e); return; }
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'KeyP') fire('pause', e);
      else if (e.code === 'KeyR') fire('restart', e);
      else if (e.code === 'KeyM') fire('sound', e);
      else if ((e.code === 'Space' || e.code === 'Enter') && !ui(e)) { e.preventDefault(); fire('press', e); }
    });
    addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) this.held[k] = 0; });
    addEventListener('blur', () => { this.release(); });
    for (const t of ['touchstart', 'touchmove']) el.addEventListener(t, e => e.preventDefault(), { passive: false });
    addEventListener('contextmenu', e => { if (!ui(e)) e.preventDefault(); });
    addEventListener('gesturestart', e => e.preventDefault());
    this.padStart = 0;
  }
  release() { this.held.l = this.held.r = this.held.u = this.held.d = 0; this.touch = null; this.aim.x = this.aim.y = 0; }
  #point(px, py) {
    const w = innerWidth, h = innerHeight, rx = Math.min(w * 0.34, h * 0.5), ry = h * 0.36;
    this.aim.x = clamp((px - w / 2) / rx); this.aim.y = clamp(-(py - h * 0.47) / ry);
  }
  #drag(px, py) {
    const t = this.touch, R = Math.min(84, innerWidth * 0.2);
    let dx = px - t.ox, dy = py - t.oy; const d = Math.hypot(dx, dy); t.far = Math.max(t.far, d);
    // the anchor trails the thumb, so reversing direction answers at once
    if (d > R) { const k = (d - R) / d; t.ox += dx * k; t.oy += dy * k; dx -= dx * k; dy -= dy * k; }
    this.aim.x = clamp(dx / R); this.aim.y = clamp(-dy / R);
  }
  update(dt) {
    let ax = 0, ay = 0;
    const kt = (this.held.r - this.held.l), kv = (this.held.u - this.held.d);
    const go = (v, t) => { const r = (Math.abs(t) > Math.abs(v) || t * v < 0) ? 5.5 : 7.5; return v + clamp(t - v, -r * dt, r * dt); };
    this.kx = go(this.kx, kt); this.ky = go(this.ky, kv);
    let px = 0, py = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected && p.axes.length >= 2) {
      px = p.axes[0]; py = -p.axes[1]; if (Math.hypot(px, py) < 0.14) px = py = 0; else this.mode = 'pad';
      const d = i => p.buttons[i] && p.buttons[i].pressed ? 1 : 0;
      px = clamp(px + d(15) - d(14)); py = clamp(py + d(12) - d(13));
      const s = d(9), a = d(0);
      if (s && !this.padS) for (const f of this.on.pause) f(); if (a && !this.padA) for (const f of this.on.press) f({ pad: true });
      this.padS = s; this.padA = a; break;
    }
    if (this.mode === 'keys') { ax = this.kx; ay = this.ky; }
    else if (this.mode === 'pad') { ax = px; ay = py; }
    else if (this.mode === 'touch') { if (this.touch) { ax = this.aim.x; ay = this.aim.y; } }
    else if (this.mode === 'mouse' && this.inside) { ax = this.aim.x; ay = this.aim.y; }
    const l = Math.hypot(ax, ay); if (l > 1) { ax /= l; ay /= l; }
    // light smoothing only: about 40 ms, so the answer is felt right away
    const k = 1 - Math.exp(-dt / 0.04);
    this.x += ((this.mode === 'mouse' ? firm : curve)(ax) - this.x) * k; this.y += (curve(ay) - this.y) * k;
    if (Math.hypot(this.x, this.y) > 0.25) this.used += dt; this.idle += dt; const D = this.done; if (Math.abs(this.x) > 0.22) { D[this.x < 0 ? 'l' : 'r'] += dt; this.idle = 0; } if (this.y < -0.3) D.d += dt; if (this.y > 0.3) D.u += dt;
    return this;
  }
}
