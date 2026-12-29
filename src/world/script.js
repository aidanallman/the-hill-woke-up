// The colour script. One light idea per beat, blended by where you are on the route.
import * as THREE from 'three';
import { look } from '../shared/look.js';
import { BEATS, smooth } from './route.js';
const dir = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }; // az 0 = straight ahead, + = right
const C = h => new THREE.Color(h);

export const SCRIPT = {
  // first low beam raking a cold blue-green valley
  meadow: { sun: dir(-26, 7), sunC: C('#ffb765'), sunK: 2.05, sky: C('#5a7fae'), ground: C('#45616e'), rim: C('#ffc987'), rimK: 1.7, term: C('#f08a48'),
    zen: C('#3d6da6'), mid: C('#8fb3cc'), hor: C('#f9cf9c'), low: C('#a9bcc4'), glow: C('#ffe6ad'), anti: C('#8f9fca'), shape: [0.17, 0.75, 1.0, 0.75],
    haze: 0.00036, tint: [0.80, 1, 1.28], cHaze: [0.0, 14], cloudLit: C('#ffe6c2'), cloudMid: C('#e0b9ae'), cloudDark: C('#8a9cc4'), silver: C('#fff6df'), cirrus: 0.9, stars: 0.1, shade: 0, grade: [1.0, 1.06, 1.06, 0.02], wind: [3, 1], dens: 0.35, rain: 0 },
  // cream and rose crests, cool blue hollows, sun straight in the eyes
  clouds: { sun: dir(-15, 13), sunC: C('#ffd39a'), sunK: 1.8, sky: C('#8ea6d6'), ground: C('#b9939c'), rim: C('#ffd9a4'), rimK: 1.5, term: C('#f0885e'),
    zen: C('#4f86bf'), mid: C('#a2c4dc'), hor: C('#fbdcb8'), low: C('#d8bcc2'), glow: C('#fff2cc'), anti: C('#b3afd6'), shape: [0.2, 0.75, 1.0, 0.65],
    haze: 0.0002, tint: [0.86, 1, 1.2], cHaze: [0.0004, 16], cloudLit: C('#ffeccb'), cloudMid: C('#eeb8a6'), cloudDark: C('#7f92c8'), silver: C('#fffbe8'), cirrus: 1, stars: 0, shade: 0, grade: [1.0, 1.06, 1.05, 0.02], wind: [4, 1.4], dens: 0.6, rain: 0 },
  // clean mid morning, jade shadows, white mist between the towers
  needles: { sun: dir(74, 34), sunC: C('#ffe9b8'), sunK: 1.95, sky: C('#6fa3b4'), ground: C('#7d9c8c'), rim: C('#fff0c4'), rimK: 1.0, term: C('#e8b060'),
    zen: C('#3f88b0'), mid: C('#94cbd0'), hor: C('#e4efd8'), low: C('#c4ded6'), glow: C('#fffbe2'), anti: C('#a5cbd6'), shape: [0.26, 0.85, 0.7, 0.5],
    haze: 0.00042, tint: [0.95, 1, 1.1], cHaze: [0.0012, 24], cloudLit: C('#fdfcee'), cloudMid: C('#cfe5da'), cloudDark: C('#86b3bb'), silver: C('#ffffff'), cirrus: 0.6, stars: 0, shade: 0.15, grade: [1.0, 1.06, 1.05, 0.01], wind: [5, 2], dens: 0.25, rain: 0 },
  // bruised blue-green, one pale slot of light far ahead
  weather: { sun: dir(6, 16), sunC: C('#cfe0c4'), sunK: 0.95, sky: C('#6f8f9c'), ground: C('#3f5a62'), rim: C('#bfe0c8'), rimK: 0.8, term: C('#6f8f80'),
    zen: C('#1c303d'), mid: C('#2b4853'), hor: C('#88ada2'), low: C('#223a43'), glow: C('#c6d9b4'), anti: C('#1c303c'), shape: [0.3, 0.7, 0.55, 0.9],
    haze: 0.0008, tint: [1.05, 1, 0.98], cHaze: [0.0015, 26], cloudLit: C('#8bb3a4'), cloudMid: C('#43656e'), cloudDark: C('#162a37'), silver: C('#bcd8bb'), cirrus: 0, stars: 0, shade: 0, grade: [1.0, 1.05, 1.12, 0.03], wind: [16, 6], dens: 0.95, rain: 1 },
  // honey light, plum shadows
  herd: { sun: dir(24, 10), sunC: C('#ffc477'), sunK: 1.95, sky: C('#8386b8'), ground: C('#a5767c'), rim: C('#ffcf86'), rimK: 1.7, term: C('#ee7d4e'),
    zen: C('#2f62a4'), mid: C('#9fb4c9'), hor: C('#ffd58c'), low: C('#b7888a'), glow: C('#fff0b4'), anti: C('#9a8fc0'), shape: [0.3, 0.8, 0.95, 0.75],
    haze: 0.00018, tint: [0.8, 1, 1.25], cHaze: [0.0004, 18], cloudLit: C('#ffe3a6'), cloudMid: C('#e8a98c'), cloudDark: C('#7a78ac'), silver: C('#fff6cf'), cirrus: 1, stars: 0.12, shade: 0, grade: [1.0, 1.05, 1.06, 0.02], wind: [4, -1], dens: 0.5, rain: 0 },
  // last rose light over water, lamps coming on
  home: { sun: dir(30, 5.5), sunC: C('#ff9f6e'), sunK: 1.35, sky: C('#5f70aa'), ground: C('#5c5876'), rim: C('#ffc08a'), rimK: 1.4, term: C('#e07a5c'),
    zen: C('#1d3568'), mid: C('#6a76ab'), hor: C('#f7ab8c'), low: C('#6a749c'), glow: C('#ffd59c'), anti: C('#6467a4'), shape: [0.24, 0.72, 0.85, 0.85],
    haze: 0.00034, tint: [0.86, 1, 1.2], cHaze: [0.0003, 18], cloudLit: C('#ffb894'), cloudMid: C('#bd7f98'), cloudDark: C('#4f5a94'), silver: C('#ffe2bb'), cirrus: 1, stars: 0.9, shade: 0, grade: [1.0, 1.04, 1.05, 0.02], wind: [2.5, -0.8], dens: 0.25, rain: 0 },
};
// how long each crossing takes, metres either side of the border
const EDGE = [[60, 260], [380, 240], [420, 200], [50, 60], [380, 420]];
// current blended values that are not in `look` (clouds, stars, rain ...)
export const mood = { cloudLit: C('#fff'), cloudMid: C('#fff'), cloudDark: C('#fff'), silver: C('#fff'), cirrus: 1, stars: 0, dens: 0.5, rain: 0, sunK: 1, w: {} };
const keysC = [['sunC', 'uSunColor'], ['sky', 'uSkyColor'], ['ground', 'uGroundColor'], ['rim', 'uRimColor'], ['term', 'uTermColor'], ['zen', 'uSkyZenith'], ['mid', 'uSkyMid'], ['hor', 'uSkyHorizon'], ['low', 'uSkyLow'], ['glow', 'uSkyGlow'], ['anti', 'uSkyAnti']];
const ca = new THREE.Color();
export function weights(s) { // blend between two neighbours
  let i = 0; while (i < BEATS.length - 1 && s > BEATS[i].to + EDGE[i][1]) i++;
  let k = 0; if (i < BEATS.length - 1) k = smooth(BEATS[i].to - EDGE[i][0], BEATS[i].to + EDGE[i][1], s);
  return { a: BEATS[i].stage, b: BEATS[Math.min(i + 1, BEATS.length - 1)].stage, k };
}
export function applyScript(s, force) {
  const { a, b, k } = force ? { a: force, b: force, k: 0 } : weights(s), A = SCRIPT[a], B = SCRIPT[b], L = (x, y) => x + (y - x) * k;
  for (const [f, u] of keysC) {
    look[u].value.copy(A[f]); ca.copy(B[f]);
    if (f === 'sunC') { look[u].value.multiplyScalar(A.sunK); ca.multiplyScalar(B.sunK); }
    if (f === 'rim') { look[u].value.multiplyScalar(A.rimK); ca.multiplyScalar(B.rimK); }
    look[u].value.lerp(ca, k);
  }
  look.uSunDir.value.copy(A.sun).lerp(B.sun, k).normalize();
  look.uSkyShape.value.set(...A.shape.map((v, i) => L(v, B.shape[i])));
  look.uHazeDensity.value = L(A.haze, B.haze); look.uHazeTint.value.set(...A.tint.map((v, i) => L(v, B.tint[i])));
  look.uCloudHaze.value.set(...A.cHaze.map((v, i) => L(v, B.cHaze[i])));
  look.uGrade.value.set(...A.grade.map((v, i) => L(v, B.grade[i]))); look.uShade.value = L(A.shade, B.shade);
  look.uWind.value.set(L(A.wind[0], B.wind[0]), 0, L(A.wind[1], B.wind[1]));
  for (const f of ['cloudLit', 'cloudMid', 'cloudDark', 'silver']) mood[f].copy(A[f]).lerp(B[f], k);
  for (const f of ['cirrus', 'stars', 'dens', 'rain', 'sunK']) mood[f] = L(A[f], B[f]);
  for (const x of BEATS) mood.w[x.stage] = 0; mood.w[a] += 1 - k; mood.w[b] += k;
  return mood;
}
