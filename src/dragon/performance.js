// The two scripted performances as plain curves of time: waking (0..9 s) and settling back to sleep (0..10 s).
// Root motion lives here (where the back goes); the body language lives in Dragon.wakeAt / Dragon.settleAt.
const clamp01 = x => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// smooth curve through [time, value] keys (Catmull-Rom with real time spacing, flat at both ends)
export function curve(keys) {
  const n = keys.length, m = keys.map((k, i) => { if (i === 0 || i === n - 1) return 0; const a = keys[i - 1], b = keys[i + 1], d0 = (k[1] - a[1]) / (k[0] - a[0]), d1 = (b[1] - k[1]) / (b[0] - k[0]); return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1); });
  return (t, slopeEnd) => {
    if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
    const m1 = i === n - 2 && slopeEnd !== undefined ? slopeEnd : m[i + 1];
    return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * h * m1;
  };
}
// Height of the back's origin above the ground. Asleep, the belly is sunk about 4 into the meadow.
export const SLEEP_HEIGHT = 12.5, STAND_HEIGHT = 24.5;
export const WAKE = { END: 9, STEER_FROM: 4.9, STEER_FULL: 7.2, EYE: 0.5, LIFT_HEAD: 1.9, STAND: 2.7, WINGS: 3.0, CROUCH: 4.35, LAUNCH: 5.0, BEAT2: 6.65 };
export const SETTLE = { END: 10, TOUCH: 4.2, DOWN: 6.6, CURLED: 8.2, EYE: 8.3 };

const wy = curve([[0, 12.5], [2.5, 12.6], [3.15, 17.2], [3.95, 24.2], [4.4, 24.5], [5.0, 19.2], [5.5, 27.5], [6.0, 40], [6.65, 50], [7.1, 60], [7.6, 75], [8.2, 90], [9, 107]]);
const wf = curve([[0, 0], [4.9, 0], [5.4, 7], [6.0, 17], [6.65, 23], [7.5, 35], [9, 43]]);
const wp = curve([[0, 0], [2.7, 0], [3.4, 0.05], [4.1, -0.02], [4.95, -0.07], [5.5, 0.3], [6.2, 0.36], [6.7, 0.31], [7.4, 0.42], [8.2, 0.4], [9, 0.4]]);
const wph = curve([[4.4, 0], [4.98, 0.02], [5.45, 0.28], [5.95, 0.56], [6.6, 1.0], [7.05, 1.27], [7.5, 1.55], [8.2, 2.0], [9, 2.36]]);
export function wakeRoot(t) {
  const breath = Math.sin(t * 1.25) * 0.18 * (1 - smooth(2, 2.8, t)), shake = smooth(3.9, 4.05, t) * (1 - smooth(4.3, 4.6, t));
  return { y: wy(t, 20) + breath, fwd: wf(t), pitch: wp(t), roll: Math.sin((t - 3.9) * 21) * 0.022 * shake + Math.sin(t * 2.1) * 0.02 * smooth(2.7, 3.2, t) * (1 - smooth(3.9, 4.4, t)),
    phase: wph(t, 0.46), amp: smooth(3.7, 4.7, t) * (1.3 - 0.25 * smooth(7, 9, t)), rate: 0.5, load: 1 + smooth(5, 5.4, t) * 0.9 * (1 - smooth(7.6, 9, t)), flare: 0 };
}
const sFlap = curve([[0, 0.8], [0.7, 1.0], [1.5, 1.52], [2.15, 2.0], [2.95, 2.54], [3.5, 3.0], [4.3, 3.5], [5.2, 3.76]]);
const sy = curve([[4.2, 24], [4.75, 20.6], [5.3, 22.2], [6.9, 12.5], [10, 12.5]]);
const lerpAngle = (a, b, t) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * t;
// s: { ox, oy, oz, h, from, v, h0, r0, p0 }. Start it about 150 units out and 70 up, moving toward the spot.
export function settleRoot(t, s) {
  const T = SETTLE.TOUCH, u = clamp01(t / T), u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * T, g0 = -2 * u3 + 3 * u2, g1 = (u3 - u2) * T;
  const fx = Math.sin(s.h), fz = -Math.cos(s.h);
  const P = (a, va, b, vb) => h0 * a + h1 * va + g0 * b + g1 * vb;
  const y = t < T ? P(s.from.y, s.v.y, s.oy + 24, -6) : s.oy + sy(t) + (t > 7 ? Math.sin((t - 7) * 1.2) * 0.18 * smooth(7, 8, t) : 0);
  const flareAmt = smooth(1.2, 2.8, t) * (1 - smooth(4.2, 5.2, t));
  return { x: P(s.from.x, s.v.x, s.ox, fx * 5), y, z: P(s.from.z, s.v.z, s.oz, fz * 5), heading: lerpAngle(s.h0, s.h, smooth(0, 3.4, t)), pitch: s.p0 * (1 - smooth(0, 1.4, t)) + 0.36 * flareAmt, roll: s.r0 * (1 - smooth(0, 1.6, t)),
    phase: sFlap(t), amp: smooth(0.1, 0.9, t) * 0.95 * (1 - smooth(4.2, 5.2, t)), rate: 0.62, load: 1 + flareAmt * 0.8, flare: flareAmt };
}
