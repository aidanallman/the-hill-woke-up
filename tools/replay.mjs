#!/usr/bin/env node
// Plays a judge's own recorded hands again on the game as it is now, touch for touch.
//   node tools/replay.mjs a1 a2 [--url http://localhost:5210/] [--seed 1]
// When the recording runs out and the hill is still flying, the last thing they did is done again.
import { readFileSync, mkdirSync } from 'node:fs';
import { Session, parse, OUT } from '../qa/session.mjs';
const v = process.argv.slice(2), a = {}, who = []; for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) a[v[i].slice(2)] = v[++i]; else who.push(v[i]);
for (const id of who) {
  const cmds = readFileSync(`${OUT}/${id}/trace.jsonl`, 'utf8').split('\n').filter(l => l.includes('"cmd"')).map(l => JSON.parse(l).cmd), dir = `${OUT}/replay-${id}`; mkdirSync(dir, { recursive: true });
  const s = await Session.open({ dir, device: 'phone', seed: +(a.seed || 1), url: a.url, slot: 'main', query: { quality: 'low' } }); s.shoot = async () => {};
  let at60 = null, g = null, last = 0; for (let i = 0; i < cmds.length + 12; i++) { for (const act of parse(cmds[Math.min(i, cmds.length - 1)], 'phone')) { await s.act(act); g = await s.page.evaluate(() => { const g = window.__game; return { t: g.t, phase: g.phase, aboard: g.aboard, hits: g.hits, fell: g.fell, caught: g.caught, stage: g.stage }; }); if (at60 === null && g.t >= 60) at60 = g.aboard; if (g.t - last > 15) { last = g.t; console.log(`   ${g.t.toFixed(0)} s ${g.stage} ${g.aboard} aboard, ${g.hits.length} hits, ${g.fell} fell, ${g.caught} caught`); } if (/lost|card/.test(g.phase)) break; } if (/lost|card/.test(g.phase)) break; }
  console.log(`${id}: ${g.phase === 'lost' ? 'LOST the village' : g.phase} at ${g.t.toFixed(0)} s with ${g.aboard}. At 1:00 ${at60 ?? 'already over'}. Hits: ${g.hits.join(' ') || 'none'}. Fell ${g.fell}, caught ${g.caught}`); await s.close();
}
process.exit(0);
