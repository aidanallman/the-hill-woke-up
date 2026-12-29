#!/usr/bin/env node
// Deterministic screenshots and clips. Pages opened with ?step pause their own clock and expose
// window.__step(dtSeconds) which advances the sim by dt and renders one frame. That makes captures
// exact however busy the machine is.
//
//   node tools/shot.mjs --url "http://localhost:5210/lab/dragon.html" --at 0.5,2,4 --out shots/dragon
//   node tools/shot.mjs --url ... --dur 6 --fps 30 --mp4 shots/fly.mp4
//   flags: --w --h --dpr --mobile  --sheet (tile the --at frames into one image)
//          --js "expression" run after load   --jsat "2:expr;5:expr" run at sim times  --simfps 60   --webp 70 (one still, saved as out.webp)
import { launch } from './browser.mjs';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
const a = {}; const v = process.argv.slice(2);
for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[i + 1] === undefined || v[i + 1].startsWith('--') ? true : v[++i];
const w = +(a.w || 1280), h = +(a.h || 720), dpr = +(a.dpr || 1), simfps = +(a.simfps || 60);
const url = new URL(a.url); url.searchParams.set('step', '1');
const { browser, page, problems } = await launch({ w, h, dpr, mobile: !!a.mobile });
try {
  // Fail fast: a broken page must not hold the shared browser slot.
  await page.goto(url.href, { waitUntil: 'load', timeout: 60000 });
  const broke = new Promise((_, no) => { const h = setInterval(() => { const p = problems.find(x => /pageerror|Failed to (load|fetch)|500/.test(x)); if (p) { clearInterval(h); setTimeout(() => no(new Error('page is broken: ' + p)), 1500); } }, 300); h.unref?.(); });
  broke.catch(() => {});
  await Promise.race([page.waitForFunction(() => typeof window.__step === 'function', { timeout: 60000 }), broke]);
  if (!a.mp4) setTimeout(() => { console.error('gave up after 150 s so the others can have the browser'); browser.close().finally(() => process.exit(1)); }, 150000).unref();
  if (a.js) await page.evaluate(a.js);
  const cues = a.jsat ? a.jsat.split(';').map(s => { const i = s.indexOf(':'); return { t: +s.slice(0, i), js: s.slice(i + 1), done: false }; }) : [];
  let t = 0;
  const go = async to => { while (t < to - 1e-6) { for (const c of cues) if (!c.done && t >= c.t - 1e-6) { c.done = true; await page.evaluate(c.js); }
    const next = cues.filter(c => !c.done).reduce((m, c) => Math.min(m, c.t), to); const n = Math.max(1, Math.min(30, Math.round((Math.max(next, t + 1 / simfps) - t) * simfps)));
    await page.evaluate((n, dt) => { for (let i = 0; i < n; i++) window.__step(dt, i < n - 1); }, n, 1 / simfps); t += n / simfps; } };
  if (a.mp4) {
    const fps = +(a.fps || 30), dur = +(a.dur || 5), from = +(a.from || 0); mkdirSync(dirname(a.mp4), { recursive: true });
    await go(from);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', a.png ? 'png' : 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', String(a.crf || 18), '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', a.mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = 0; f < dur * fps; f++) { await go(from + (f + 1) / fps); const buf = await page.screenshot(a.png ? { type: 'png' } : { type: 'jpeg', quality: 96 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('wrote', a.mp4);
  } else {
    const at = String(a.at || '1').split(',').map(Number), out = a.out || 'shots/shot'; mkdirSync(dirname(out), { recursive: true }); const files = [];
    for (const s of at) { await go(s); const f = a.webp ? `${out}.webp` : `${out}-${String(s).padStart(5, '0')}.png`; await page.screenshot(a.webp ? { path: f, type: 'webp', quality: +a.webp } : { path: f }); files.push(f); }
    if (a.sheet && files.length > 1) { const cols = +(a.cols || Math.ceil(Math.sqrt(files.length))), rows = Math.ceil(files.length / cols); const args = ['-y', '-loglevel', 'error']; files.forEach(f => args.push('-i', f)); const sw = Math.min(w * dpr, Math.floor(1920 / cols));
      args.push('-filter_complex', files.map((_, i) => `[${i}]scale=${sw}:-2[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${files.length}:fill=black:layout=` + files.map((_, i) => { const c = i % cols, r = Math.floor(i / cols); return (c ? Array(c).fill('w0').join('+') : '0') + '_' + (r ? Array(r).fill('h0').join('+') : '0'); }).join('|'), '-frames:v', '1', '-update', '1', `${out}-sheet.png`); execFileSync('ffmpeg', args); files.forEach(f => rmSync(f)); console.log('wrote', `${out}-sheet.png`); }
    else console.log('wrote', files.join(' '));
  }
} finally { if (problems.length) console.log('PAGE PROBLEMS:\n' + [...new Set(problems)].slice(0, 12).join('\n')); await browser.close(); }
