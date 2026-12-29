// node src/village/botcheck.mjs   a plain bot leans until somebody falls, then goes after them with the real flight model.
import * as THREE from 'three';
import { Village, Drifters } from './index.js';
import { Flight } from '../dragon/flight.js';
for (const [side, lean, late] of [[1, 3.4, 0], [-1, 3.4, 0], [1, 4.2, 0.8], [-1, 4.2, 1.5], [1, 4.2, 2.5]]) {
  const v = new Village({ quality: 'low' }), d = new Drifters({ village: v, quality: 'low' }), f = new Flight({ y: 400 }), root = new THREE.Group(), up = new THREE.Vector3(), q = new THREE.Quaternion(), st = { x: 0, y: 0 }; root.add(v.object3d); f.place(0, 400, 0); let fell = 0, first = 0, caught = [], gone = 0, again = 0, seen = 0;
  for (let T = 0; T < 22; T += 1 / 60) {
    if (T < lean) { st.x = side; st.y = 0; } else { const n = d.nearest(f); if (n && T > lean + late && n.ahead > -45) { const dx = n.pos.x - f.pos.x, dz = n.pos.z - f.pos.z, h = f.heading, lat = dx * Math.cos(h) + dz * Math.sin(h), dy = n.pos.y - f.pos.y - 6; const w = d.list.find(x => x.id === n.id), eta = Math.max(0, Math.min(3, n.ahead / 24)), lead = lat + ((w.vx - f.vel.x) * Math.cos(h) + (w.vz - f.vel.z) * Math.sin(h)) * eta * 0.6, want = Math.max(-0.5, Math.min(0.5, lead / 42)); st.x += Math.max(-0.05, Math.min(0.05, want - st.x)); st.y = Math.max(-0.7, Math.min(0.5, dy / 22)); if (n.ahead > 0 && n.ahead < 90) seen++; } else st.x = st.y = 0; }
    f.update(1 / 60, st); root.position.copy(f.pos); root.quaternion.copy(f.quat); up.set(0, -1, 0).applyQuaternion(q.copy(f.quat).invert()); v.update(1 / 60, { up, jolt: f.jolt, airspeed: f.speed, light: 1 }); d.update(1 / 60, { flight: f });
    for (const e of [...v.events.splice(0), ...d.events.splice(0)]) { if (e.type === 'over') { fell++; if (!first) first = T; } if (e.type === 'caught') caught.push(e.name + ' ' + T.toFixed(1)); if (e.type === 'drifted') gone++; }
  }
  console.log(`lean ${side > 0 ? 'right' : 'left '} ${lean}s, reacts after ${late}s: fell ${fell} (first at ${first.toFixed(1)}s) caught ${caught.length} lost ${gone} aboard ${v.aboard} | ${caught.join(', ')}`);
}
