#!/usr/bin/env node
// One of the players flies and we take pictures on the way, tiled into one sheet.
//   node tools/film.mjs gentle --seed 2 --from 11 --to 40 --every 1 --out shots/film [--w 390 --h 844] [--cols 6] [--until lost] [--url ...]
import { launch } from './browser.mjs';
import { rng } from '../src/shared/rng.js';
import { BRAINS, across, hand } from './players.mjs';
import { mkdirSync, rmSync } from 'node:fs'; import { dirname } from 'node:path'; import { execFileSync } from 'node:child_process';
const v = process.argv.slice(2), a = {}; let who = 'gentle'; for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[++i]; else who = v[i];
const w = +(a.w || 390), h = +(a.h || 844), R = Math.min(w * 0.34, h * 0.5), seed = +(a.seed || 1), from = +(a.from || 11), to = +(a.to || 40), every = +(a.every || 1), out = a.out || 'shots/film', port = h > w;
mkdirSync(dirname(out), { recursive: true }); const { browser, page, problems } = await launch({ w, h }), files = [], m = { r: rng(seed * 31 + who.length) }; setTimeout(() => { console.error('gave up'); browser.close().finally(() => process.exit(1)); }, 175000).unref();
await page.evaluateOnNewDocument(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
await page.goto(`${a.url || 'http://localhost:5210/'}?step&dev&quality=${a.quality || 'mid'}&seed=${seed}`, { waitUntil: 'load', timeout: 60000 }); await Promise.race([page.waitForFunction(() => window.__step, { timeout: 60000 }), (async () => { while (!problems.some(p => /pageerror|Syntax|Failed/.test(p))) await new Promise(r => setTimeout(r, 300)); console.log(problems); await browser.close(); process.exit(1); })()]);
const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) __step(1 / 60, i < n - 1); return __game; }, n);
await page.mouse.move(w / 2, h * 0.47); let g = await step(20), next = from, T = 0; await page.mouse.down(); await page.mouse.up(); if (a.js) await page.evaluate(a.js);
for (let n = 0; n < 1500 && T < to; n++) { if (g.phase === 'play' && who !== 'none') { const q = BRAINS[who](g, m); await page.mouse.move(Math.round(w / 2 + across(q.x) * R), Math.round(h * 0.47 - hand(q.y) * h * 0.36)); }
  if (a.then && T >= +a.when) { await page.evaluate(a.then); a.then = null; }
  const k = T + 0.25 > next ? Math.max(1, Math.round((next - T) * 60)) : 15; g = await step(k); T += k / 60; if (T >= next - 1e-3) { const f = `${out}-${files.length}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); next += every; } if (g.over && g.phase !== 'landing' && a.until === 'over') break; }
const cols = +(a.cols || (port ? 6 : 3)), sw = Math.floor(1980 / cols), args = ['-y', '-loglevel', 'error']; if (files.length === 1) { console.log(files[0]); await browser.close(); process.exit(0); } files.forEach(f => args.push('-i', f)); args.push('-filter_complex', files.map((_, i) => `[${i}]scale=${sw}:-2[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${files.length}:fill=black:layout=` + files.map((_, i) => { const c = i % cols, r = Math.floor(i / cols); return (c ? Array(c).fill('w0').join('+') : '0') + '_' + (r ? Array(r).fill('h0').join('+') : '0'); }).join('|'), '-frames:v', '1', '-update', '1', out + '.jpg'); execFileSync('ffmpeg', args); files.forEach(f => rmSync(f));
console.log(out + '.jpg', files.length, 'frames, t', g.t.toFixed(1), g.phase, 'aboard', g.aboard, 'caught', g.caught, 'fell', g.fell, g.hits.join(' ')); if (problems.length) console.log('PROBLEMS', [...new Set(problems)].slice(0, 5)); await browser.close(); process.exit(0);
