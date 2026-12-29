// Runs inside headless Chrome for tools/audio/render.mjs. Builds the bank, plays a job into an OfflineAudioContext.
import { GameAudio, Bank } from '/src/audio/Audio.js';
import { plan, build } from '/src/audio/bank.js';
let parts = null;
function bank(quality) { const b = new Bank(quality === 'low' ? 9e6 : undefined); parts ||= {}; const q = parts[quality] ||= plan({ quality }).map(j => ({ key: j.key, ...build(j.key, { quality }) })); for (const s of q) b.put(s); return b; }
let out = null;
// job: { dur, sr, cue, sfx, stages: [[t, name, opts]], plays: [[t, name, opts]], log: [...], air: { speed, sway }, bare, quality, solo: [tracks], mute: 'music'|'fx' }
window.renderJob = async job => {
  const sr = job.sr || 48000, dur = job.dur, ctx = new OfflineAudioContext(2, Math.ceil(sr * dur), sr), a = new GameAudio({ offline: ctx, bank: bank(job.quality || 'high'), quality: job.quality || 'high', bare: job.bare }); const peak = { voices: 0, fx: 0 };
  if (job.mute === 'music') a.music.gain.value = 0; if (job.mute === 'fx') { a.fx.gain.value = 0; a.air.gain.value = 0; }
  if (job.solo) { const t = a.band.track.bind(a.band); a.band.track = n => { const k = t(n); if (!job.solo.includes(n)) k.in.disconnect(); return k; }; }
  if (job.cue) a.cue(job.cue, { sfx: job.sfx !== false });
  else {
    const ev = [...(job.stages || []).map(([t, name, opts]) => ({ t, m: 'stage', name, opts })), ...(job.plays || []).map(([t, name, o]) => ({ t, m: 'play', name, o })), ...(job.log || [])].sort((x, y) => x.t - y.t); let i = 0, air = [46, 0, 0, 40, 0], prev = null; const dt = 1 / 60; let t = 0;
    const run = to => { for (; t < to; t += dt) {
      while (i < ev.length && ev[i].t <= t + 1e-6) { const e = ev[i++]; if (e.m === 'stage') a.setStage(e.name, e.opts); else if (e.m === 'play') a.play(e.name, e.o || {}); else if (e.m === 'air') air = e.v; else if (e.m === 'fly') prev = e.v; }
      const sway = job.air?.sway ?? 0.25, sp = job.log ? air[0] : (typeof job.air?.speed === 'number' ? job.air.speed : ['meadow', undefined, null].includes(a.stage) ? 0 : 46), roll = job.log ? air[1] : sp ? Math.sin(t * 0.7) * sway : 0;
      const flight = { speed: sp, roll, rollRate: job.log ? air[4] : Math.cos(t * 0.7) * sway * 0.7 }; if (air[5] !== undefined) { flight.pos = { y: air[5] }; flight.vel = { y: air[6] }; if (air[7]) { flight.script = { kind: air[7] }; flight.scriptTime = air[8]; } } if (job.climb && t > job.climb[0]) { flight.pos = { y: job.climb[1] + (t - job.climb[0]) * job.climb[2] }; flight.vel = { y: job.climb[2] }; }
      a.update(dt, { flight, airspeed: sp, aboard: air[3], tilt: job.log ? air[2] : Math.abs(roll) });
      peak.voices = Math.max(peak.voices, a.band.voices.filter(v => v.t <= t && v.end > t).length); peak.fx = Math.max(peak.fx, a.live.filter(v => v.end > t).length);
    } };
    // play half a second at a time, so finished notes are let go and long renders stay quick
    run(0.6); for (let k = 0.5; k < dur; k += 0.5) ctx.suspend(k).then(() => { run(k + 0.6); ctx.resume(); });
  }
  const b = await ctx.startRendering(); const L = b.getChannelData(0), R = b.getChannelData(1); out = new Float32Array(L.length * 2); for (let k = 0; k < L.length; k++) { out[2 * k] = L[k]; out[2 * k + 1] = R[k]; }
  return { frames: L.length, sr, bytes: out.byteLength, peak };
};
window.startJob = job => { window.info = window.oops = null; window.renderJob(job).then(i => { window.info = i; }, e => { window.oops = e.message + ' ' + e.stack; }); };
window.chunk = (o, n) => { const u = new Uint8Array(out.buffer, o, Math.min(n, out.byteLength - o)); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
window.readyToRender = true;
