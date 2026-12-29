#!/usr/bin/env node
// A vertical time-lapse of real events, exact to the frame and streamed straight into ffmpeg.
//   node live/clip.mjs                      the whole night in 28 seconds, to deliverables/raw/liveview.mp4
//   node live/clip.mjs --from 21:43 --to 23:30 --dur 26 --out deliverables/raw/night.mp4
//   --log FILE   another events file instead of live/data/events.jsonl, to rehearse the ending without touching the record
//   --from/--to  clock time of the night (HH:MM), a time in ms, or left out for the whole night
//   --music FILE (default deliverables/raw/liveview-music.wav when it is there)  --music none for silence
//   --w 1080 --h 1920 --fps 30 --crf 17   --data watch  use watch/night.json's cleaned events
import { launch } from '../tools/browser.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ROOT } from './clean.mjs';
import { readAll } from './server.mjs';
const a = {}; const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[i + 1] === undefined || v[i + 1].startsWith('--') ? '1' : v[++i];
const events = readAll(a.log && resolve(a.log)), first = events[0].t, TZ = -6 * 36e5; // the hill keeps US Central winter time
const when = (s, dflt) => { if (!s) return dflt; if (/^\d{10,}$/.test(s)) return +s; const m = /^(\d{1,2}):(\d{2})$/.exec(s); if (!m) throw new Error('time looks like 23:05'); const day = Math.floor((first + TZ) / 864e5) * 864e5 - TZ; let t = day + (+m[1] * 60 + +m[2]) * 6e4; if (t < first - 6e4 * 30) t += 864e5; return t; };
const t0 = Math.round(when(a.from, first - 4000)), t1 = Math.round(when(a.to, events.at(-1).t + 9000)), dur = +(a.dur || 28), fps = +(a.fps || 30), w = +(a.w || 1080), h = +(a.h || 1920), out = resolve(ROOT, a.out || 'deliverables/raw/liveview.mp4');
const dflt = [join(process.env.HILL_RAW || 'deliverables/raw', 'liveview-music.wav'), join(ROOT, 'deliverables/raw/liveview-music.wav')].find(existsSync) || '', music = a.music === 'none' ? null : a.music ? resolve(ROOT, a.music) : existsSync(dflt) ? dflt : null;
mkdirSync(dirname(out), { recursive: true }); const tmp = out.replace(/\.mp4$/, '') + '.part.mp4';
if (!events.some(e => e.type === 'milestone' && /\bfinal release\b/i.test(e.text || '') && e.t <= t1)) console.log('No milestone with the words "final release" in this log: the clip will end without the eye opening.');
const { browser, page, problems } = await launch({ w, h });
try {
  await page.evaluateOnNewDocument(j => { window.HILL_REPLAY = URL.createObjectURL(new Blob([j], { type: 'application/json' })); }, JSON.stringify({ events })); // the log as it was when the command started
  await page.goto(`http://127.0.0.1:5212/?replay&step&t0=${t0}&t1=${t1}&dur=${dur}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => typeof window.__step === 'function', { timeout: 120000 }); const info = await page.evaluate(() => window.__info()); console.log(`${info.n} events on the page, ${dur} s at ${fps} fps`);
  const long = music ? +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', music]) : 0, fit = long && long < dur && long / dur > .8 ? `atempo=${(long / dur).toFixed(5)},` : ''; // a tune a little shorter than the film is played a little slower, at the same pitch
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-']; if (music) args.push('-i', music, '-af', `${fit}apad,atrim=0:${dur},afade=t=out:st=${Math.max(0, dur - 1)}:d=1`, '-c:a', 'aac', '-b:a', '192k');
  args.push('-t', String(dur), '-c:v', 'libx264', '-crf', String(a.crf || 17), '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-vf', 'scale=in_range=full:out_range=tv', '-movflags', '+faststart', tmp);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] }), closed = new Promise((ok, no) => ff.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok())), N = Math.round(dur * fps), s0 = Date.now(); ff.stdin.on('error', () => {});
  for (let f = 0; f < N; ) { const n = Math.min(6, N - f); const pics = await page.evaluate(async (n, dt) => { const c = document.getElementById('hill'), out = []; for (let i = 0; i < n; i++) { window.__step(dt); out.push(c.toDataURL('image/jpeg', .95).slice(23)); } return out; }, n, 1 / fps); for (const p of pics) if (!ff.stdin.write(Buffer.from(p, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); f += n; if (f % 90 < 6) console.log(`${f}/${N} frames, ${Math.round((Date.now() - s0) / 1000)} s`); }
  ff.stdin.end(); await closed; renameSync(tmp, out); console.log('wrote', out, execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,duration', '-of', 'csv=p=0', out]).toString().trim().replace(/\n/g, ' | '));
} finally { if (problems.length) console.log('PAGE PROBLEMS', problems.slice(0, 5)); await browser.close(); rmSync(tmp, { force: true }); }
