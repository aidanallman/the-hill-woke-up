// Everybody's parts, one hill.
import * as THREE from 'three';
import { setupRenderer, look } from '../shared/look.js';
import * as route from '../world/route.js';
import { Rig, clamp, smooth } from './camera.js';
import { Run, VILLAGE } from './run.js';
import { memory, remember } from './save.js';
import { advice, tell, verdict } from '../ui/words.js';
import { Flight } from '../dragon/flight.js';
import { Dragon } from '../dragon/Dragon.js';
import { World } from '../world/World.js';
import { Village, Drifters } from '../village/index.js';
import { Opening } from './opening.js';
import { Sound } from './sound.js';
const WASH_AT = route.BEATS.find(b => b.stage === 'herd').from + 540;
import { mindWorkshop, within } from './guard.js';
import { backHeight } from '../shared/back.js';
import { SCRIPT } from '../world/script.js';

export function pickQuality(gl, forced) {
  if (['low', 'mid', 'high'].includes(forced)) return forced; const phone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 860; let name = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); name = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch { /* fine */ }
  if (/swiftshader|llvmpipe|software/i.test(name)) return 'low'; if (phone) return (navigator.deviceMemory || 6) <= 4 || (navigator.hardwareConcurrency || 6) <= 4 ? 'low' : 'mid'; if (/intel/i.test(name) && !/iris|arc/i.test(name)) return 'mid'; return 'high';
}

export class Game {
  constructor({ canvas, ui, input, params, reduced }) { Object.assign(this, { canvas, ui, input, params, reduced }); this.t = 0; this.paused = false; this.fps = 60; this.v = new THREE.Vector3(); this.e = new THREE.Vector3(); this.e2 = new THREE.Vector3(); this.pr = 1; this.frames = 0; this.cardT = -1; }
  async load() {
    const { canvas, params } = this, stepping = params.has('step'), T0 = performance.now(), door = window.__door || { beat() {}, k: 1 }, mark = k => { door.beat(); (this.marks ||= []).push(k + ' ' + Math.round(performance.now() - T0)); }, breathe = () => new Promise(ok => setTimeout(ok, 0));
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); setupRenderer(r); r.info.autoReset = false; r.debug.checkShaderErrors = params.has('dev') && !params.has('real'); this.quality = pickQuality(r.getContext(), params.get('quality') || (window.__door && (window.__door.lite || window.__door.k > 1) ? 'low' : ''));
    this.maxPR = Math.min(devicePixelRatio || 1, { low: 1.4, mid: 1.75, high: 2 }[this.quality]); this.minPR = { low: 0.75, mid: 0.9, high: 0.8 }[this.quality]; this.pr = stepping ? Math.min(devicePixelRatio || 1, 2) : Math.min(this.maxPR, this.quality === 'high' ? 1.5 : this.maxPR); r.setPixelRatio(this.pr);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.8, 14000); this.rig = new Rig(this.camera, { reduced: this.reduced });
    const seed = +(params.get('seed') || 1), quality = this.quality;
    this.sound = new Sound(); this.flight = new Flight(); this.dragon = new Dragon({ quality }); this.scene.add(this.dragon.object3d); mark('dragon'); await breathe(); this.world = new World({ renderer: r, scene: this.scene, quality }); mindWorkshop(this.world.foundry, door.beat); mark('world'); await breathe();
    this.village = new Village({ seed, quality, big: this.big = Math.min(innerWidth, innerHeight) < 620 ? 1.5 : 1.15 }); this.dragon.back.add(this.village.object3d); this.drifters = new Drifters({ village: this.village, seed, quality }); this.scene.add(this.drifters.object3d); this.opening = new Opening(this.village, this.world); this.scene.add(this.opening.object3d); mark('village'); await breathe();
    for (let n = 0; ; n++) { // the dragon is a download. If it stalls or arrives broken, ask again with a fresh one
      try { await within(this.dragon.ready, (n ? 15000 : 9000) * door.k); break; } catch (e) { if (n > 1) throw e; this.scene.remove(this.dragon.object3d); this.dragon = new Dragon({ quality }); this.dragon.back.add(this.village.object3d); this.scene.add(this.dragon.object3d); }
    }
    await within(this.world.ready, 40000 * door.k); mark('ready'); if (!stepping) { await Promise.race([this.sound.load(quality), new Promise(ok => setTimeout(ok, 1500))]); mark('sound'); await breathe(); }
    this.run = new Run({ flight: this.flight, dragon: this.dragon, village: this.village, drifters: this.drifters, world: this.world, seed, ui: this.ui, rig: this.rig, sound: this.sound });
    this.ctx = { world: this.world, hill: this.run.hill, eye: new THREE.Vector3(), eyeOut: new THREE.Vector3(1, 0, 0.6), eyeNow: new THREE.Vector3(), headNow: new THREE.Vector3(), home: null, cloudY: route.CLOUD_Y, ground: (x, z) => this.world.groundAt(x, z), groundY: 0, wakeT: 99, phase: 'title', t: 0 };
    this.resize(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lostContext = true; this.pause(); }); canvas.addEventListener('webglcontextrestored', () => { location.reload(); });
    const stage = params.get('stage'); if (stage && stage !== 'meadow') { this.start({ stage: stage === 'waking' ? 'clouds' : stage }); if (params.get('at')) this.jump(+params.get('at')); } else if (params.has('skipwake')) this.start({}); else this.toTitle();
    this.warming = !stepping || params.has('warm'); this.tick(0, !stepping); mark('tick'); if (!stepping) { await breathe(); await Promise.race([this.renderer.compileAsync(this.scene, this.camera), new Promise(ok => setTimeout(ok, 6000))]).catch(() => {}); mark('compiled'); this.render(); mark('drawn'); } return this;
  }
  jump(s) { const p = route.pathAt(-s), n = route.pathAt(-s - 30); if (route.lineX) { p.x = route.lineX(s); n.x = route.lineX(s + 30); } this.flight.place(p.x, p.y, p.z, Math.atan2(n.x - p.x, p.z - n.z)); this.run.course.rewind(s); this.rig.snap(this.flight); }
  toTitle() { this.#morning(); this.run.reset({ phase: 'title' }); this.ctx.hill = this.run.hill; this.rig.snap(this.flight); this.ui.reset(this.run.aboard); this.ui.set('title'); this.hinted = false; this.cardT = -1; this.ctx.wakeT = 0; this.world.meadow.reset(); this.eyes(); this.opening.place(this.ctx.eye, this.ctx.eyeOut, innerHeight > innerWidth); }
  eyes() { this.dragon.update(1e-4, this.flight, {}); const c = this.ctx; this.dragon.eyeWorld(c.eye, -1); c.eyeOut.set(0.67, 0, -0.74); c.groundY = this.world.groundAt(0, 0); }
  start({ stage = null, wander = false } = {}) { this.#morning(); this.run.reset({ phase: 'play', stage, wander }); this.ctx.wakeT = 99; this.opening.object3d.visible = false; this.rig.snap(this.flight); this.ui.canLand = wander; this.ui.reset(this.run.aboard); this.ui.set('play'); this.hinted = true; this.cardT = -1; this.paused = false; this.veil = 1; }
  // touch somebody and they answer
  poke(x, y) { const run = this.run, v = run.village, w = this.v; let best = null, b = 34; for (const s of v.slide.items) { if (s.mode === 'gone' || s.mode === 'air') continue; v.object3d.localToWorld(w.set(s.x, backHeight(s.x, s.z) + 1.4, s.z)).project(this.camera); const d = Math.hypot((w.x + 1) / 2 * this.ui.w - x, (1 - w.y) / 2 * this.ui.h - y); if (w.z < 1 && d < b) { b = d; best = s; } } if (!best) return; const r = v.set.rigs[best.id]; if (/calm|worried|home/.test(best.mode)) { best.vy = 5.5; best.y = 0.01; best.mode = 'worried'; best.t = 0; } best.joy = 2; this.sound.play(/sheep/.test(r.kind) ? 'bleat' : { cow: 'cow', pig: 'pig', dog: 'dog', goat: 'goat', piano: 'piano', bell: 'bell' }[r.kind] || 'gasp', { happy: true, gain: 0.8 }); run.pop(r.info.name, v.object3d.localToWorld(w.set(best.x, backHeight(best.x, best.z) + 5, best.z))); }
  press(e) { // the first press anywhere wakes it
    if (this.paused) return; if (this.run.phase === 'title' && !this.starting) { this.sound.unlock(); this.rig.wakeFrom(); this.run.wake(); this.ui.set('none'); this.sound.play('eye'); } else if (this.run.phase === 'play' && e && e.clientX !== undefined) this.poke(e.clientX, e.clientY);
  }
  // Lost: the hill sinks through the cloud, and on the other side of the white it is evening in the old meadow and everybody left is asleep.
  #bedtime() {
    if (!this.day) { this.day = SCRIPT.meadow; const c = h => this.day.sky.clone().set(h); SCRIPT.meadow = { ...this.day, sunC: c('#c9d6ff'), sunK: 0.95, sky: c('#4a5f96'), ground: c('#2c3a55'), rim: c('#c4d2ff'), rimK: 1.1, term: c('#6d6a9a'), zen: c('#101c40'), mid: c('#2b3f73'), hor: c('#8a86ab'), low: c('#3a4a70'), glow: c('#d9c6c4'), anti: c('#1c2750'), stars: 1, cirrus: 0.5, dens: 0.1 }; }
    this.run.tuckIn(); this.ctx.hill = this.run.hill; this.world.meadow.reset(); this.opening.object3d.visible = false; this.rig.snap(this.flight); this.veil = 1;
  }
  #morning() { if (this.day) { SCRIPT.meadow = this.day; this.day = null; } }
  again() { this.start({}); } wanderOff() { this.start({ wander: true }); }
  land() { this.ui.canLand = false; this.run.wander = false; this.jump(route.BEATS.find(b => b.stage === 'home').from + 60); this.veil = 1; this.resume(); }
  pause() { if (this.paused || !this.run || !(this.run.phase === 'play')) return; this.paused = true; this.input.release(); this.ui.set('paused'); this.sound.play('tap'); }
  resume() { if (!this.paused) return; this.paused = false; this.ui.set('play'); this.sound.play('tap'); }
  togglePause() { this.paused ? this.resume() : this.pause(); }

  step(dt, skipRender) { this.tick(dt, skipRender); }
  tick(dt, skipRender) {
    const { run, rig, ui, ctx, flight: f, dragon } = this; this.t += dt; this.frames++; run.slow = Math.max(0, run.slow - (this.paused ? 0 : dt)); this.pace = (this.pace ?? 1) + ((run.slow > 0 ? 0.42 : 1) - (this.pace ?? 1)) * (1 - Math.exp(-dt / (run.slow > 0 ? 0.05 : 0.16))); const h = this.paused ? 0 : dt * this.pace; this.input.update(dt);
    if (h || !this.frames || dt === 0) {
      run.light = run.asleep ? 0.1 : 1 - (this.world.lanterns || 0); run.update(h, this.input); if (run.phase === 'title') this.opening.update(h, -1); else if (ctx.wakeT < 20) { ctx.wakeT += h; this.opening.update(h, ctx.wakeT); }
      if (run.phase === 'waking' && f.scriptTime > 7.7 && this.ui.mode === 'none') { ui.reset(run.aboard); ui.set('play'); }
      if (ctx.wakeT > 8.4 && ctx.wakeT < 90 && !this.hinted && ui.mode === 'play') { this.hinted = true; if (this.input.used < 1.2) ui.hint(this.input.mode === 'keys' ? 'keys' : this.input.mode === 'touch' || matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'); } if (this.input.used > 2.4) ui.endHint();
      if (run.loop()) { this.veil = 1; rig.snap(f); }
      ctx.asleep = run.asleep; ctx.phase = run.phase; ctx.t = run.phase === 'waking' ? f.scriptTime : run.phaseT; ctx.hill = run.hill;
      if (ctx.wakeT < 12) { dragon.eyeWorld(ctx.eyeNow, -1); dragon.headWorld(ctx.headNow); } ctx.home = this.world.homeSpot; ctx.fall = run.fall; ctx.fallK = run.fallK; ctx.fuss = run.fuss; ctx.fussK = run.fussK; ctx.clearance = run.clearance; ctx.storm = run.stage === 'weather' ? 1 : 0; ctx.under = smooth(WASH_AT - 420, WASH_AT - 260, run.s) * (1 - smooth(WASH_AT + 40, WASH_AT + 190, run.s)); ctx.tight = run.stage === 'needles' ? 1 : 0; ctx.wakeT = Math.min(ctx.wakeT, 99); { const h = route.BEATS[4], z = run.s; ctx.wide = smooth(h.from - 90, h.from + 150, z) * (1 - smooth(h.from + 420, h.from + 640, z)) + smooth(WASH_AT + 130, WASH_AT + 300, z) * (1 - smooth(WASH_AT + 480, WASH_AT + 660, z)) + smooth(route.HOME_S - 1500, route.HOME_S - 900, z) * 0.7; }
      rig.update(h, f, ctx);
      for (const e of (this.world.events || []).splice(0)) if (e.type === 'thunder') { rig.thunder(e.k || 1); this.sound.play('thunderNear', { when: e.delay || 0 }); }
      this.world.update(h, { pos: f.base, heading: f.heading, vel: f.vel, t: this.t, stage: run.stage, stageT: run.stageT, camera: this.camera }); run.course.paint(this.world); this.world.wake(run.phase === 'title' || run.asleep ? 0 : run.phase === 'waking' ? smooth(2.4, 5.6, f.scriptTime) : 1);
      this.sound.update(h, { stage: run.phase === 'lost' ? 'lonely' : run.stage, stageT: run.stageT, flight: f, aboard: run.aboard, tilt: run.tilt, light: run.light, airspeed: f.speed });
      this.#ending(h);
    }
    ui.keys = this.input.mode === 'keys' || this.input.mode === 'pad'; ui.count(run.aboard); const cam = this.camera; let at = null; if (ui.mode === 'title') { this.v.copy(ctx.eye).project(cam); at = { x: (this.v.x + 1) / 2 * ui.w, y: (1 - this.v.y) / 2 * ui.h }; }
    this.#chalk(dt);
    if (ui.hintT >= 0 && ui.hintMode !== 'keys' && this.input.mode === 'keys') ui.hintMode = 'keys'; ui.update(dt, { way: run.wander ? null : run.s / route.HOME_S, roll: f.roll, rollRate: f.rollRate || 0, lean: run.lean, screenTilt: f.roll * 0.62, level: run.tilt.z, alarm: run.alarm, hillAt: at });
    this.veil = Math.max(0, (this.veil || 0) - dt * 1.5); ui.veil(this.veil);
    if (this.warming && !this.lostContext) this.warm(dt); if (!skipRender && !this.lostContext) this.render();
  }
  // chalk marks: who just went over, and for the very first one, who is waiting to be fetched
  #chalk() {
    const { run, ui, camera: cam, v } = this, at = p => { v.copy(p).project(cam); const back = v.z > 1; return { x: (v.x * (back ? -9 : 1) + 1) / 2 * ui.w, y: (1 - v.y * (back ? -1 : 1)) / 2 * ui.h }; }, L = run.drifters.list, M = ui.chalk.marks = [], R = p => clamp(5.5 * ui.h / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(20, cam.position.distanceTo(p))), 20, 54); if (run.phase !== 'play') { run.pops.length = 0; ui.chalk.wind = null; ui.chalk.dangers = []; return; }
    for (const d of run.down) { const q = L.find(x => x.id === d.id && x.state !== 'sweep'); if (!q) continue; const m = { ...at(q.pos), r: R(q.pos), id: d.id, name: d.name, t: d.t, a: 1 - smooth(6.8, 8, d.t), n: 1 }, o = M.find(o => Math.hypot(o.x - m.x, o.y - m.y) < (o.r + m.r) * 0.95); // a bunch gets one ring
      if (o) { const s = 1 / (o.n + 1), x = o.x + (m.x - o.x) * s, y = o.y + (m.y - o.y) * s; o.r = Math.min(92, Math.max(o.r + Math.hypot(o.x - x, o.y - y), m.r + Math.hypot(m.x - x, m.y - y))); o.x = x; o.y = y; o.n++; o.t = Math.max(o.t, m.t); o.a = Math.max(o.a, m.a); } else M.push(m); }
    for (const m of M) if (m.n > 1) m.name += ' and ' + (m.n - 1) + ' more';
    const k = run.course.held[0]; if (k && !run.caught && run.course.log.length < 3 && !run.down.length) M.push({ ...at(k.d.pos), r: R(k.d.pos) * 1.15, id: k.id, name: k.d.name, t: k.t, a: 1 }); if (k && !run.caught && M.length === 1 && M[0].id === k.id) M[0].name = tell.under(k.d.name); ui.chalk.wind = run.course.squall ? { side: run.course.squall.side, t: run.course.squall.t, text: tell.lean(run.course.squall.side) } : null;
    const f = run.flight; ui.chalk.dangers = []; for (const q of run.course.danger) { const p = q.pos, dx = p.x - f.base.x, dz = p.z - f.base.z, a = dx * Math.sin(f.heading) - dz * Math.cos(f.heading), k = smooth(290, 250, a) * smooth(16, 45, a); if (q.hit || k < 0.02) { q.ph = 0; continue; } q.ph = (q.ph || 0) + 0.12 + 0.3 * (1 - clamp(a / 290, 0, 1)); const c = at(p), rad = clamp(q.r * 1.25 * ui.h / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(30, cam.position.distanceTo(p))), 30, 120); ui.chalk.dangers.push({ ...c, r: rad, a: k, ph: q.ph }); }
    for (const p of run.pops.splice(0)) ui.chalk.pop(p.text, p.pos ? at(p.pos) : null, p.big);
  }
  render() { const r = this.renderer; r.info.reset(); r.render(this.scene, this.camera); }
  #ending(dt) {
    const run = this.run; if (run.phase === 'lost') { if (run.phaseT > 1.7 && !run.asleep) this.veil = Math.max(this.veil || 0, smooth(1.7, 2.5, run.phaseT) + dt * 1.5); if (run.phaseT > 2.6 && !run.asleep) this.#bedtime(); if (run.phaseT > 3.9 && this.ui.mode === 'play') { this.ui.lostLine = 'Only ' + run.lostAt + ' left, and nobody to ring the bell'; this.ui.lostTip = this.#advice(); this.ui.set('lost'); this.#note(false); } return; }
    if (run.phase === 'landing' && this.ui.mode === 'play') this.ui.set('landing');
    if (run.phase === 'settled' && run.phaseT > 2.8) { run.phase = 'card'; run.phaseT = 0; this.render(); const c = this.canvas, p = document.createElement('canvas'), k = Math.min(1, 1800 / Math.max(c.width, c.height)); p.width = Math.round(c.width * k); p.height = Math.round(c.height * k); p.getContext('2d').drawImage(c, 0, 0, p.width, p.height);
      const res = { aboard: run.aboard, start: VILLAGE, row: run.bestRow, near: run.near, rough: run.rough, best: { ...memory }, lost: [...run.lost.values()], found: run.found.slice(), won: true, place: 'New address, sea view' }; res.verdict = verdict(res); res.tip = this.#advice(); this.result = res; this.#note(true); this.ui.showCard(p, res); this.sound.play('stamp'); }
  }
  #advice() { const r = this.run; return advice({ hits: r.hits, fell: r.fell, knocked: r.knocked, caught: r.caught, rough: r.rough || 0, near: r.near, aboard: r.phase === 'lost' ? r.lostAt : r.aboard }); }
  #note(won) { remember({ flights: memory.flights + 1, row: Math.max(memory.row || 0, this.run.bestRow), near: Math.max(memory.near || 0, won ? this.run.near : 0), best: won ? Math.max(memory.best, this.run.aboard) : memory.best, finished: memory.finished || won }); }

  // While everybody is still asleep, visit every place once so the graphics card has met it all before take-off.
  // Drawn in one corner and painted over by the title in the same breath, so nobody sees it.
  warm(dt) {
    const W = this.wq ||= { t: 0, i: 0, list: ['clouds', 'needles', 'weather', 'herd', 'home'], ready: 0 }; if (W.done) return; W.t += dt; const playing = this.run.phase !== 'title'; if (W.t < 0.45) return; W.t = 0;
    const kick = W.i < W.list.length, n = W.list.length; if (!kick && (W.ready < n && !W.force)) { W.wait = (W.wait || 0) + 1; if (W.wait > 14) W.force = 1; return; } if (playing && !kick) { W.done = 1; return; }
    const b = route.BEATS.find(b => b.stage === W.list[W.i % n]), s = b.from + (b.to - b.from) * 0.3, r = this.renderer, cam = this.wcam ||= new THREE.PerspectiveCamera(60, 1.6, 0.8, 14000), p = route.pathAt(-s), D = this.drifters, vis = D.object3d.children.map(c => c.visible);
    cam.position.set(p.x, p.y + 32, p.z + 64); cam.lookAt(p.x, p.y, p.z - 60); D.object3d.children.forEach(c => { c.visible = true; }); this.world.update(1e-5, { pos: p, heading: 0, vel: this.v.set(0, 0, -45), camera: cam, stage: b.stage });
    try { if (kick) r.compileAsync(this.scene, cam).then(() => { W.ready++; }, () => { W.ready++; }); else { r.setViewport(0, 0, 96, 60); r.render(this.scene, cam); r.setViewport(0, 0, innerWidth, innerHeight); } } catch { /* it will simply load on the way */ }
    D.object3d.children.forEach((c, i) => { c.visible = vis[i]; }); if (++W.i >= n * 2) W.done = 1; const f = this.flight; this.world.update(0, { pos: f.base, heading: f.heading, vel: f.vel, camera: this.camera, stage: this.run.stage });
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.ui.resize(); }
  // keep it smooth: measure real frames, give up sharpness before smoothness
  measure(ms) { if (ms > 250) return; this.avg = (this.avg || ms) + (ms - (this.avg || ms)) * 0.05; this.fps = 1000 / this.avg; this.calm = (this.calm || 0) + ms; if (this.calm < 1400 || document.hidden) return; const slow = this.quality === 'high' ? 19.5 : 26; let pr = this.pr; if (this.avg > slow) pr *= clamp(Math.sqrt(slow * 0.9 / this.avg), 0.7, 0.93); else if (this.avg < slow * 0.72 && pr < this.maxPR && (this.ups = (this.ups || 0) + 1) < 5) pr *= 1.1; else return; pr = clamp(pr, this.minPR, this.maxPR); if (Math.abs(pr - this.pr) > 0.03) { this.pr = pr; this.renderer.setPixelRatio(pr); this.renderer.setSize(innerWidth, innerHeight, false); } this.calm = 0; }
  state() { const r = this.run, f = this.flight; return { stage: r.stage, stageT: r.stageT, t: r.t, phase: r.phase, aboard: r.aboard, lost: [...r.lost.values()], caught: r.caught, found: r.found.slice(), bumps: r.bumps, moments: r.course.log.slice(), row: r.row, bestRow: r.bestRow, near: r.near, hits: r.hits.slice(), fell: r.fell, people: r.drifters.list.map(d => ({ id: d.id, name: d.name, x: d.x, y: d.y, z: d.z, state: d.state })), dangers: r.course.sees(), clinging: r.village.slide.items.filter(s => s.mode === 'cling').length, flight: { x: f.base.x, y: f.base.y, z: f.base.z, s: r.s, roll: f.roll, pitch: f.pitch, heading: f.heading, speed: f.speed }, lean: r.lean, alarm: r.alarm, tilt: { ...r.tilt }, target: r.fall ? { x: r.fall.x, y: r.fall.y, z: r.fall.z, k: r.fallK } : null, over: r.over, won: r.won, fps: Math.round(this.fps), pr: this.pr, quality: this.quality, programs: this.renderer.info.programs.length, calls: this.renderer.info.render.calls, tris: this.renderer.info.render.triangles, input: { x: this.input.x, y: this.input.y } }; }
}
