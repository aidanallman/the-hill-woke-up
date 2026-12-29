// The only door between the game and the band. Everything here may be missing, late or blocked, and the hill still flies.
import { memory } from './save.js';
const found = import.meta.glob('../audio/Audio.js');
export class Sound {
  constructor() { this.a = null; this.want = null; this.beat = 0; }
  async load(quality) { try { const m = await found['../audio/Audio.js'](); this.a = new m.GameAudio({ quality }); this.a.setMuted(memory.muted); this.a.open(); /* opening the device costs up to a third of a second, so it is paid before the first picture */ if (this.want) this.a.unlock(); } catch (e) { this.a = null; } }
  try(f) { if (this.a) try { f(this.a); } catch { /* sound never stops the hill */ } }
  unlock() { this.want = true; this.try(a => a.unlock()); }
  setMuted(m) { this.try(a => a.setMuted(m)); }
  play(name, o) { this.try(a => a.play(name, o)); }
  event(e, o) { this.try(a => a.event(e, o)); }
  stage(name) { if (name !== this.now) { this.now = name; this.try(a => a.setStage(name)); } }
  update(dt, s) {
    this.stage({ clouds: 'cloud', postcard: 'home' }[s.stage] || s.stage); const f = s.flight.flap; if (f && f.amp > 0.25 && f.beats !== undefined) { const top = Math.floor((f.phase + 0.97) % 1 * 2); if (top === 0 && this.half === 1) this.play('wing', { gain: Math.min(1, f.amp) }); this.half = top; }
    this.try(a => a.update(dt, s));
  }
}
