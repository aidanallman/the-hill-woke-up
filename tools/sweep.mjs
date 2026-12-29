#!/usr/bin/env node
// Who loses, who gets home: many runs in one browser, no pictures, real input events.
//   node tools/sweep.mjs [asleep] [keys] [thumb] [gentle] [third] [--seeds 1,2,3,4,5] [--only phone|laptop]
// asleep  one press, then hands off      keys  arrow keys held hard, changing side every second or two (laptop)
// thumb   the same with a finger         gentle  slow lazy weaves      third  mouse parked by turns at 30 and 70 percent of the width
import { launch } from './browser.mjs'; import { rng } from '../src/shared/rng.js';
const v = process.argv.slice(2), opt = k => { const i = v.indexOf('--' + k); return i < 0 ? null : v[i + 1]; }, seeds = (opt('seeds') || '1,2,3,4,5').split(',').map(Number), all = ['asleep', 'keys', 'thumb', 'gentle', 'third'], who = v.filter(x => all.includes(x));
for (const dev of ['phone', 'laptop']) {
  if (opt('only') && opt('only') !== dev) continue; const phone = dev === 'phone', w = phone ? 390 : 1440, h = phone ? 844 : 900, { browser, page, problems } = await launch({ w, h, mobile: phone }); const cdp = await page.createCDPSession(), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await page.evaluateOnNewDocument(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
  for (const name of who.length ? who : ['asleep', 'keys', 'thumb', 'gentle']) { if (name === 'keys' && phone || name === 'thumb' && !phone || name === 'third' && phone) continue;
    for (const seed of seeds) try {
      const r = rng(seed * 97 + name.length); let down = null, next = 0, t = 0, side = 1, g, storm = null, minute = null, skids = 0;
      await page.goto(`http://localhost:5210/?step&dev&quality=low&seed=${seed}`, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction(() => window.__step, { timeout: 60000 });
      const step = n => page.evaluate(n => { let k = window.__sk || 0; for (let i = 0; i < n; i++) { __step(1 / 60, true); } const S = window.__seen ||= new Set(); for (const s of __dev.village.slide.items) if (s.mode === 'skid' || s.mode === 'cling') S.add(s.id + '/' + Math.floor(__game.t / 10)); return { ...__game, skids: S.size }; }, n);
      await step(30); if (phone) { await page.touchscreen.tap(w / 2, h * 0.7); } else { await page.mouse.move(w / 2, h * 0.47); await page.mouse.down(); await page.mouse.up(); }
      do { g = await step(15); t = g.t; if (g.phase === 'play' || g.phase === 'waking') {
          if (name === 'keys' && t > next) { next = t + r.range(0.8, 2.2); if (down) for (const k of down) await page.keyboard.up(k); side = r() < 0.7 ? -side : side; down = [side > 0 ? 'ArrowRight' : 'ArrowLeft']; const q = r(); if (q < 0.3) down.push('ArrowUp'); else if (q < 0.6) down.push('ArrowDown'); for (const k of down) await page.keyboard.down(k); }
          if (name === 'thumb' && t > next) { next = t + r.range(0.8, 2.2); side = -side; if (!down) await T('touchStart', w / 2, h * 0.7); down = 1; await T('touchMove', w / 2 + side * w * 0.3, h * (0.7 + r.range(-0.12, 0.12))); }
          if (name === 'gentle') { const x = Math.sin(t * 0.55) * 0.36, y = Math.sin(t * 0.37 + 1) * 0.14; if (phone) { if (!down) { await T('touchStart', w / 2, h * 0.7); down = 1; } await T('touchMove', w / 2 + x * 78, h * 0.7 - y * 78); } else await page.mouse.move(w / 2 + x * 330, h * 0.47 - y * h * 0.36); }
          if (name === 'third' && t > next) { next = t + 5; side = -side; await page.mouse.move(w * (0.5 + side * 0.2), h * 0.47); } }
        if (minute === null && g.flight.s > 3100) minute = g.aboard; if (storm === null && g.flight.s > 6946) storm = g.aboard; } while (!g.over && t < 420);
      if (down && name === 'keys') for (const k of down) await page.keyboard.up(k); if (down && phone) await T('touchEnd');
      console.log(`${dev} ${name} seed ${seed}: ${g.won ? 'HOME' : 'lost'} ${g.t.toFixed(0)} s with ${g.aboard}, after a minute ${minute}, storm end ${storm ?? 'gone'}, caught ${g.caught}, slides ${g.skids}`);
    } catch (e) { console.log(dev, name, seed, 'FAILED', e.message.slice(0, 80)); } }
  if (problems.length) console.log('PROBLEMS', [...new Set(problems)].slice(0, 5)); await browser.close(); }
process.exit(0);
