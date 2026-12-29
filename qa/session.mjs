// One play session: a headless Chrome on the game, a clock that only moves when we step it,
// and hands that only reach the game through the browser's own input channel (CDP).
// Used by pad.mjs (the judges) and prove.mjs (the referee).
import { launch } from '../tools/browser.mjs';
import { mkdirSync, writeFileSync, appendFileSync, rmSync, readFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);

export const QA = dirname(fileURLToPath(import.meta.url)), OUT = join(QA, 'out');
export const DEVICES = { phone: { w: 390, h: 844, mobile: true }, laptop: { w: 1280, h: 800, mobile: false } };
export const FPS = 60, MAX_DO_SECONDS = 20;
const TRAVEL = 12, HOLD = 6, SETTLE = 6, PHONE_SETTLE = 12, DRAG = 18, REST = [0.5, 0.7], SAMPLE = 30;

// ---------- three places in the whole studio, each with its own pad browser slot ----------
// Judges and the proof runs take from the same three, so there are never more than three pad browsers.
export const PLACES = 1; // was 3: the Mac is short of memory tonight
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
export async function takePlace() {
  const locks = join(OUT, '.places'); mkdirSync(locks, { recursive: true });
  for (;;) {
    for (let k = 1; k <= PLACES; k++) {
      const d = join(locks, String(k));
      try {
        mkdirSync(d); writeFileSync(join(d, 'pid'), String(process.pid));
        let held = true; const free = () => { if (held) { held = false; rmSync(d, { recursive: true, force: true }); } };
        process.once('exit', free); return { place: k, slot: 'pad' + k, free };
      } catch { let pid = 0; try { pid = +readFileSync(join(d, 'pid'), 'utf8'); } catch {} if (pid && !alive(pid)) { rmSync(d, { recursive: true, force: true }); k--; } }
    }
    await new Promise(r => setTimeout(r, 2000));
  }
}

// ---------- the words a judge can use ----------
export function parse(text, device) {
  const phone = device === 'phone', acts = [];
  const num = (s, lo, hi, what) => { const n = Number(s); if (s === undefined || s === '' || !Number.isFinite(n) || n < lo || n > hi) throw new Error(`${what} must be a number from ${lo} to ${hi}, got "${s ?? ''}"`); return n; };
  for (const part of String(text).split(';').map(s => s.trim()).filter(Boolean)) {
    const [verb, ...p] = part.split(/\s+/); const at = i => [num(p[i], 0, 1, 'x'), num(p[i + 1], 0, 1, 'y')];
    const takes = (...n) => { if (!n.includes(p.length)) throw new Error(`"${part}": ${verb} takes ${n.join(' or ')} values`); };
    if (verb === 'press') { takes(2); acts.push({ verb, to: at(0), frames: phone ? HOLD + SETTLE + PHONE_SETTLE : TRAVEL + HOLD + SETTLE }); }
    else if (verb === 'point') { if (phone) throw new Error('point moves a mouse, and a phone has none. Use drag and lift.'); takes(2); acts.push({ verb, to: at(0), frames: TRAVEL + 3 }); }
    else if (verb === 'drag') { takes(2, 4); const from = p.length === 4 ? at(0) : null; acts.push({ verb, from, to: at(p.length - 2), frames: DRAG + 4 }); }
    else if (verb === 'lift') { takes(0); acts.push({ verb, frames: HOLD }); }
    else if (verb === 'key') { if (phone) throw new Error('a phone has no keyboard. Use press, drag and lift.'); takes(1, 2); const keys = p[0].split('+'); acts.push({ verb, keys, hold: Math.max(2, Math.round((p[1] === undefined ? 0.1 : num(p[1], 0.02, MAX_DO_SECONDS, 'seconds')) * FPS)), get frames() { return this.hold + SETTLE; } }); }
    else if (verb === 'wait') { takes(1); acts.push({ verb, frames: Math.round(num(p[0], 0.02, MAX_DO_SECONDS, 'seconds') * FPS) }); }
    else throw new Error(`"${verb}" is not something you can do. Verbs: press, point, drag, lift, key, wait.`);
  }
  if (!acts.length) throw new Error('nothing to do. Example: "press 0.5 0.5; wait 2"');
  const total = acts.reduce((s, a) => s + a.frames, 0);
  if (total > MAX_DO_SECONDS * FPS + 30) throw new Error(`that is ${(total / FPS).toFixed(1)} s of play, at most ${MAX_DO_SECONDS} s in one go`);
  return acts;
}

// ---------- labels without a font library: a 5 by 7 alphabet of the few signs we need ----------
const GLYPHS = { 0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100', ':': '00000 00100 00100 00000 00100 00100 00000', '.': '00000 00000 00000 00000 00000 01100 01100' };
export const stamp = frames => { const t = Math.round(frames / FPS * 10); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}.${t % 10}`; };
function label(text, w, h, k = 3) {
  const px = Buffer.alloc(w * h * 3, 16), adv = 6 * k, x0 = Math.floor((w - text.length * adv + k) / 2), y0 = Math.floor((h - 7 * k) / 2);
  [...text].forEach((ch, i) => (GLYPHS[ch] || '').split(' ').forEach((row, r) => [...row].forEach((bit, c) => {
    if (bit !== '1') return;
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { const X = x0 + i * adv + c * k + x, Y = y0 + r * k + y; if (X >= 0 && X < w && Y >= 0 && Y < h) px.fill(240, (Y * w + X) * 3, (Y * w + X) * 3 + 3); }
  })));
  return Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), px]);
}

export class Session {
  // cut: everything happens exactly the same, except no input event is ever sent. That is the control.
  static async open({ dir, device = 'phone', seed = 1, url = 'http://localhost:5210/', slot = 'pad1', cut = false, dev = false, query = {} }) {
    if (!DEVICES[device]) throw new Error('device must be phone or laptop');
    const s = new Session(); const d = DEVICES[device];
    Object.assign(s, { dir, device, d, cut, frame: 0, n: 0, pos: [d.w * REST[0], d.h * REST[1]], down: false, sent: 0, withheld: 0, sampled: 0 });
    mkdirSync(join(dir, 'raw'), { recursive: true }); writeFileSync(join(dir, 'trace.jsonl'), '');
    const u = new URL(url); u.searchParams.set('step', '1'); u.searchParams.set('seed', String(seed)); if (dev) u.searchParams.set('dev', '1'); for (const [k, v] of Object.entries(query)) u.searchParams.set(k, v);
    const { browser, page, problems } = await launch({ w: d.w, h: d.h, mobile: d.mobile, slot });
    Object.assign(s, { browser, page, problems, url: u.href });
    // everything the console and the network said while opening, kept if the game never starts
    const heard = [], began = Date.now(), note = t => heard.push(`${((Date.now() - began) / 1000).toFixed(2)} ${t}`);
    page.on('console', m => note(`console.${m.type()} ${m.text().slice(0, 600)}`)); page.on('pageerror', e => note('pageerror ' + e.message));
    page.on('request', q => note(`request ${q.method()} ${q.url().slice(0, 200)}`)); page.on('response', q => note(`response ${q.status()} ${q.url().slice(0, 200)}`));
    page.on('requestfinished', q => note(`finished ${q.url().slice(0, 200)}`)); page.on('requestfailed', q => note(`FAILED ${q.url().slice(0, 200)} ${q.failure()?.errorText}`));
    try {
      // the dev server reloads the page when somebody saves a file; a judge must never lose a run to that
      await page.evaluateOnNewDocument(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
      await page.goto(u.href, { waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction(() => typeof window.__step === 'function', { timeout: 180000 });
      s.cdp = await page.createCDPSession();
      await new Promise(r => setTimeout(r, 1200)); // the page fades its picture in on the real clock
      await s.advance(1);
    } catch (e) {
      const where = join(OUT, 'failed-opens'), name = `${basename(dir)}-${new Date().toISOString().replace(/[:.]/g, '-')}`; mkdirSync(where, { recursive: true });
      writeFileSync(join(where, name + '.log'), [`${u.href} on ${device}`, e.stack, ...heard].join('\n') + '\n');
      try { await page.screenshot({ path: join(where, name + '.jpg'), type: 'jpeg', quality: 70 }); } catch { /* the page may be beyond taking a picture */ }
      await browser.close(); throw new Error('the game did not start: ' + e.message + (problems.length ? ' | ' + problems.slice(0, 3).join(' | ') : '') + ' | console and network log: ' + join(where, name + '.log'));
    }
    return s;
  }
  log(o) { appendFileSync(join(this.dir, 'trace.jsonl'), JSON.stringify(o) + '\n'); }
  state() { return this.page.evaluate(() => window.__game); }

  // ---- hands ----
  async send(fn) { if (this.cut) { this.withheld++; return; } await fn(); this.sent++; }
  touch(type, x, y) { return this.send(() => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })); }
  async downAt() { if (this.down) return; if (this.d.mobile) await this.touch('touchStart', ...this.pos); else await this.send(() => this.page.mouse.down()); this.down = true; }
  async up() { if (!this.down) return; if (this.d.mobile) await this.touch('touchEnd'); else await this.send(() => this.page.mouse.up()); this.down = false; }
  async moveTo(x, y) { if (this.d.mobile) { if (this.down) await this.touch('touchMove', x, y); } else await this.send(() => this.page.mouse.move(x, y)); this.pos = [x, y]; }
  // a hand does not teleport: several events on the way, with play time between them
  async glide(x, y, frames) { const [a, b] = this.pos, n = Math.max(1, Math.round(frames / 2)); for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * (3 - 2 * k); await this.moveTo(a + (x - a) * e, b + (y - b) * e); await this.advance(Math.floor(frames * i / n) - Math.floor(frames * (i - 1) / n)); } }
  px([x, y]) { return [Math.min(this.d.w - 1, Math.round(x * this.d.w)), Math.min(this.d.h - 1, Math.round(y * this.d.h))]; }
  async act(a) {
    const phone = this.d.mobile;
    if (a.verb === 'wait') await this.advance(a.frames);
    else if (a.verb === 'point') { await this.glide(...this.px(a.to), TRAVEL); await this.advance(3); }
    else if (a.verb === 'press') { await this.up(); if (phone) this.pos = this.px(a.to); else await this.glide(...this.px(a.to), TRAVEL); await this.downAt(); await this.advance(HOLD); await this.up(); await this.advance(SETTLE + (phone ? PHONE_SETTLE : 0)); }
    else if (a.verb === 'drag') {
      if (a.from) { await this.up(); if (phone) this.pos = this.px(a.from); else await this.moveTo(...this.px(a.from)); } else if (!this.down && phone) this.pos = this.px(REST);
      await this.downAt(); await this.advance(4); await this.glide(...this.px(a.to), DRAG);
    }
    else if (a.verb === 'lift') { await this.up(); await this.advance(a.frames); }
    else if (a.verb === 'key') { for (const k of a.keys) await this.send(() => this.page.keyboard.down(k)); await this.advance(a.hold); for (const k of a.keys) await this.send(() => this.page.keyboard.up(k)); await this.advance(SETTLE); }
  }

  // ---- time ----
  async advance(frames) {
    while (frames > 0) {
      const cap = this.shots && this.shots[this.taken] !== undefined ? this.shots[this.taken] : Infinity;
      const n = Math.max(1, Math.min(frames, SAMPLE - (this.frame % SAMPLE), cap - this.frame));
      const shoot = this.frame + n >= cap;
      const g = await this.page.evaluate((n, dt, shoot) => { for (let i = 0; i < n; i++) window.__step(dt, !(shoot && i === n - 1)); const c = window.__dev?.ui?.chalk; return c ? { ...window.__game, said: c.pops.map(p => p.text) } : window.__game; }, n, 1 / FPS, shoot); // said: the words on screen, only with ?dev
      this.frame += n; frames -= n; this.last = g;
      if (this.frame % SAMPLE === 0 || shoot) this.log({ do: this.n, frame: this.frame, t: +(this.frame / FPS).toFixed(3), ...g });
      if (shoot) await this.shoot();
    }
  }
  async shoot() { const file = join(this.dir, 'raw', `f${this.taken}.jpg`); await this.page.screenshot({ path: file, type: 'jpeg', quality: 93 }); this.raw.push({ file, frame: this.frame }); this.taken++; }

  // ---- what a judge gets back ----
  async picture() { // the screen as it is now, without any time passing
    await this.page.evaluate(() => window.__step(0, false)); this.raw = []; this.taken = 0; await this.shoot(); return this.strip();
  }
  async do(text) {
    const acts = parse(text, this.device), total = acts.reduce((s, a) => s + a.frames, 0), count = Math.max(1, Math.min(6, Math.floor(total / 15)));
    this.n++; this.log({ do: this.n, frame: this.frame, cmd: text });
    this.raw = []; this.taken = 0; this.shots = Array.from({ length: count }, (_, i) => this.frame + Math.round(total * (i + 1) / count));
    for (const a of acts) await this.act(a);
    while (this.taken < this.shots.length) { this.shots[this.taken] = this.frame + 1; await this.advance(1); }
    this.shots = null; return this.strip();
  }
  async strip() {
    const n = this.raw.length, portrait = this.d.h > this.d.w, cols = Math.min(n, portrait ? 6 : 3);
    const w = n === 1 ? (portrait ? 390 : 1066) : portrait ? 262 : 528, h = 2 * Math.round(w * this.d.h / this.d.w / 2), L = 34;
    const out = join(this.dir, `${String(this.n).padStart(3, '0')}.jpg`), args = ['-y', '-loglevel', 'error'], filters = [], tags = [];
    this.raw.forEach((r, i) => { const tag = join(this.dir, 'raw', `l${i}.ppm`); writeFileSync(tag, label(stamp(r.frame), w, L)); args.push('-i', r.file, '-i', tag);
      filters.push(`[${2 * i}]scale=${w}:${h}:flags=lanczos,format=yuv444p,setsar=1[s${i}];[${2 * i + 1}]format=yuv444p,setsar=1[t${i}];[s${i}][t${i}]vstack,pad=${w + 4}:${h + L + 4}:2:2:color=0x101010[c${i}]`); tags.push(`[c${i}]`); });
    const layout = this.raw.map((_, i) => `${(i % cols) * (w + 4)}_${Math.floor(i / cols) * (h + L + 4)}`).join('|');
    filters.push(n > 1 ? `${tags.join('')}xstack=inputs=${n}:layout=${layout}:fill=0x101010[out]` : `[c0]copy[out]`);
    args.push('-filter_complex', filters.join(';'), '-map', '[out]', '-frames:v', '1', '-update', '1', '-q:v', '3', out);
    await run('ffmpeg', args);
    for (let i = 0; i < n; i++) { rmSync(this.raw[i].file, { force: true }); rmSync(join(this.dir, 'raw', `l${i}.ppm`), { force: true }); }
    return out;
  }
  async close() { try { await this.browser.close(); } catch { /* already gone */ } rmSync(join(this.dir, 'raw'), { recursive: true, force: true }); }
}
