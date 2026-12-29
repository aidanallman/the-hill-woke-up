#!/usr/bin/env node
// The play pad. A judge plays in turns and sees only pictures.
//   node qa/pad.mjs open --id judge3 --device phone|laptop [--seed 1] [--url http://localhost:5210/]
//   node qa/pad.mjs do --id judge3 "press 0.5 0.5; wait 2"
//   node qa/pad.mjs close --id judge3
// The referee reads qa/out/<id>/trace.jsonl. Judges do not.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, rmSync, openSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Session, OUT, takePlace } from './session.mjs';

const IDLE = +(process.env.PAD_IDLE_MS || 15 * 60000);
const argv = process.argv.slice(2), verb = argv.shift(), opt = {}, rest = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else rest.push(argv[i]);
const fail = m => { console.error(m); process.exit(1); };
if (!['open', 'do', 'close', '_serve'].includes(verb)) fail('usage: pad.mjs open|do|close --id NAME [...]');
if (!/^[\w.-]{1,60}$/.test(opt.id || '') || opt.id.startsWith('.')) fail('--id NAME is needed (letters, numbers, dash)');
const dir = join(OUT, opt.id), infoFile = join(dir, 'session.json');
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
const info = () => { try { return JSON.parse(readFileSync(infoFile, 'utf8')); } catch { return null; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function call(s, path, body = '') {
  return new Promise((ok, no) => {
    const q = http.request({ host: '127.0.0.1', port: s.port, path, method: 'POST', headers: { 'x-pad': s.key } }, res => { let t = ''; res.on('data', c => t += c); res.on('end', () => { try { ok(JSON.parse(t)); } catch (e) { no(e); } }); });
    q.on('error', no); q.end(body);
  });
}

async function serve() {
  let session = null, server = null, timer = null, closing = false;
  const quit = async code => { if (closing) return; closing = true; clearTimeout(timer); server && server.close(); if (session) await session.close(); rmSync(infoFile, { force: true }); process.exit(code); };
  try {
    const { place, slot } = await takePlace();
    session = await Session.open({ dir, device: opt.device, seed: +(opt.seed || 1), url: opt.url, slot });
    const first = await session.picture(), key = Math.random().toString(36).slice(2);
    const idle = () => { clearTimeout(timer); timer = setTimeout(() => { console.log('idle, closing'); quit(0); }, IDLE); };
    let queue = Promise.resolve();
    server = http.createServer((req, res) => {
      if (req.headers['x-pad'] !== key) { res.writeHead(403); return res.end('{}'); }
      let body = ''; req.on('data', c => body += c);
      req.on('end', () => { queue = queue.then(async () => {
        const send = o => res.end(JSON.stringify(o));
        if (req.url === '/close') { send({ ok: true }); return void setTimeout(() => quit(0), 50); }
        clearTimeout(timer);
        try { send({ picture: await session.do(body) }); } catch (e) { console.log(e.stack); send({ error: e.message }); }
        if (session.problems.length) session.log({ problems: [...new Set(session.problems.splice(0))] });
        idle();
      }); });
    });
    server.listen(0, '127.0.0.1', () => { writeFileSync(infoFile, JSON.stringify({ pid: process.pid, port: server.address().port, key, device: opt.device, place, first })); idle(); });
  } catch (e) { console.log(e.stack); writeFileSync(join(dir, 'error.txt'), e.message); await quit(1); }
}

if (verb === '_serve') await serve();
else if (verb === 'open') {
  if (!['phone', 'laptop'].includes(opt.device)) fail('--device phone or laptop is needed');
  const old = info(); if (old && alive(old.pid)) fail(`session "${opt.id}" is already open. Close it first.`);
  mkdirSync(dir, { recursive: true }); rmSync(infoFile, { force: true }); rmSync(join(dir, 'error.txt'), { force: true });
  const log = openSync(join(dir, 'daemon.log'), 'w');
  const pass = ['_serve', '--id', opt.id, '--device', opt.device]; for (const k of ['seed', 'url']) if (opt[k]) pass.push('--' + k, opt[k]);
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...pass], { detached: true, stdio: ['ignore', log, log] }); child.unref();
  for (let waited = 0; ; waited += 300) {
    const s = info(); if (s && s.pid === child.pid) { console.log(s.first); process.exit(0); }
    if (!alive(child.pid)) { let why = 'see ' + join(dir, 'daemon.log'); try { why = readFileSync(join(dir, 'error.txt'), 'utf8'); } catch {} fail('could not open: ' + why); }
    if (waited > 570000) { process.kill(child.pid); fail('still no free place after 9 minutes, try again'); }
    await sleep(300);
  }
} else {
  const s = info();
  if (!s || !alive(s.pid)) { if (verb === 'close') { rmSync(infoFile, { force: true }); process.exit(0); } fail(`session "${opt.id}" is not open. Sessions close after 15 idle minutes; open it again.`); }
  if (verb === 'close') { await call(s, '/close').catch(() => {}); for (let i = 0; i < 50 && alive(s.pid); i++) await sleep(200); if (alive(s.pid)) process.kill(s.pid); console.log('closed'); }
  else { const r = await call(s, '/do', rest.join(' ')).catch(e => ({ error: 'the pad stopped answering: ' + e.message })); if (r.error) fail(r.error); console.log(r.picture); }
}
