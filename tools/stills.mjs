#!/usr/bin/env node
// Clean pictures of the game as a player sees it, from one skilled flight on the frozen clock. Picks nothing: saves many, a person chooses.
//   node tools/stills.mjs --url http://localhost:5219/ --shape laptop|phone --seed 1 --out qa/out/stills-laptop [--at 0,2.2,4,9,...] [--every 6]
import { launch } from './browser.mjs'; import { BRAINS, across, hand } from './players.mjs'; import { rng } from '../src/shared/rng.js'; import { mkdirSync, rmSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
const v = process.argv.slice(2), a = {}; for (let i = 0; i < v.length; i += 2) a[v[i].slice(2)] = v[i + 1];
const phone = a.shape === 'phone', w = phone ? 405 : 1280, h = phone ? 720 : 720, dpr = phone ? 2.6667 : 1.5, R = Math.min(w * .34, h * .5), seed = +(a.seed || 1), out = a.out || 'qa/out/stills', every = +(a.every || 6), extra = (a.at || '1.2,2.2,3.4,4.6,5.8,7.2').split(',').map(Number);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); const { browser, page, problems } = await launch({ w, h, dpr }); let n = 0;
try {
  await page.goto(`${a.url || 'http://localhost:5210/'}?step&quality=high&pr=${dpr}&seed=${seed}`, { waitUntil: 'load' }); await page.waitForFunction(() => window.__step);
  const step = k => page.evaluate(k => { for (let i = 0; i < k; i++) window.__step(1 / 60, i !== k - 1); return window.__game; }, k), snap = async t => { await page.screenshot({ path: join(out, `${String(Math.round(t * 10)).padStart(4, '0')}.png`) }); n++; };
  let g = await step(150); await snap(0); const m = { r: rng(seed * 31 + 7) }; await page.mouse.move(w / 2, h * .47); await page.mouse.down(); await page.mouse.up(); const due = [...extra]; let next = 9, done = 0;
  for (let i = 0; i < 1400 && done < 24; i++) { if (g.phase === 'play') { const q = BRAINS.skilled(g, m); await page.mouse.move(Math.round(w / 2 + across(q.x) * R), Math.round(h * .47 - hand(q.y) * h * .36)); } g = await step(12); if (due.length && g.t >= due[0]) { due.shift(); await snap(g.t); } else if (g.t >= next || g.over) { next = g.t + (g.over ? 1 : every); await snap(g.t + (g.over ? done / 10 : 0)); } if (g.over) done++; }
} finally { await browser.close(); }
const files = readdirSync(out), bad = files.filter(f => statSync(join(out, f)).size < 60000); console.log(`${n} taken, ${files.length} on disk, ${bad.length} suspiciously small`, problems.slice(0, 3));
