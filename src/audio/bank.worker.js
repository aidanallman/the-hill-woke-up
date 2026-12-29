import { plan, build } from './bank.js';
import { reverb } from './instruments.js';
import { rng } from '../shared/rng.js';
onmessage = e => {
  if (e.data.sr) { const ir = reverb(rng(5), e.data.sr, e.data.quality === 'low' ? 1.5 : 2.6); postMessage({ ir }, ir.chs.map(c => c.buffer)); }
  for (const { key } of plan(e.data)) { const s = build(key, e.data); postMessage({ key, sr: s.sr, chs: s.chs, loop: s.loop }, s.chs.map(c => c.buffer)); } postMessage({ done: true });
};
