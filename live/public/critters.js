// The animals. One skeleton, many costumes. Origin is between the feet, y down, facing right.
import { TAU, clamp, lerp, smooth, sin, cos, shade, lit, ell, dot, blob, line, curve, elbow, rgba } from './paint.js';
export const CAST = {
  badger:   { fur: '#8a8d93', belly: '#d9d4c6', head: '#f1ece0', stripe: '#33343c', ears: 'round', ear: '#33343c', snout: 21, nose: '#2a2529', tail: 'stub', w: 27, arm: '#4a4b54', wear: ['apron', '#b5583a'] },
  hedgehog: { fur: '#c79f74', belly: '#ecd7b2', head: '#e3c193', spines: '#5b4537', ears: 'round', ear: '#c79f74', snout: 23, snoutUp: 3, nose: '#2e2422', tail: 'none', w: 29, h: .88, arm: '#c79f74', wear: ['belt', '#d08a35'] },
  goat:     { fur: '#cfc8b8', belly: '#ece6d8', head: '#dcd6c8', ears: 'goat', ear: '#b9ae9b', horns: '#8c7a62', beard: true, snout: 23, nose: '#6d5a52', tail: 'stub', w: 24, h: 1.12, arm: '#cfc8b8', wear: ['cloak', '#3f6d63'], specs: true, old: true },
  hare:     { fur: '#b98d63', belly: '#efdcbd', head: '#c79c70', ears: 'long', ear: '#b98d63', inner: '#e7a994', snout: 12, nose: '#7c4a42', tail: 'puff', w: 22, h: 1.06, arm: '#b98d63', wear: ['scarf', '#d9452f'], goggles: true },
  fox:      { fur: '#d3763a', belly: '#f4e4c8', head: '#d97d3d', ears: 'point', ear: '#d3763a', inner: '#40312e', snout: 25, mask: '#f6ead3', nose: '#2a2224', tail: 'brush', w: 21, h: 1.05, arm: '#4b3631', wear: ['waistcoat', '#345c6b'], hat: 'beret' },
  duck:     { bird: true, fur: '#f1ead6', belly: '#fffaf0', head: '#3d7a5c', beak: '#eca33a', beakL: 21, flat: true, tail: 'curl', w: 27, legs: '#e8923a', wear: ['bag', '#a4502f'], hat: 'cap' },
  frog:     { fur: '#7aa648', belly: '#dfe6a4', head: '#86b150', ears: 'none', frog: true, snout: 0, nose: null, tail: 'none', w: 27, h: .86, arm: '#7aa648', wear: ['belt', '#5b4a78'], hat: 'helmet' },
  mouse:    { fur: '#a79a92', belly: '#e9ddd0', head: '#b3a69d', ears: 'big', ear: '#a79a92', inner: '#e5b0a2', snout: 17, nose: '#d1786f', tail: 'string', w: 20, h: .84, arm: '#a79a92', wear: ['scarf', '#4d8a8b'] },
  squirrel: { fur: '#a85a35', belly: '#f1dcc0', head: '#b36239', ears: 'tuft', ear: '#a85a35', inner: '#6d3520', snout: 14, nose: '#43241c', tail: 'plume', w: 21, h: .92, arm: '#a85a35', wear: ['apron', '#5d7f9c'] },
  mole:     { fur: '#4e4a58', belly: '#6e6877', head: '#55505f', ears: 'none', snout: 24, snoutUp: -1, nose: '#e58f8a', tail: 'stub', w: 28, h: .84, arm: '#e0a59a', wear: ['waistcoat', '#8f7a35'], specs: true, squint: true },
  otter:    { fur: '#7a5a44', belly: '#d9bf9f', head: '#83624a', ears: 'round', ear: '#6b4d3a', snout: 15, mask: '#dcc5a7', nose: '#2f2422', tail: 'thick', w: 23, h: 1.02, arm: '#7a5a44', wear: ['scarf', '#d7a93a'] },
  owl:      { bird: true, owl: true, fur: '#8a6f55', belly: '#d9c39b', head: '#94785c', beak: '#d9a441', beakL: 7, tail: 'fan', w: 28, h: 1.02, legs: '#c99a4a', wear: ['bow', '#9c3b3b'] },
  lark:     { bird: true, fur: '#a9824f', belly: '#f1e0b8', head: '#b48d58', crest: true, beak: '#6d5436', beakL: 13, tail: 'fan', w: 23, legs: '#b5795a', speckle: '#7c5c36', wear: ['smock', '#5f97b8'] },
  finch:    { bird: true, fur: '#e2a93b', belly: '#f8dfa0', head: '#c2452d', beak: '#e9d3a6', beakL: 13, fatBeak: true, tail: 'fork', w: 24, legs: '#96624a', wear: ['tails', '#2f3446'] },
  wren:     { bird: true, fur: '#96653f', belly: '#e4c79a', head: '#9f6d45', brow: '#f1e2c1', beak: '#54402f', beakL: 14, tail: 'cock', w: 24, legs: '#a97a55', wear: ['shawl', '#7fae9b'], specs2: true },
};
const INK = '#2a2230';
export function newPose() { return { dir: 1, squash: 0, lean: 0, head: 0, turn: 0, lookX: 0, lookY: 0, blink: 0, hands: [[20, -44], [-16, -42]], walk: null, sit: 0, lift: 0, mouth: 0, mood: 0, fly: 0, flap: 0, tail: 0, sleep: 0, soot: 0, wet: 0, brow: 0 }; }
export function drawCritter(ctx, kind, p, tool, toolBack) {
  const k = CAST[kind] || CAST.mouse, H = k.h || 1, W = k.w; ctx.save(); ctx.scale(p.dir, 1); ctx.translate(0, -p.lift);
  const sq = p.squash; ctx.scale(1 + sq * .5, 1 - sq * .5);
  const sit = p.sit, legH = lerp(k.bird ? 19 : 22, 6, sit) * H, bodyH = (k.bird ? 50 : 52) * H, hipY = -legH, topY = hipY - bodyH, L = p.lean, bob = p.walk == null ? 0 : -Math.abs(sin(p.walk)) * 5;
  ctx.translate(0, bob);
  const sx = L * 26, shY = topY + 14, hx = sx + 3 + L * 10, hy = topY - (k.bird ? 6 : 13) * H + (k.bird ? 3 : 0), swing = p.walk == null ? 0 : sin(p.walk);
  const S = [[sx + W * .52, shY + 4], [sx - W * .5, shY + 4]];
  // legs
  const leg = (side, ph) => { let fx = side * 8, fy = -bob; if (p.walk != null) { fx = sin(p.walk + ph) * 15; fy = -bob - Math.max(0, cos(p.walk + ph)) * 9; } if (sit > .5) { fx = 20 + side * 6; fy = -2; } if (p.fly) { fx = -8 + side * 4 - 6 * p.fly; fy = -4; }
    if (k.bird) { line(ctx, [[side * 6, hipY + 2], [lerp(side * 6, fx, .5) - 3, (hipY + fy) / 2], [fx, fy - 1]], 3.6, k.legs); if (!p.fly || p.fly < .5) line(ctx, [[fx - 5, fy], [fx + 9, fy]], 3.4, k.legs); }
    else { const c = side < 0 ? shade(k.arm, -.22) : k.arm; line(ctx, [[side * 7, hipY - 2], [lerp(side * 7, fx, .55) + 2, (hipY + fy) / 2 - 1], [fx, fy - 5]], 12, c); ctx.fillStyle = shade(c, -.15); ell(ctx, fx + 4, fy - 4, 10.5, 5.2); ctx.fill(); } };
  // tail, behind everything
  ctx.save(); ctx.translate(-W * .72, hipY - 8); ctx.rotate(p.tail * .3); tail(ctx, k, p); ctx.restore();
  leg(-1, Math.PI);
  arm(ctx, k, S[1], p.hands[1], true, p); if (toolBack) { ctx.save(); ctx.translate(...p.hands[1]); toolBack(ctx); ctx.restore(); }
  // spines sit behind the body and over the head
  if (k.spines) { ctx.fillStyle = lit(ctx, k.spines, 10, topY - 40, -40, hipY, .28, -.3); const c = [sx - 7, (topY + hipY) / 2 - 8]; ctx.beginPath(); const N = 21; for (let i = 0; i <= N; i++) { const a = lerp(-1.18, -4.35, i / N), jig = 1 + .05 * sin(i * 9.1), r = (i % 2 ? 43 : 53 * jig) , rr = r * lerp(1, .86, i / N); ctx.lineTo(c[0] + cos(a) * rr * .92, c[1] + sin(a) * rr * 1.12); } ctx.lineTo(8, hipY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(k.spines, .32); ctx.lineWidth = 2; for (let i = 0; i < 13; i++) { const a = lerp(-1.5, -4, i / 12), r = 32 + (i * 37 % 11); line(ctx, [[c[0] + cos(a) * r * .9, c[1] + sin(a) * r * 1.1], [c[0] + cos(a) * (r + 9) * .9, c[1] + sin(a) * (r + 9) * 1.1]], 2, shade(k.spines, .32)); } }
  leg(1, 0);
  // body
  const by = hipY + 5; blob(ctx, [[-W * .8, by], [-W * 1.08, by - bodyH * .34], [sx - W * .74, topY + 12], [sx, topY - 4], [sx + W * .78, topY + 13], [W * 1.12, by - bodyH * .36], [W * .86, by], [0, by + 5]]);
  ctx.fillStyle = lit(ctx, k.fur, W, topY, -W, hipY); ctx.fill(); ctx.save(); ctx.clip();
  ctx.fillStyle = k.belly; ell(ctx, sx * .6 + W * .5, by - bodyH * .33, W * .72, bodyH * .5); ctx.fill();
  if (k.speckle) for (let i = 0; i < 9; i++) { ctx.fillStyle = k.speckle; ell(ctx, W * .3 + (i * 13 % 24) - 4, topY + 20 + (i * 17 % 23), 1.7, 3); ctx.fill(); }
  wear(ctx, k, p, W, topY, by, bodyH, sx); ctx.restore(); wearOver(ctx, k, p, W, topY, by, bodyH, sx);
  // head
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(p.head + L * .25); head(ctx, k, p, H); ctx.restore();
  if (tool) { ctx.save(); ctx.translate(...p.hands[0]); tool(ctx); ctx.restore(); }
  arm(ctx, k, S[0], p.hands[0], false, p);
  ctx.restore();
}
function arm(ctx, k, s, h, far, p) {
  const d = Math.hypot(h[0] - s[0], h[1] - s[1]);
  if (k.bird) { const c = far ? shade(k.fur, -.25) : shade(k.fur, -.08), a = Math.atan2(h[1] - s[1], h[0] - s[0]), len = Math.max(26, d + 5), f = p.fly; const w = 11 + f * 8; ctx.save(); ctx.translate(...s); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-6, -7); ctx.quadraticCurveTo(len * .5, -w * 1.05, len, -2); ctx.quadraticCurveTo(len + 1, 4, len - 7, 5); ctx.quadraticCurveTo(len - 9, 10 + f * 7, len - 16, 7 + f * 5); ctx.quadraticCurveTo(len * .45, w * 1.35 + f * 9, 0, 9); ctx.closePath(); ctx.fillStyle = lit(ctx, c, 0, -w, 0, w); ctx.fill(); ctx.strokeStyle = rgba(shade(c, -.4), .55); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(len * .4, 3); ctx.lineTo(len - 9, 3); ctx.moveTo(len * .32, 8); ctx.lineTo(len - 17, 7); ctx.stroke(); ctx.restore(); return; }
  const l = 21, e = elbow(s[0], s[1], h[0], h[1], l, far ? 1 : 1), sleeve = k.wear && ['waistcoat', 'smock'].includes(k.wear[0]) ? null : null, c = far ? shade(k.arm, -.25) : k.arm;
  curve(ctx, [s, [lerp(s[0], e[0], 1.15), lerp(s[1], e[1], 1.15)], h], 10.5, c); if (sleeve) line(ctx, [s, e], 12, sleeve); dot(ctx, h[0], h[1], 6.6, shade(c, far ? -.05 : .12));
}
function tail(ctx, k, p) { const c = k.fur, w = sin(p.tail * 2) * 4; switch (k.tail) {
  case 'stub': ctx.fillStyle = c; ell(ctx, -6, 0, 10, 7, .5); ctx.fill(); break;
  case 'puff': dot(ctx, -5, 1, 10, '#f7ecd8'); break;
  case 'brush': blob(ctx, [[4, 4], [-18, 14], [-44 + w, 0], [-52 + w, -28], [-38 + w, -30], [-26, -10], [-6, -6]]); ctx.fillStyle = lit(ctx, c, 0, -30, 0, 14); ctx.fill(); blob(ctx, [[-44 + w, -12], [-52 + w, -28], [-41 + w, -33], [-35 + w, -20]]); ctx.fillStyle = '#f7ecd8'; ctx.fill(); break;
  case 'plume': blob(ctx, [[6, 6], [-24, 12], [-44, -14 + w], [-40, -56 + w], [-22, -82 + w], [-2, -76 + w], [-6, -60 + w], [-20, -40], [-10, -14]]); ctx.fillStyle = lit(ctx, c, 0, -80, -30, 14); ctx.fill(); curve(ctx, [[-14, 0], [-31, -18], [-30, -50 + w], [-14, -70 + w]], 5, shade(c, .22)); break;
  case 'string': curve(ctx, [[2, 4], [-18, 12], [-30, 2 + w], [-46, 4 - w], [-52, -8]], 3.4, '#d9a497'); break;
  case 'thick': blob(ctx, [[4, 6], [-20, 16], [-46, 14 + w], [-50, 8 + w], [-22, 0], [-2, -8]]); ctx.fillStyle = shade(c, -.1); ctx.fill(); break;
  case 'fan': case 'fork': for (let i = -1; i < 2; i++) { ctx.save(); ctx.rotate(.25 + i * (k.tail === 'fork' ? .2 : .16)); ctx.fillStyle = shade(c, -.2 - .05 * i); ctx.beginPath(); ctx.moveTo(6, -6); ctx.quadraticCurveTo(-20, -9, -38 + (k.tail === 'fork' && !i ? 14 : 0), -2); ctx.quadraticCurveTo(-20, 8, 6, 6); ctx.fill(); ctx.restore(); } break;
  case 'cock': ctx.rotate(1.02); for (let i = -1; i < 2; i++) { ctx.save(); ctx.rotate(i * .13); ctx.fillStyle = shade(c, -.18 - .06 * i); ctx.beginPath(); ctx.moveTo(6, -5); ctx.quadraticCurveTo(-14, -8, -32, -3); ctx.quadraticCurveTo(-34, 3, -30, 4); ctx.quadraticCurveTo(-14, 7, 6, 5); ctx.fill(); ctx.restore(); } break;
  case 'curl': curve(ctx, [[4, 0], [-16, 2], [-24, -10], [-15, -17], [-11, -9]], 8, shade(k.fur, -.1)); break; } }
function wear(ctx, k, p, W, top, by, bh, sx) { const [t, c] = k.wear || []; ctx.fillStyle = c && lit(ctx, c, W, top, -W, by); switch (t) {
  case 'apron': ctx.beginPath(); ctx.moveTo(sx + 3, top + 10); ctx.lineTo(sx + W, top + 12); ctx.lineTo(W * 1.4, by + 6); ctx.lineTo(-4, by + 6); ctx.closePath(); ctx.fill(); line(ctx, [[-W * 1.1, by - bh * .42], [W * 1.3, by - bh * .36]], 4, shade(c, -.25)); break;
  case 'waistcoat': ctx.beginPath(); ctx.moveTo(-W * 1.3, top); ctx.lineTo(sx + W * .35, top + 6); ctx.quadraticCurveTo(W * .5, by - 14, W * .34, by - 6); ctx.lineTo(-W * 1.4, by - 4); ctx.closePath(); ctx.fill(); dot(ctx, W * .34, by - 26, 2, '#f3d38a'); dot(ctx, W * .38, by - 16, 2, '#f3d38a'); break;
  case 'tails': ctx.beginPath(); ctx.moveTo(-W * 1.4, top + 4); ctx.lineTo(sx + W * .2, top + 6); ctx.quadraticCurveTo(W * .3, by - 20, -2, by - 8); ctx.lineTo(-W * 1.5, by + 4); ctx.closePath(); ctx.fill(); break;
  case 'cloak': ctx.beginPath(); ctx.moveTo(-W * 1.5, top - 4); ctx.lineTo(sx + W * .9, top); ctx.quadraticCurveTo(W * .3, by - 30, W * .2, by + 8); ctx.lineTo(-W * 1.6, by + 8); ctx.closePath(); ctx.fill(); break;
  case 'smock': ctx.beginPath(); ctx.moveTo(-W * 1.5, top + 12); ctx.quadraticCurveTo(sx, top + 22, W * 1.4, top + 13); ctx.lineTo(W * 1.4, by - 5); ctx.quadraticCurveTo(0, by + 5, -W * 1.4, by - 5); ctx.closePath(); ctx.fill(); for (const [x, y, q] of [[4, -28, '#f4d9a0'], [14, -17, '#e58f6a'], [-6, -14, '#f3f0e2'], [12, -34, '#f3f0e2']]) dot(ctx, x, by + y, 2.6, q); break;
  case 'shawl': ctx.beginPath(); ctx.moveTo(-W * 1.5, top); ctx.lineTo(W * 1.4, top); ctx.lineTo(W * 1.2, top + 23); ctx.lineTo(W * .4, top + 33); ctx.lineTo(-W * 1.4, top + 26); ctx.closePath(); ctx.fill(); for (let i = -4; i < 5; i++) line(ctx, [[i * 7, top + 20], [i * 7 + 3, top + 25]], 1.8, shade(c, .4)); break;
  case 'belt': ctx.fillRect(-W * 1.4, by - bh * .32, W * 3, 9); ctx.fillStyle = '#f0d28a'; ctx.fillRect(W * .5, by - bh * .34, 10, 11); break; } }
function wearOver(ctx, k, p, W, top, by, bh, sx) { const [t, c] = k.wear || []; if (t === 'scarf') { const fl = sin(p.tail * 3) * 5; curve(ctx, [[sx - 8, top + 7], [sx - 26, top + 10 + fl * .4], [sx - 42, top + 6 + fl]], 9, shade(c, -.18)); curve(ctx, [[sx - 17, top + 4], [sx + 2, top + 11], [sx + 19, top + 5]], 11, c); }
  if (t === 'cloak') { curve(ctx, [[sx - 16, top + 4], [sx + 2, top + 9], [sx + 19, top + 4]], 9, shade(c, .16)); dot(ctx, sx + 13, top + 8, 4, '#f0cf7a'); }
  if (t === 'tails') { ctx.fillStyle = '#f7f0dd'; ctx.beginPath(); ctx.moveTo(sx + 12, top + 9); ctx.lineTo(sx + 3, top + 4); ctx.lineTo(sx + 4, top + 15); ctx.lineTo(sx + 12, top + 9); ctx.lineTo(sx + 21, top + 3); ctx.lineTo(sx + 21, top + 14); ctx.fill(); }
  if (t === 'bow') { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(sx + 12, top + 12); ctx.lineTo(sx + 1, top + 5); ctx.lineTo(sx + 2, top + 20); ctx.lineTo(sx + 12, top + 12); ctx.lineTo(sx + 23, top + 5); ctx.lineTo(sx + 22, top + 20); ctx.fill(); }
  if (t === 'bag') { line(ctx, [[sx + 14, top + 6], [-W * .8, by - 16]], 5, shade(c, -.2)); ctx.fillStyle = lit(ctx, c, 0, by - 26, 0, by); ctx.beginPath(); ctx.roundRect(-W - 9, by - 27, 32, 25, 6); ctx.fill(); ctx.fillStyle = '#fbf3df'; ctx.save(); ctx.translate(-W + 2, by - 27); ctx.rotate(-.2); ctx.fillRect(-7, -9, 15, 11); ctx.restore(); ctx.fillStyle = shade(c, .14); ctx.beginPath(); ctx.roundRect(-W - 10, by - 28, 34, 13, 5); ctx.fill(); } }
function eye(ctx, x, y, r, p, k) {
  const closed = Math.max(p.blink, p.sleep); if (closed > .6 || p.mood > .75) { const up = p.mood > .75 && p.sleep < .5 ? -1 : 1; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - up * r * .5, r * 1.05, up > 0 ? .35 : Math.PI + .35, up > 0 ? Math.PI - .35 : TAU - .35); ctx.stroke(); return; }
  const open = 1 - closed; if (p.wide) { ctx.fillStyle = '#fffaf0'; ell(ctx, x, y, r * 1.75, r * 1.95 * open); ctx.fill(); }
  ctx.fillStyle = INK; ell(ctx, x + p.lookX * 2.4, y + p.lookY * 2.2, r * (p.wide ? .8 : 1), r * 1.18 * open); ctx.fill(); dot(ctx, x + p.lookX * 2.4 + r * .35, y + p.lookY * 2.2 - r * .4, r * .34 * open, '#fff'); }
function head(ctx, k, p, H) {
  const T = p.turn, R = k.bird ? 24 : 25, ex = [lerp(8, -9, T), lerp(21, 9, T)], sx = lerp(1, .12, T);
  const ear = (x, s) => { ctx.save(); ctx.translate(x, -R * .7); const c = s < 0 ? shade(k.ear || k.head, -.2) : (k.ear || k.head), tw = (p.ear || 0) * s; switch (k.ears) {
    case 'round': dot(ctx, 0, -4, 8.5, c); dot(ctx, 1, -3, 4.5, k.inner || shade(c, .35)); break;
    case 'big': dot(ctx, s * 5, -10, 17, c); dot(ctx, s * 5 + 1, -9, 11, k.inner); break;
    case 'long': ctx.rotate(-.12 * s - .16 + tw - p.lean * .4 - (p.droop || 0) * 1.4); blob(ctx, [[-7, 4], [-10, -26], [-3, -56], [6, -50], [9, -22], [7, 4]]); ctx.fillStyle = c; ctx.fill(); blob(ctx, [[-3, 0], [-5, -24], [-1, -44], [3, -38], [4, -18], [3, 0]]); ctx.fillStyle = k.inner; ctx.fill(); break;
    case 'point': case 'tuft': ctx.rotate(-.12 + s * .1 + tw); ctx.beginPath(); ctx.moveTo(-10, 5); ctx.quadraticCurveTo(-8, -18, -1, -25 - (k.ears === 'tuft' ? 7 : 0)); ctx.quadraticCurveTo(9, -14, 11, 4); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, 2); ctx.quadraticCurveTo(-3, -10, 0, -16); ctx.quadraticCurveTo(5, -9, 6, 2); ctx.fillStyle = k.inner; ctx.fill(); break;
    case 'goat': ctx.translate(-4 * s, 12); ctx.rotate(s < 0 ? -.4 : .5); ctx.fillStyle = c; ell(ctx, s < 0 ? 12 : -13, 2, 14, 6.5, s < 0 ? .3 : -.3 + tw); ctx.fill(); break; } ctx.restore(); };
  if (k.horns) for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 5 + 1, -R * .78); curve(ctx, [[0, 0], [-6, -20], [-21, -31], [-36, -25]], s < 0 ? 8 : 9, s < 0 ? shade(k.horns, -.25) : k.horns); curve(ctx, [[-2, -10], [-9, -21], [-19, -27]], 2, shade(k.horns, .35)); ctx.restore(); }
  if (k.ears !== 'goat') ear(lerp(13, 15, T), -1);
  if (k.crest) for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-4 - i * 5, -R * .85); ctx.rotate(-.75 - i * .22 - (p.crest || 0) * .4); ctx.fillStyle = shade(k.head, -.15 * i); ctx.beginPath(); ctx.moveTo(-5, 3); ctx.quadraticCurveTo(-3, -14, 0, -21 + i * 3); ctx.quadraticCurveTo(5, -8, 5, 3); ctx.fill(); ctx.restore(); }
  // skull
  if (k.frog) { for (const x of [ex[0] - 2, ex[1] + 1]) { dot(ctx, x, -19, 11, k.head); } }
  blob(ctx, k.owl ? [[-25, -14], [-22, -30], [0, -25], [22, -30], [26, -12], [24, 14], [0, 25], [-24, 14]] : [[-R, -10], [-R * .72, -R * 1.02], [6, -R * 1.12], [R * .98, -R * .72], [R * 1.1, 6], [R * .55, R * 1.0], [-R * .5, R * .98], [-R * 1.08, 9]]); ctx.fillStyle = lit(ctx, k.head, 16, -R, -16, R, .2, -.22); ctx.fill();
  ctx.save(); ctx.clip();
  if (k.stripe) { ctx.fillStyle = k.stripe; for (const [x, w] of [[ex[0] - 1, 10], [ex[1] + 3, 6]]) { blob(ctx, [[x - w * .8, -34], [x + w * .5, -34], [x + w * .8 + 2, 0], [x + 7, 13], [x - w * .6, 9], [x - w, -8]]); ctx.fill(); } }
  if (k.mask) { ctx.fillStyle = k.mask; blob(ctx, [[lerp(4, -16, T), 10], [lerp(17, 0, T), 0], [40, 2], [34, 30], [0, 32]]); ctx.fill(); }
  if (k.brow) { ctx.fillStyle = k.brow; blob(ctx, [[-20, -8], [0, -15], [26, -13], [26, -8], [2, -9]]); ctx.fill(); }
  if (k.owl) for (const x of ex) { dot(ctx, x, -3, 13.5, '#ecdcb6'); }
  if (p.soot) { ctx.fillStyle = `rgba(30,26,32,${.82 * p.soot})`; blob(ctx, [[-30, -14], [4, -20], [34, -14], [34, 22], [0, 16], [-26, 24]]); ctx.fill(); }
  ctx.restore();
  // muzzle
  if (k.beak) { const bx = lerp(20, 2, T), by = 4, l = k.beakL * lerp(1, .5, T), o = p.mouth * 7, w = k.fatBeak ? 11 : k.flat ? 8 : 6; ctx.fillStyle = shade(k.beak, -.25); ctx.beginPath(); ctx.moveTo(bx - 3, by); ctx.lineTo(bx + l * .8, by + 3 + o); ctx.lineTo(bx - 2, by + w * .8 + o * .4); ctx.fill(); ctx.fillStyle = k.beak; ctx.beginPath(); if (k.flat) { ctx.moveTo(bx - 3, by - 7); ctx.quadraticCurveTo(bx + l * .7, by - 3, bx + l, by - 3); ctx.quadraticCurveTo(bx + l + 5, by + 3, bx + l - 2, by + 4); ctx.lineTo(bx - 3, by + 4); } else { ctx.moveTo(bx - 3, by - w); ctx.quadraticCurveTo(bx + l * .5, by - w * .8, bx + l, by + 2); ctx.lineTo(bx - 3, by + 3); if (T > .5) { ctx.moveTo(bx - 6, by - 4); ctx.lineTo(bx + 6, by - 4); ctx.lineTo(bx, by + 9); } } ctx.fill(); }
  else if (!k.frog) { const n = k.snout, up = k.snoutUp || 0, mx = lerp(18, 0, T), l = lerp(n, 8, T); blob(ctx, [[mx - 10, -4], [mx + l * .6, -5 - up], [mx + l, 0 - up], [mx + l + 1, 7 - up], [mx + l * .5, 14], [mx - 8, 15]]); ctx.fillStyle = k.mask || shade(k.head, .14); ctx.fill();
    if (p.mouth > .05) { ctx.fillStyle = '#7b2f35'; ell(ctx, mx + l * .45, 13, 5.5, 5.5 * p.mouth); ctx.fill(); } else curve(ctx, [[mx + l * .75, 9], [mx + l * .4, 12 + p.mood * 2], [mx + l * .05, 9 - p.mood * 3]], 1.9, rgba(INK, .7));
    ctx.fillStyle = k.nose; ell(ctx, mx + l - 1, 0 - up, 5.4, 4.3); ctx.fill(); dot(ctx, mx + l, -1.6 - up, 1.3, 'rgba(255,255,255,.7)');
    if (k.beard) { blob(ctx, [[mx - 6, 12], [mx + 8, 14], [mx + 8, 28], [mx + 1 + p.tail * 3, 42], [mx - 4, 28]]); ctx.fillStyle = '#f6f1e4'; ctx.fill(); }
    if (k.ears === 'round' && k.mask || k.ears === 'big' || k.ears === 'point' || k.ears === 'long') for (const d of [-1, 0, 1]) line(ctx, [[mx + l * .5, 5], [mx + l * .5 - 17, 5 + d * 5]], .9, 'rgba(255,250,235,.55)'); }
  else { curve(ctx, [[-8, 7], [8, 13 + p.mood * 4], [27, 6]], 2.4, rgba('#2c3a1c', .8)); if (p.mouth > .1) { ctx.fillStyle = '#7b2f35'; ell(ctx, 12, 12, 10, 7 * p.mouth); ctx.fill(); } }
  // cheeks, eyes
  ctx.globalAlpha = .38; dot(ctx, ex[0] - 5, 9, 6, '#e8735a'); ctx.globalAlpha = 1;
  const ey = k.frog ? -20 : -4, er = k.owl ? 5.4 : k.squint ? 2.4 : k.frog ? 4.6 : 3.9; if (k.stripe) { dot(ctx, ex[0], ey, 5.6, 'rgba(255,255,255,.92)'); dot(ctx, ex[1], ey, 4.6, 'rgba(255,255,255,.92)'); }
  if (p.soot > .4) { dot(ctx, ex[0], ey, 7, '#fffaf0'); dot(ctx, ex[1], ey, 6, '#fffaf0'); }
  eye(ctx, ex[0], ey, er, p, k); eye(ctx, ex[1], ey, er * lerp(.86, 1, T), p, k);
  if (p.brow || k.old) { const b = p.brow; for (const [x, s] of [[ex[0], 1], [ex[1], -1]]) line(ctx, [[x - 5, ey - 9 - b * 2 * s], [x + 5, ey - 9 + b * 3 * s]], k.old ? 4 : 2.6, k.old ? '#f6f1e4' : rgba(INK, .8)); }
  if (k.specs || k.specs2) { ctx.strokeStyle = k.specs2 ? '#d9b25a' : '#4a3a2c'; ctx.lineWidth = 2; const r = k.squint ? 8 : 8.6; ell(ctx, ex[0], ey + 1, r, r); ctx.stroke(); ell(ctx, ex[1], ey + 1, r * .9, r); ctx.stroke(); line(ctx, [[ex[0] + r, ey], [ex[1] - r * .9, ey]], 2, ctx.strokeStyle); ctx.fillStyle = 'rgba(220,240,255,.16)'; ell(ctx, ex[0], ey + 1, r, r); ctx.fill(); }
  if (k.ears !== 'none' && k.ears) ear(lerp(k.ears === 'goat' ? -10 : -9, -15, T), 1);
  if (k.goggles) { line(ctx, [[-25, -14], [24, -18]], 5, '#4a3328'); for (const x of [ex[0] - 1, ex[1]]) { ctx.fillStyle = '#c9a14e'; ell(ctx, x, -18, 9, 8); ctx.fill(); ctx.fillStyle = '#9fd0d8'; ell(ctx, x, -18, 6, 5.4); ctx.fill(); dot(ctx, x + 2, -20, 1.6, '#fff'); } }
  hat(ctx, p.boater ? 'boater' : k.hat, R, p.boater);
}
function hat(ctx, h, R, band) { switch (h) {
  case 'boater': ctx.save(); ctx.translate(1, -22); ctx.rotate(-.1); ctx.fillStyle = lit(ctx, '#ecd08a', 0, -24, 0, 2); ctx.beginPath(); ctx.roundRect(-17, -22, 34, 22, 4); ctx.fill(); ctx.fillStyle = band; ctx.fillRect(-17, -9, 34, 8); ctx.fillStyle = '#f3dfa6'; ell(ctx, 0, 0, 30, 5.5); ctx.fill(); ctx.restore(); break;
  case 'beret': ctx.fillStyle = lit(ctx, '#8b2f3a', 0, -48, 0, -20); blob(ctx, [[-22, -21], [-28, -32], [-8, -42], [16, -36], [18, -24], [0, -23]]); ctx.fill(); line(ctx, [[-6, -39], [-8, -45]], 3, '#8b2f3a'); break;
  case 'cap': ctx.fillStyle = lit(ctx, '#2f4a6b', 0, -42, 0, -14); blob(ctx, [[-22, -15], [-22, -36], [0, -40], [19, -34], [20, -16]]); ctx.fill(); ctx.fillStyle = '#1f3049'; blob(ctx, [[8, -19], [34, -18], [32, -13], [10, -13]]); ctx.fill(); dot(ctx, 10, -26, 4, '#f0cf7a'); break;
  case 'helmet': ctx.fillStyle = lit(ctx, '#d6503a', 0, -46, 0, -24); ctx.beginPath(); ctx.ellipse(6, -26, 22, 17, 0, Math.PI, TAU); ctx.fill(); line(ctx, [[-18, -26], [30, -26]], 5, '#f3e3c0'); break; } }
