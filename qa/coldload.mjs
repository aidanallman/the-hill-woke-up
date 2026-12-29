#!/usr/bin/env node
// Does the game survive a cold start on a bad connection?
//   node qa/coldload.mjs --url http://localhost:5213/
//   --only loads,faults,slow,noworkers   --loads 30   --slowdown 6
//   --tag NAME   keep this run apart: pictures and report go to qa/out/coldload/NAME/, qa/proof/coldload.md is left alone
//   --modes once,always,stall   --files "regex"   a few faults again; that report goes to qa/out/coldload/partial.md
// One browser, one page at a time, a fresh private context with the cache off for every load, the real clock.
// Faults are made by a small proxy in front of --url, so they hit every request, workers included,
// and look to the browser exactly like a connection that died.
// Writes qa/out/coldload/ (every load: log and last picture) and qa/proof/coldload.md.
import http from 'node:http';
import { inflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { loadavg } from 'node:os';
import { launch } from '../tools/browser.mjs';
import { QA, OUT, DEVICES } from './session.mjs';

const argv = process.argv.slice(2), opt = {}; for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[++i];
const UP = new URL(opt.url || 'http://localhost:5213/'), LOADS = +(opt.loads ?? 30), SLOW = +(opt.slowdown || 6);
const only = opt.only ? String(opt.only).split(',') : null, want = n => !only || only.includes(n);
const DIR = join(OUT, 'coldload', opt.tag ? String(opt.tag) : ''), LIMIT = 12000;
rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true }); mkdirSync(join(QA, 'proof'), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = s => console.log(s);
const MODES = opt.modes ? String(opt.modes).split(',') : ['once', 'always', 'stall'], FILES = opt.files ? new RegExp(opt.files) : null;

// ---------- the proxy that breaks things ----------
let fault = null, reqs = [], bucket = 0; // fault: {path, mode:'once'|'always'|'stall'} or {mode:'slow'}
const proxy = http.createServer((q, r) => {
  const path = new URL(q.url, 'http://x').pathname, rec = { at: Date.now(), path }; reqs.push(rec);
  const hit = fault && fault.path === path && (fault.mode === 'always' || !fault.used);
  if (hit) fault.used = true;
  if (hit && fault.mode !== 'stall') { rec.did = 'connection dropped'; q.socket.resetAndDestroy(); return; }
  const forward = () => {
    const u = http.request({ host: UP.hostname, port: UP.port, path: q.url, method: q.method, headers: { ...q.headers, host: UP.host, connection: 'close' } }, res => {
      rec.status = res.statusCode;
      // never reuse a connection: the browser silently retries on a reused one, which would hide the fault
      const head = { ...res.headers, connection: 'close', 'cache-control': 'no-store' };
      if (fault?.mode !== 'slow') { r.writeHead(res.statusCode, head); res.pipe(r); res.on('end', () => { rec.done = Date.now(); }); return; }
      // slow 3G: 400 ms before the first byte, 400 kbit/s shared by everything in flight
      const parts = []; res.on('data', c => parts.push(c)); res.on('end', async () => {
        const body = Buffer.concat(parts); await sleep(400); if (r.destroyed) return; r.writeHead(res.statusCode, head);
        for (let i = 0; i < body.length && !r.destroyed; i += 5000) { const n = Math.min(5000, body.length - i); bucket = Math.max(bucket, Date.now()) + n / 50; await sleep(bucket - Date.now()); r.write(body.subarray(i, i + n)); }
        r.end(); rec.done = Date.now();
      });
    });
    u.on('error', e => { rec.did = 'THE SERVER UNDER TEST DID NOT ANSWER: ' + e.code; q.socket.destroy(); });
    q.pipe(u);
  };
  if (hit) { rec.did = 'stalled 20 s'; setTimeout(forward, 20000); } else forward();
});
await new Promise(ok => proxy.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${proxy.address().port}${UP.pathname}`;

// ---------- does the title hold still? ----------
// A first frame with its time wrong once threw the whole hill across the screen as the title came up. So: a few small, blurred
// pictures from the moment the title appears, set against one taken 4 s later. The interface is hidden for them, pointing hand and all.
// A title that is only breathing scores a few points out of 255, a burst scores far more.
const JUMP = 14;
// ---------- is anything drawn? A bare background gradient has no detail across a row ----------
function looks(png) {
  let p = 8, w = 0, h = 0, ch = 3; const idat = [];
  while (p < png.length) { const n = png.readUInt32BE(p), t = png.toString('ascii', p + 4, p + 8), d = png.subarray(p + 8, p + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; } else if (t === 'IDAT') idat.push(d); p += 12 + n; }
  const raw = inflateSync(Buffer.concat(idat)), row = w * ch, out = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) { const v = raw[y * (row + 1) + 1 + x], a = x >= ch ? out[y * row + x - ch] : 0, b = y ? out[(y - 1) * row + x] : 0, c = x >= ch && y ? out[(y - 1) * row + x - ch] : 0;
      let pr = 0; if (f === 1) pr = a; else if (f === 2) pr = b; else if (f === 3) pr = (a + b) >> 1; else if (f === 4) { const q = a + b - c, da = Math.abs(q - a), db = Math.abs(q - b), dc = Math.abs(q - c); pr = da <= db && da <= dc ? a : db <= dc ? b : c; }
      out[y * row + x] = (v + pr) & 255; } }
  let edges = 0, hash = 0; for (let y = 0; y < h; y++) for (let x = ch; x < row; x += ch) { if (Math.abs(out[y * row + x + 1] - out[y * row + x + 1 - ch]) > 8) edges++; hash = (hash * 31 + (out[y * row + x] >> 3)) | 0; }
  return { drawn: edges / (w * h) > 0.004, hash, w, h, ch, px: out };
}
function blur(v) { const W = 16, H = Math.round(W * v.h / v.w), g = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const x0 = Math.floor(x * v.w / W), x1 = Math.floor((x + 1) * v.w / W), y0 = Math.floor(y * v.h / H), y1 = Math.floor((y + 1) * v.h / H); for (let c = 0; c < 3; c++) { let t = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) t += v.px[(j * v.w + i) * v.ch + c]; g.push(t / ((x1 - x0) * (y1 - y0))); } } return g; }
const apart = (a, b) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length;
async function watchTitle(page, cdp, d, file) {
  const t0 = Date.now(), shot = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: d.w, height: d.h, scale: 0.16 } })).data, 'base64');
  await page.evaluate(() => { document.getElementById('ui').style.visibility = 'hidden'; });
  const early = []; while (Date.now() - t0 < 1500) { early.push({ t: (Date.now() - t0) / 1000, png: await shot() }); await sleep(150); }
  await sleep(4000); const late = await shot();
  await page.evaluate(() => { document.getElementById('ui').style.visibility = ''; });
  const ref = blur(looks(late)), scored = early.map(e => ({ ...e, off: apart(blur(looks(e.png)), ref) })), worst = scored.reduce((a, b) => b.off > a.off ? b : a);
  writeFileSync(join(DIR, file + '-title-worst.png'), worst.png); writeFileSync(join(DIR, file + '-title-later.png'), late);
  return { jump: +worst.off.toFixed(1), jumpAt: +worst.t.toFixed(1), scores: scored.map(e => +e.off.toFixed(1)), took: (Date.now() - t0) / 1000 };
}


// ---------- one browser, given back now and then so the rest of the studio gets a turn ----------
let shared = null, used = 0;
async function browser() {
  if (shared && used >= 4) { await shared.close(); shared = null; await sleep(1500); }
  while (!shared) { try { const l = await launch({ w: 390, h: 844, mobile: true }); shared = l.browser; used = 0; await l.page.close(); } catch (e) { if (!/slot still busy/.test(e.message)) throw e; say('waiting for the browser slot'); } }
  used++; return shared;
}

const heartbeat = () => { let last = performance.now(); window.__gap = 0; const f = n => { window.__gap = Math.max(window.__gap, n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); };
const probe = () => {
  const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.width > 0 && r.height > 0; };
  // words a stuck player is shown: real text in the page that asks them to tap, try again or reload
  let message = ''; if (!window.__step) for (const e of document.querySelectorAll('body *')) { if (e.children.length || !/try again|tap|reload|newer one/i.test(e.textContent || '')) continue; if (vis(e)) { const r = e.getBoundingClientRect(); message = e.textContent.trim(); window.__msgAt = [r.x + r.width / 2, r.y + r.height / 2]; break; } }
  if (!message && !window.__step && document.body?.dataset.failed) { message = document.body.dataset.failed; window.__msgAt = [innerWidth / 2, innerHeight / 2]; }
  // Is the title really dressed? The styles travel inside the code, so ask what the page looks like, using only things index.html does not set itself:
  // the picture and the interface fill the window, the title is laid over them, and the heading for screen readers is tucked away.
  let css = false; try { const st = q => getComputedStyle(document.querySelector(q)), fills = q => { const b = document.querySelector(q).getBoundingClientRect(); return Math.abs(b.x) < 2 && Math.abs(b.y) < 2 && Math.abs(b.width - innerWidth) < 2 && Math.abs(b.height - innerHeight) < 2; };
    css = fills('#scene') && fills('#ui') && st('#scene').position === 'absolute' && st('#ui').position === 'absolute' && st('#ui .title').position === 'absolute' && st('#ui h1').position === 'absolute' && st('#ui h1').width === '1px'; } catch {}
  return { ready: !!window.__step && document.body.classList.contains('ready'), phase: window.__step ? window.__game.phase : null, message, msgAt: window.__msgAt, gap: window.__gap || 0, css };
};

let loadNo = 0;
// give: how long to wait for an end state. f: the fault. retry: once a message shows, mend the file and tap it
async function load({ name, device, f = null, noWorkers = false, give = 60000, retry = false }) {
  const d = DEVICES[device], b = await browser(), ctx = await b.createBrowserContext(), page = await ctx.newPage(), log = [], t0 = Date.now(), at = () => +((Date.now() - t0) / 1000).toFixed(2);
  const r = { name, device, noWorkers, outcome: 'hang', answered: null, blank: 0, freeze: 0, still: 0, message: '', retry: null, errors: [], failed: [], load1: +loadavg()[0].toFixed(0) };
  const file = String(++loadNo).padStart(3, '0') + '-' + name.replace(/[^\w.-]+/g, '-').slice(0, 70);
  fault = f ? { ...f } : null; reqs = []; bucket = 0;
  try {
    await page.setViewport({ width: d.w, height: d.h, isMobile: d.mobile, hasTouch: d.mobile, deviceScaleFactor: 1 });
    await page.setCacheEnabled(false);
    const cdp = await page.createCDPSession(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
    page.on('console', m => { log.push(`${at()} console.${m.type()} ${m.text().slice(0, 600)}`); if (m.type() === 'error') r.errors.push(m.text().slice(0, 200)); });
    page.on('pageerror', e => { log.push(`${at()} pageerror ${e.message}`); r.errors.push('pageerror: ' + e.message.slice(0, 200)); });
    page.on('requestfailed', q => { const s = `${new URL(q.url()).pathname} ${q.failure()?.errorText}`; r.failed.push(s); log.push(`${at()} requestfailed ${s}`); });
    page.on('response', s => { if (s.status() >= 400) log.push(`${at()} http ${s.status()} ${s.url()}`); });
    await page.evaluateOnNewDocument(heartbeat);
    // the live picture normally fades in over the painted one, which would half hide what the first frames do
    await page.evaluateOnNewDocument(() => new MutationObserver((_, m) => { if (!document.documentElement) return; const s = document.createElement('style'); s.textContent = '#scene{transition:none!important}'; document.documentElement.append(s); m.disconnect(); }).observe(document, { childList: true, subtree: true }));
    if (noWorkers) await page.evaluateOnNewDocument(() => { delete window.Worker; delete window.SharedWorker; });
    page.goto(BASE, { waitUntil: 'load', timeout: give + 60000 }).catch(e => log.push(`${at()} goto ${e.message}`));
    let blankFrom = t0, stillFrom = t0, lastHash = null, readyAt = null, pressed = 0, msgSince = null;
    const press = async (x, y) => { if (d.mobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    let lastShot = 0;
    while (Date.now() - t0 < give) {
      await sleep(250);
      let s; try { s = await page.evaluate(probe); } catch { continue; } // between documents
      r.freeze = Math.max(r.freeze, s.gap); if (s.ready && s.phase === 'title') r.css = s.css;
      if (Date.now() - lastShot >= 1500 || s.ready || s.message) {
        lastShot = Date.now();
        try { const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: d.w, height: d.h, scale: 0.16 } }); const v = looks(Buffer.from(data, 'base64')), now = Date.now();
          if (blankFrom !== null) { r.blank = Math.max(r.blank, now - blankFrom); if (v.drawn) blankFrom = null; } else if (!v.drawn) blankFrom = now;
          // a picture that does not change while the player is still waiting, with nothing to tell them why
          if (v.hash !== lastHash || s.ready || s.message) { stillFrom = now; lastHash = v.hash; } else r.still = Math.max(r.still, now - stillFrom);
        } catch (e) { log.push(`${at()} screenshot ${e.message.slice(0, 100)}`); }
      }
      if (s.ready && !readyAt) { readyAt = at(); log.push(`${readyAt} ready, phase ${s.phase}`); }
      if (s.ready && s.phase === 'title' && r.jump === undefined) { try { const w = await watchTitle(page, cdp, d, file); Object.assign(r, w); log.push(`${at()} title against 4 s later: ${w.scores.join(' ')}`); } catch (e) { log.push(`${at()} title watch ${e.message.slice(0, 100)}`); } blankFrom = null; stillFrom = Date.now(); }
      if (s.ready && s.phase !== 'title') { r.answered = +(at() - (r.took || 0)).toFixed(2); r.outcome = 'plays'; break; }
      if (s.ready && Date.now() - pressed > 2000) { pressed = Date.now(); await press(d.w / 2, d.h / 2); }
      if (s.message) { msgSince ??= Date.now(); r.message = s.message;
        // the old build reloads by itself once, so give a message a moment to prove it is the end of the road
        if (Date.now() - msgSince > 3000) { r.outcome = 'message'; r.messageAt = at(); break; } } else msgSince = null;
    }
    if (blankFrom !== null) r.blank = Math.max(r.blank, Date.now() - blankFrom);
    if (r.outcome === 'message' && retry) {
      fault = null; const s = await page.evaluate(probe); log.push(`${at()} file mended, tapping "${s.message}" at ${s.msgAt}`); await press(...s.msgAt); r.retry = false;
      for (const t1 = Date.now(); Date.now() - t1 < 45000; ) { await sleep(500); try { const q = await page.evaluate(probe); if (q.ready) { if (q.phase !== 'title') { r.retry = true; break; } await press(d.w / 2, d.h / 2); await sleep(1000); } } catch { /* reloading */ } }
    }
    if (r.outcome === 'plays') { for (let i = 0; i < 12; i++) { await sleep(500); try { r.freeze = Math.max(r.freeze, (await page.evaluate(probe)).gap); } catch {} } } // late files, the sound among them
    // A stalled file is often one the title never waits for, so the load would end before the 20 s are up and nobody would see what
    // happens when it lands. Keep watching until it has, then a few seconds more, and check the game clock is still going
    if (f?.mode === 'stall' && r.outcome === 'plays') {
      for (const t1 = Date.now(); Date.now() - t1 < 30000 && !reqs.some(q => q.did === 'stalled 20 s' && q.done); ) { await sleep(500); try { r.freeze = Math.max(r.freeze, (await page.evaluate(probe)).gap); } catch {} }
      try { const clock = () => page.evaluate(() => window.__game.t), a = await clock(); await sleep(3000); const b = await clock(); r.after = +(b - a).toFixed(1); r.freeze = Math.max(r.freeze, (await page.evaluate(probe)).gap); log.push(`${at()} stalled file ${reqs.some(q => q.did === 'stalled 20 s' && q.done) ? 'has landed' : 'still not delivered'}, game clock moved ${r.after} s in 3 s`); if (b === a) r.outcome = 'hang'; } catch (e) { r.outcome = 'hang'; log.push(`${at()} the page stopped answering after the stall: ${e.message.slice(0, 100)}`); }
    }
    try { await page.screenshot({ path: join(DIR, file + '.jpg'), type: 'jpeg', quality: 60 }); } catch {}
  } catch (e) { r.outcome = 'test broke: ' + e.message.slice(0, 200); log.push(e.stack); }
  finally { try { await ctx.close(); } catch {} }
  r.requests = reqs.map(q => ({ path: q.path, t: +((q.at - t0) / 1000).toFixed(2), status: q.status, did: q.did, done: q.done ? +((q.done - t0) / 1000).toFixed(2) : null }));
  r.serverDown = reqs.some(q => q.did?.startsWith('THE SERVER'));
  if (f?.path) { r.asked = reqs.filter(q => q.path === f.path).length; r.delivered = reqs.some(q => q.path === f.path && q.status === 200); }
  for (const k of ['blank', 'freeze', 'still']) r[k] = +(r[k] / 1000).toFixed(1);
  fault = null;
  writeFileSync(join(DIR, file + '.json'), JSON.stringify({ ...r, log }, null, 1));
  say(`${name} [${device}]${r.jump === undefined ? '' : ` title off by ${r.jump}${steady(r) ? '' : ' FAIL'}`} ${r.outcome}${r.answered ? ' at ' + r.answered + 's' : ''}, blank ${r.blank}s, freeze ${r.freeze}s${r.message ? ', says "' + r.message + '"' : ''}${r.retry === null ? '' : ', retry ' + r.retry}${r.serverDown ? ' SERVER DOWN' : ''}`);
  return r;
}

// ---------- verdicts ----------
const worst = r => Math.max(r.blank, r.freeze, r.still);
const calm = r => worst(r) * 1000 <= LIMIT;
const steady = r => !(r.jump > JUMP);
const playsWell = r => r.outcome === 'plays' && calm(r) && r.css && steady(r);
const why = r => [r.serverDown && 'THE SERVER UNDER TEST WENT AWAY', r.outcome === 'hang' && 'waits for ever', r.outcome.startsWith('test') && r.outcome, r.blank > 12 && `blank ${r.blank}s`, r.freeze > 12 && `frozen ${r.freeze}s`, r.still > 12 && `nothing moves ${r.still}s`, r.outcome === 'plays' && !r.css && 'plays without its styles', !steady(r) && `the title jumps (${r.jump} of 255 against 4 s later, ${r.jumpAt} s after it appears)`].filter(Boolean).join(', ');

const results = { loads: [], faults: [], slow: null, noworkers: null }; let files = [];
function report() {
  const L = results.loads, ok = L.filter(playsWell), times = ok.map(r => r.answered).sort((a, b) => a - b), q = k => times.length ? times[Math.min(times.length - 1, Math.floor(times.length * k))] + ' s' : 'none';
  const md = ['# Cold loads and broken connections', '', `Run ${new Date().toISOString()} against ${UP.href} (${files.find(p => /main-.*\.js$/.test(p)) || 'bundle unknown'}), processor slowed ${SLOW} times, real clock, cache off, a new private context each time. Load average on this Mac during the run: ${Math.min(...all().map(r => r.load1))} to ${Math.max(...all().map(r => r.load1))}, so times are far worse than on a quiet machine.`, '',
    `Pass means: the title answers a press, the title does not jump as it appears (under ${JUMP} of 255, small blurred pictures against one 4 s later), and the page is never blank or frozen for more than 12 s. ` + 'For a file that never arrives, a friendly message the player can tap, which works once the file is back, also passes. Logs and a picture of every load: `qa/out/coldload/`.', ''];
  if (L.length) {
    md.push('## Plain cold loads', '', '| | Loads | Played | Passed | Time to a title that answers: middle, slowest |', '|---|---|---|---|---|');
    for (const dev of ['phone', 'laptop']) { const M = L.filter(r => r.device === dev), P = M.filter(playsWell).map(r => r.answered).sort((a, b) => a - b); md.push(`| ${dev} | ${M.length} | ${M.filter(r => r.outcome === 'plays').length} | ${P.length} | ${P.length ? P[P.length >> 1] + ' s, ' + P.at(-1) + ' s' : 'none'} |`); }
    md.push('', `All passing loads: middle ${q(0.5)}, nine in ten within ${q(0.9)}. Page errors or console errors in ${L.filter(r => r.errors.length).length} loads.`, '');
    const bad = L.filter(r => !playsWell(r)); if (bad.length) md.push('| Load | What happened | Result |', '|---|---|---|', ...bad.map(r => `| ${r.name}, ${r.device} | ${why(r)} | FAIL |`), '');
  }
  if (results.faults.length) {
    md.push('## One file at a time goes wrong', '', '| File | Dropped once | Never arrives | Stalls 20 s |', '|---|---|---|---|');
    for (const path of files) { const get = m => results.faults.find(r => r.path === path && r.mode === m);
      const cell = (r, m) => { if (!r) return 'not run'; const good = m === 'always' ? (playsWell(r) || (r.outcome === 'message' && r.retry === true && calm(r))) : playsWell(r);
        const what = r.outcome === 'plays' ? `plays at ${r.answered} s${m === 'always' ? ', without it' : r.delivered ? '' : ', never asked again'}` : r.outcome === 'message' ? `says "${r.message}"${r.retry === null ? '' : r.retry ? ', tap works' : ', tap does nothing'}` : why(r);
        return `${good ? 'PASS' : 'FAIL'}: ${what}${!good && r.outcome !== 'hang' && why(r) && !what.includes(why(r)) ? ' (' + why(r) + ')' : ''}`; };
      md.push(`| ${path.split('/').pop()} | ${cell(get('once'), 'once')} | ${cell(get('always'), 'always')} | ${cell(get('stall'), 'stall')} |`); }
    md.push('');
  }
  if (results.slow || results.noworkers) { md.push('## Other bad days', '', '| Run | What happened | Result |', '|---|---|---|');
    for (const [label, r] of [['Slow 3G (400 ms, 400 kbit/s), phone', results.slow], ['No Workers, phone', results.noworkers]]) if (r) md.push(`| ${label} | ${r.outcome === 'plays' ? 'plays at ' + r.answered + ' s' : r.outcome}${why(r) ? ', ' + why(r) : ''}, longest blank ${r.blank} s, longest freeze ${r.freeze} s | ${playsWell(r) ? 'PASS' : 'FAIL'} |`);
    md.push(''); }
  writeFileSync(FILES || opt.modes || opt.tag ? join(DIR, 'partial.md') : join(QA, 'proof', 'coldload.md'), md.join('\n'));
  writeFileSync(join(DIR, 'summary.json'), JSON.stringify({ url: UP.href, files, results }, null, 1));
}
const all = () => [...results.loads, ...results.faults, results.slow, results.noworkers].filter(Boolean);

// ---------- run ----------
async function serverUp() { return new Promise(ok => { const q = http.get(UP, r => { r.resume(); ok(r.statusCode === 200); }); q.on('error', () => ok(false)); q.setTimeout(20000, () => { q.destroy(); ok(false); }); }); }
async function run(o) { let r; for (let k = 0; k < 3; k++) { for (let w = 0; !(await serverUp()); w++) { if (w > 60) throw new Error('the server under test is gone: ' + UP.href); await sleep(5000); } r = await load(o); if (!r.serverDown) break; say('the server under test went away mid load, doing it again'); } return r; }

// which files does a whole visit ask for? one quiet look, not throttled by any fault
if (!only || only.some(n => n !== 'loads')) { const r = await run({ name: 'discover', device: 'phone', give: 120000 }); files = [...new Set(r.requests.map(q => q.path))].filter(p => p !== UP.pathname && !/\.html$|favicon/.test(p)); say('files: ' + files.join(' ')); }
if (want('loads')) for (let i = 0; i < LOADS; i++) { results.loads.push(await run({ name: `cold ${i + 1}`, device: i % 2 ? 'laptop' : 'phone', give: 90000 })); report(); }
if (want('slow')) { results.slow = await run({ name: 'slow 3G', device: 'phone', f: { mode: 'slow' }, give: 240000 }); report(); }
if (want('noworkers')) { results.noworkers = await run({ name: 'no workers', device: 'phone', noWorkers: true, give: 90000 }); report(); }
if (want('faults')) for (const mode of MODES) for (const [i, path] of files.entries()) {
  if (FILES && !FILES.test(path)) continue;
  const r = await run({ name: `${mode} ${path.split('/').pop()}`, device: i % 2 ? 'laptop' : 'phone', f: { path, mode }, give: 75000, retry: mode === 'always' });
  results.faults.push({ ...r, path, mode }); report();
}
report();
if (shared) await shared.close(); proxy.close();
const failedAny = results.loads.some(r => !playsWell(r)) || results.faults.some(r => !(playsWell(r) || (r.mode === 'always' && r.outcome === 'message' && r.retry && calm(r)))) || [results.slow, results.noworkers].some(r => r && !playsWell(r));
say(failedAny ? 'SOMETHING FAILED' : 'ALL PASSED');
process.exit(failedAny ? 1 : 0);
