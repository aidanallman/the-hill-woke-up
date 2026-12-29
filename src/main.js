import { UI } from './ui/ui.js';
import { Input } from './game/input.js';
import { memory, remember } from './game/save.js';
import { WORDS } from './ui/words.js';

const params = new URLSearchParams(location.search), stepping = params.has('step'), canvas = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, ui = new UI(document.getElementById('ui'), { reduced }), input = new Input(canvas);
ui.setMuted(memory.muted); if (params.get('hud') === '0') document.getElementById('ui').style.visibility = 'hidden';
let game = null, early = false;
// the title is up before the hill has finished getting dressed
const skip = params.has('skipwake') || (params.get('stage') && params.get('stage') !== 'meadow');
if (!skip) ui.set('title');
const idle = { roll: 0, rollRate: 0, lean: 0, screenTilt: 0, level: 0, alarm: 0, hillAt: null };
let raf = 0, last = 0; const early1 = n => { if (game) return; const dt = Math.min(0.05, (n - last) / 1000 || 0); last = n; ui.update(dt, idle); raf = requestAnimationFrame(early1); }; if (!stepping) raf = requestAnimationFrame(early1);

const share = async () => {
  const r = game.result, url = location.href.split(/[?#]/)[0], text = 'The hill woke up with the village still on it. ' + (!r.won ? `I got ${r.aboard} of them ${Math.round(r.way * 100)}% of the way to the sea.` : r.aboard > r.start ? `We left with ${r.start} and got to the sea with ${r.aboard}.` : `${r.aboard} of ${r.start} made it to the sea.`);
  const cv = ui.card.cv, blob = await new Promise(ok => cv.toBlob(ok, 'image/png')), file = blob && new File([blob], 'the-hill-woke-up.png', { type: 'image/png' });
  if (navigator.share) { try { await navigator.share(file && navigator.canShare && navigator.canShare({ files: [file] }) ? { files: [file], text, url, title: 'The Hill Woke Up' } : { text, url, title: 'The Hill Woke Up' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + ' ' + url); } catch { const t = document.createElement('textarea'); t.value = text + ' ' + url; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); } ui.b.share.say(WORDS.copied); setTimeout(() => ui.b.share.say(WORDS.share), 2200);
};
const save = () => ui.card.cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'the-hill-woke-up.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
const mute = () => { remember({ muted: !memory.muted }); ui.setMuted(memory.muted); if (game) game.sound.setMuted(memory.muted); };
const restart = () => { if (game && game.run.phase !== 'title' && game.run.phase !== 'waking') game.again(); };
Object.assign(ui.on, { resume: () => game.resume(), restart, again: () => game.again(), wander: () => game.wanderOff(), land: () => game.land(), share, save, sound: mute, pause: () => game && game.pause() });
input.on.press.push(e => {
  if (!game) { early = true; return; } if (ui.row.length && (e.pad || e.code === 'Enter' || e.code === 'Space')) { if (ui.modeT > 0.6) ui.b[ui.row[0]].el.click(); return; } game.press(e);
});
input.on.pause.push(() => game && game.togglePause()); input.on.restart.push(restart); input.on.sound.push(mute);
addEventListener('blur', () => game && game.pause()); document.addEventListener('visibilitychange', () => { if (document.hidden && game) game.pause(); });
addEventListener('resize', () => { ui.resize(); if (game) game.resize(); });

// the watchman in index.html starts over when something never arrives. Here we only tell him how it is going
const door = window.__door || { beat() {}, up() {}, again() {}, fail() {} }; door.beat();
function sorry(text) { if (document.querySelector('.fail')) return; const d = document.createElement('div'); d.className = 'fail'; d.textContent = text; document.getElementById('ui').append(d); }
try {
  const { Game } = await import('./game/game.js'); const g = window.__g0 = new Game({ canvas, ui, input, params, reduced }); await g.load(); game = g; door.up(); cancelAnimationFrame(raf); document.body.classList.add('ready');
  window.__step = (dt, skipRender) => { game.step(dt, skipRender); }; Object.defineProperty(window, '__game', { get: () => game.state() }); if (params.has('dev')) window.__dev = game;
  if (early) game.press();
  if (!stepping) { let was = -1; game.renderer.setAnimationLoop(now => { const ms = was < 0 ? 16.7 : Math.max(0, now - was); was = Math.max(was, now); // the first frame can be stamped before this line ran: time must never run backwards, the springs explode
      if (document.hidden) return; game.measure(ms); game.step(Math.min(0.05, ms / 1000)); }); }
} catch (e) {
  console.error(e); const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (gl) door.again(); else { door.up(); sorry('The hill will not wake up in this browser. It needs WebGL 2, so try a newer one.'); }
}
