#!/usr/bin/env node
// The trailer: 34 seconds, 1080 x 1920, made from whatever build is being served. Shot list in docs/briefs/trailer.md,
// music times in docs/trailer-cue.md. What happens in each shot is in tools/trailer/shots.js, which runs inside the page.
//
//   node tools/trailer.mjs                      everything, full size, 30 frames a second, with music
//   node tools/trailer.mjs --draft              half size, quicker
//   node tools/trailer.mjs --shot 5             that shot again (all its parts), then the whole film is put together from the pieces kept
//   node tools/trailer.mjs --shot 9b,10         several
//   node tools/trailer.mjs --look "3:0,1,2;9a:0.5,1"   no film: sheets of stills, seconds into each shot, to judge the picture
//   --url http://localhost:5210/   which build     --out file.mp4     --fps 30     
// No frames are kept, only one film per shot in qa/out/trailer, so a single shot can be made again and put back.
// For the final, point --url at a finished build: the dev server serves files while somebody is still changing them.
import { launch } from './browser.mjs';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
process.setMaxListeners(60); const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), a = {}, v = process.argv.slice(2);
for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[i + 1] === undefined || v[i + 1].startsWith('--') ? true : v[++i];
const draft = !!a.draft, W = draft ? 540 : 1080, H = W * 16 / 9, FPS = +(a.fps || 30), url = a.url || 'http://localhost:5210/', PIECES = join(ROOT, 'qa/out/trailer', draft ? 'draft' : 'full'), MUSIC = join(ROOT, 'deliverables/raw/trailer-music.wav');
const out = a.out || join(ROOT, 'deliverables/raw', draft ? 'trailer-draft.mp4' : 'trailer.mp4'); mkdirSync(PIECES, { recursive: true }); mkdirSync(dirname(out), { recursive: true });

// name, from, to (seconds in the film), the page it needs
export const SHOTS = [['1', 0, 3], ['2', 3, 6], ['3', 6, 9], ['4', 9, 14.5], ['5', 14.5, 18.6], ['6', 18.6, 20], ['7', 20, 23], ['8', 23, 24], ['9a', 24, 25.7667], ['9b', 25.7667, 27.5], ['9c', 27.5, 29.2667], ['9d', 29.2667, 31], ['10', 31, 34]];
const f0 = t => Math.round(t * FPS), pick = String(a.shot || '').split(',').filter(Boolean), chosen = SHOTS.filter(([n]) => !pick.length || a.shot === true || pick.some(p => n === p || n.replace(/[a-z]/, '') === p));
const strip = f => readFileSync(join(ROOT, f), 'utf8').replace(/^export /gm, '');

async function open() { const { browser, page, problems } = await launch({ w: 540, h: 960 }); const kill = setTimeout(() => { console.error('this took too long, letting go of the browser'); browser.close().finally(() => process.exit(1)); }, +(a.patience || 280) * 1000);
  await page.evaluateOnNewDocument(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; }); // a file saved next door must not reload us in the middle of a shot
  return { page, problems, close: async () => { clearTimeout(kill); const P = [...new Set(problems)]; if (P.length) console.log('  page said:', P.slice(0, 6).join('\n  ')); await browser.close(); } }; }
// A fresh game for every shot. Shots that need luck (two friends caught in four seconds) play ahead first, then start over and film what they found.
async function stage(p, name, from, variant) {
  const cw = name === '5' ? 432 : 540, { page, problems } = p; await page.setViewport({ width: cw, height: cw * 16 / 9, deviceScaleFactor: W / cw });
  const fresh = async () => { problems.length = 0; const q = new URL(url); q.search = '?step&dev&quality=high&seed=' + (a.seed || 1); await page.goto(q.href, { waitUntil: 'load', timeout: 60000 });
    let tick; const broke = new Promise((_, no) => { tick = setInterval(() => { const e = problems.find(x => /pageerror/.test(x)); if (e) no(new Error('the page is broken: ' + e)); }, 300); }); broke.catch(() => {}); await Promise.race([page.waitForFunction(() => window.__step && window.__dev, { timeout: 90000 }), broke]); clearInterval(tick);
    await page.evaluate(`window.__hand = (() => { ${strip('live/public/hand.js')}; return { write, measure }; })(); document.head.insertAdjacentHTML('beforeend', '<style>#door{display:none!important}#scene{opacity:1!important;transition:none!important}</style>'); window.__players = (() => { ${strip('tools/players.mjs')}; return { BRAINS, across, hand }; })();`); await page.evaluate(readFileSync(join(HERE, 'trailer/shots.js'), 'utf8')); };
  await fresh(); let plan = await page.evaluate((n, v) => __trailer.scan(n, v), name, variant);
  if (Array.isArray(plan)) { const real = []; for (const p of plan) { await fresh(); const q = await page.evaluate((n, p) => __trailer.check(n, p), name, p); console.log('  ' + [p.stage, p.at, p.side, p.off, p.bold, 'score', p.v.toFixed(1), p.note, 'caught', p.caught.join(' ')].join(' ') + (q ? ' again ' + q.v.toFixed(1) : ' did not happen again')); if (q) real.push(q); if (!variant && q && q.v > p.v - 0.8) break; } real.sort((x, y) => y.v - x.v); plan = real[variant | 0] || real[0]; if (!plan) throw new Error('no good moment found'); }
  if (plan) { console.log('  found', JSON.stringify(plan).slice(0, 300)); await fresh(); }
  const note = await page.evaluate((...q) => __trailer.begin(...q), name, f0(from) / FPS, FPS, plan, variant); if (note) console.log('  ' + note);
}
const grab = page => page.screenshot({ type: 'jpeg', quality: 97 });

async function film([name, from, to]) {
  const t0 = Date.now(), p = await open(), t1 = Date.now(), n = f0(to) - f0(from), file = join(PIECES, name + '.mp4');
  try { await stage(p, name, from);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${W}:${H}:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-crf', draft ? '16' : '12', '-preset', 'fast', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-video_track_timescale', '15360', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i++) { await p.page.evaluate(i => __trailer.frame(i), i); const b = await grab(p.page); if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  } finally { await p.close(); }
  console.log(`shot ${name}: ${n} frames in ${((Date.now() - t1) / 1000).toFixed(0)} s, after ${((t1 - t0) / 1000).toFixed(0)} s in the queue`);
}
async function look(jobs) {
  const p = await open(), dir = join(ROOT, 'qa/out/trailer/look'); mkdirSync(dir, { recursive: true });
  try { for (const j of jobs) { const [which, at] = j.split(':'), [name, variant] = which.split('~'), s = SHOTS.find(q => q[0] === name), files = []; await stage(p, name, s[1], variant); let i = -1;
    for (const t of at.split(',').map(Number)) { const to = Math.round(t * FPS); while (i < to) { const k = Math.min(to, i + 20); await p.page.evaluate((x, y, last) => { for (let j = x; j <= y; j++) __trailer.frame(j, j < last); }, i + 1, k, to); i = k; } const f = join(dir, `${name}-${files.length}.jpg`); writeFileSync(f, await grab(p.page)); files.push(f); }
    sheet(files, join(dir, which + '.jpg'), +(a.cols || Math.min(files.length, 5)), +(a.tile || 380)); files.forEach(f => rmSync(f)); }
  } finally { await p.close(); }
}
function sheet(files, to, cols, tile) { const arg = ['-y', '-loglevel', 'error']; files.forEach(f => arg.push('-i', f)); const n = files.length, L = files.map((_, i) => { const c = i % cols, r = Math.floor(i / cols); return `${c * (tile + 4)}_${r * (Math.round(tile * 8 / 9) * 2 + 4)}`; });
  arg.push('-filter_complex', files.map((_, i) => `[${i}]scale=${tile}:-2[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + (n > 1 ? `xstack=inputs=${n}:fill=black:layout=${L.join('|')}` : 'null'), '-frames:v', '1', '-update', '1', '-q:v', '3', to); execFileSync('ffmpeg', arg); console.log('look at', to); }

if (a.look) { await look(String(a.look).split(';')); process.exit(0); }
if (!a.join) for (const s of chosen) await film(s);
const missing = SHOTS.filter(([n]) => !existsSync(join(PIECES, n + '.mp4'))).map(s => s[0]); if (missing.length) { console.log('not joined yet, still to film: ' + missing.join(' ')); process.exit(0); }
const list = join(PIECES, 'list.txt'); writeFileSync(list, SHOTS.map(([n]) => `file '${n}.mp4'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', MUSIC, '-map', '0:v', '-map', '1:a', '-t', '34', '-c:v', 'libx264', '-crf', draft ? '20' : '17', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', String(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', out]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', 'fps=1:start_time=0,scale=212:-2,tile=12x3', '-frames:v', '1', '-update', '1', '-q:v', '3', join(PIECES, 'sheet.jpg')]); console.log('film', out, '\nsheet', join(PIECES, 'sheet.jpg')); process.exit(0);
