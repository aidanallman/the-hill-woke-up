#!/usr/bin/env node
// Proof before scores: is the game really being played, can it be won, can it be lost?
//   node qa/prove.mjs            everything, writes qa/proof/proof.md, proof.json and proof.log
//   node qa/prove.mjs --only 1,runs,idle,pad      a part of it, written to qa/out/partial/ so the full proof stays
//   --build "text"  names the build under test in proof.md
//   --seeds 1,2,3  seeds for the reckless and hands-off checks     --parallel 3  browsers at once (3 at most)
// The bots here are the referee's: they may read the game state, but their hands are the same CDP
// input events the judges use. Exits non-zero if any check fails.
import { mkdirSync, writeFileSync, appendFileSync, readFileSync, copyFileSync, rmSync, readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { Session, OUT, QA, FPS, takePlace, PLACES } from './session.mjs';
import { rng } from '../src/shared/rng.js';
import { pathAt } from '../src/world/route.js';

process.setMaxListeners(0); // one browser per run, each leaves its exit hooks behind
const run = promisify(execFile);
const argv = process.argv.slice(2), opt = {}; for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[++i];
const URL_ = opt.url || 'http://localhost:5210/', SEED = +(opt.seed || 1), SEEDS = String(opt.seeds || '1,2,3').split(',').map(Number);
const PARALLEL = Math.max(1, Math.min(PLACES, +(opt.parallel || PLACES)));
const only = opt.only ? String(opt.only).split(',') : null, want = n => !only || only.includes(n);
const PROOF = only ? join(OUT, 'partial') : join(QA, 'proof'), LOG = join(PROOF, 'proof.log');
mkdirSync(PROOF, { recursive: true }); for (const f of readdirSync(PROOF)) if (/\.(jpg|jsonl|txt)$/.test(f)) rmSync(join(PROOF, f)); writeFileSync(LOG, '');
const job = new AsyncLocalStorage(); // which job is running, so that rows keep their order however the runs finish
const say = s => { console.log(s); appendFileSync(LOG, s + '\n'); };
const rows = [], runs = {}, problems = new Set();
const check = (id, name, measured, pass) => { rows.push({ id, name, measured, result: pass ? 'PASS' : 'FAIL', order: job.getStore()?.order ?? 1e6 }); say(`${pass ? 'PASS' : 'FAIL'}  ${id}. ${name}: ${measured}`); };
const f3 = v => (v >= 0 ? '+' : '') + v.toFixed(3);
const MODES = [['mouse', 'laptop'], ['touch', 'phone'], ['keyboard', 'laptop']];

const session = (name, device, o = {}) => Session.open({ dir: join(OUT, 'prove-' + name), device, seed: SEED, url: URL_, slot: job.getStore().slot, dev: true, ...o });
async function end(s) { for (const p of s.problems) problems.add(p); await s.close(); }

// ---- check 1: the same script, once with the events sent and once with the channel cut ----
async function inputTest(mode, device, side, cut) {
  const s = await session(`in-${mode}-${side}-${cut ? 'cut' : 'live'}`, device, { cut, query: { skipwake: '1' } });
  try {
    if (mode === 'mouse') await s.do('point 0.5 0.47; wait 1'); else if (mode === 'touch') await s.do('drag 0.5 0.7; wait 1'); else await s.do('wait 1');
    const a = await s.state();
    const x = side === 'right' ? 1 : -1;
    // each of these is 0.3 s of play from the first event that asks for a turn
    if (mode === 'mouse') await s.do(`point ${x > 0 ? 0.95 : 0.05} 0.47; wait 0.05`); else if (mode === 'touch') await s.do(`drag ${x > 0 ? 0.9 : 0.1} 0.7`); else await s.do(`key ${x > 0 ? 'ArrowRight' : 'ArrowLeft'} 0.2`);
    const b = await s.state();
    return { roll0: a.flight.roll, roll: b.flight.roll, dRoll: b.flight.roll - a.flight.roll, inputX: b.input.x, sent: s.sent, withheld: s.withheld, phase: b.phase };
  } finally { await end(s); }
}
async function wakeTest(device, cut) {
  const s = await session(`wake-${device}-${cut ? 'cut' : 'live'}`, device, { cut });
  try { await s.do('press 0.5 0.5; wait 3'); return (await s.state()).phase; } finally { await end(s); }
}

// ---- whole runs ----
// the inverse of the game's own response curve, near enough
const hand = n => { const t = Math.min(1, Math.abs(n)); let x = t; for (let i = 0; i < 12; i++) x -= (0.62 * x + 0.38 * x ** 3 - t) / (0.62 + 1.14 * x * x); return Math.sign(n) * (t < 0.01 ? 0 : 0.045 + 0.955 * Math.min(1, x)); };
const clamp = (x, l = 1) => Math.max(-l, Math.min(l, x));
const BRAINS = {
  // weaves gently, levels off when the lean climbs, goes after whoever is drifting when it is easy
  careful(g, m) {
    const f = g.flight, want = Math.atan2(g.road[0] - f.x, 170), hold = f.s > 9300 ? 0.2 : 0.55; let x = clamp((want - f.heading) * 1.25, hold), y = 0; const T = g.target;
    if (T && T.k > 0.1) { const dx = T.x - f.x, dz = -(T.z - f.z), dy = T.y - f.y; if (dz > 8 && Math.hypot(dx, dz) < 230) { const e = Math.atan2(dx, dz) - f.heading; if (Math.abs(e) < 0.7 && (g.stage !== 'needles' || g.road[1] > 32)) { x = clamp(e * 1.7, 0.6); y = clamp((dy - 3) / Math.max(30, dz) * 2.2, 0.55); } } }
    x -= g.gust * 0.018; if (g.alarm > 0.8) { x = clamp(-f.roll * 0.7, 0.4); y *= 0.3; } m.x += (x - m.x) * 0.6; m.y += (y - m.y) * 0.6; return m;
  },
  // full stick, changes its mind every second or so
  reckless(g, m) { m.n = (m.n ?? 0) - 1; if (m.n <= 0) { m.n = m.r.int(3, 8); m.x = m.r.pick([-1, 1, -1, 1, 0.6, -0.6]); m.y = m.r.range(-1, 0.8); } return m; },
};
async function putStick(s, mode, q) {
  const { w, h } = s.d;
  if (mode === 'mouse') { const R = Math.min(w * 0.42, h * 0.62); await s.moveTo(Math.round(w / 2 + hand(q.x) * R), Math.round(h * 0.47 - hand(q.y) * h * 0.36)); await s.advance(15); }
  else if (mode === 'touch') {
    if (!s.down) { s.pos = [w * 0.5, h * 0.7]; await s.downAt(); s.anchor = s.pos.slice(); await s.advance(1); }
    const R = Math.min(84, w * 0.2); let dx = hand(q.x), dy = hand(q.y); const l = Math.max(1, Math.hypot(dx, dy)); await s.moveTo(s.anchor[0] + dx / l * R, s.anchor[1] - dy / l * R); await s.advance(15);
  } else { // keys are on or off: hold each for its share of a quarter second
    const want = []; const share = v => Math.round(Math.min(1, Math.abs(v)) * 15);
    if (share(q.x) > 1) want.push([q.x > 0 ? 'ArrowRight' : 'ArrowLeft', share(q.x)]);
    if (share(q.y) > 1) want.push([q.y > 0 ? 'ArrowUp' : 'ArrowDown', share(q.y)]);
    for (const [k] of want) await s.send(() => s.page.keyboard.down(k));
    let t = 0; for (const [k, n] of want.sort((a, b) => a[1] - b[1])) { await s.advance(n - t); t = n; if (n < 15) await s.send(() => s.page.keyboard.up(k)); }
    await s.advance(15 - t); for (const [k, n] of want) if (n >= 15) await s.send(() => s.page.keyboard.up(k));
  }
}
const extra = s => s.page.evaluate(() => { const g = window.__game, d = window.__dev, r = d.world.pathAt(-(g.flight.s + 170)); g.road = [r.x, d.world.collide(r, 0).dist]; g.gust = d.world.gustAt ? d.world.gustAt().x : 0; g.screen = d.ui.mode; g.lostLine = d.ui.mode === 'lost' ? d.ui.lostLine : undefined; return g; });

// brain: a name in BRAINS, 'woken' (one press, then hands off) or 'untouched' (never anything)
async function play(brain, mode, device, seed = SEED) {
  const tag = `${brain}-${mode}-seed${seed}`, s = await session(tag, device, { seed }), t0 = Date.now();
  try {
    if (brain !== 'untouched') { await s.do('press 0.5 0.47; wait 6'); }
    const m = { x: 0, y: 0, r: rng(seed * 31 + brain.length) };
    let g = await extra(s), falls = 0, lost = new Set(), minAboard = g.aboard, maxRoll = 0; const stages = [g.stage], aboards = new Set([g.aboard]);
    while (s.frame < 340 * FPS) {
      if (BRAINS[brain] && (g.phase === 'play' || g.phase === 'waking')) await putStick(s, mode, BRAINS[brain](g, m)); else await s.advance(BRAINS[brain] ? 15 : 120);
      g = await extra(s);
      for (const id of g.lost) if (!lost.has(id)) falls++; lost = new Set(g.lost);
      minAboard = Math.min(minAboard, g.aboard); aboards.add(g.aboard); maxRoll = Math.max(maxRoll, Math.abs(g.flight.roll)); if (stages.at(-1) !== g.stage) stages.push(g.stage);
      if (g.screen === 'card' || g.screen === 'lost') break;
    }
    for (let i = 0; i < 180; i++) await s.advance(1); // let the last screen finish arriving
    g = await extra(s); const shot = await s.picture(); copyFileSync(shot, join(PROOF, tag + '.jpg'));
    copyFileSync(join(s.dir, 'trace.jsonl'), join(PROOF, tag + '.trace.jsonl'));
    const r = { tag, brain, mode, device, seed, playSeconds: +(s.frame / FPS).toFixed(1), realSeconds: +((Date.now() - t0) / 1000).toFixed(0), phase: g.phase, screen: g.screen, lostLine: g.lostLine, won: g.won, stage: g.stage, aboard: g.aboard, minAboard, falls, caught: g.caught, found: g.found.length, bumps: g.bumps, stages, aboardValues: aboards.size, maxRoll: +maxRoll.toFixed(2), distance: Math.round(g.flight.s), events: s.sent };
    runs[tag] = r; say(`run ${tag}: ${r.phase}/${r.screen} at ${r.playSeconds}s play (${r.realSeconds}s real), ${r.aboard} aboard, ${r.falls} fell, ${r.caught} caught, stages ${stages.join('>')}`);
    return r;
  } finally { await end(s); }
}
const words = r => `${r.screen} screen, won=${r.won}, ${r.aboard} aboard after ${r.playSeconds}s, ${r.falls} fell, ${r.caught} caught`;

// ---- check 7: a whole run through the pad's own commands ----
async function padRun() {
  const id = 'prove-pad', trace = join(OUT, id, 'trace.jsonl'), pad = async (...a) => (await run(process.execPath, [join(QA, 'pad.mjs'), a[0], '--id', id, ...a.slice(1)], { timeout: 600000 })).stdout.trim();
  const last = () => readFileSync(trace, 'utf8').trim().split('\n').reverse().map(l => JSON.parse(l)).find(o => o.flight);
  const cmds = []; let picture, g, t0 = Date.now();
  await pad('close').catch(() => {});
  await pad('open', '--device', 'phone', '--seed', String(SEED), '--url', URL_);
  const d = async c => { cmds.push(c); picture = await pad('do', c); g = last(); };
  try {
    const W = 390, H = 844, R = 78, m = { x: 0, y: 0 };
    await d('press 0.5 0.5; wait 8'); await d('drag 0.5 0.7');
    while (g.t !== undefined && cmds.length < 600) {
      if (g.phase === 'card' || (g.phase === 'lost' && g.stageT !== undefined && cmds.length > 0 && g.over)) break;
      if (g.phase === 'play') { const r = pathAt(-(g.flight.s + 170), { set(x) { this.x = x; return this; } }); const q = BRAINS.careful({ ...g, road: [r.x, 0], gust: 0 }, m);
        const dx = hand(q.x), dy = hand(q.y), l = Math.max(1, Math.hypot(dx, dy)); await d(`drag ${(0.5 + dx / l * R / W).toFixed(3)} ${(0.7 - dy / l * R / H).toFixed(3)}; wait 0.4`); }
      else await d('wait 4');
    }
    await d('wait 4'); copyFileSync(picture, join(PROOF, 'pad-run.jpg')); copyFileSync(trace, join(PROOF, 'pad-run.trace.jsonl'));
  } finally { await pad('close').catch(() => {}); writeFileSync(join(PROOF, 'pad-run.commands.txt'), cmds.join('\n') + '\n'); }
  const r = { commands: cmds.length, realSeconds: Math.round((Date.now() - t0) / 1000), phase: g.phase, won: g.won, aboard: g.aboard, playSeconds: +g.t.toFixed(0) }; runs.pad = r;
  check(7, 'A full run through pad commands only (phone, touch)', `${r.phase}, won=${r.won}, ${r.aboard} aboard, ${r.commands} do commands, game clock ${r.playSeconds}s, ${r.realSeconds}s real`, r.won && r.phase === 'card' && r.aboard > 20);
}

// ---- the jobs: independent runs, up to three at once ----
const jobs = [];
const add = (id, name, fn) => jobs.push({ id, name, fn, order: jobs.length });

if (want('1')) {
  for (const [mode, device] of MODES) for (const side of ['right', 'left']) add(1, `${mode}, turn ${side}`, async () => {
    const live = await inputTest(mode, device, side, false), cut = await inputTest(mode, device, side, true), sign = side === 'right' ? 1 : -1, diff = live.dRoll - cut.dRoll;
    runs[`input-${mode}-${side}`] = { live, cut };
    check(1, `${mode}, turn ${side}: flight answers within 0.3s of play`, `bank changed ${f3(live.dRoll)} rad with events sent (stick x ${f3(live.inputX)}), ${f3(cut.dRoll)} with the channel cut (stick x ${f3(cut.inputX)})`, live.sent > 0 && sign * diff > 0.02 && sign * live.inputX > 0.2);
    check(1, `${mode}, turn ${side}: control with input cut does nothing`, `${cut.sent} events sent, ${cut.withheld} withheld, stick x ${cut.inputX}`, cut.sent === 0 && cut.withheld > 0 && cut.inputX === 0 && Math.abs(cut.dRoll) < Math.abs(live.dRoll) / 3);
  });
  for (const device of ['laptop', 'phone']) add(1, `${device}: wake`, async () => { const live = await wakeTest(device, false), cut = await wakeTest(device, true); check(1, `${device}: one press wakes the hill, and only if it arrives`, `phase ${live} with the press, ${cut} with the channel cut`, live !== 'title' && cut === 'title'); });
}

if (want('runs')) for (const [mode, device] of MODES) {
  add(3, `${mode}: careful bot`, async () => { const r = await play('careful', mode, device);
    check(2, `${mode}: play changes bank, position, aboard count and stage`, `bank up to ${r.maxRoll} rad, flew ${r.distance} m, ${r.aboardValues} different aboard counts (low ${r.minAboard}), stages ${r.stages.join(', ')}`, r.maxRoll > 0.1 && r.distance > 5000 && r.aboardValues > 1 && r.stages.length >= 5);
    check(3, `${mode}: a careful bot reaches the postcard with most aboard`, words(r), r.screen === 'card' && r.won && r.aboard > 20); });
  // under 10 loses; somebody can still drift back aboard afterwards, so the fewest aboard is what counts
  for (const seed of SEEDS) add(4, `${mode}, seed ${seed}: reckless bot`, async () => { const r = await play('reckless', mode, device, seed); check(4, `${mode}, seed ${seed}: a reckless bot loses the village and gets the losing scene`, `${words(r)}, fewest aboard ${r.minAboard}, screen says "${r.lostLine}"`, r.screen === 'lost' && !r.won && r.minAboard < 10 && +/\d+/.exec(r.lostLine)?.[0] < 10); });
}
if (want('idle')) for (const device of ['laptop', 'phone']) {
  add(5, `${device}: untouched`, async () => { const r = await play('untouched', 'none-' + device, device); check(5, `${device}: never touching anything does not win`, words(r), !r.won && r.events === 0); });
  for (const seed of SEEDS) add(5, `${device}, seed ${seed}: woken then left alone`, async () => { const r = await play('woken', 'none-' + device, device, seed); check(5, `${device}, seed ${seed}: one press to wake, then hands off, does not win`, words(r), !r.won); });
}
// the pad run goes through pad.mjs, which takes its own place, so this worker takes none for it
if (want('pad')) jobs.push({ id: 7, name: 'Pad run', fn: padRun, order: jobs.length, ownPlace: true });

const started = new Date();
let next = 0;
async function worker() {
  while (next < jobs.length) {
    const j = jobs[next++]; let place = null;
    try { if (!j.ownPlace) place = await takePlace(); await job.run({ order: j.order, slot: place?.slot }, j.fn); }
    catch (e) { say(e.stack); job.run({ order: j.order }, () => check(j.id, j.name, 'could not be run: ' + e.message.slice(0, 200), false)); }
    finally { place?.free(); }
  }
}
// the long pad run goes first so it does not run alone at the end
jobs.sort((a, b) => (b.ownPlace ? 1 : 0) - (a.ownPlace ? 1 : 0) || a.order - b.order);
say(`${jobs.length} jobs, ${PARALLEL} at once`);
await Promise.all(Array.from({ length: PARALLEL }, worker));
say(`took ${Math.round((Date.now() - started) / 1000)}s`);

// check 6 is the sum of the three ways of playing
if (!only) for (const [mode] of MODES) { const mine = rows.filter(r => [1, 2, 3, 4].includes(r.id) && r.name.startsWith(mode)); const bad = mine.filter(r => r.result !== 'PASS'); check(6, `${mode === 'mouse' ? 'laptop with mouse' : mode === 'touch' ? 'phone emulation with touch' : 'laptop with keyboard'}: the same results`, `${mine.length - bad.length} of ${mine.length} checks passed`, mine.length >= 6 + SEEDS.length && !bad.length); }

const failed = rows.filter(r => r.result !== 'PASS');
rows.sort((a, b) => a.id - b.id || a.order - b.order);
const md = ['# Proof that the game is really being played', '',
  `Run ${started.toISOString()} on ${URL_}${opt.build ? ' (' + opt.build + ')' : ''} with seed ${SEED} (reckless and hands-off runs on seeds ${SEEDS.join(', ')})${only ? ', PARTIAL run (' + only.join(',') + ')' : ''}. ${failed.length ? `**${failed.length} of ${rows.length} rows FAILED. Scores should not be trusted until this is fixed.**` : `All ${rows.length} rows passed.`}`, '',
  'The bots may read the game state to decide. Their input goes in only as CDP mouse, touch and key events, the same way the judges play. The control runs do everything the same with the events withheld.', '',
  '| # | Check | What was measured | Result |', '|---|---|---|---|', ...rows.map(r => `| ${r.id} | ${r.name} | ${r.measured} | ${r.result} |`), '',
  problems.size ? '## Page errors seen\n\n' + [...problems].map(p => '- ' + p.replace(/\n/g, ' ').slice(0, 300)).join('\n') : 'No page errors were seen.', ''].join('\n');
writeFileSync(join(PROOF, 'proof.md'), md);
writeFileSync(join(PROOF, 'proof.json'), JSON.stringify({ started, url: URL_, build: opt.build, seed: SEED, seeds: SEEDS, partial: only, passed: !failed.length, rows, runs, problems: [...problems] }, null, 1));
say(failed.length ? `${failed.length} FAILED` : 'ALL PASSED');
process.exit(failed.length ? 1 : 0);
