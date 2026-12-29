import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
// The Mac is shared, so the whole studio takes turns: one headless browser at a time.
// Pass slot: 'pad1' and so on for the long-lived paused sessions the judges use.
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
export async function takeSlot(name = 'main', waitMs = 540000) {
  // Two short-lived places for quick looks; anything else is a single named place.
  const dirs = name === 'main' ? ['/tmp/hill-slot-main'] : [`/tmp/hill-slot-${name}`], t0 = Date.now();
  let dir;
  for (let k = 0; ; k++) { dir = dirs[k % dirs.length];
    try { mkdirSync(dir); writeFileSync(dir + '/pid', String(process.pid)); break; }
    catch { let pid = 0; try { pid = +readFileSync(dir + '/pid', 'utf8'); } catch {}
      if (pid && !alive(pid)) { rmSync(dir, { recursive: true, force: true }); continue; }
      if (Date.now() - t0 > waitMs) throw new Error('browser slot still busy after waiting, try again shortly');
      await new Promise(r => setTimeout(r, 700 + Math.random() * 600)); }
  }
  let done = false; const free = () => { if (!done) { done = true; rmSync(dir, { recursive: true, force: true }); } };
  process.once('exit', free); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => process.exit(1));
  return free;
}
export const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export async function launch({ w = 1280, h = 720, dpr = 1, mobile = false, args = [], slot = 'main' } = {}) {
  const free = await takeSlot(slot);
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true, protocolTimeout: 240000,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--no-first-run', ...args],
    defaultViewport: { width: w, height: h, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile },
  });
  browser.on('disconnected', free);
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warn' && /THREE|WebGL|shader/i.test(m.text()))) problems.push(m.type() + ': ' + m.text().slice(0, 600)); });
  return { browser, page, problems };
}
