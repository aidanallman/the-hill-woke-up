#!/usr/bin/env node
// The window itself: serves the view and streams what happens on the hill. Only this machine can reach it.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { ROOT, cleanText, cleanName, repoFile } from './clean.mjs';
const PORT = 5212, DATA = join(ROOT, 'live/data');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const TYPES = new Set('join task handoff blocked unblocked finished broke fixed score milestone note'.split(' '));
const KINDS = new Set('arrive edit read run look think rest oops commit'.split(' '));
export function tidy(o) {
  if (!o || !o.t || !o.agent) return; const agent = cleanName(o.agent);
  if (o.type) return TYPES.has(o.type) ? { t: o.t, agent, type: o.type, text: cleanText(o.text), to: o.to ? cleanName(o.to) : undefined } : undefined;
  if (KINDS.has(o.kind)) return { t: o.t, agent, kind: o.kind, file: repoFile(o.file), text: o.kind === 'commit' ? cleanText(o.text, 72) : undefined, role: o.role && cleanName(o.role) };
}
// log: another events file, for rehearsals
export function readAll(log) {
  const all = []; for (const f of ['events.jsonl', 'activity.jsonl']) { const p = log && f === 'events.jsonl' ? log : join(DATA, f); if (existsSync(p)) for (const l of readFileSync(p, 'utf8').split('\n')) { try { const e = tidy(JSON.parse(l)); if (e) all.push(e); } catch {} } }
  return all.sort((a, b) => a.t - b.t);
}
if (process.argv[1] && import.meta.url.endsWith('server.mjs') && process.argv[1].endsWith('server.mjs')) {
  const clients = new Set(), pos = {}, rest = {};
  const files = ['events.jsonl', 'activity.jsonl']; for (const f of files) { pos[f] = existsSync(join(DATA, f)) ? statSync(join(DATA, f)).size : 0; rest[f] = ''; }
  setInterval(() => { for (const f of files) { const p = join(DATA, f); if (!existsSync(p)) continue; const size = statSync(p).size; if (size < pos[f]) pos[f] = 0; if (size === pos[f]) continue;
    const fd = openSync(p, 'r'), b = Buffer.alloc(size - pos[f]); readSync(fd, b, 0, b.length, pos[f]); closeSync(fd); pos[f] = size;
    const parts = (rest[f] + b.toString('utf8')).split('\n'); rest[f] = parts.pop();
    for (const l of parts) { try { const e = tidy(JSON.parse(l)); if (e) for (const c of clients) c.write('data: ' + JSON.stringify(e) + '\n\n'); } catch {} } } }, 2000);
  setInterval(() => { for (const c of clients) c.write(': still here\n\n'); }, 15000);
  createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname);
    if (p === '/events') { res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' }); res.write('retry: 2000\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return; }
    if (p === '/night.json') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ made: Date.now(), events: readAll() })); return; }
    if (p === '/') p = '/index.html';
    const base = p.startsWith('/shared/') ? join(ROOT, 'src') : join(ROOT, 'live/public'), file = normalize(join(base, p));
    if (!file.startsWith(base) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end('nothing here but grass'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
  }).listen(PORT, '127.0.0.1', () => console.log('window open on http://127.0.0.1:' + PORT));
}
