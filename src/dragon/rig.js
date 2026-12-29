// The skeleton, as plain numbers. Shared by the game and by the sculpting tool in tools/sculpt, so no three.js here.
// Dragon space: origin at the centre of the back, +Y up, -Z toward the head, +X the dragon's right.
export const NECK = [ // [y, z, radius] chest to skull
  [-8.4, -26, 10.8], [-7.0, -33, 9.8], [-4.4, -39.5, 8.8], [-1.3, -45.5, 7.8], [1.9, -51.5, 6.9], [4.9, -57.5, 6.2], [7.2, -63.5, 5.8]];
export const HEAD = [8.6, -69.5];        // skull joint [y, z]
export const JAW = [6.2, -73.0];
export const NOSE_Z = -95;
export const EYE = [5.0, 11.5, -79.4], EYE_R = 3.0;   // right eye; the left mirrors it
export const FRILL = [5.4, 10.6, -70.6];
export const TAIL = [
  [-8.6, 27, 8.6], [-8.9, 33, 7.0], [-8.8, 39, 5.9], [-8.3, 45, 5.0], [-7.6, 51, 4.1], [-6.9, 57, 3.3], [-6.2, 62.6, 2.6], [-5.7, 68, 2.0], [-5.4, 73, 1.5]];
export const TAIL_TIP = [-5.0, 92];
export const LEGS = { // right side: [x, y, z, radius] shoulder or hip, elbow or knee, wrist or ankle, toe
  F: [[13.5, -9.5, -17, 6.0], [19.0, -15.5, -11, 3.9], [17.0, -20.5, -18, 2.7], [17.2, -22.6, -25, 1.8]],
  H: [[12.5, -8.0, 16, 7.4], [18.6, -13.5, 8, 4.7], [15.6, -19.5, 16.5, 2.9], [16.0, -22.8, 9.5, 1.9]] };
// bone list: [name, parent index, x, y, z]
export const BONES = [['body', -1, 0, 0, 0], ['belly', 0, 0, -13, -4]];
const add = (n, p, x, y, z) => BONES.push([n, p, x, y, z]) - 1;
NECK.forEach((n, i) => add('neck' + i, i ? BONES.length - 1 : 0, 0, n[0], n[1]));
export const HEAD_BONE = add('head', BONES.length - 1, 0, HEAD[0], HEAD[1]);
export const JAW_BONE = add('jaw', HEAD_BONE, 0, JAW[0], JAW[1]);
export const FRILL_R = add('frillR', HEAD_BONE, ...FRILL), FRILL_L = add('frillL', HEAD_BONE, -FRILL[0], FRILL[1], FRILL[2]);
export const TAIL0 = BONES.length;
TAIL.forEach((n, i) => add('tail' + i, i ? BONES.length - 1 : 0, 0, n[0], n[1]));
export const LEG0 = BONES.length;       // FR, FL, HR, HL, three bones each
for (const k of ['F', 'H']) for (const s of [1, -1]) LEGS[k].slice(0, 3).forEach((j, i) => add('leg' + k + (s > 0 ? 'R' : 'L') + i, i ? BONES.length - 1 : 0, j[0] * s, j[1], j[2]));
export const NECK0 = 2;
