// Small text is Hilltop Hand, drawn by wren and shared with the live view. If that file is missing, a plain system face steps in.
const found = Object.values(import.meta.glob('../../live/public/hand.js', { eager: true }))[0];
const ctx = found ? null : document.createElement('canvas').getContext('2d');
const face = size => `600 ${size * 0.86}px "Chalkboard SE", "Comic Neue", "Segoe Print", sans-serif`;
const plain = {
  measure(t, size) { ctx.font = face(size); return ctx.measureText(t).width; },
  wrap(t, size, max) { const out = []; let l = ''; for (const w of t.split(' ')) { const n = l ? l + ' ' + w : w; if (l && plain.measure(n, size) > max) { out.push(l); l = w; } else l = n; } if (l) out.push(l); return out; },
  write(g, t, x, y, size, { color = '#2b2418', align = 'left', halo, haloW = 26 } = {}) { g.font = face(size); g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if (halo) { g.strokeStyle = halo; g.lineWidth = haloW * size / 100; g.strokeText(t, x, y); } g.fillStyle = color; g.fillText(t, x, y); },
};
export const { measure, wrap, write } = found || plain;
