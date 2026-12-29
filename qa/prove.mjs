#!/usr/bin/env node
// Proof before scores: does the judges' input reach the game, can a run end home and end lost, and does every
// person who leaves the village leave for a reason a player can see?
//   node qa/prove.mjs --url http://localhost:5218/ [--build "text"]
//   --only input,pad,runs,hands   --modes touch,mouse,keys   --seeds 1,2,3   --players tries,skilled,thrash,rest
// --name NAME writes proof/NAME.md, .json and .log instead and lists only the checks that ran, for a short rerun on a new build.
// A partial run keeps the other rows from the last run on the same address. A check that did not run says "not run".
// Hands are CDP mouse, touch and key events through qa/session.mjs, the same path the judges use.
// window.__game is read to choose the players' next move and to check results, never to change anything.
// One browser at a time, in the studio's shared place. Writes qa/proof/proof.md, proof.json and proof.log.
import { mkdirSync, writeFileSync, appendFileSync, readFileSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { Session, parse, OUT, QA, FPS } from './session.mjs';
import { takeSlot } from '../tools/browser.mjs';
import { BRAINS, across, hand } from '../tools/players.mjs';
import { rng } from '../src/shared/rng.js';

process.setMaxListeners(0);
const run = promisify(execFile);
const argv = process.argv.slice(2), opt = {}; for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[++i];
const URL_ = opt.url || 'http://localhost:5218/', SEEDS = String(opt.seeds || '1,2,3').split(',').map(Number);
const MODES = { touch: 'phone', mouse: 'laptop', keys: 'laptop' }, NAMES = { touch: 'phone touch', mouse: 'laptop mouse', keys: 'laptop keys' };
const modes = String(opt.modes || 'touch,mouse,keys').split(','), players = String(opt.players || 'skilled,tries,thrash,rest').split(',');
const only = opt.only ? String(opt.only).split(',') : null, want = n => !only || only.includes(n);
const PROOF = join(QA, 'proof'), WORK = join(OUT, 'prove'); mkdirSync(PROOF, { recursive: true }); mkdirSync(WORK, { recursive: true });
const NAME = opt.name ? String(opt.name) : 'proof', LOG = join(PROOF, NAME + '.log'), JSONF = join(PROOF, NAME + '.json');
const say = s => { console.log(s); appendFileSync(LOG, s + '\n'); };
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// ---------- the table: every check is listed before anything runs ----------
let old = null; try { const j = JSON.parse(readFileSync(JSONF, 'utf8')); if (j.url === URL_ && j.version === 2) old = j; } catch {}
if (!old) writeFileSync(LOG, '');
const data = { version: 2, url: URL_, build: opt.build || old?.build, started: old?.started || new Date().toISOString(), rows: old?.rows || {}, runs: old?.runs || {}, problems: old?.problems || [] };
const row = (key, group, name) => { data.rows[key] ||= { group, name, result: 'not run', measured: '' }; };
for (const m of ['touch', 'mouse', 'keys']) { for (const side of ['right', 'left']) row(`a-${m}-${side}`, 'a', `${NAMES[m]}, turn ${side}: input reaches the game and the hill answers`); row(`a-${m}-cut`, 'a', `${NAMES[m]}: with input cut nothing steers`); row(`a-${m}-wake`, 'a', `${NAMES[m]}: a press wakes the hill, and only if it arrives`); }
for (const d of ['phone', 'laptop']) row(`a-pad-${d}`, 'a', `${d}: the judges' own commands (qa/pad.mjs) reach the game`);
for (const m of ['touch', 'mouse', 'keys']) for (const s of [1, 2, 3]) row(`b-${m}-${s}`, 'b', `${NAMES[m]}, seed ${s}: a run can end home and a run can end lost`);
for (const m of ['touch', 'mouse', 'keys']) for (const s of [1, 2, 3]) { row(`c-thrash-${m}-${s}`, 'c', `${NAMES[m]}, seed ${s}: thrashing is clearly losing by 1:00 and loses`); row(`c-rest-${m}-${s}`, 'c', `${NAMES[m]}, seed ${s}: a resting hand is hit by visible things and loses`); row(`c-cause-${m}-${s}`, 'c', `${NAMES[m]}, seed ${s}: every drop in the count has a cause on screen`); }
row('d-a1', 'd', "judge a1's recorded hands (resting finger) lose"); row('d-a2', 'd', "judge a2's recorded hands (thrasher) lose");
const set = (key, pass, measured) => { data.rows[key].result = pass === null ? 'not run' : pass ? 'PASS' : 'FAIL'; data.rows[key].measured = measured; say(`${data.rows[key].result}  ${key}: ${measured}`); write(); };

function write() {
  const R = Object.values(data.rows).filter(r => !opt.name || r.result !== 'not run' || r.measured), n = v => R.filter(r => r.result === v).length;
  const titles = { a: 'a. Input reaches the game', b: 'b. A run can end home and can end lost', c: 'c. Losing is earned and visible', d: "d. The real judges' recorded hands" };
  const md = ['# Proof that the game is really being played', '', `Started ${data.started}, against ${data.url}${data.build ? ' (' + data.build + ')' : ''}. ${n('PASS')} pass, ${n('FAIL')} fail, ${n('not run')} not run.`, '',
    ...(opt.name ? ['A short rerun: only the checks listed here were run on this build. The full set is in proof.md.', ''] : []),
    'Hands are CDP touch, mouse and key events through qa/session.mjs, the path the judges use. The clock is stepped. window.__game is only read: by the players to pick a move, and here to check what happened. Players are in tools/players.mjs.', ''];
  for (const g of 'abcd') if (R.some(r => r.group === g)) md.push('## ' + titles[g], '', '| Check | Result | Numbers |', '|---|---|---|', ...R.filter(r => r.group === g).map(r => `| ${r.name} | ${r.result} | ${r.measured.replace(/\|/g, '/')} |`), '');
  const runs = Object.entries(data.runs);
  if (runs.length) md.push('## Every run', '', '| Run | Ended | At | Aboard | Aboard at 1:00 | Hits | Fell | Caught | Drops with no cause |', '|---|---|---|---|---|---|---|---|---|', ...runs.map(([k, r]) => `| ${k} | ${r.end} | ${clock(r.t)} | ${r.aboard} | ${r.at60 ?? '-'} | ${r.hits.length} | ${r.fell} | ${r.caught} | ${r.unseen.length} |`), '');
  const lost = runs.filter(([, r]) => r.end !== 'home' && r.story);
  if (lost.length) { md.push('## Why each loss happened, in order', '', 'Time on the game clock, what took people, how many, and how many were aboard after. "slid" means the hill was leaning hard or someone was hanging off the rim just before.', ''); for (const [k, r] of lost) md.push(`**${k}**, ${r.end} at ${clock(r.t)} with ${r.aboard}: ${r.story.join('; ')}`, ''); }
  md.push('## Page errors seen', '', data.problems.length ? data.problems.map(p => '- ' + p.replace(/\n/g, ' ').slice(0, 300)).join('\n') : 'None.', '');
  writeFileSync(join(PROOF, NAME + '.md'), md.join('\n')); writeFileSync(JSONF, JSON.stringify(data, null, 1));
}

// the shared browser place can be taken for a long while by somebody else's runs: keep waiting our turn
async function turn(fn) { for (;;) { try { return await fn(); } catch (e) { if (!/slot still busy/.test(e.message)) throw e; say('waiting for the browser place'); } } }
const open = (tag, device, o = {}) => turn(() => Session.open({ dir: join(WORK, tag), device, url: URL_, slot: 'main', seed: 1, ...o }));
async function end(s) { for (const p of s.problems) if (!data.problems.includes(p)) data.problems.push(p); await s.close(); rmSync(s.dir, { recursive: true, force: true }); }

// ---------- a. the same script, once sent and once with the channel cut ----------
async function steer(mode, side, cut) {
  const s = await open(`in-${mode}-${side}-${cut ? 'cut' : 'live'}`, MODES[mode], { cut, query: { skipwake: '1' } });
  try {
    if (mode === 'mouse') await s.do('point 0.5 0.47; wait 1'); else if (mode === 'touch') await s.do('drag 0.5 0.7; wait 1'); else await s.do('wait 1');
    const a = await s.state(), x = side === 'right' ? 1 : -1;
    if (mode === 'mouse') await s.do(`point ${x > 0 ? 0.95 : 0.05} 0.47; wait 0.05`); else if (mode === 'touch') await s.do(`drag ${x > 0 ? 0.9 : 0.1} 0.7`); else await s.do(`key ${x > 0 ? 'ArrowRight' : 'ArrowLeft'} 0.3`);
    const b = await s.state();
    if (mode === 'keys') await s.do(`key ${x > 0 ? 'ArrowRight' : 'ArrowLeft'} 1.2`); else await s.do('wait 1.2');
    const c = await s.state();
    return { x: b.input.x, roll: b.flight.roll - a.flight.roll, side: c.flight.x - a.flight.x, sent: s.sent, withheld: s.withheld };
  } finally { await end(s); }
}
async function wake(mode, cut) {
  const s = await open(`wake-${mode}-${cut ? 'cut' : 'live'}`, MODES[mode], { cut });
  try { await s.do(mode === 'keys' ? 'key Space 0.1; wait 3' : 'press 0.5 0.5; wait 3'); return (await s.state()).phase; } finally { await end(s); }
}
async function inputChecks(mode) {
  const f = v => (v >= 0 ? '+' : '') + v.toFixed(3), cuts = [];
  for (const side of ['right', 'left']) {
    const live = await steer(mode, side, false), cut = await steer(mode, side, true), sign = side === 'right' ? 1 : -1; cuts.push({ side, live, cut });
    set(`a-${mode}-${side}`, live.sent > 0 && sign * live.x > 0.2 && sign * (live.roll - cut.roll) > 0.02 && sign * (live.side - cut.side) > 3, `after 0.3 s stick x ${f(live.x)}, bank ${f(live.roll)} rad (cut ${f(cut.roll)}); after 1.5 s moved ${f(live.side)} m sideways (cut ${f(cut.side)} m); ${live.sent} events sent`);
  }
  set(`a-${mode}-cut`, cuts.every(c => c.cut.sent === 0 && c.cut.withheld > 0 && c.cut.x === 0 && Math.abs(c.cut.roll) < Math.abs(c.live.roll) / 3 && Math.abs(c.cut.side - cuts[0].cut.side) < 0.5), cuts.map(c => `${c.side}: ${c.cut.sent} sent, ${c.cut.withheld} withheld, stick x ${c.cut.x}, bank ${f(c.cut.roll)}, moved ${f(c.cut.side)} m`).join('; '));
  const live = await wake(mode, false), cut = await wake(mode, true);
  set(`a-${mode}-wake`, live !== 'title' && cut === 'title', `phase "${live}" after the press, "${cut}" with it withheld`);
}
async function padCheck(device) {
  const id = 'prove-pad-' + device, trace = join(OUT, id, 'trace.jsonl'), pad = async (verb, ...a) => (await run(process.execPath, [join(QA, 'pad.mjs'), verb, '--id', id, ...a], { timeout: 600000 })).stdout.trim();
  const last = () => readFileSync(trace, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(o => o.flight).at(-1);
  const free = await turn(() => takeSlot('main')); // the pad has its own place, so the shared one is held while it runs
  try {
    await pad('open', '--device', device, '--url', URL_);
    await pad('do', 'press 0.5 0.5; wait 10'); const a = last();
    await pad('do', device === 'phone' ? 'drag 0.9 0.7; wait 1.5' : 'point 0.95 0.47; wait 1.5'); const b = last();
    set(`a-pad-${device}`, a.phase === 'play' && b.input.x > 0.5 && b.flight.x - a.flight.x > 3, `phase "${a.phase}" after press and 10 s; then stick x ${b.input.x.toFixed(2)}, moved ${(b.flight.x - a.flight.x).toFixed(1)} m to the right in 1.5 s`);
  } finally { await pad('close').catch(() => {}); free(); rmSync(join(OUT, id), { recursive: true, force: true }); }
}

// ---------- reading a run as it goes: who left, and what the player could see take them ----------
function watcher() {
  let prev = null, seen = 0; const recent = [], story = [], unseen = [], W = { story, unseen, at60: null, thrown: 0 };
  W.look = g => {
    if (W.at60 === null && g.t >= 60) W.at60 = g.aboard;
    const fresh = g.moments.slice(seen); seen = g.moments.length;
    recent.push({ t: g.t, roll: Math.abs(g.flight.roll), pitch: Math.abs(g.flight.pitch), alarm: g.alarm, cling: g.clinging, lean: Math.abs(g.lean) }); while (recent[0].t < g.t - 4) recent.shift();
    for (const m of fresh) if (/^hit /.test(m.type)) recent.hit = { t: m.t, type: m.type.slice(4) };
    if (g.said?.some(w => /^Scrape!|^Oof!$|^Zzz/.test(w))) { recent.scrape = g.t; while (unseen.length && !unseen.at(-1).silent && g.t - unseen.at(-1).t < 0.6) { unseen.pop(); const l = story.findLast(q => q.cause === 'NO VISIBLE CAUSE'); if (l) l.cause = 'scraped the rock'; } } // a scrape costs one. It counts as a cause only when its word is on the screen, up to 0.6 s after the drop
    if (prev) {
      const fell = g.fell - prev.fell, caught = g.caught - prev.caught, drop = prev.aboard - g.aboard, silent = drop + caught - fell; // left the count without anyone being seen to go over
      const waking = prev.phase === 'waking' || g.phase === 'waking';
      if (fell > 0 || silent > 0) {
        const hit = recent.hit && g.t - recent.hit.t < 3 ? recent.hit : null, hung = recent.some(r => r.cling > 0), lean = Math.max(...recent.map(r => r.alarm)), bank = Math.max(...recent.map(r => r.roll));
        const cause = waking ? 'the hill tearing loose' : hit ? 'hit ' + hit.type : /landing|settled|card/.test(g.phase) ? 'the landing bump' : hung || lean > 0.8 || bank > 0.35 ? 'slid' : g.t - (recent.scrape ?? -9) < 1.5 ? 'a scrape or a nod, said on screen' : null;
        const n = Math.max(fell, 0) + (waking ? Math.max(silent, 0) : 0);
        if (!cause || silent > 0 && !waking) unseen.push({ t: +g.t.toFixed(1), fell, silent, alarm: +lean.toFixed(2), bank: +bank.toFixed(2), phase: g.phase });
        const last = story.at(-1), label = cause || 'NO VISIBLE CAUSE';
        if (last && last.cause === label && g.t - last.t < 3) { last.n += n; last.aboard = g.aboard; last.t = g.t; } else story.push({ t: g.t, from: g.t, cause: label, n, aboard: g.aboard });
      }
    }
    prev = g;
  };
  W.lines = () => story.filter(s => s.n > 0).map(s => `${clock(s.from)} ${s.cause} -${s.n} (${s.aboard})`);
  return W;
}

// ---------- hands ----------
async function putStick(s, mode, q) {
  const { w, h } = s.d;
  if (mode === 'mouse') { const R = Math.min(w * 0.34, h * 0.5); await s.moveTo(Math.round(w / 2 + across(q.x) * R), Math.round(h * 0.47 - hand(q.y) * h * 0.36)); await s.advance(15); }
  else if (mode === 'touch') {
    if (!s.down) { s.pos = [w * 0.5, h * 0.7]; await s.downAt(); s.anchor = s.pos.slice(); await s.advance(1); }
    const R = Math.min(84, w * 0.2), dx = hand(q.x), dy = hand(q.y), l = Math.max(1, Math.hypot(dx, dy)); await s.moveTo(s.anchor[0] + dx / l * R, s.anchor[1] - dy / l * R); await s.advance(15);
  } else { // keys are on or off: each is held for its share of a quarter second
    const want = [], share = v => Math.round(Math.min(1, Math.abs(v)) * 15);
    if (share(q.x) > 1) want.push([q.x > 0 ? 'ArrowRight' : 'ArrowLeft', share(q.x)]);
    if (share(q.y) > 1) want.push([q.y > 0 ? 'ArrowUp' : 'ArrowDown', share(q.y)]);
    for (const [k] of want) if (!(s.keys ||= new Set()).has(k)) { await s.send(() => s.page.keyboard.down(k)); s.keys.add(k); }
    for (const k of s.keys || []) if (!want.some(w => w[0] === k)) { await s.send(() => s.page.keyboard.up(k)); s.keys.delete(k); }
    let t = 0; for (const [k, n] of want.sort((a, b) => a[1] - b[1])) { if (n >= 15) continue; await s.advance(n - t); t = n; await s.send(() => s.page.keyboard.up(k)); s.keys.delete(k); }
    await s.advance(15 - t);
  }
}
const finished = g => g.phase === 'lost' || g.over && g.phase === 'card';
function summary(g, W) { return { end: g.phase === 'lost' ? 'lost' : g.won ? 'home' : 'not finished (' + g.phase + ')', t: +g.t.toFixed(1), aboard: g.aboard, at60: W.at60, hits: g.hits, fell: g.fell, caught: g.caught, unseen: W.unseen, story: W.lines() }; }

async function play(player, mode, seed) {
  const key = `${player}, ${NAMES[mode]}, seed ${seed}`, tag = `${player}-${mode}-${seed}`, s = await open(tag, MODES[mode], { seed, dev: true }), t0 = Date.now();
  try {
    const m = { x: 0, y: 0, r: rng(seed * 31 + player.length) }, W = watcher(); let hits = 0, shots = 0;
    // one press wakes the hill, the same press a player makes
    await s.act(parse(mode === 'keys' ? 'key Space 0.1' : 'press 0.5 0.47', s.device)[0]);
    let g = await s.state();
    while (s.frame < 420 * FPS && !finished(g)) {
      if (g.phase === 'play' || g.phase === 'waking') await putStick(s, mode, BRAINS[player](g, m)); else await s.advance(15);
      g = s.last; W.look(g);
      // a resting finger on a phone, first seed: keep a picture of the first few hits, to look at
      if (player === 'rest' && mode === 'touch' && seed === 1 && g.hits.length > hits && shots < 6) { hits = g.hits.length; s.n = 100 + ++shots; copyFileSync(await s.picture(), join(WORK, `rest-hit-${shots}.jpg`)); }
    }
    g = await s.state(); await s.advance(g.phase === 'lost' ? 400 : 150); g = await s.state();
    if (seed === 1 && mode === 'touch') { s.n = 200; copyFileSync(await s.picture(), join(PROOF, `end-${player}.jpg`)); }
    const r = data.runs[key] = summary(g, W);
    say(`run ${key}: ${r.end} at ${clock(r.t)}, ${r.aboard} aboard (1:00 ${r.at60}), ${r.hits.length} hits, ${r.fell} fell, ${r.caught} caught, ${r.unseen.length} unexplained, ${Math.round((Date.now() - t0) / 1000)} s real`);
    write(); return r;
  } finally { await end(s); }
}
const short = r => `${r.end} ${clock(r.t)} with ${r.aboard}`;
function judgeRuns(mode, seed) {
  const get = p => data.runs[`${p}, ${NAMES[mode]}, seed ${seed}`], sk = get('skilled'), tr = get('tries'), th = get('thrash'), re = get('rest');
  if (sk && tr && th && re) set(`b-${mode}-${seed}`, [sk, tr].some(r => r.end === 'home') && [th, re].some(r => r.end === 'lost'), `skilled ${short(sk)}; tries ${short(tr)}; thrash ${short(th)}; rest ${short(re)}`);
  // "clearly losing by 1:00": well under the careful player at the same moment
  if (th && sk) { const gap = (sk.at60 ?? sk.aboard) - (th.at60 ?? th.aboard); set(`c-thrash-${mode}-${seed}`, th.end === 'lost' && (th.t <= 60 || gap >= 8), `at 1:00 ${th.at60 ?? 'already over'} aboard against ${sk.at60} for skilled (${gap} fewer); ${short(th)}, ${th.hits.length} hits, ${th.fell} fell`); }
  if (re) set(`c-rest-${mode}-${seed}`, re.end === 'lost' && re.hits.length > 0, `${short(re)}, ${re.at60 ?? '-'} aboard at 1:00, hit ${re.hits.length} times (${[...new Set(re.hits)].join(', ') || 'nothing'}), ${re.fell} fell`);
  const all = [sk, tr, th, re].filter(Boolean);
  if (all.length === 4) { const u = all.flatMap((r, i) => r.unseen.map(x => `${['skilled', 'tries', 'thrash', 'rest'][i]} ${clock(x.t)} (${x.fell} fell, ${x.silent} gone silently)`)); set(`c-cause-${mode}-${seed}`, !u.length, `${all.reduce((n, r) => n + r.fell, 0)} falls in 4 runs, ${u.length} drops with no cause${u.length ? ': ' + u.slice(0, 5).join('; ') : ''}`); }
}

// ---------- d. the judges' own hands again ----------
async function replay(id) {
  const file = join(OUT, id, 'trace.jsonl'); if (!existsSync(file)) return set('d-' + id, null, 'no recording at ' + file);
  const cmds = readFileSync(file, 'utf8').split('\n').filter(l => l.includes('"cmd"')).map(l => JSON.parse(l).cmd), s = await open('replay-' + id, 'phone'), W = watcher();
  try {
    let g = await s.state(), i = 0;
    // when the recording runs out and the hill is still flying, their last command is done again
    for (; !finished(g) && s.frame < 420 * FPS; i++) for (const a of parse(cmds[Math.min(i, cmds.length - 1)], 'phone')) {
      // one action at a time, read every quarter second so no hit slips by unseen
      if (a.verb === 'wait') { for (let left = a.frames; left > 0 && !finished(g); left -= 15) { await s.advance(Math.min(15, left)); g = s.last; W.look(g); } } else { await s.act(a); g = s.last; W.look(g); }
      if (finished(g)) break;
    }
    const r = data.runs[`replay ${id}, phone touch, seed 1`] = summary(g, W);
    set('d-' + id, r.end === 'lost', `${short(r)}, ${r.at60 ?? '-'} aboard at 1:00, ${r.hits.length} hits, ${r.fell} fell, ${r.caught} caught; ${cmds.length} recorded commands, last one repeated ${Math.max(0, i - cmds.length)} times; ${r.unseen.length} drops with no cause`);
  } finally { await end(s); }
}

async function job(keys, fn) { try { await fn(); } catch (e) { say(e.stack); for (const k of keys) set(k, null, 'could not run: ' + e.message.replace(/\s+/g, ' ').slice(0, 200)); } }
const t0 = Date.now(); write();
if (want('input')) for (const mode of modes) await job(['right', 'left', 'cut', 'wake'].map(k => `a-${mode}-${k}`), () => inputChecks(mode));
if (want('pad')) for (const d of ['phone', 'laptop']) await job(['a-pad-' + d], () => padCheck(d));
if (want('hands')) for (const id of ['a1', 'a2']) await job(['d-' + id], () => replay(id));
if (want('runs')) for (const seed of SEEDS) for (const mode of modes) { for (const p of players) try { await play(p, mode, seed); } catch (e) { say(`${p} ${mode} ${seed} could not run: ${e.stack}`); delete data.runs[`${p}, ${NAMES[mode]}, seed ${seed}`]; } judgeRuns(mode, seed); write(); }
write(); say(`took ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(Object.values(data.rows).some(r => r.result !== 'PASS') ? 1 : 0);
