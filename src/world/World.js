// The world. new World({ renderer, scene, quality }), then update(dt, { pos, vel, camera, stage }) every frame.
//
// Where you are decides what you see. Fly along -Z; see route.js.
//   world.stageAt(pos)        { stage, stageT 0..1 } for a place. Let this drive the beats.
//   world.start(stage, out)   a good place to begin a beat (Vector3 at flying height)
//   world.path(stageT, out, stage = current)   centre of the open corridor at that point of a beat
//   world.pathAt(z, out)      the same by world z. Aim a little ahead: pathAt(pos.z - 200)
//   world.collide(pos, r, out)  nearest solid. out.hit, out.push (Vector3 to add to get clear), out.dist (metres of clearance, below 0 inside), out.normal
//                             out.id says which stone: the same id as in world.course
//   world.course              what stands on the road, by distance: { id, type 'tower' | 'arch', s, x, r half width (of the opening for an arch), under }
//   world.cell(x, y, z, r)    a thunder cell { pos, r, glow 0..1, crack(), free() }, up to four. See Cells.js
//   world.passers             dragons of the herd crossing our line: [{ pos, vel, r }]
//   world.gustAt(t, out)      wind shove in m/s at world time t. world.gustWarn(t) rises 0..1 in the second before
//   world.skim(pos, k)        a wing tip or belly touches the cloud. world.cloudHeight(x, z) says where the surface is
//   world.flash               lightning brightness now, world.events drained by whoever wants thunder: { type:'thunder', pos, delay }
//   world.wake(k)             0 hill asleep .. 1 torn loose. Drives crater, clods, dust and birds
//   world.groundAt(x, z)      land height in the meadow and at home
//   world.homeSpot            { pos, heading } of the hollow the dragon curls up in
//   world.ready               the title can be shown. world.full: every fine shape and the whole herd has arrived
//   world.sun                 { dir, color, light }     world.fog  the shared `look` uniforms
// After the redesign, 29 Dec, low tier only, same way: title 206k, waking 218k, clouds 208k, needles 212k, weather 196k. Herd, mid and high still to be counted again.
// The table below is from before it. Measured in the real game with renderer.info, 28 Dec: draw calls / triangles in thousands, shadow pass included (of which the world).
// low and mid at 390 x 844, high at 1440 x 900, one frame per beat. Dragon, village and strangers make up the rest.
//   beat            low                mid                high
//   meadow title    44 / 264k (25k)    44 / 424k (47k)    54 / 658k (193k)
//   waking          42 / 277k (43k)    44 / 431k (78k)    51 / 689k (263k)
//   clouds          40 / 275k (58k)    40 / 445k (109k)   50 / 932k (524k)
//   needles         45 / 284k (67k)    48 / 467k (131k)   56 / 1048k (640k)
//   weather         42 / 269k (52k)    45 / 431k (95k)    49 / 831k (423k)
//   herd            56 / 338k (121k)   57 / 489k (154k)   97 / 885k (477k)
//   home            44 / 262k (45k)    62 / 485k (150k)   95 / 851k (443k)
// Opening, in ms, on a very busy Mac (load over 300), 28 Dec. Before: one block of about 9400 high, 3000 low.
//   tier    constructor    ready for the title    every shape    whole herd    longest stall after ready
//   low         95               235                  560            1760         under 50
//   mid        120               370                 1010            2170         under 50 (55 once in two runs)
//   high       125               450                 1580            3350         under 50
import * as THREE from 'three';
import { look } from '../shared/look.js';
import { hash2, vnoise, makeBrush, make3D } from './noise.js';
import { cloudU } from './cloudlook.js';
import { applyScript, mood } from './script.js';
import * as route from './route.js';
import { CLOUD_Y, smooth, pathX } from './route.js';
import { Sky } from './Sky.js';
import { CloudSea } from './CloudSea.js';
import { Cumulus, K } from './Cumulus.js';
import { Puffs } from './Puffs.js';
import { Needles } from './Needles.js';
import { Meadow } from './Meadow.js';
import { Herd } from './Herd.js';
import { Home } from './Home.js';
import { Storm, Veil } from './Storm.js';
import { Foundry } from './foundry.js';
import { Cells } from './Cells.js';

export class World {
  constructor({ renderer, scene, quality = 'high' }) {
    this.renderer = renderer; this.scene = scene; this.quality = quality; this.t = 0; this.events = [];
    cloudU.uBrush.value = makeBrush(renderer); cloudU.uVox.value = make3D(quality === 'low' ? 28 : 40);
    this.object3d = new THREE.Group(); scene.add(this.object3d);
    // The title needs only the meadow. The rest stands in as coarse shapes and turns fine, a piece at a time, while the hill sleeps.
    // ready: the title can be shown. full: everything is there. A page that starts further along, or is being filmed, waits for full.
    const f = this.foundry = new Foundry(), o = { quality, foundry: f }, ask = new URLSearchParams(location.search), later = ask.get('stage') && ask.get('stage') !== 'meadow', whole = ask.has('step') || ask.has('skipwake') || !!later;
    this.meadow = new Meadow(o); this.sky = new Sky(); this.sea = new CloudSea({ renderer, quality }); this.needles = new Needles(o); this.cumulus = new Cumulus(o); this.puffs = new Puffs({ quality }); this.herd = new Herd(o); this.storm = new Storm({ quality }); this.cells = new Cells({ ...o, storm: this.storm }); this.home = new Home(o); this.homeSpot = this.home.spot; f.close();
    this.object3d.add(this.sky.object3d, this.sea.object3d, this.cumulus.object3d, this.puffs.object3d, this.needles.object3d, this.meadow.object3d, this.herd.object3d, this.home.object3d);
    this.full = Promise.all([this.meadow.ready, this.needles.ready, f.done]).then(() => this.herd.family(whole ? null : { renderer, scene })).then(() => this); this.ready = whole ? this.full : Promise.all([this.meadow.ready, this.needles.seenFar]).then(() => this);
    this.sea.u.uLane.value = 1; this.sea.u.uEdge.value.set(-1e6, route.HOME_S - 860);
    this.veil = new Veil(); this.roof = new CloudSea({ renderer, quality, flip: true, top: CLOUD_Y + 330 }); this.roof.u.uEdge.value.set(this.storm.S0 - 380, this.storm.S1 + 240); this.stormClouds = this.storm.clouds(K); cloudU.uStZ.value.set(this.storm.S0, this.storm.S1); this.object3d.add(this.cells.object3d, this.storm.object3d, this.veil.object3d, this.roof.object3d);
    this.lantern = new THREE.PointLight('#ffab52', 0, 95, 1.6); this.object3d.add(this.lantern); // the glow of forty windows and lamps on the turf, the neck and the wings
    this.puffs.mist = this.meadow.mist;
    const L = new THREE.DirectionalLight(0xffffff, 1); L.castShadow = true; const sm = { low: 1024, mid: 1536, high: 2048 }[quality]; L.shadow.mapSize.set(sm, sm); Object.assign(L.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 620 }); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.35; this.object3d.add(L, L.target);
    this.sun = { dir: look.uSunDir.value, color: look.uSunColor.value, light: L }; this.fog = look;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(0, 0, -route.SPEED); this.last = null; this.key1 = null; this.v = new THREE.Vector3();
  }
  seen(p, r) { return this.planes.slice(0, 4).every(f => f.distanceToPoint(p) > -r); }
  stageAt(p) { return route.at(p.z); }
  start(stage, out = new THREE.Vector3()) { return route.pathAt(route.start(stage), out); }
  path(stageT, out = new THREE.Vector3(), stage = route.at(this.pos.z).stage) { return route.pathAt(-route.between(stage, stageT), out); }
  pathAt(z, out) { return route.pathAt(z, out); }
  cloudHeight(x, z) { return this.sea.heightAt(x, z); }
  wake(k) { this.meadow.wake(k); }
  groundAt(x, z) { return -z > route.HOME_S - 2600 ? this.home.groundAt(x, z) : this.meadow.groundAt(x, z); }
  gustAt(t = this.t, out = this.storm.gust) { const e = this.storm.env(t), k = e.push * e.g.k * (this.storm.rk || 0) * 17; return out.set(e.g.side * k, e.g.up * k, 0); }
  gustWarn(t = this.t) { return this.storm.env(t).warn * (this.storm.rk || 0); }
  // Where the camera is inside cloud. The white closes in behind the hill, and in front of it only thin streaks pass, never thick over the village.
  veils(s, c, camera) {
    const bell = (x, a, b) => Math.max(0, 1 - ((x - a) / b) ** 2) ** 0.8, S = this.storm, climb = s < 900 ? Math.min(1, bell(c.y, CLOUD_Y - 6, 9) * 1.25) : 0, pass = Math.max(bell(-c.z, S.S0 + 190, 80), bell(-c.z, S.S1, 30)) * 0.5, h = look.uHill.value;
    const v = this.v.set(h.x, h.y - 2, h.z), d = v.distanceTo(c), at = v.project(camera); // where the village is in the picture, and how big
    this.veil.set({ back: Math.max(climb, pass), cap: climb > 0 ? 1 : 0.5, front: Math.max(climb * 0.55, pass), far: d + 110, x: at.x, y: at.y, r: h.w > 0.01 ? 27 / (d * Math.tan(camera.fov * Math.PI / 360)) : 0, a: (this.vc ||= new THREE.Color()).copy(mood.cloudMid).lerp(mood.cloudLit, 0.55), b: mood.cloudLit, camera }); this.whiteout = Math.max(climb, pass);
    this.sea.u.uCover.value = s < 900 ? smooth(CLOUD_Y - 7, CLOUD_Y + 2, c.y) : 1;
  }
  collide(p, r = 0, out = this.hitOut ||= { hit: false, dist: Infinity, push: new THREE.Vector3(), normal: new THREE.Vector3() }) {
    out.dist = Infinity; out.id = null; out.normal.set(0, 1, 0); const s = -p.z; if (s > this.needles.S0 - 400 && s < this.needles.S1 + 600) this.needles.collide(p, r, out);
    out.hit = out.dist < 0; out.push.copy(out.normal).multiplyScalar(out.hit ? -out.dist : 0); return out;
  }
  cell(x, y, z, r) { return this.cells.make(x, y, z, r); }
  get passers() { return this.herd.passers; }
  get course() { return this.needles.course; }
  skim(p, k = 1, vel = this.vel) {
    const y = this.sea.heightAt(p.x, p.z), d = y - p.y; if (d < -7) return 0; const q = k * Math.min(1, (d + 7) / 12);
    this.sea.stamp(p.x, p.z, 7 + 9 * q, Math.min(1, q)); this.kickT = (this.kickT || 0) + q; if (this.kickT > 1) { this.kickT -= 1; this.puffs.kick(p, q, vel, y); } return q;
  }
  layoutClouds(p) { // deterministic, endless in every direction. Which ones stand depends on the beat, so they swell and sink
    const S = 560, cx = Math.floor(p.x / S), cz = Math.floor(p.z / S), key = cx + ',' + cz; if (key !== this.key1) { this.key1 = key;
      const R = this.quality === 'low' ? 7 : 11, L = this.cumulus.list; L.length = 0; const pick = (a, q) => a[Math.floor(q * 0.999 * a.length)], N0 = route.BEATS[2].from, N1 = route.BEATS[2].to;
      for (const o of this.stormClouds) if (Math.abs(o.z - p.z) < 6500) L.push(o);
      for (let j = -R; j <= 3; j++) for (let i = -R; i <= R; i++) { const X = cx + i, Z = cz + j, h = hash2(X * 7 + 3, Z * 13), h2 = hash2(X * 5 + 91, Z * 3 + 17), h3 = hash2(X + 40, Z * 11 + 5), q = hash2(X * 3 + 7, Z + 77), x = (X + 0.15 + h2 * 0.7) * S, z = (Z + 0.15 + h3 * 0.7) * S, s = -z;
        if (h > 0.52) continue; let o;
        if (h < 0.13) o = { k: pick(K.tower, q), w: 190 + h3 * 200, hh: 1.12, y: -46 }; else if (h < 0.33) o = { k: pick(K.heap, q), w: 110 + h * 420 + q * 60, hh: 0.86, y: -26 }; else o = { k: pick(K.long, q), w: 130 + h * 220 + q * 90, hh: 0.62, y: -16 };
        if (s > route.HOME_S - 1260) continue; const cl = Math.abs(x - pathX(s)) - o.w * 1.05; if (cl < 150 && !o.hi) continue; if (cl < 60) continue; if (s > N0 - 200 && s < N1 + 200 && cl < 900) continue; if (s > this.storm.S0 - 300 && s < this.storm.S1 + 350 && Math.abs(x) < 3200) continue;
        L.push({ ...o, x, z, h: o.w * o.hh, y0: CLOUD_Y + o.y + (o.hi || 0), r: h2 * 6.28, rank: h / 0.52, s }); } }
    // cauliflower masses: heads of many sizes crowd together on the high ground of the sheet and leave the valleys open
    const S2 = 105, ax = Math.floor(p.x / S2), az = Math.floor(p.z / S2), k2 = ax + ',' + az; if (k2 !== this.cell2 || key !== this.cell3) { this.cell2 = k2; this.cell3 = key; const L = this.cumulus.list; for (let i = L.length - 1; i >= 0; i--) if (L[i].small) L.splice(i, 1); const R = { low: 7, mid: 8, high: 13 }[this.quality];
      for (let j = -R * 1.5 | 0; j <= 2; j++) for (let i = -R; i <= R; i++) { const X = ax + i, Z = az + j, h = hash2(X * 11 + 5, Z * 7 + 31), h2 = hash2(X * 3 + 19, Z * 5 + 1), h3 = hash2(X + 88, Z * 9 + 2), q = hash2(X * 13 + 2, Z + 9), x = (X + h2) * S2, z = (Z + h3) * S2, s = -z; if ((s > this.storm.S0 && s < this.storm.S1) || s > route.HOME_S - 1420) continue;
        const m = vnoise(x / 520 + 3.7, z / 430) + 0.45 * vnoise(x / 190, z / 170 + 8); if (m < 0.14 || h > 0.35 + m) continue; const mass = Math.min(1, (m - 0.14) / 0.6), y = this.sea.heightAt(x, z), cl = Math.abs(x - pathX(s)), cap = cl < 210 ? 226 : 226 + (cl - 210) * 0.55; let w = (46 + q * q * 74) * (0.7 + 0.75 * mass); const lift = mass * 26, top = y + lift + w * 0.72; if (top > cap) w -= (top - cap) / 0.9; if (w < 30) continue;
        L.push({ small: 1, k: q > 0.62 ? K.heap[h2 > 0.5 ? 1 : 0] : h3 > 0.5 ? 7 : K.heap[h3 > 0.25 ? 0 : 1], x, z, w, hh: 0.84, h: w, y0: y + lift - w * 0.2, r: h3 * 6.28, rank: h * 0.5, s }); } }
    const W = mood.w, sunny = (W.meadow || 0) * 0.7 + (W.clouds || 0) + (W.herd || 0) * 0.85 + (W.needles || 0) * 0.45 + (W.home || 0) * 0.5, C0 = 330, C1 = route.HOME_S - 1600;
    for (const o of this.cumulus.list) { if (o.storm) { o.g = 1; continue; } let g = smooth(o.rank - 0.12, o.rank + 0.05, sunny * 1.06) * smooth(C0, C0 + 260, o.s) * (1 - smooth(C1, C1 + 600, o.s)); o.g = g; o.h = o.w * o.hh * (0.4 + 0.6 * g); o.y = o.y0 - (1 - g) * o.w * o.hh * 1.25; }
  }
  update(dt, { pos, vel, camera, stage, focus } = {}) {
    { const h = focus && (focus.isVector3 ? focus : focus.base || focus.pos) || pos; if (h) look.uHill.value.set(h.x, h.y + 6, h.z, focus === null ? 0 : 1); }
    this.t += dt; look.uTime.value += dt; if (pos) { if (this.last && dt > 0 && !vel) this.vel.copy(pos).sub(this.last).divideScalar(dt); this.pos.copy(pos); (this.last ||= new THREE.Vector3()).copy(pos); } if (vel) this.vel.copy(vel); if (this.vel.length() > 200) this.vel.set(0, 0, -route.SPEED);
    camera.updateMatrixWorld(); this.pm ||= new THREE.Matrix4(); this.fr ||= new THREE.Frustum(); this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); this.planes = this.fr.planes; const p = this.pos, s = -p.z; const c = camera.position, W = mood.w; applyScript(Math.abs(s + c.z) < 260 && s > 400 ? -c.z + 10 : s);
    this.lanterns = Math.min(1, (W.weather || 0) + 0.75 * (W.home || 0)); this.lantern.position.set(p.x, p.y + 11, p.z); this.lantern.intensity = 300 * (W.weather || 0) + 150 * (W.home || 0);
    cloudU.uDrift.value.x += look.uWind.value.x * dt * 0.4; cloudU.uDrift.value.y += look.uWind.value.z * dt * 0.4; look.uCloudY.value = CLOUD_Y;
    // below the cloud layer at the start there is a valley, above it the sheet. The change happens inside the white.
    this.below = s < 900 && c.y < CLOUD_Y - 6; cloudU.uBelow.value = this.below ? 1 : 0; if (this.below) { look.uCloudY.value = 0; look.uCloudHaze.value.set(0.0021, 8); } this.puffs.mistK = this.below ? 1 : 0;
    if (s > route.HOME_S - 1350) { const k = smooth(route.HOME_S - 1350, route.HOME_S - 750, s); look.uCloudY.value = CLOUD_Y * (1 - k); }
    this.sea.object3d.visible = !this.below && c.y > CLOUD_Y - 60 + 0 * s; this.cumulus.object3d.visible = !this.below; this.meadow.update(dt, camera, this, s); this.herd.update(dt, camera, this, s); this.home.update(dt, camera, this, s);
    this.sky.u.uBank.value = this.below ? 0 : 1; this.sky.update(dt, mood); this.sea.update(dt, camera, p);
    cloudU.uStorm.value = W.weather || 0; this.storm.update(dt, camera, this, W.weather || 0, s); this.flash = look.uFlash.value; this.cells.update(dt, camera, this.events);
    this.roof.object3d.visible = s > this.storm.S0 - 1500 && s < this.storm.S1 + 60; if (this.roof.object3d.visible) this.roof.update(dt, camera, p);
    this.needles.update(camera, s, this.planes); this.layoutClouds(p); this.veils(s, c, camera); this.cumulus.update(camera);
    this.puffs.update(dt, camera, this.vel, ((W.clouds || 0) * 0.8 + (W.herd || 0) * 0.4 + (W.weather || 0)) * (this.below ? 0 : 1), this.sea, this.below ? 0 : 1);
    const L = this.sun.light, f = this.v.copy(p); L.target.position.copy(f); L.position.copy(f).addScaledVector(look.uSunDir.value, 320); L.target.updateMatrixWorld(); L.updateMatrixWorld();
  }
}
