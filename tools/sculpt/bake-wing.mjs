#!/usr/bin/env node
// Paints the wing skin in a real browser and saves public/dragon-wing.webp (lossless). Needs the dev server on 5210.
//   node tools/sculpt/bake-wing.mjs      run again if the wing's resting shape in src/dragon/Wing.js changes
import { writeFileSync } from 'node:fs';
import { launch } from '../browser.mjs';
const { browser, page } = await launch({ w: 300, h: 200 });
try {
  await page.goto('http://localhost:5210/lab/dragon_load.html?bake'); 
  const b64 = await page.evaluate(async () => { const { Wings } = await import('/src/dragon/Wing.js'), { paintWing } = await import('/tools/sculpt/wingpaint.js'); const blob = await new Promise(r => paintWing(new Wings()).toBlob(r, 'image/webp', 1)); const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); });
  const buf = Buffer.from(b64, 'base64'); writeFileSync('public/dragon-wing.webp', buf); console.log('public/dragon-wing.webp', (buf.length / 1024 | 0) + ' KB', buf.subarray(12, 16).toString());
} finally { await browser.close(); }
