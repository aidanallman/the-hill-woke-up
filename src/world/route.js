// The journey laid out in the world. Travel is along -Z. "Distance" s is simply -pos.z.
// Everything the World shows is a function of where you are, so blends are seamless and captures exact.
//   route.at(pos.z)      -> { stage, stageT 0..1, i }      which beat this place belongs to
//   route.start(stage)   -> z where a beat begins          put the dragon here to jump to it
//   route.path(z, out)   -> middle of the road (x, y, z) with a comfortable flying height. In the Needles stone stands on it
//   route.lineX(s)       -> a clear way through the stone, FIELD -> what stands where
import * as THREE from 'three';
export const SPEED = 45;                 // metres a second the beat lengths are measured for
export const CLOUD_Y = 200;              // top of the cloud sea
export const FLY_Y = 262;                // comfortable height of the dragon's back above it
const T = { meadow: 9, clouds: 30, needles: 45, weather: 40, herd: 30, home: 30 };
export const STAGES = Object.keys(T);
const from = {}, to = {}; { let s = 0; for (const k of STAGES) { from[k] = s; s += T[k] * SPEED; to[k] = s; } }
export const BEATS = STAGES.map(k => ({ stage: k, from: from[k], to: to[k], seconds: T[k] }));
export const END = to.home;
export const HOME_S = END;               // the hollow is centred here
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { smooth };

// the road is a slow wander, nothing more. What makes you steer is what stands on it.
export function pathX(s) { return 30 * Math.sin(s * 0.0021) * smooth(300, 900, s) * (1 - smooth(HOME_S - 1450, HOME_S - 600, s)); }
// The Needles: what stands across the road, metres into the stretch, and where the clear way is, metres to the side of the road.
//   split  one tower dead ahead, go round it   gate  a row of towers with one way through   arch  duck under   lone  one more to mind
export const FIELD = [
  { type: 'split', at: 230, gap: -140 }, { type: 'gate', at: 510, gap: -62 }, { type: 'lone', at: 655, gap: -30, x: 124 }, { type: 'arch', at: 800, gap: 2 }, { type: 'lone', at: 945, gap: 34, x: -124 },
  { type: 'gate', at: 1090, gap: 66 }, { type: 'lone', at: 1235, gap: 32, x: -128 }, { type: 'arch', at: 1380, gap: 0 }, { type: 'lone', at: 1525, gap: -30, x: 126 }, { type: 'gate', at: 1670, gap: -58 }];
// a clear line through all of it, for guides, bots and lab cameras. A player finds a better one.
export function lineX(s) {
  const u = s - from.needles, K = [[-160, 0], ...FIELD.map(f => [f.at, f.gap]), [2150, 0]]; if (u <= K[0][0] || u >= K[K.length - 1][0]) return pathX(s);
  let i = 0; while (u > K[i + 1][0]) i++; const k = (u - K[i][0]) / (K[i + 1][0] - K[i][0]); return pathX(s) + K[i][1] + (K[i + 1][1] - K[i][1]) * (0.5 - 0.5 * Math.cos(Math.PI * k));
}
export const SLEEP_Y = 16.5;             // the back of the sleeping hill above its ground (see Dragon.js)
export const GROUND = { meadow: 0, home: 6 }; // height of the flat ground under the hill, start and finish
export function pathY(s) {
  if (s < 43) return SLEEP_Y + 90.5 * smooth(0, 43, s);      // the waking climb, scripted by the dragon
  if (s > END - 150) return GROUND.home + 70;
  const climb = 107 + (FLY_Y - 107) * smooth(43, 430, s);
  const wave = 9 * Math.sin(s * 0.0043) * smooth(600, 1200, s) * (1 - smooth(from.home - 300, from.home, s));
  const burst = 46 * smooth(to.weather - 420, to.weather + 60, s) * (1 - smooth(from.herd + 350, from.herd + 1250, s));
  return climb + wave + burst - (FLY_Y - GROUND.home - 70) * smooth(HOME_S - 1250, END - 150, s);
}
export function pathAt(z, out = new THREE.Vector3()) { const s = -z; return out.set(pathX(s), pathY(s), z); }
export function at(z) {
  const s = -z; let i = 0; while (i < BEATS.length - 1 && s >= BEATS[i].to) i++;
  const b = BEATS[i]; return { stage: b.stage, i, stageT: Math.min(1, Math.max(0, (s - b.from) / (b.to - b.from))) };
}
export const start = stage => -from[stage];
export const between = (stage, k) => from[stage] + (to[stage] - from[stage]) * k;
