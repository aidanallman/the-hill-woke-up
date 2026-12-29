#!/usr/bin/env node
// Four people play the whole game with real mouse events, faster than real time. They see what a player sees, nothing more.
//   node tools/autoplay.mjs [tries] [gentle] [skilled] [thrash] [rest] [--seeds 1,2,3] [--w 390 --h 844] [--short] [-v]
// tries    reaches for whoever is nearest, half a second late, a bit off, forgets about danger until it is close
// gentle   slow and smooth from side to side, roughly toward people. --short stops everybody at 1:02
// skilled  looks ahead, goes round things, eases off when they start to slide
// thrash   full left, full right, all the time
// rest     pokes the hill once and leaves the finger in the middle
// One browser for all of them. Prints one line each and the longest wait without anything to steer for.
import { launch } from './browser.mjs';
import { rng } from '../src/shared/rng.js';
import { BRAINS, across, hand, nearest, rel } from './players.mjs';
const v = process.argv.slice(2), a = {}, who = []; for (let i = 0; i < v.length; i++) if (v[i] === '-v' || v[i] === '--short') a[v[i].replace(/-/g, '')] = true; else if (v[i].startsWith('--')) a[v[i].slice(2)] = v[++i]; else who.push(v[i]);
const w = +(a.w || 390), h = +(a.h || 844), R = Math.min(w * 0.34, h * 0.5);
const { browser, page, problems } = await launch({ w, h }); await page.evaluateOnNewDocument(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
for (const name of who.length ? who : Object.keys(BRAINS)) for (const seed of String(a.seeds || '1').split(',').map(Number)) {
  const m = { r: rng(seed * 31 + name.length) }, rows = []; let last = '', n = 0, idle = 0, worst = 0, worstAt = 0, at60 = null, at45 = null;
  try {
    await page.goto(`${a.url || 'http://localhost:5210/'}?step&dev&quality=low&seed=${seed}`, { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction(() => window.__step, { timeout: 120000 });
    const step = () => page.evaluate(() => { for (let i = 0; i < 15; i++) __step(1 / 60, i < 14 || (window.__n = (window.__n || 0) + 1) % 12 !== 0); return __game; });
    await page.mouse.move(w / 2, h * 0.47); let g = await step(); await page.mouse.down(); await page.mouse.up();
    while (n++ < 1400) {
      if (g.phase === 'play') { const q = BRAINS[name](g, m); await page.mouse.move(Math.round(w / 2 + across(q.x) * R), Math.round(h * 0.47 - hand(q.y) * h * 0.36)); }
      if (a.then && g.t >= +a.when && !m.did) { m.did = 1; await page.evaluate(a.then); }
      g = await step(); const something = nearest(g, 330) || g.dangers.some(d => d.x === undefined || rel(g.flight, d).a > 0 && rel(g.flight, d).a < 330); if (g.phase === 'play' && g.t > 12) { idle = something ? 0 : idle + 0.25; if (idle > worst) { worst = idle; worstAt = g.t; } } if (at45 === null && g.t >= 45) at45 = g.aboard; if (at60 === null && g.t >= 60) at60 = g.aboard; if (a.short && g.t > 62) break;
      if (g.stage !== last) { rows.push(`${g.stage} t${g.t.toFixed(0)} aboard ${g.aboard} fell ${g.fell} caught ${g.caught} hits ${g.hits.length}`); last = g.stage; }
      if (g.over && (g.phase === 'card' || g.phase === 'lost')) break;
    }
    console.log(`${name.padEnd(8)} seed ${seed}  ${g.won ? 'home' : g.over ? 'LOST' : 'stopped'} at ${g.t.toFixed(0)} s with ${g.aboard}. At 0:45 ${at45 ?? '-'}, at 1:00 ${at60 ?? '-'}. Caught ${g.caught}, fell ${g.fell}, hits ${g.hits.length} (${g.hits.join(' ')}), close ${g.near}, best row ${g.bestRow}. Longest empty ${worst} s at ${worstAt.toFixed(0)}`);
    if (a.v) { for (const r of rows) console.log('     ' + r); console.log('     ' + g.moments.map(m => m.t.toFixed(0) + ' ' + m.type).join(', ')); }
  } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 300)); }
  if (problems.length) { console.log('PAGE PROBLEMS', [...new Set(problems)].slice(0, 6)); problems.length = 0; }
}
await browser.close(); process.exit(0);
