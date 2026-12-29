#!/usr/bin/env node
// Freeze the night so far into watch/night.json, cleaned a second time, for the page that is published next to the game.
//   node live/bake.mjs
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, cleanText } from './clean.mjs';
import { readAll } from './server.mjs';
let last = {}; const events = readAll().map(e => ({ ...e, text: e.text && cleanText(e.text, 110) })).filter(e => { if (!e.kind || ['arrive', 'commit', 'rest', 'oops'].includes(e.kind)) return true; const k = e.kind + (e.file || ''), p = last[e.agent]; if (p && p.k === k && e.t - p.t < 20000) return false; last[e.agent] = { k, t: e.t }; return true; });
const out = JSON.stringify({ made: events.at(-1)?.t || 0, events }); const bad = out.match(/\/Users\/|\/private\/|[\w.]+@[\w-]+\.\w{2,}|\bsk-[\w-]{8,}|gh[pousr]_\w{10,}/); if (bad) { console.error('refusing to write, found something private-looking'); process.exit(1); }
mkdirSync(join(ROOT, 'watch'), { recursive: true }); writeFileSync(join(ROOT, 'watch/night.json'), out);
let stats = {}; try { const s = JSON.parse(readFileSync(join(ROOT, 'live/data/stats.json'), 'utf8')).totals; stats = `${s.agents} agents, ${s.toolCalls} tool calls, ${s.commits} commits`; } catch {}
console.log(`watch/night.json: ${events.length} moments, ${Math.round(out.length / 1024)} KB. ${stats}`);
