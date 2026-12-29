// Runs inside the page. The game is the real one, stepped; what is ours is where the camera stands, which moment we start from,
// where the finger is, and the lettering on top. Everything goes through the dev handle, nothing in src/ knows about it.
(() => {
  const G = window.__dev, V3 = G.v.constructor, { rig, run, flight: f, dragon, world, village, drifters, ui, ctx, input } = G, Hand = window.__hand, V = (x = 0, y = 0, z = 0) => new V3(x, y, z);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, easeOut = k => 1 - (1 - k) ** 3;
  // a smooth line through [t, value...] keys, flat at both ends
  const keys = K => { const n = K.length, D = K[0].length - 1, m = K.map((k, i) => Array.from({ length: D }, (_, d) => { if (!i || i === n - 1) return 0; const a = (k[d + 1] - K[i - 1][d + 1]) / (k[0] - K[i - 1][0]), b = (K[i + 1][d + 1] - k[d + 1]) / (K[i + 1][0] - k[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }));
    return t => { if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return m[0].map((_, d) => (2 * u3 - 3 * u2 + 1) * K[i][d + 1] + (u3 - 2 * u2 + u) * h * m[i][d] + (3 * u2 - 2 * u3) * K[i + 1][d + 1] + (u3 - u2) * h * m[i + 1][d]); }; };
  const line = K => t => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
  const S = {}, T = { t: 0, cam: null, hold: null }; let shot, from = 0, fps = 30, over, og;

  // ---- camera: our own, or the player's when T.cam is empty
  const own = rig.update.bind(rig); let live = 0;
  const aim = (p, l, fov, roll = 0) => { const c = G.camera, k = live; c.position.copy(p); c.position.x += Math.sin(k * 0.9) * 0.0; c.up.set(0, 1, 0); c.lookAt(l); if (roll) c.rotateZ(roll); if (Math.abs(c.fov - fov) > 1e-3) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); };
  rig.update = (dt, fl, cx) => { live += dt; if (T.cam) { own(dt, fl, cx); T.cam(T.t, dt); } else own(dt, fl, cx); };
  // a point given from the hill: x right, y up, z behind. Follows where it is and which way it faces, not how it leans
  const at = (x, y, z, h = f.heading, b = f.base) => V(b.x + x * Math.cos(h) - z * Math.sin(h), b.y + y, b.z + x * Math.sin(h) + z * Math.cos(h));
  const onHill = (x, y, z) => village.object3d.localToWorld(V(x, y, z)); // glued to the grass
  // ---- the finger. The very same events a mouse sends. x right, y up, -1 to 1
  const steer = (x, y) => { const w = innerWidth, h = innerHeight, o = { clientX: w / 2 + x * Math.min(w * 0.34, h * 0.5), clientY: h * 0.47 - y * h * 0.36, pointerType: 'mouse', movementX: 9, bubbles: true }; dispatchEvent(new PointerEvent('pointermove', o)); };
  const steps = (n, each) => { for (let i = 0; i < n; i++) { if (each) each(i / 60); __step(1 / 60, true); } };
  const hideUI = () => { document.getElementById('ui').style.visibility = 'hidden'; };
  const put = (s, y, x = 0, h = 0) => { f.place(x, y, -s, h); run.course.rewind(s); rig.snap(f); };

  // ---- lettering
  const INK = '#fff8e6', EDGE = '#1b2d33';
  function card(text, a, b, y = 430) { // seconds in the film. Written on, held, then gone
    const t = from + T.t; if (t < a || t > b) return; const size = Math.min(104, 104 * 800 / Hand.measure(text, 104)), n = text.length, up = (t - a) / 0.5 * n, k = 1 - ss(b - 0.18, b, t); og.save(); og.globalAlpha = k; const g = og, x = 500;
    g.shadowColor = 'rgba(12,24,34,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 4; Hand.write(g, text, x, y, size, { align: 'center', color: EDGE, weight: 24, upto: up }); g.shadowColor = 'transparent'; Hand.write(g, text, x, y, size, { align: 'center', color: INK, weight: 12.5, upto: up }); og.restore();
  }

  // ================================================================ the shots
  const wakeAt = dragon.wakeAt.bind(dragon), eyeN = V(0.67, 0, -0.74).normalize(), eyeS = V(-eyeN.z, 0, eyeN.x); // out of the eye, and along the brow
  const fromEye = (d, y, x) => ctx.eye.clone().addScaledVector(eyeN, d).addScaledVector(eyeS, x).add(V(0, y, 0));
  const above = (p, k) => { p.y = Math.max(p.y, world.groundAt(p.x, p.z) + k); return p; };
  // the waking is a performance with its own clock; we only decide how fast that clock runs
  const waking = W => t => { const w = W(t) - 1 / 60; f.script.t = w; ctx.wakeT = w; };
  const sheepClock = K => { const u = G.opening.update.bind(G.opening); G.opening.update = dt => u(dt, K(T.t)); };

  const small = k => { const o = G.opening; if ('k' in o) o.k = k; else o.rig.scale *= k; }; // next to the eye the sheep should be a small thing

  // 1. Asleep. The whole village, and under it a face. For this one picture the meadow is mown back from the side of the face we look at,
  // and the head lies a little more on its other cheek, so the lid, the snout and the nostril can all be seen. The rhythm of the breathing is the game's own.
  const HL = [40, -29], HD = V(0.685, 0, 0.728); // the head on the ground: where it starts, which way the nose points
  const mow = () => { const M = dragon.life.mound, off = (x, z) => { const q = V(x - HL[0], 0, z - HL[1]), a = q.dot(HD), b = q.dot(eyeN); return 1 - ss(-16, -9, a) * (1 - ss(46, 62, a)) * ss(mix(-3.5, -30, ss(17, 32, a)), mix(1.5, 6, ss(17, 32, a)), b) * (1 - ss(60, 80, b)); };
    const g = M.mesh.geometry, P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = off(P.getX(i), P.getZ(i)); if (k < 1) P.setY(i, mix(-0.35, P.getY(i), k)); } P.needsUpdate = true; g.computeVertexNormals();
    const I = M.grass.geometry.attributes.iPos; for (let i = 0; i < I.count; i++) if (off(I.getX(i), I.getZ(i)) < 0.95) I.setW(i, 0); I.needsUpdate = true; };
  const lay = (roll, pitch) => { const n = dragon._neck.bind(dragon); dragon._neck = (...a) => { n(...a); const h = dragon.bones[9]; h.rotateX(pitch); h.rotateZ(roll); }; };
  // the top of the head at a place given along it, from the model as it was built. Then it is glued to the bone
  const crown = (x, z) => { const P = dragon.body.geometry.attributes.position; let best = null; for (let i = 0; i < P.count; i++) { const d = Math.hypot(P.getX(i) - x, P.getZ(i) - z); if (d < 1.6 && P.getZ(i) < -69 && (!best || P.getY(i) > best.y)) best = V(P.getX(i), P.getY(i), P.getZ(i)); } return best; };
  S['1'] = {
    begin(_) { hideUI(); small(0.77); mow(); lay(-0.3, 0.06);
      const O = new G.opening.constructor(village, world), b = dragon.bones[9], rest = dragon.skeleton.boneInverses[dragon.skeleton.bones.indexOf(b)], spot = crown(0.6, -91).applyMatrix4(rest), p = V(); // a second sheep, up on the nose
      O.place(ctx.eye, ctx.eyeOut, true); O.k = 0.62; O.world = { groundAt: () => p.y - 0.15 }; G.scene.add(O.object3d); const u = G.opening.update.bind(G.opening); G.opening.update = (dt, t) => { u(dt, t); p.copy(spot).applyMatrix4(b.matrixWorld); O.a.s.x = p.x; O.a.s.z = p.z; O.update(dt, -5 - T.t); };
      // asleep, the game breathes with the belly only. Here the whole back goes with that same breath, half a metre up and down, so the houses ride on it
      const up = dragon.update.bind(dragon); dragon.update = (dt, fl, x) => { const y = fl.pos.y; fl.pos.y += 0.5 * (dragon.breath || 0); const r = up(dt, fl, x); fl.pos.y = y; return r; };
      steps(60); for (let i = 0, b0 = 9; i < 400; i++) { __step(1 / 60, true); if (b0 < -0.5 && dragon.breath >= -0.5) break; b0 = dragon.breath; } // come in on the way up, where it moves the most: a second of rising, then it sinks again
      dragon.wakeAt = t => { wakeAt(t); const k = T.t, tw = ss(0.5, 0.62, k) * (1 - ss(0.8, 1.15, k)) + 0.7 * ss(1.95, 2.06, k) * (1 - ss(2.2, 2.5, k)); dragon.pose.eye += 0.34 * tw; dragon.perf.crumbs = tw; };
const P = keys([[-0.5, 84, 14.5, 42, 34, -8, 8.2, 4.6], [0.9, 80, 13.5, 40, 34, -8, 8, 4.4], [2.6, 44, 7, 17.5, 32, 0, 6.5, 1.5], [3.4, 36, 5.5, 12, 32, 0, 5.4, 0.9]]); T.cam = t => { const [d, y, x, fov, ld, ly, lx] = P(t); aim(above(fromEye(d, y, x), 1.5), fromEye(ld, ly, lx), fov); }; return 'nose at ' + p.toArray().map(q => q.toFixed(1)); },
    draw() { card('A quiet village.', 0.5, 2.6); },
  };
  // 2. The eye. The head stays down until the next shot, however far the eye has got
  S['2'] = {
    begin() { hideUI(); small(0.64); steps(90); const O = G.opening; O.x0 = ctx.eye.x + eyeN.x * 3.7 + eyeS.x * 1.55; O.z0 = ctx.eye.z + eyeN.z * 3.7 + eyeS.z * 1.55; O.reset(); steps(20); G.press(); dragon.wakeAt = t => { wakeAt(t); const q = dragon.perf; q.neck = q.tail = () => 1; q.raise = 0; q.mound = 1; dragon.pose.sleep = 1; dragon.pose.look.x = 0; };
      this.step = waking(line([[0, 1.0], [0.2, 1.13], [1.15, 1.62], [1.95, 1.98], [2.3, 2.26], [3, 2.42]])); sheepClock(line([[0, 0.9], [1.3, 1.16], [2.13, 1.68], [3, 2.6]]));
      T.cam = t => { const d = mix(23.5, 20, ss(-0.4, 3.4, t)); aim(above(fromEye(d, 0.9, 1.2), 0.9), fromEye(0, 0.15, 0.25), 30); }; },
  };
  // 3. Up
  S['3'] = {
    begin() { hideUI(); steps(60); G.press(); G.opening.object3d.visible = false; const W = line([[0, 2.6], [1.5, 4.99], [3, 6.55]]); while (f.script.t < 2.5) __step(1 / 60, true); this.step = waking(W); const gy = ctx.groundY, P = keys([[-0.3, 20, 152, 9, 4, 24, 54], [1.5, 25, 190, 10, 6, 42, 63], [3.2, 34, 192, 13, 8, 60, 68]]);
      T.cam = t => { const [a, r, y, lx, ly, fov] = P(t), q = a * Math.PI / 180, p = V(Math.sin(q) * r, gy + y, -Math.cos(q) * r); aim(above(p, 3), V(lx, gy + ly, Math.min(0, f.base.z) - 40), fov); }; },
    draw() { card('On a hill that woke up.', 6.6, 8.7); },
  };
  // 4. Out of the cloud into the sunrise, round from the side to behind
  S['4'] = {
    begin() { hideUI(); G.start({ stage: 'clouds' }); let s = 1200, lo = 1e9; for (let q = 1170; q < 1420; q += 10) { let h = 0; for (const x of [120, 180, 240, 320]) h += world.cloudHeight(x, -q - 40) / 4; if (h < lo) { lo = h; s = q; } } put(s, 180, 180); steps(50, () => { steer(0, 1); f.base.y = 178; f.base.z += 30 / 60; }); f.base.y = lo + 7;
      const A = keys([[0, 58, 205, 38, 58, -30], [2.0, 102, 195, 32, 63, -26], [4.2, 170, 176, 44, 72, -14], [5.5, 183, 190, 46, 72, -14]]); let h = f.heading, y = lo + 18;
      T.cam = (t, dt) => { h += (f.heading - h) * (1 - Math.exp(-dt / 0.5)); y += (Math.max(lo + 18, f.base.y) - y) * (1 - Math.exp(-dt / 0.4)); const [a, r, up, fov, lz] = A(t), q = a * Math.PI / 180, b = V(f.base.x, y, f.base.z), p = at(Math.sin(q) * r, up, -Math.cos(q) * r, h, b); p.y = Math.max(p.y, world.cloudHeight(p.x, p.z) + 9); aim(p, at(0, 4, lz, h, b), fov, -f.roll * 0.15); }; return 'cloud top at ' + lo.toFixed(0); },
    step(t) { steer(t < 1.6 ? 0 : t < 3 ? 0.35 : t < 4.4 ? -0.3 : 0, t < 1.3 ? 1 : 0); },
  };
  // 5. The player's own view
  // the hand leans toward the ring until the patch turns gold, harder when bold, which is what the game asks of anybody
  const watch = bold => { let x = 0; return () => { const n = run.course.aim.now, want = n ? clamp(n.L / 34 * bold, -0.95, 0.95) : 0; x += (want - x) * 0.14; steer(x, 0); }; };
  const names = () => { const P = ui.chalk.placed; return P ? [...P.rings, ...P.arrows].filter(m => m.box).length : 0; };
  // The stretch is cleared and the game's own course puts two friends out, one to each side. We come in leaning the wrong way, so the hand has to swing the hill across.
  // Several places, distances and hands are tried, the best is played again from a fresh page, and that one is filmed.
  S['5'] = {
    ride(p) { ui.pauseBtn.style.visibility = 'hidden'; ui.hintCv.style.visibility = 'hidden'; G.start({ stage: p.stage }); run.goalSaid = run.teaSaid = true; run.caught = 1; const C = run.course; C.list.length = 0; C.held.length = 0; for (const d of [...drifters.list]) drifters.drop(d.id); const w = watch(p.bold); let i = 0; return () => { ui.chalk.tipT = 3.85; /* one name at a time: keeps the hold-on tag away, as after a tip */ if (i === p.at - 24) { C.people('one', { side: p.side, off: p.off }, 146); C.people('one', { side: -p.side, off: 20 }, 208); } if (i < p.at - 50) steer(0, 0); else if (i < p.at + 6) steer(-p.side * 0.95, 0); else w(); i++; }; },
    begin(p) { const w = this.ride(p); steps(p.at, w); this.step = w; },
    play(p) { const w = this.ride(p), r = { C: [], B: [], R: [], N: [], A: [], D: [] }; let c = run.caught, hit = 0; for (let i = 0; i < p.at + 246; i++) { w(); __step(1 / 60, true); const a = ui.chalk.aim; r.R.push(f.roll); r.N.push(names() > 1 ? 1 : 0); r.A.push(a && a.gold > 0.6 && a.a > 0.6 ? 1 : 0); r.D.push(ui.chalk.dangers.length || ui.chalk.wind || run.chance || run.hanging ? 1 : 0); if (run.caught > c) { c = run.caught; r.C.push(i); } if (run.hits.length + run.fell > hit || ui.chalk.pops.some(q => q.color && q.color !== '#fff6e0')) { hit = run.hits.length + run.fell; r.B.push(i); } }
      const s = p.at, n = r.C.filter(i => i > s + 60 && i < s + 215), q = r.R.slice(s, s + 246), sum = L => L.slice(s, s + 246).reduce((a, b) => a + b, 0) / 246, two = sum(r.N), gold = sum(r.A), red = sum(r.D), sure = n.length ? r.A.slice(n[0] - 75, n[0] - 25).reduce((a, b) => a + b, 0) / 50 : 0, swing = Math.max(...q) - Math.min(...q); if (!n.length || r.B.some(i => i > s - 60)) return null;
      return { ...p, v: Math.min(1.7, swing) * 6 + Math.min(0.5, gold) * 3 + sure * 5 + Math.min(2, n.length) * 1.2 - two * 34 - red * 20 - Math.abs((n[0] - s) / 60 - 2.3) * 0.8, caught: n.map(i => +((i - s) / 60).toFixed(2)), note: 'swing ' + swing.toFixed(2) + ' gold ' + gold.toFixed(2) + ' sure ' + sure.toFixed(2) + ' two names ' + two.toFixed(2) + ' warnings ' + red.toFixed(2) }; },
    scan() { const all = []; for (const stage of ['needles']) for (const at of [90, 150, 220, 330]) for (const side of [1, -1]) for (const off of [12, 21, 30]) for (const bold of [0.9, 1.2, 1.7]) { const q = this.play({ stage, at, side, off, bold }); if (q) all.push(q); } return all.sort((a, b) => b.v - a.v).slice(0, 8); },
    check(p) { return this.play(p); },
    draw() { card('You fly it.', 14.8, 17.0); },
  };
  // 6. Past the biggest arch
  S['6'] = {
    begin() { hideUI(); G.start({ stage: 'needles' }); const A = world.course.filter(c => c.type === 'arch').pop(); run.course.list.length = 0; put(A.s - 235, A.under - 34, 0); steps(45, () => { steer(0, 0); f.base.set(A.x + 6, A.under - 34, f.base.z); }); const z0 = f.base.z; T.cam = t => { const z = z0 - 45 * t; aim(V(A.x + 62 - 10 * t, A.under - 12, z0 + 150 - 30 * t), V(A.x - 14, A.under - 14, -A.s), 62); }; return 'arch at ' + A.s.toFixed(0) + ' under ' + A.under.toFixed(0); },
    step() { steer(0.06, 0); },
  };
  // 7. Too far. Play ahead to find which sheep goes, and when
  const lean = b => { G.start({ stage: 'clouds' }); put(900, 262, 0); run.course.list.length = 0; steer(0, 0); steps(60); };
  S['7'] = {
    scan() { hideUI(); let best = null; for (const x of [0.62, 0.7, 0.78, 0.86, 1]) { lean(); const I = village.slide.items, sk = {}; for (let i = 0; i < 300; i++) { steer(x, 0); __step(1 / 60, true); for (const s of I) if (s.kind === 'sheep') { if (s.mode === 'skid' && sk[s.id] === undefined) sk[s.id] = i; if (s.mode === 'cling' && sk[s.id] >= 0) { const d = (i - sk[s.id]) / 60, v = -Math.abs(d - 1.55) - Math.abs(s.z - 8) * 0.012; sk[s.id] = -1; if (!best || v > best.v) best = { v, x, id: s.id, skid: i - Math.round(d * 60), slide: d, at: [s.x, s.z].map(q => +q.toFixed(1)) }; } } } } return best; },
    begin(p) { hideUI(); lean(); steps(p.skid - 1, () => steer(p.x, 0)); const s = village.slide.items[p.id]; this.s = s; this.p = p; const sm = V(s.x, backY(s.x, s.z) + 1.4, s.z);
      T.cam = (t, dt) => { const g = s.mode === 'cling', to = V(s.x + (g ? 1.8 : 0), backY(s.x, s.z) + (g ? 0 : 1.3) + s.y, s.z); sm.lerp(to, 1 - Math.exp(-dt / 0.11)); const k = ss(0, 1.7, t), cx = s.x - mix(4.4, 4.9, k), cz = sm.z + mix(11, 8.6, k); aim(onHill(cx, Math.max(backY(cx, cz), sm.y - 1) + mix(2.6, 3.6, k), cz), onHill(sm.x, sm.y + 0.6, sm.z), 48); }; },
    step(t) { const u = t < 1.6 ? this.p.x : mix(this.p.x, -0.12, ss(1.6, 2.6, t)); steer(u, 0); },
    draw() { card('Gently.', 21.6, 22.9); },
  };
  const backY = (x, z) => { const r = Math.hypot(x / 19, z / 31), l = (Math.sin(x * 0.23 + 1.3) * Math.cos(z * 0.17) * 0.35 + Math.sin(z * 0.11 + x * 0.07) * 0.3) * (1 - ss(0.7, 1.05, r)); return 4.2 * (1 - Math.min(r, 1.6) ** 2 * 0.62) + l - ss(0.94, 1.5, r) * 9; };
  // 8. The swoop: down out of the storm, past us
  S['8'] = {
    begin() { hideUI(); G.start({ stage: 'weather' }); put(world.storm.S0 + 640, 400, 0); run.course.list.length = 0; steps(70, () => { steer(0, -1); f.base.y = Math.max(f.base.y, 330); }); const h = f.heading, b = f.base.clone(), c = at(20, -96, -178, h, b); this.b = b; this.h = h; const hd = V(), l = V(); T.cam = t => { dragon.headWorld(hd); l.copy(at(4, -14, -40)).lerp(hd.add(V(0, -7, 0)), ss(0, 0.6, t)); aim(c, l, 64, -0.12); }; },
    step(t) { steer(0.12 * ss(0.3, 0.7, t), -1); const st = world.storm, c = G.camera.position; st.nextStrike = 9; if (!this.z && t > 0.12) { this.z = 1; const p = at(30, 0, 330, this.h, this.b); world.fog.uFlashPos.value.set(p.x, 420, p.z); st.bolt.geometry = st.bolts[2]; st.bolt.position.set(p.x, 600, p.z); st.bolt.lookAt(c.x, 600, c.z); st.strikes.push({ t: 0, k: 1, b: true }); } },
  };
  // 9. The herd
  const herd = (into, y = 262, few) => { hideUI(); G.start({ stage: 'herd' }); if (!few) village.reset(); const S0 = run.s - 40; put(S0 + into - 60, y); run.course.list.length = 0; steer(0, 0); steps(80); return S0; };
  const others = () => card('There are others.', 25.0, 27.2);
  S['9a'] = { draw: others, begin() { herd(330); T.cam = t => aim(at(34, 58, mix(205, 188, t / 1.7)), at(-4, 14, -150), 60, 0.02); }, step() { steer(0, 0); } };
  S['9b'] = { begin() { const C = world.stormClouds; for (let i = C.length - 1; i >= 0; i--) if (Math.abs(C[i].x) < 420 && -C[i].z > world.storm.S1 - 200) C.splice(i, 1); world.key1 = null; herd(95); // the last wall of the storm would hang in front of her
      const p = V(); T.cam = t => { dragon.headWorld(p); aim(at(mix(-66, -56, t / 1.7), 20, -46), p.add(V(0, 3, 0)), 60); }; }, step(t) { dragon.pose.jaw = 0.85 * ss(0, 0.3, t) * (1 - ss(1.3, 1.7, t)); dragon.pose.look.y = 0.3; }, draw: others };
  S['9c'] = { begin() { herd(+T.v || 640); T.cam = t => aim(at(mix(-78, -66, t / 1.7), 40, 158), at(18, 12, -110), 62, -0.03); }, step() { steer(0, 0); } };
  S['9d'] = {
    begin() { herd(+T.v || 900, 262, true); run.drifters.reach.up = -999; /* nobody is caught here, they come down by themselves */ const L = ['sheep', 'person', 'sheep', 'postman', 'person', 'sheep'].map((k, i, A) => village.set.rigs.filter(r => r.kind === k && village.slide.items[r.id].mode === 'gone')[A.slice(0, i).filter(q => q === k).length]); this.d = []; [[4.5, 19, -3], [-5, 21, -6], [0, 28, -2], [9, 27, -10], [-9, 32, -8], [3.5, 38, -4]].forEach(([x, y, z], i) => { const r = L[i]; if (!r) return; const d = drifters.spawn({ id: r.id, kind: r.kind, pos: onHill(x, y, z), vel: V(), hold: true }); if (d) this.d.push({ d, x, y, z, w: i }); }); T.cam = t => aim(onHill(2, 11.5, 33), onHill(0, mix(19, 14, t / 1.7), 0), 60); return this.d.map(q => q.d.name).join(', '); },
    step(t, dt) { for (const q of this.d) { q.y -= 7 * dt; const p = onHill(q.x + Math.sin(t * 1.4 + q.w * 2) * 0.7, q.y, q.z); Object.assign(q.d, { x: p.x, y: p.y, z: p.z }); } },
  };
  // 10. Home. The real landing, played through, then the name
  S['10'] = {
    begin() { hideUI(); G.start({ stage: 'home' }); village.reset(); const H = -world.homeSpot.pos.z; put(H - 420, 120, 0); run.course.list.length = 0; for (let i = 0; i < 3600 && run.phase !== 'settled'; i++) __step(1 / 60, true); steps(60, () => { run.phaseT = 0; });
      const N = ui.title, cv = ui.titleCv; cv.style.visibility = 'visible'; for (const c of cv.parentNode.children) if (c !== cv) c.style.visibility = 'hidden'; const up = N.update.bind(N); N.update = () => {}; this.title = dt => up(dt, { w: innerWidth, h: innerHeight, hand: null, handText: '' }); this.N = N; const o = world.homeSpot; T.cam = t => { const h = o.heading || 0, p = at(-66 - t * 0.7, 38, 100 - t * 1.6, h, o.pos); aim(p, at(11, 29.5, -20, h, o.pos), 50); }; world.herd.object3d.position.y = -4000; // the others would fly straight through the letters
      return run.phase + ' with ' + run.aboard; },
    step(t, dt) { run.phaseT = 0.5; if (t > 0.5) { if (!this.on) { this.on = 1; this.N.on(); } this.title(dt); } },
    draw(t) { const a = ss(0.5, 0.64, t), b = ss(0.54, 0.68, t); /* the link stays well over two seconds */ lines('Play it free in your browser', 1375, 84, a); lines('aidanallman.github.io/the-hill-woke-up', 1480, 63, b); },
  };
  const lines = (text, y, most, k) => { if (k <= 0) return; const size = Math.min(most, most * 880 / Hand.measure(text, most)); og.save(); og.globalAlpha = k; og.shadowColor = 'rgba(12,24,34,.5)'; og.shadowBlur = 22; Hand.write(og, text, 500, y, size, { align: 'center', color: EDGE, weight: 25 }); og.shadowColor = 'transparent'; Hand.write(og, text, 500, y, size, { align: 'center', color: INK, weight: 12.5 }); og.restore(); };

  { const go = G.start.bind(G); G.start = o => { go(o); dragon.pose.inner = 0; }; } // the milky lid belongs to a sleeping eye
  window.__trailer = {
    scan(name, v) { T.v = v; return S[name] && S[name].scan ? S[name].scan() : null; },
    check(name, p) { return S[name].check(p); },
    begin(name, start, rate, plan, v) { T.v = v;
      over = document.createElement('canvas'); over.width = 1080; over.height = 1920; over.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;pointer-events:none'; document.body.append(over); og = over.getContext('2d');
      shot = S[name]; from = start; fps = rate; T.t = 0; return shot.begin(plan);
    },
    frame(i, skip) { const n = Math.round(60 / fps); for (let k = 1; k <= n; k++) { T.t = i / fps - (n - k) / 60; if (shot.step) shot.step(T.t, 1 / 60); __step(1 / 60, skip || k < n); } og.clearRect(0, 0, 1080, 1920); if (shot.draw) shot.draw(T.t); },
  };
})();
