#!/usr/bin/env node
// Any mix of the game's sound to a WAV, rendered offline in headless Chrome. Needs the dev server on 5210.
//   node tools/audio/render.mjs --cue trailer --out deliverables/raw/trailer-music.wav --lufs -14
//   node tools/audio/render.mjs --stage herd --dur 40 --out shots/audio/herd.wav            (add --bare for music alone)
//   node tools/audio/render.mjs --job job.json --out mix.wav          job: see tools/audio/offline.js
//   node tools/audio/render.mjs --log run.json --dur 60 --out run.wav   log: audio.log saved from a page opened with ?step
//   node tools/audio/render.mjs --jobs jobs.json                        many at once: [{ "out": "...", ...job }]  one browser, kinder to the Mac
// --lufs N sets loudness and holds true peaks under -1 dB. Without it you get exactly what a player hears.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { launch } from '../browser.mjs';
const a = {}, v = process.argv.slice(2); for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[i + 1] === undefined || v[i + 1].startsWith('--') ? true : v[++i];
const json = p => JSON.parse(readFileSync(p, 'utf8')); let jobs;
if (a.jobs) jobs = json(a.jobs); else if (a.job) jobs = [json(a.job)]; else if (a.cue) jobs = [{ cue: a.cue, dur: +(a.dur || { trailer: 34, liveview: 26 }[a.cue] || 30), sfx: !a.nosfx }]; else if (a.log) { const l = json(a.log); jobs = [{ log: l, dur: +(a.dur || l[l.length - 1].t + 2) }]; } else jobs = [{ stages: [[0, a.stage || 'meadow']], dur: +(a.dur || 30), bare: a.bare ? 'music' : '' }];
if (a.out) jobs[0].out = a.out; if (a.lufs) for (const j of jobs) j.lufs = +a.lufs;
export const loud = f => { const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; const g = r => +(t.slice(t.lastIndexOf('Summary')).match(r) || [])[1]; return { lufs: g(/I:\s+(-?[\d.]+)/), lra: g(/LRA:\s+(-?[\d.]+)/), tp: g(/Peak:\s+(-?[\d.]+)/) }; };
function save(path, pcm, sr) { const h = Buffer.alloc(58); h.write('RIFF', 0); h.writeUInt32LE(50 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(18, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('fact', 38); h.writeUInt32LE(4, 42); h.writeUInt32LE(pcm.length / 8, 46); h.write('data', 50); h.writeUInt32LE(pcm.length, 54); writeFileSync(path, Buffer.concat([h, pcm])); }
const { browser, page, problems } = await launch({ w: 320, h: 200, slot: a.slot || 'main', args: ['--disable-gpu'] }); page.on('console', m => { if (m.type() === 'warn') problems.push(m.text().slice(0, 300)); }); const done = [];
// other people save files all the time; a page reload in the middle of a render would lose it
await page.evaluateOnNewDocument(() => { window.WebSocket = class { constructor() { this.readyState = 0; } addEventListener() {} removeEventListener() {} send() {} close() {} }; });
try {
  await page.goto(a.url || 'http://localhost:5210/tools/audio/offline.html', { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction('window.readyToRender', { timeout: 60000 });
  for (const j of jobs) { const t0 = Date.now(); await page.evaluate(q => window.startJob(q), j); let info; while (!(info = await page.evaluate(() => { if (window.oops) throw new Error(window.oops); return window.info; }))) await new Promise(r => setTimeout(r, 400)); const bits = []; for (let o = 0; o < info.bytes; o += 3145728) bits.push(Buffer.from(await page.evaluate(o => window.chunk(o, 3145728), o), 'base64')); done.push({ j, info, pcm: Buffer.concat(bits), ms: Date.now() - t0 }); }
} catch (e) { problems.push('render: ' + e.message); } finally { await browser.close(); }
for (const { j, info, pcm, ms } of done) {
  const out = resolve(j.out), tmp = out + '.raw.wav'; mkdirSync(dirname(out), { recursive: true }); save(tmp, pcm, info.sr); let note = ''; const fmt = ['-c:a', 'pcm_s16le', '-ar', String(info.sr)];
  if (j.lufs) { let g = j.lufs - loud(tmp).lufs, r; for (let k = 0; k < 4; k++) { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-af', `volume=${g.toFixed(2)}dB,aresample=192000,alimiter=limit=${10 ** (-1.2 / 20)}:attack=4:release=90:level=false,aresample=${info.sr}`, ...fmt, out]); r = loud(out); if (Math.abs(r.lufs - j.lufs) < 0.15) break; g += j.lufs - r.lufs; } note = ` gain ${g.toFixed(1)} dB`; } else execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, ...fmt, out]);
  rmSync(tmp); const l = loud(out); console.log(`${out.split('/').slice(-2).join('/')}  ${(info.frames / info.sr).toFixed(1)} s  ${l.lufs} LUFS  range ${l.lra}  true peak ${l.tp} dB${note}  voices ${info.peak.voices} fx ${info.peak.fx}  (${ms} ms)`);
}
if (problems.length) { console.log('problems:', [...new Set(problems)].slice(0, 8)); process.exitCode = 1; }
