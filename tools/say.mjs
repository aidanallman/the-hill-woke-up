#!/usr/bin/env node
// Studio log. Every line here is something that really happened during the build.
// node tools/say.mjs <agent> <type> "<text>" [--to <agent>] [--file <path>]
// types: join task handoff blocked unblocked finished broke fixed score milestone note
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const [agent, type, text, ...rest] = process.argv.slice(2);
const TYPES = 'join task handoff blocked unblocked finished broke fixed score milestone note'.split(' ');
if (!agent || !TYPES.includes(type) || !text) { console.error('usage: say.mjs <agent> <' + TYPES.join('|') + '> "text" [--to agent] [--file path]'); process.exit(1); }
const opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? undefined : rest[i + 1]; };
const out = join(dirname(fileURLToPath(import.meta.url)), '../live/data/events.jsonl');
mkdirSync(dirname(out), { recursive: true });
appendFileSync(out, JSON.stringify({ t: Date.now(), agent, type, text, to: opt('to'), file: opt('file') }) + '\n');
