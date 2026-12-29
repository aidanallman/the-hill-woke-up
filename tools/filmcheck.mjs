#!/usr/bin/env node
// Looks a film over: size, length, sound, black or frozen stretches, sudden jumps, and sheets of EVERY frame to look at.
//   node tools/filmcheck.mjs deliverables/trailer.mp4 qa/out/film-trailer
// Writes the first and the very last frame full size, and sheets of 60 frames each. Counts the files it wrote before saying so.
import { execFileSync, spawnSync } from 'node:child_process'; import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'; import { join } from 'node:path';
const [film, out] = process.argv.slice(2); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', film], { maxBuffer: 1e8 })), v = probe.streams.find(s => s.codec_type === 'video'), a = probe.streams.find(s => s.codec_type === 'audio'), n = +v.nb_read_frames;
console.log(`${film}: ${v.width}x${v.height} ${v.codec_name} ${v.pix_fmt} ${v.r_frame_rate}, ${n} frames, ${(+probe.format.duration).toFixed(2)} s, sound ${a ? a.codec_name + ' ' + (+a.duration).toFixed(2) + ' s' : 'NONE'}, ${(probe.format.size / 1e6).toFixed(1)} MB`);
const ff = (...x) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...x], { encoding: 'utf8', maxBuffer: 1e8 }).stderr;
const find = (t, re) => [...t.matchAll(re)].map(m => m.slice(1).join(' '));
console.log('black:', find(ff('-i', film, '-vf', 'blackdetect=d=0.05:pix_th=0.06', '-an', '-f', 'null', '-'), /black_start:(\S+) black_end:(\S+)/g).join(' | ') || 'none');
console.log('frozen:', find(ff('-i', film, '-vf', 'freezedetect=n=0.0005:d=0.4', '-an', '-f', 'null', '-'), /freeze_(start|end): (\S+)/g).join(' | ') || 'none');
console.log('cuts or jumps at:', find(ff('-i', film, '-vf', "select='gt(scene,0.25)',showinfo", '-an', '-f', 'null', '-'), /pts_time:(\S+)/g).map(x => (+x).toFixed(2)).join(' ') || 'none');
if (a) { console.log('loudness:', find(ff('-i', film, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-').split('Summary:').at(-1), /(I|LRA|Peak):\s+(\S+)/g).join(', ')); console.log('silent:', find(ff('-i', film, '-af', 'silencedetect=n=-50dB:d=0.4', '-vn', '-f', 'null', '-'), /silence_(start|end): (\S+)/g).join(' | ') || 'none'); }
ff('-y', '-i', film, '-vf', `select='eq(n,0)+eq(n,${n - 1})'`, '-fps_mode', 'vfr', '-q:v', '2', join(out, 'edge-%d.jpg'));
ff('-y', '-i', film, '-vf', 'scale=180:-2,tile=15x4:padding=3', '-q:v', '3', join(out, 'sheet-%02d.jpg'));
const files = readdirSync(out), small = files.filter(f => statSync(join(out, f)).size < 3000), want = Math.ceil(n / 60); console.log(`${files.length} pictures saved (2 edges and ${want} sheets wanted)${small.length ? ', TOO SMALL: ' + small : ''}${files.length === want + 2 ? '' : ', SOME ARE MISSING'}`);
