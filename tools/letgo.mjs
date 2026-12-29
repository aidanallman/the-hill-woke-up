#!/usr/bin/env node
// Plays for a while, then lets go for good. Does the flight still need a player?
//   node tools/letgo.mjs --url http://localhost:5219/ --seeds 1,2,3 --who tries,skilled,zigzag --at 43,75,110
import { launch } from './browser.mjs'; import { BRAINS, across, hand } from './players.mjs'; import { rng } from '../src/shared/rng.js';
const v = process.argv.slice(2), a = {}; for (let i = 0; i < v.length; i += 2) a[v[i].slice(2)] = v[i + 1];
const list = (s, d) => (s || d).split(','), w = 390, h = 844, R = Math.min(w * .34, h * .5), { browser, page } = await launch({ w, h }); let won = 0, n = 0;
try { for (const at of list(a.at, '43').map(Number)) for (const who of list(a.who, 'tries,skilled')) for (const seed of list(a.seeds, '1,2,3').map(Number)) {
  await page.goto(`${a.url || 'http://localhost:5210/'}?step&quality=low&seed=${seed}`, { waitUntil: 'load' }); await page.waitForFunction(() => window.__step);
  const m = { r: rng(seed * 31 + who.length) }, step = k => page.evaluate(k => { for (let i = 0; i < k; i++) window.__step(1 / 60, true); return window.__game; }, k);
  let g = await step(30), held = null, i = 0; const say = []; await page.mouse.move(w / 2, h * .47); await page.mouse.down(); await page.mouse.up();
  while (i++ < 1000 && !g.over && g.phase !== 'settled' && g.phase !== 'card') { if (g.phase === 'play' && g.t < at) { const q = who === 'zigzag' ? { x: Math.sin(g.t * 1.05), y: 0 } : BRAINS[who](g, m); await page.mouse.move(Math.round(w / 2 + across(q.x) * R), Math.round(h * .47 - hand(q.y) * h * .36)); } else if (g.t >= at && held === null) { held = g.aboard; await page.mouse.move(w / 2, h * .47); } g = await step(15); if (i % 60 === 0) say.push(g.aboard); }
  n++; if (g.phase !== 'lost') won++; console.log(`${who} seed ${seed}, let go at ${at} s with ${held}: ${g.phase === 'lost' ? 'lost' : 'HOME'} at ${g.t.toFixed(0)} s with ${g.aboard}, hits ${g.hits.length}, caught ${g.caught}, fell ${g.fell}   every 15 s: ${say.join(' ')}`);
} } finally { await browser.close(); } console.log(`${won} of ${n} got home after letting go`);
