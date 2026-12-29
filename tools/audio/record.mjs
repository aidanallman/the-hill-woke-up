#!/usr/bin/env node
// Flies the real game silently in ?step and saves every sound it asked for, ready for render.mjs --log.
//   node tools/audio/record.mjs --out shots/audio/run.json --dur 270 --lean 0.35
import { launch } from '../browser.mjs'; import { writeFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path';
const a = {}, v = process.argv.slice(2); for (let i = 0; i < v.length; i += 2) a[v[i].slice(2)] = v[i + 1]; const dur = +(a.dur || 60), out = a.out || 'shots/audio/run.json';
const { browser, page, problems } = await launch({ w: 480, h: 300 }); await page.evaluateOnNewDocument(() => { window.WebSocket = class { constructor() { this.readyState = 0; } addEventListener() {} removeEventListener() {} send() {} close() {} }; });
try {
  await page.goto(`http://localhost:5210/?step&dev&quality=low${a.query ? '&' + a.query : ''}`, { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction('window.__dev && window.__step', { timeout: 120000 }); await page.evaluate(() => window.__dev.sound.load('high'));
  let t = 0, seen = ''; await page.evaluate(() => { for (let i = 0; i < 180; i++) __step(1 / 60, true); __dev.press(); });
  while (t < dur) { const s = await page.evaluate((lean, t0) => { for (let i = 0; i < 300; i++) { const t = t0 + i / 60; if (t > 12) { const I = __dev.input, q = Math.sin(t * 0.62) * lean * (0.6 + 0.4 * Math.sin(t * 0.13)); const u = I.update.bind(I); I.update = d => { u(d); I.x = q; }; __step(1 / 60, true); delete I.update; } else __step(1 / 60, true); } return __game; }, +(a.lean || 0.3), t); t += 5; if (s.stage + s.phase !== seen) { seen = s.stage + s.phase; console.log(`${t} s  ${s.stage} ${s.phase} aboard ${s.aboard} height ${s.flight.y.toFixed(0)}`); } }
  const log = await page.evaluate(() => __dev.sound.a.log); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(log)); const n = {}; for (const e of log) if (e.m !== 'air') { const k = e.m === 'play' ? e.name : e.m + ':' + (e.name || e.in); n[k] = (n[k] || 0) + 1; } console.log(JSON.stringify(n));
} catch (e) { problems.push(e.message); } finally { await browser.close(); } if (problems.length) console.log('problems', problems.slice(0, 5));
