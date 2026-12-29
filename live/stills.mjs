#!/usr/bin/env node
// Eight stills and a strip of ten moments half a second apart, for people who judge pictures.
//   node live/stills.mjs --judging --out qa/judges/liveview3     --judging leaves out every score and opinion
//   --dur 26   length of the film they are taken from   --at 2,5,8   the moments (seconds)   --strip 9   where the strip starts
import { launch } from '../tools/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './clean.mjs';
const a = {}, v = process.argv.slice(2); for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[i + 1] === undefined || v[i + 1].startsWith('--') ? '1' : v[++i];
const dur = +(a.dur || 26), out = resolve(ROOT, a.out || 'qa/judges/liveview3'), start = +(a.strip || 9), query = `?replay&step&dur=${dur}${a.judging ? '&judging' : ''}`;
mkdirSync(out, { recursive: true }); const { browser, page, problems } = await launch({ w: 720, h: 1280 });
try {
  await page.goto(`http://127.0.0.1:5212/${query}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForFunction(() => typeof window.__step === 'function', { timeout: 60000 });
  const res = await page.evaluate(async (start, at) => {
    const c = document.getElementById('hill'), book = window.__info().pages, W = 300, H = 533, o = document.createElement('canvas'); o.width = W * 5 + 16; o.height = H * 2 + 4; const g = o.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high';
    const pick = at || Array.from({ length: 8 }, (_, i) => { const b = book[Math.round(i * (book.length - 1) / 7)]; return Math.min(b.p1 - .3, b.p0 + (b.prop === 'torn' ? 2 : 1.55)); }), jobs = [...pick.map((t, i) => [t, 's', i]), ...Array.from({ length: 10 }, (_, i) => [start + i * .5, 't', i])].sort((p, q) => p[0] - q[0]), stills = []; let t = 0;
    for (const [T, k, i] of jobs) { while (t < T - 1e-6) { t += 1 / 30; window.__step(1 / 30, t < T - 1e-6); } if (k === 's') stills[i] = c.toDataURL('image/jpeg', .9); else g.drawImage(c, (i % 5) * (W + 4), Math.floor(i / 5) * (H + 4), W, H); await new Promise(r => setTimeout(r, 0)); }
    return { stills, strip: o.toDataURL('image/jpeg', .9), pick, pages: book.map(b => `${b.p0.toFixed(1)} ${b.cap}`) };
  }, start, a.at ? a.at.split(',').map(Number) : null);
  const save = (f, d) => writeFileSync(join(out, f), Buffer.from(d.split(',')[1], 'base64')); res.stills.forEach((d, i) => save(`still-${i + 1}.jpg`, d)); save('ten-moments-half-a-second-apart.jpg', res.strip); console.log(res.pages.join('\n')); console.log('stills at', res.pick.map(t => t.toFixed(1)).join(' '), 'strip from', start, '->', out);
} finally { if (problems.length) console.log('PAGE PROBLEMS', problems.slice(0, 5)); await browser.close(); }
