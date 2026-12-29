// The one shape both the dragon and the village agree on: the top of the hill.
// Dragon space: origin at the centre of the back, +Y up, -Z toward the head, +X the dragon's right.
// 1 unit is roughly 1 metre, with houses, sheep and people drawn a little oversized so they read.
export const BACK = {
  halfW: 19,   // past this the ground falls away steeply: anything here is going over
  halfL: 31,   // nose-to-tail half length of the meadow
  crown: 4.2,  // how far the middle stands above the rim
  safeW: 14, safeL: 25, // build inside this ellipse
};
// normalised distance from centre: 1 at the rim
export function backR(x, z) { return Math.hypot(x / BACK.halfW, z / BACK.halfL); }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Surface height in dragon space. A soft dome with a couple of gentle lumps so it feels like a real hill.
export function backHeight(x, z) {
  const r = backR(x, z);
  const dome = BACK.crown * (1 - Math.min(r, 1.6) ** 2 * 0.62);
  const lumps = (Math.sin(x * 0.23 + 1.3) * Math.cos(z * 0.17) * 0.35 + Math.sin(z * 0.11 + x * 0.07) * 0.3) * (1 - smooth(0.7, 1.05, r));
  const drop = -smooth(0.94, 1.5, r) * 9;
  return dome + lumps + drop;
}
export function backNormal(x, z, out) {
  const e = 0.25, dx = (backHeight(x + e, z) - backHeight(x - e, z)) / (2 * e), dz = (backHeight(x, z + e) - backHeight(x, z - e)) / (2 * e);
  const l = 1 / Math.hypot(dx, 1, dz); out.x = -dx * l; out.y = l; out.z = -dz * l; return out;
}
