// Three ways to look through the window:
//   /            live, as it happens            /?replay       the night again, with the snail to drag
//   ?step        frozen clock for exact clips   &dur=60 play time in seconds, &t0= &t1= only this stretch (ms), &ui=0 hide
//                the lettering, &hour=6.5 pretends it is that hour
import { Scene } from './scene.js';
import { Night } from './night.js';
import { Stage } from './stage.js';
import { STEPS, FINAL, short } from './words.js';
import { clamp, lerp, smooth, sin, dot, line, rgba } from './paint.js';
import { write, measure } from './hand.js';
import { makeSound } from './sound.js';
const Q = new URLSearchParams(location.search), cv = document.getElementById('hill'), ctx = cv.getContext('2d', { alpha: false }), said = document.getElementById('said');
const STEP = Q.has('step'), REPLAY = Q.has('replay') || !!window.HILL_REPLAY, UI = Q.get('ui') !== '0', TZ = -6;
let order8 = null, knots = [], rush = false, scene, night, stage, view, k, events = [], at = 0, evT = 0, T0 = 0, T1 = 1, play = 0, speed = 1, playing = true, hover = null, drag = false, snailV = 0, dur = +(Q.get('dur') || 0), map = [], tNow = 0, sound = null, uiA = 1;
const hourOf = t => ((t / 3600000 + TZ) % 24 + 24) % 24;
function size() {
  const w = innerWidth, h = innerHeight, name = w / h < 1 ? 'tall' : 'wide', dpr = Math.min(devicePixelRatio || 1, w * h > 1.4e6 ? 1.5 : 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const W = name === 'tall' ? 1080 : 1920, H = name === 'tall' ? 1920 : 1080, s = Math.min(w / W, h / H), vw = w / s, vh = h / s; k = s * dpr; view = { x0: (W - vw) / 2, y0: H - vh, w: vw, h: vh, s, dpr }; // extra height becomes sky
  if (!scene || scene.name !== name || Math.abs(scene.k0 - k) > .02) { const fresh = !scene || scene.name !== name; scene = new Scene(name, k); scene.k0 = k; if (fresh || !night) { night = new Night(scene); seek(evT, true); } else { night.sc = scene; night.L = scene.L; } stage = new Stage(night, scene); stage.order8 = order8; night.sound = n => sound && sound.play(n); }
}
function seek(t, hard) { night.reset(); at = 0; evT = t; while (at < events.length && events[at].t <= t) { const e = events[at++]; night.now = e.t; night.event(e, true); } night.now = t; night.hour = hourOf(t); settle(); }
function settle() { night.rush = rush; if (stage) stage.signs.clear(); for (const a of night.actors.values()) { a.actT = 5; if (a.resting) a.actT = 30; } }
// The replay squeezes the quiet stretches so there is always something going on.
// Moments that light a lantern, the torn plan and the judges get time to be seen.
function stars() { const lit = new Map(); let sc = null; for (const e of events) { if (e.t > T1) break; e.star = 0; for (const [k, , f] of STEPS) if (!lit.has(k) && f(e)) { lit.set(k, e.t); e.star = 1; } if (e.type === 'score') { if (!sc) e.star = 0; if (sc && e.t - sc.t < 60000) { if (sc.star === 2.6) { sc.star = 0; e.star = 2.6; } else if (sc.star === 2.2) { sc.star = 0; e.star = 2.2; } } else { if (sc && sc.star === 2.2) sc.star = 0; e.star = sc ? 2.2 : 2.6; } sc = e; } if (e.type === 'broke' && e.agent === 'director') e.star = 2.6; if (e.type === 'milestone' && FINAL.test(e.text)) e.star = 4; } order8 = [...lit.entries()].sort((a, b) => a[1] - b[1]).map(q => q[0]); for (const [k] of STEPS) if (!order8.includes(k)) order8.push(k); return lit; }
function plan() { const lit = stars(), key = events.filter(e => e.t >= T0 && e.t <= T1 && (e.type || e.kind === 'commit' || e.kind === 'arrive')); let last = T0, soft = 0, hold = 0, first = true; const seg = [];
  for (const e of [...key, { t: T1 }]) { const gap = Math.max(0, (e.t - last) / 1000), w = Math.min(gap / 24, 2.2) + Math.min(gap / 600, 1.4); if (gap > 0) { seg.push([w, 0, e.t]); soft += w; last = e.t; } if (e.star && e.t > T0 + 9000) { const h = 2.5 * e.star; seg.push([0, h, e.t + 1]); hold += h; last = e.t + 1; } }
  seg.push([0, 6.5, T1 + 1]); hold += 6.5; const natural = soft + hold, want = dur || Math.max(natural, 40), H = hold ? Math.min(1, want * .68 / hold) : 0, S = (want - hold * H) / (soft || 1); map = [[0, T0]]; let p = 0; for (const [w, h, t] of seg) { p += w * S + h * H; map.push([p, t]); } dur = want; rush = S < .62;
  knots = [[0, 0]]; order8.forEach((k, i) => { if (i && lit.has(k) && lit.get(k) > T0) knots.push([Math.max(toPlay(lit.get(k)), knots.at(-1)[0] + .01), i]); }); const at = knots.at(-1); if (at[0] < dur) knots.push([dur, at[1] + (at[1] < 7 ? .72 : .01)]); }
const toPlay = t => { let i = 1; while (i < map.length - 1 && map[i][1] < t) i++; const A = map[i - 1], B = map[i]; return B[1] === A[1] ? A[0] : lerp(A[0], B[0], clamp((t - A[1]) / (B[1] - A[1]))); };
const bend = (v, a, b) => { let i = 1; while (i < knots.length - 1 && knots[i][a] < v) i++; const A = knots[i - 1], B = knots[i]; return B[a] === A[a] ? A[b] : lerp(A[b], B[b], clamp((v - A[a]) / (B[a] - A[a]))); };
const toEv = p => { let a = 0, b = map.length - 1; while (b - a > 1) { const m = (a + b) >> 1; map[m][0] <= p ? a = m : b = m; } const A = map[a], B = map[b] || A; return B[0] === A[0] ? A[1] : lerp(A[1], B[1], clamp((p - A[0]) / (B[0] - A[0]))); };
function step(dt, skip) {
  tNow += dt; if (REPLAY) { if (playing && !drag) { play = Math.min(dur, play + dt * speed); } const t = toEv(play); if (t < evT - 1) seek(t); evT = t; snailV *= 1 - Math.min(1, dt * 5); } else if (STEP) evT += dt * 1000 * speed; else evT = Date.now();
  let n = 0; while (at < events.length && events[at].t <= evT) { const e = events[at++]; night.now = e.t; const late = events.length - at > 400 && !REPLAY; night.event(e, late); if (e.type && !STEP && !REPLAY && said) said.textContent = e.agent + ': ' + (e.text || ''); if (e.type || e.kind === 'commit') night.focus = night.actors.get(e.agent) || night.focus; else if (!night.focus || n++ === 0 && night.t % 7 < .5) night.focus = night.actors.get(e.agent); }
  night.now = evT; night.hour = hourOf(evT); night.update(dt); if (!skip) draw();
}
// The picture always stays whole: no name or head is ever cut off. A light shows where to look (Night.spot).
const lens = () => ({ ...view, z: 1 });
function draw() { const v = lens(), z = v.z, L = scene.L, [tx, ty, ts] = titleAt(), X = x => v.x0 + (x - view.x0) / z, Y = y => v.y0 + (y - view.y0) / z; v.title = UI ? [X(tx - ts * 4.1), Y(ty - ts * 1.2), X(tx + ts * 4.1), Y(ty + ts * .62 + L.letter * 1.7)] : null; v.floor = Y(L.steps[2] - L.steps[3] - 26); stage.signFade = clamp(1 - (z - 1.04) * 7); stage.base = { view, k, z: 1 }; stage.trackX = REPLAY ? L.steps[0] + L.steps[1] * bend(play, 0, 1) : null; stage.snailV = drag ? snailV : REPLAY && !playing ? 0 : 1.4; stage.draw(ctx, v, k * z); ctx.setTransform(k, 0, 0, k, -view.x0 * k, -view.y0 * k); stage.words8 && stage.words8(); if (UI) { if (!STEP) horn(); lettering(); } if (hover) hoverSign(); }
// A little brass horn in the corner: touch it (or press M) for sound.
const hornAt = () => { const r = 30 / view.s; return [view.x0 + view.w - r * 1.25, view.y0 + view.h - r * 1.2, r]; };
function horn() { const [x, y, r] = hornAt(), c = ctx; c.save(); c.translate(x, y); c.scale(r / 30, r / 30); c.globalAlpha = sound ? 1 : .62; c.fillStyle = 'rgba(8,20,30,.55)'; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill(); line(c, [[-14, 6], [-5, 3]], 5, '#d9b25a'); c.fillStyle = '#e9c46a'; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(4, -1, 9, -11); c.lineTo(12, 11); c.quadraticCurveTo(4, 5, -6, 6); c.fill(); if (sound) for (const i of [0, 1]) { c.strokeStyle = '#ffe9b4'; c.lineWidth = 2.4; c.beginPath(); c.arc(10, 0, 6 + i * 5 + sin(tNow * 5) * .6, -.7, .7); c.stroke(); } else line(c, [[-14, -14], [15, 15]], 3, '#e58f6a'); c.restore(); }
const toggleSound = () => { if (sound) { sound.stop(); sound = null; } else sound = makeSound(); };
function titleAt() { const [x, y, s] = scene.L.title; return [x, scene.L.W === 1080 ? Math.max(view.y0 + 128, Math.min(y, view.y0 + 210)) : view.y0 + y - 8, s]; }
function lettering() {
  const L = scene.L, [x, y0, s] = titleAt(), glowC = 'rgba(6,18,38,.5)', col = night.hour > 6.7 && night.hour < 17 ? '#20344a' : '#fdf0cf'; const o = { align: 'center', color: col, halo: night.hour > 6.7 && night.hour < 17 ? null : glowC, haloW: 20 };
  write(ctx, 'The night shift', x, y0, s, { ...o, weight: 12.5 }); const h = night.hour, hh = Math.floor(h), mm = String(Math.floor(h % 1 * 60)).padStart(2, '0'), clock = `${(hh + 11) % 12 + 1}:${mm} ${h < 5 ? 'in the night' : h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : 'at night'}`;
  write(ctx, REPLAY ? 'AI agents building a game: one real night, sped up' : 'Real AI agents, building a game right now', x, y0 + s * .62, L.letter * .92, { ...o, weight: 11 }); write(ctx, clock, x, y0 + s * .62 + L.letter * 1.25, L.letter * .92, { ...o, weight: 11, color: col === '#fdf0cf' ? '#ffd98a' : '#8a4a24' });
}
function hoverSign() { hover.T -= 1 / 60; if (hover.T <= 0 && !hover.stay) { hover = null; return; } const { x, y, text } = hover, K = scene.L.letter * .8, W = Math.min(measure(text, K), 520); const lines = wrapT(text, K, 520), w = Math.max(...lines.map(l => measure(l, K))) + 30, h = lines.length * K * 1.05 + 18, X = clamp(x, w / 2 + 14, scene.L.W - w / 2 - 14), Y = Math.max(view.y0 + h + 10, y - 40); ctx.fillStyle = 'rgba(8,16,28,.4)'; ctx.fillRect(X - w / 2 + 5, Y - h + 7, w, h); ctx.fillStyle = '#c79c66'; ctx.fillRect(X - w / 2, Y - h, w, h); lines.forEach((l, i) => write(ctx, l, X, Y - h + 9 + K * (i * 1.05 + .74), K, { align: 'center', color: '#241608' })); }
import { wrap as wrapT } from './hand.js';
const pt = e => [(e.clientX / view.s) + view.x0, (e.clientY / view.s) + view.y0], clockOf = t => { const h = hourOf(t); return `${(Math.floor(h) + 11) % 12 + 1}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; };
function pick(x, y) { let best = null, bd = 62; const cand = [...night.pieces.map(p => [p.at, `${clockOf(p.t)}, ${p.by}: ${p.text}`]), ...night.lamps.map(l => [l.at, `${clockOf(l.t)}, saved: ${l.text}`]), ...(night.crowd ? night.crowd.list.filter(j => j.text).map(j => [[j.x, night.y(scene.L.crowd[2], j.x) - (j.row ? 90 : 40)], j.text]) : [])]; for (const [p, text] of cand) if (p) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = { x: p[0], y: p[1], text, T: 5 }; } } return best; }
const scrub = x => { const L = scene.L, p = clamp(bend((x - L.steps[0]) / L.steps[1], 1, 0), 0, dur); snailV = clamp((p - play) / dur * 300, -40, 40); if (Math.abs(p - play) > dur * .0005) { const back = p < play; play = p; if (back || toEv(p) - evT > 6e5) seek(toEv(p)); } };
cv.addEventListener('pointerdown', e => { const [x, y] = pt(e); cv.focus({ preventScroll: true }); { const [hx, hy, r] = hornAt(); if (UI && Math.hypot(x - hx, y - hy) < r) return toggleSound(); } if (REPLAY && y > stage.sc.tailTop(x) - 95) { drag = true; cv.setPointerCapture(e.pointerId); scrub(x); return; } const h = pick(x, y); if (h) hover = h; else { const a = [...night.actors.values()].find(a => a.headAt && Math.hypot(a.headAt[0] - x, a.headAt[1] + 60 - y) < 80); if (a && a.task) night.say(a, a.task, 7); else if (REPLAY) playing = !playing; } });
cv.addEventListener('pointermove', e => { const [x, y] = pt(e); if (drag) return scrub(x); if (e.pointerType === 'mouse') { const h = pick(x, y); if (h) { h.stay = true; hover = h; } else if (hover && hover.stay) hover = null; cv.style.cursor = h || REPLAY && y > stage.sc.tailTop(x) - 95 ? 'pointer' : 'default'; } });
const up = () => { drag = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (e.key === 'm' || e.key === 'M') toggleSound(); if (!REPLAY) return; if (e.key === ' ') { playing = !playing; e.preventDefault(); } const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { play = clamp(play + d * dur / 60, 0, dur); seek(toEv(play)); } if (e.key === 'ArrowUp') speed = Math.min(8, speed * 2); if (e.key === 'ArrowDown') speed = Math.max(.5, speed / 2); });
addEventListener('resize', size);
async function start() {
  const src = window.HILL_REPLAY || './night.json'; let data = { events: [] }; try { data = await (await fetch(src, { cache: 'no-store' })).json(); } catch {} events = data.events;
  T0 = events.length ? events[0].t - 4000 : Date.now(); T1 = events.length ? events[events.length - 1].t + 9000 : T0 + 1; if (+Q.get('t0')) T0 = Math.max(T0, +Q.get('t0')); if (+Q.get('t1')) T1 = Math.min(T1, +Q.get('t1')); if (Q.get('speed')) speed = +Q.get('speed');
  if (REPLAY) { plan(); play = clamp(+(Q.get('from') || 0)) * dur; evT = toEv(play); } else if (STEP) { stars(); const f = Q.get('from'); evT = f ? (+f <= 1 ? lerp(T0, T1, +f) : +f) : T1; } else { stars(); evT = Date.now(); } if (Q.get('hour')) { const h = +Q.get('hour'); window.__hour = h; }
  size(); if (Q.get('hour')) { const u = night.update.bind(night); night.update = dt => { night.hour = +Q.get('hour'); u(dt); }; }
  if (Q.has('test')) (window.__night = night, window.__say = (agent, type, text, to) => night.event({ t: evT, agent, type, text, to }), window.__act = (agent, kind, file) => night.event({ t: evT, agent, kind, file }));
  if (!REPLAY && !STEP) { const es = new EventSource('./events'); es.onmessage = m => { const e = JSON.parse(m.data); let i = events.length; while (i > at && events[i - 1].t > e.t) i--; events.splice(i, 0, e); if (e.type) { stars(); stage.order8 = order8; } }; }
  window.__step = (dt, skip) => step(dt, skip); window.__info = () => ({ play, dur, evT, n: events.length }); if (STEP) { step(0); return; }
  let last = performance.now(); const loop = now => { requestAnimationFrame(loop); if (!REPLAY && now - last < 30) return; const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; step(dt); }; requestAnimationFrame(loop);
}
start();
