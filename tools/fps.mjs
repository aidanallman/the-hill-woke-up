#!/usr/bin/env node
// Real frame rate on the real clock, stretch by stretch, with a trying pair of hands on the mouse or finger spot.
//   node tools/fps.mjs --url http://localhost:5219/ [--shape laptop|phone] [--seed 1] [--hands skilled]
// Counts every animation frame the page gets. Prints one row per stretch: frames a second, slowest one in a hundred, longest gap, load.
import { launch } from './browser.mjs'; import { loadavg, cpus } from 'node:os';
import { BRAINS, across, hand } from './players.mjs'; import { rng } from '../src/shared/rng.js';
const v = process.argv.slice(2), a = {}; for (let i = 0; i < v.length; i += 2) a[v[i].slice(2)] = v[i + 1];
const phone = a.shape === 'phone', w = phone ? 390 : 1440, h = phone ? 844 : 900, dpr = phone ? 3 : 2, seed = +(a.seed || 1), who = a.hands || 'skilled', R = Math.min(w * 0.34, h * 0.5);
const { browser, page, problems } = await launch({ w, h, dpr }); const load0 = loadavg()[0].toFixed(1);
try {
  await page.goto(`${a.url || 'http://localhost:5210/'}?seed=${seed}`, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.classList.contains('ready') && window.__game, { timeout: 60000 }); await new Promise(r => setTimeout(r, 5000));
  await page.evaluate(() => { const S = window.__f = {}; let was = 0; const loop = t => { requestAnimationFrame(loop); const k = window.__k || 'title'; if (was) (S[k] ||= []).push(t - was); was = t; }; requestAnimationFrame(loop); });
  const look = () => page.evaluate(() => { const g = window.__game; window.__k = g.phase === 'play' ? g.stage : g.phase; return g; });
  await new Promise(r => setTimeout(r, 4000)); await page.mouse.move(w / 2, h * 0.47); await page.mouse.down(); await page.mouse.up();
  const m = { r: rng(seed * 31 + who.length) }, t0 = Date.now(); let g, pr = new Set();
  while (Date.now() - t0 < 270000) { g = await look(); pr.add((+g.pr).toFixed(2)); if (g.phase === 'card' || g.phase === 'lost') break; if (g.phase === 'play') { const q = BRAINS[who](g, m); await page.mouse.move(Math.round(w / 2 + across(q.x) * R), Math.round(h * 0.47 - hand(q.y) * h * 0.36)); } await new Promise(r => setTimeout(r, 120)); }
  const S = await page.evaluate(() => window.__f); console.log(`${phone ? 'phone' : 'laptop'} shape ${w}x${h} at ${dpr}x, quality ${g.quality}, sharpness used ${[...pr].join(' ')}, ended ${g.phase} with ${g.aboard}, load ${load0} to ${loadavg()[0].toFixed(1)} on ${cpus().length} cores`);
  const row = (n, d) => { const s = [...d].sort((x, y) => x - y), sum = d.reduce((x, y) => x + y, 0); console.log(`${n.padEnd(10)} ${(d.length / sum * 1000).toFixed(1).padStart(6)} fps  slowest 1% ${s[Math.floor(s.length * 0.99)].toFixed(1).padStart(6)} ms  longest ${s.at(-1).toFixed(0).padStart(5)} ms  over 25 ms ${(s.filter(x => x > 25).length / s.length * 100).toFixed(1)}%  ${(sum / 1000).toFixed(0)} s`); };
  for (const [k, d] of Object.entries(S)) if (d.length > 20) row(k, d); row('all', Object.values(S).flat()); if (problems.length) console.log('PAGE PROBLEMS', [...new Set(problems)].slice(0, 5));
} finally { await browser.close(); }
