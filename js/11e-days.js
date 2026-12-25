'use strict';
// =========================================================
// 11e. ORDINARY DAYS: people who are simply out for a walk, people who came to see the sights, people who run,
//      and the two who keep the village in one piece: one mends houses, the other everything that turns, shines or rattles.
//      Also here: how fast somebody goes about what they are doing (TEMPO), and how they take notice of a visitor.
// =========================================================
// ---- in no hurry, or in a hurry: a share of the usual pace, by what they are up to
const TEMPO = { stroll: [0.5, 0.64], sights: [0.6, 0.76], shop: [0.7, 0.92], photo: [0.75, 0.95], shrine: [0.6, 0.78], deer: [0.6, 0.8], lookout: [0.75, 0.95], sea: [0.66, 0.86], bench: [0.65, 0.9], nap: [0.62, 0.8], inspect: [0.85, 1], deliver: [1.08, 1.24], haul: [1, 1.14], train: [1.02, 1.24], checkin: [0.9, 1.1], ski: [1, 1.2], skate: [1, 1.2], park: [1, 1.2] };
function tempoOf(n, id) {
  const [a, b] = TEMPO[id] || [0.8, 1.14]; let k = between(a, b); if (n.hungry > 0.8 && NEED[id] === 'food') k *= 1.14; if (n.cold > 0.65 && NEED[id] === 'warm') k *= 1.2; if (n.tired > 1) k *= 0.86; if (n.kid && !n.baby && id !== 'stroll') k *= pick([0.85, 1, 1.35, 1.5]); return Math.max(k, 0.85 / n.pace);
}

// ---- things to look at. Nobody books these: a few people may stand at the same railing, a step apart
const OUTLOOKS = [
  ['cây thông lớn 🎄', 1, 18, TREE.x, TREE.z], ['mặt hồ băng ❄️', 26.6, 37, 42, 38], ['bờ hồ 🌲', 27, 53, 42, 40], ['Đồi Tuyết 🎿', 61, -12.6, 72, -50], ['tháp đồng hồ 🕰️', 9, -8.4, 3.4, -18], ['đàn nai ở bìa rừng 🦌', -23.5, -33.6, -29, -43], ['Đền Nến Cổ 🕯️', -53.4, -39.6, -54, -49], ['đu quay 🎡', 51, 71.4, 60, 75], ['phố chính 🎀', 3.7, 41, 0, 20],
  ['núi tuyết 🏔️', 8.4, -50.6, 2, -92], ['bến cảng ⚓', -105.6, 62, -130, 62], ['tàu hơi nước chạy qua 🚂', -28, 93.4, -28, 116], ['công viên băng ⛸️', 62, 15, 72, 36], ['xóm nhỏ 🏡', -47, 54, -60, 49]
].map(([n, x, z, fx, fz]) => { const g = snapGoal(x, z) || { x, z }; return { n, x: g.x, z: g.z, fx, fz }; });
const LOOPS = [ // where they run: street corners, taken without stopping
  [[2, 24], [2, 88], [-24, 89], [AVENUE, 60], [AVENUE, 27], [-24, 16], [-13, 9]], [[24, 14], [24, 40], [24, 74], [24, 89], [2, 89], [2, 55], [2, 24]], [[-20, -11.4], [-40, -11.4], [-24, -11], [-24, 8], [-12, 9.6], [-10, -10]]
].map(L => L.map(([x, z]) => snapGoal(x, z)).filter(Boolean));
const beside = (v, r = 1.3) => { const a = Math.atan2(v.fx - v.x, v.fz - v.z), s = between(-r, r), g = snapGoal(v.x + Math.cos(a) * s, v.z - Math.sin(a) * s); return { x: g ? g.x : v.x, z: g ? g.z : v.z, fx: v.fx, fz: v.fz }; };
function nextOutlook(n, seen, near) { // somewhere not too far, and not where they have just been
  const L = OUTLOOKS.filter(v => !seen.includes(v) && v !== n.lastView).map(v => [v, dist2D(v, n) * between(0.7, 1.4)]).filter(q => q[1] > 7).sort((a, b) => a[1] - b[1]).slice(0, near); return L.length ? pick(L)[0] : pick(OUTLOOKS);
}
const longWay = (n, h) => isNight() || fest.gather ? 0.06 : h >= 16.5 && h < 21 ? 1.5 : h < 9.5 ? 1.3 : 1;
// two people walking next to each other: the second one keeps level with the first, stops when they stop and looks where they look
function* alongside(n, o) {
  o.pal = n; const side = rnd() < 0.5 ? -1 : 1; let t = 0, next = 0, talk = between(5, 12); n.status = 'đi dạo cùng ' + o.name + ' 👣';
  while (o.leading && o.pal === n && !o.fest && t < 260) {
    t += n.dt; next -= n.dt; talk -= n.dt; const d = dist2D(n, o), going = o.nav && !o.chat; if (n.nav && n.nav.failed) stopNav(n);
    if (next <= 0 && (going || d > 1.7)) { next = 0.45; const ahead = going ? 0.5 + o.sp * 0.5 : 0, c = Math.cos(o.yaw), s = Math.sin(o.yaw), x = o.x + c * side * 0.95 + s * ahead, z = o.z - s * side * 0.95 + c * ahead; goTo(n, x, z, clamp(o.sp + (d - 1.1) * 0.8, 0.7, n.pace * 1.25)); }
    if (n.nav) n.pose = 'walk'; else if (!going) { n.pose = 'admire'; if (o.view) face(n, o.view.fx, o.view.fz, n.dt, 4); } else n.pose = 'idle';
    if (talk <= 0 && d < 2.4 && !n.speech && !o.speech) { talk = between(13, 26); const a = rnd() < 0.5 ? n : o, b = a === n ? o : n; say(a, voice(a, 'stroll', b), 3.2); a.lookAt = b; a.lookT = 2.6; b.lookAt = a; b.lookT = 2.6; } yield;
  }
  if (o.pal === n) o.pal = null; stopNav(n); n.pose = 'idle'; n.tired += 0.1; return true;
}
Object.assign(ACTS, {
  stroll: { txt: 'đi dạo cho thư thả', mood: longWay, ok: n => !n.baby, *run(n) {
    const o = npcs.find(q => q !== n && q.leading && !q.pal && !q.fest && dist2D(q, n) < 28); if (o && rnd() < 0.7) return yield* alongside(n, o);
    n.leading = true; const seen = []; for (let i = 0, N = Math.round(between(2, 4)); i < N; i++) {
      const v = nextOutlook(n, seen, 4); seen.push(v); n.lastView = v; n.view = null; n.status = 'đi dạo, thong thả 🚶'; const p = beside(v), slow = () => n.pal ? Math.min(n.pace * n.tempo, n.pal.pace * 0.75) : n.pace * n.tempo; if (!(yield* walk(n, p, slow()))) continue;
      n.view = v; n.status = 'đứng ngắm ' + v.n; const T = between(9, 20), line = between(2, 6); let said = rnd() > 0.45; yield* hold(n, T, 'admire', { at: front(p), each: t => { if (!said && t > line && !n.speech) { said = true; say(n, voice(n, 'stroll'), 3); } } });
    } n.leading = false; n.view = null; n.tired = Math.max(0, n.tired - 0.1); return true;
  } },
  sights: { txt: 'đi tham quan một vòng', mood: longWay, ok: n => !n.baby, *run(n) {
    const seen = []; for (let i = 0, N = Math.round(between(2, 4)); i < N; i++) {
      const v = nextOutlook(n, seen, 6); seen.push(v); n.lastView = v; n.status = 'đi tham quan: ' + v.n; const p = beside(v); if (!(yield* walk(n, p))) continue; n.status = 'ngắm ' + v.n; yield* hold(n, between(4, 9), rnd() < 0.5 ? 'admire' : 'look', { at: front(p) });
      if (rnd() < 0.7) { setGear(n, 'phone'); n.status = 'chụp ' + v.n; for (let k = 0, K = 1 + Math.floor(rnd() * 3); k < K; k++) yield* hold(n, between(1.6, 3), 'photo', { at: { x: v.fx + between(-5, 5), z: v.fz + between(-5, 5) } }); setGear(n, 'none'); if (rnd() < 0.4) say(n, voice(n, 'sights'), 2.8); }
      yield* hold(n, between(3, 8), 'admire', { at: front(p) });
    } n.tired += 0.1; return true;
  } },
  jog: { txt: 'chạy bộ quanh làng', ok: n => !n.baby && !n.old, mood: (n, h) => isNight() || fest.gather ? 0.02 : h >= 5 && h < 9.5 ? 2.6 : h >= 16 && h < 19.5 ? 1.8 : 0.9, *run(n) {
    const L = LOOPS.slice().sort((a, b) => Math.min(...a.map(p => dist2D(p, n))) - Math.min(...b.map(p => dist2D(p, n))))[rnd() < 0.75 ? 0 : 1], i0 = L.reduce((m, p, i) => dist2D(p, n) < dist2D(L[m], n) ? i : m, 0), way = rnd() < 0.5 ? 1 : -1; n.status = 'khởi động trước khi chạy 🤸'; yield* hold(n, between(5, 9), 'warmup');
    n.status = 'chạy bộ quanh làng 🏃'; const v = (n.role === 'athlete' ? 4.9 : between(4.1, 4.6)) * Math.min(1, n.rig.size + 0.08), N = L.length + 1 + (n.role === 'athlete' && rnd() < 0.6 ? L.length : 0);
    for (let i = 0; i < N; i++) { const p = L[((i0 + way * i) % L.length + L.length) % L.length]; if (!goTo(n, p.x + between(-0.7, 0.7), p.z + between(-0.7, 0.7), v * between(0.94, 1.06))) continue; n.pose = 'walk'; while (n.nav && !n.nav.failed && (i === N - 1 || dist2D(n, n.nav.goal) > 2)) yield; if (n.nav && n.nav.failed) { stopNav(n); n.pose = 'idle'; yield* hold(n, 0.6); } }
    if (n.nav) stopNav(n); n.status = 'chạy xong, thở chút đã 😮‍💨'; yield* hold(n, between(5, 8), 'puff'); if (rnd() < 0.6) say(n, voice(n, 'jog'), 2.8); yield* hold(n, between(4, 7), 'warmup'); n.tired += 0.3; n.cold = 0; n.hungry += 0.12; return true;
  } }
});
Object.assign(NEED, { stroll: 'out', sights: 'out', jog: 'out' });
for (const [r, stroll, sights, jog] of [['butler', 8, 0, 0], ['gamer', 5, 2.5, 2], ['fisher', 8, 0, 0], ['student', 6, 3, 6], ['keeper', 8, 0, 0], ['athlete', 3, 0, 18], ['postman', 4, 0, 1.5], ['guest', 9, 22, 2], ['station', 5, 0, 0], ['captain', 9, 1, 0]]) if (ROLES[r]) Object.assign(ROLES[r], { stroll, ...(sights ? { sights } : {}), ...(jog ? { jog } : {}) });

// ---- a ladder against a wall, two toolboxes on the ground: seen by everybody, also in a friend's room (19-sync: kt)
const KIT = [
  (g, S) => { for (const s of [-1, 1]) S.box(0.07, 3.5, 0.09, 0xb98146, s * 0.27, 1.75, 0, 0.015); for (let i = 0; i < 9; i++) S.add(cyl(0.028, 0.028, 0.54, 8), 0xd3a264, 0, 0.3 + i * 0.37, 0, { rz: Math.PI / 2 }); },
  (g, S) => toolbox(S, 0xb8402f, 0, 0.14, 0), (g, S) => toolbox(S, 0x2f6f8f, 0, 0.14, 0)
].map(make => { const g = new THREE.Group(), S = new Sculpt(); make(g, S); S.mesh(g); g.userData.dyn = true; g.traverse(o => { o.userData.noBake = true; o.raycast = NO_HIT; }); g.visible = false; scene.add(g); return { g, on: false, x: 0, z: 0, yaw: 0, by: null, script: null }; });
function toolbox(S, hex, x, y, z) { return S.box(0.52, 0.24, 0.26, hex, x, y, z, 0.03).box(0.54, 0.05, 0.28, shade(hex, 0.7), x, y + 0.12, z, 0.015).box(0.34, 0.035, 0.035, 0x232c44, x, y + 0.27, z, 0.01).box(0.035, 0.13, 0.035, 0x232c44, x - 0.16, y + 0.2, z, 0.01).box(0.035, 0.13, 0.035, 0x232c44, x + 0.16, y + 0.2, z, 0.01).box(0.07, 0.07, 0.02, 0xe2b04a, x, y + 0.06, z + 0.14, 0.008); }
const LEAN = 0.82; // the feet of the ladder stand this far from the wall
function showKit(i, on, x = 0, z = 0, yaw = 0, by = null) { const k = KIT[i]; Object.assign(k, { on, x, z, yaw, by, script: by && by.script }); k.g.visible = on; if (!on) return; k.g.position.set(x, groundY(x, z), z); k.g.rotation.set(0, yaw, 0); if (i === 0) { k.g.rotation.order = 'YXZ'; k.g.rotation.x = Math.atan2(LEAN, 3.3); } k.g.updateMatrixWorld(true); }
function minding() { for (let i = 0; i < KIT.length; i++) if (KIT[i].on && KIT[i].by && KIT[i].script !== KIT[i].by.script) showKit(i, false); } // whoever put it there has been called away
Object.assign(PROPS, {
  toolbox: k => [[k.R.hand, toolbox(new Sculpt(), 0xb8402f, 0, -0.34, 0.02), null, 'R']], toolbag: k => [[k.R.hand, toolbox(new Sculpt(), 0x2f6f8f, 0, -0.34, 0.02), null, 'R']],
  ladder: k => { const g = new THREE.Group(), S = new Sculpt(); g.position.set(-0.4, 1.02, 0.05); g.rotation.x = 0.07; for (const s of [-1, 1]) S.box(0.07, 0.07, 3.0, 0xb98146, 0, s * 0.22, 0, 0.015); for (let i = 0; i < 8; i++) S.add(cyl(0.026, 0.026, 0.44, 8), 0xd3a264, 0, 0, -1.3 + i * 0.37); S.mesh(g); return [[k.torso, null, g]]; },
  wrench: k => [[k.R.hand, new Sculpt().box(0.05, 0.035, 0.42, 0xaab4c4, 0, 0, 0.2, 0.012).box(0.14, 0.045, 0.09, 0x8d99ad, 0, 0, 0.42, 0.015).box(0.04, 0.045, 0.09, 0x8d99ad, -0.05, 0, 0.48, 0.01).box(0.04, 0.045, 0.09, 0x8d99ad, 0.05, 0, 0.48, 0.01)]]
});
Object.assign(GRIP, { toolbox: 0.9, toolbag: 0.9, ladder: 1, wrench: 0.8 }); Object.assign(PALM, { toolbox: 0.015, toolbag: 0.015, wrench: 0.012 });
Object.assign(CARRY, { toolbox: () => armR(0.03, -0.1, 0.13), toolbag: () => armR(0.03, -0.1, 0.13), ladder: () => armR(-0.75, -2.15, 0.12) });
FREE_HANDS.admire = 1; Object.assign(POSES, {
  admire(a, t) { // takes a view in: hands behind the back or in the pockets, the head goes slowly from one end to the other, now and then an arm points something out
    const m = Math.sin(t * 0.19 + a.seed * 2.3), w = Math.sin(t * 0.4 + a.seed); stand(1.045 + Math.sin(t * 1.5) * 0.008, 0.05, -0.04); P.sx = w * 0.05; P.tx = -0.05; P.hy = Math.sin(t * 0.33 + a.seed) * 0.62; P.hx = -0.1 + Math.sin(t * 0.21 + a.seed) * 0.09; if (a.gear !== 'none') return armL(0.05, -0.2, 0.09);
    if (m > 0.8) { handR(HAND.point); P.hy *= 0.3; } else if (m < -0.72) { const s = Math.sin(t * 7) * 0.07; handR(HAND.clap); handL(HAND.clap); P.re += s; P.le -= s; } else if ((a.id || 0) % 3 === 0) { handR(HAND.back); handL(HAND.back); } else if ((a.id || 0) % 3 === 1) { handR(HAND.pocket); handL(HAND.pocket); } else { handR(HAND.hip); armL(0.05, -0.2, 0.09); }
  },
  warmup(a, t) { // before and after a run: arms up and over to one side, then a deep step
    const c = (t / 7 + a.seed) % 1, q = Math.sin(t * 1.8); if (c < 0.5) { stand(1.045, 0.05, -0.05); P.tz = q * 0.3; armL(-2.75, -0.35, 0.12 + Math.max(0, q) * 0.2); armR(-2.75, -0.35, 0.12 + Math.max(0, -q) * 0.2); P.hz = q * 0.12; } else { const s = Math.sin((c - 0.5) * 2 * TAU), f = 0.34; P.y = 0.9 - Math.abs(q) * 0.05; legTo('l', P.y + 0.02, s > 0 ? f : -f, 0, s > 0 ? 0 : 0.5); legTo('r', P.y + 0.02, s > 0 ? -f : f, 0, s > 0 ? 0.5 : 0); P.tx = 0.06; handR(HAND.hip); handL(HAND.hip); }
  },
  puff(a, t) { const b = Math.sin(t * 4.6); P.y = 0.88; legTo('l', 0.9, 0.12); legTo('r', 0.9, 0.0); P.tx = 0.44 + b * 0.035; P.hx = -0.14 + b * 0.05; armL(-0.12, -0.44, 0.1, 0.05); armR(-0.12, -0.44, 0.1, 0.05); },
  climb(a, t) { const s = Math.sin((a.y || 0) * 7.5 + 0.4), u = Math.max(0, s), v = Math.max(0, -s); P.y = 1.03; legTo('l', 1.05, 0.12, 0.08 + u * 0.24); legTo('r', 1.05, 0.12, 0.08 + v * 0.24); P.tx = 0.1; P.hx = -0.25; armL(-1.75 - v * 0.55, -0.5, 0.05, 0.1); armR(-1.75 - u * 0.55, -0.5, 0.05, 0.1); },
  nail(a, t) { const c = (t * 1.5) % 6, h = c < 4.6 ? Math.max(0, Math.sin(t * 8.4)) : 0; P.y = 1.03; legTo('l', 1.05, 0.12, 0.3); legTo('r', 1.05, 0.08); P.tx = 0.14; P.hx = -0.3; P.hy = c < 4.6 ? -0.12 : Math.sin(t) * 0.3; armL(-1.5, -0.75, 0.05, 0.2); armR(c < 4.6 ? -2.35 + h * 0.75 : -1.1, c < 4.6 ? -1.1 + h * 0.75 : -1.2, 0.06); },
  fix(a, t) { const s = Math.sin(t * 3.2); P.y = 0.74; legTo('l', 0.76, 0.22); legTo('r', 0.76, -0.16, 0, 0.35); P.tx = 0.34; P.hx = 0.08; P.hy = Math.sin(t * 0.5 + a.seed) * 0.16; armR(-1.12 + s * 0.24, -0.45 - s * 0.2, 0.04, 0.2); armL(-1.1, -0.55, 0.06, 0.1); },
  tighten(a, t) { const s = Math.sin(t * 3.4); stand(1.04, 0.14, -0.12); P.tx = 0.08; P.hx = -0.24; armR(-1.95 + s * 0.28, -0.5, 0.05, 0.12); armL(-1.75, -0.6, 0.08, 0.1); }
});

// ---- the one who mends houses: ladder up, a few boards nailed down, a look from below, on to the next
const REPAIRS = [['Tiệm May', -9.7, 27.1, 0, -1], ['Lò Bánh', 9.2, 27.3, 0, -1], ['Sảnh Cacao', -32.9, 1.2, 0, -1], ['Sảnh Cacao', -40.9, 16.8, 0, 1], ['Gác Đĩa Than', -19.47, -24.8, 1, 0], ['Library', -57.9, -18.9, 0, -1], ['Xưởng Rùa', -9.99, -46.3, -1, 0], ['Nhà Ăn', 7.93, -14.8, -1, 0], ['Nhà Ăn', 26, -15.3, 1, 0], ['Nhà Ông Bà', -65.3, 40.02, 0, -1], ['Ga Tàu', 5.5, 96.4, -1, 0], ['Tiệm Quà', 38.93, -23.9, -1, 0], ['Nhà Trọ', -14.8, 45.17, 0, -1], ['Tiệm May', -14.7, 40.9, 0, 1], ['nhà ở bến cảng', -90.1, 50.97, 0, -1]]
  .map(([n, x, z, ox, oz]) => { const p = snapGoal(x + ox * 1.75, z + oz * 1.75); return p && { n, x, z, ox, oz, p: { x: p.x, z: p.z, fx: x, fz: z }, at: -1e9 }; }).filter(Boolean);
function* houseMender(n) {
  yield* hold(n, between(0.5, 2)); for (let job = 1; ; job++) {
    n.tempo = 1; if (isNight() && bedOf(n)) { setGear(n, 'none'); yield* perform(n, 'nap'); continue; } if (n.hungry > 0.75 || n.cold > 1 || n.tired > 1.1 || job % 5 === 0) { setGear(n, 'none'); yield* perform(n, n.hungry > 0.75 ? 'eat' : n.cold > 1 ? pick(['bonfire', 'cocoa']) : pick(['bench', 'stroll', 'cocoa'])); n.tired *= 0.5; continue; }
    const w = REPAIRS.filter(q => simTime - q.at > 500 && q.n !== n.lastHouse).sort((a, b) => dist2D(a.p, n) - dist2D(b.p, n)).slice(0, 5), H = w.length ? pick(w) : pick(REPAIRS); H.at = simTime; n.lastHouse = H.n; n.txt = 'đi sửa ' + H.n; n.status = `vác thang tới ${H.n} 🪜`; setGear(n, 'ladder'); if (!(yield* walk(n, H.p, n.pace * 0.8))) { setGear(n, 'none'); yield* hold(n, 1); continue; }
    const inw = Math.atan2(-H.ox, -H.oz), at = d => ({ x: H.x + H.ox * d, z: H.z + H.oz * d }), foot = at(LEAN + 0.05), side = { x: H.x + H.ox * 1.1 - H.oz * 0.95, z: H.z + H.oz * 1.1 + H.ox * 0.95 }, wall = at(0);
    n.status = 'dựng thang 🪜'; yield* hold(n, 1.1, 'give', { at: wall }); setGear(n, 'none'); showKit(0, true, foot.x, foot.z, inw, n); showKit(1, true, side.x, side.z, inw, n); yield* hold(n, 1, 'admire', { at: wall });
    for (let k = 0, K = rnd() < 0.5 ? 2 : 1; k < K; k++) {
      n.status = `leo lên sửa ${H.n} 🔨`; const g0 = groundY(foot.x, foot.z), on = h => at(LEAN * (1 - h / 3.3) + 0.4), up = between(1.05, 1.4), climb = function* (h0, h1) { let t = 0; const T = Math.abs(h1 - h0) / 0.55; while (t < T) { t += n.dt; const h = lerp(h0, h1, Math.min(1, t / T)), q = on(h); n.x = q.x; n.z = q.z; n.floor = g0 + h; n.pose = 'climb'; yield; } };
      yield* slide(n, on(0).x, on(0).z, inw, 0.7, 'walk'); n.anchored = true; yield* climb(0, up); setGear(n, 'hammer'); yield* hold(n, between(13, 22), 'nail'); if (rnd() < 0.5) say(n, voice(n, 'mend'), 2.8); yield* hold(n, between(4, 9), 'nail'); setGear(n, 'none'); yield* climb(up, 0); n.floor = null; yield* slide(n, H.p.x, H.p.z, inw, 0.8, 'walk'); n.anchored = false; n.pose = 'idle';
      n.status = 'lùi ra coi đã ngay chưa 👀'; yield* hold(n, between(3, 5), 'admire', { at: wall }); if (k < K - 1) { n.status = 'lấy thêm đinh trong thùng đồ 🧰'; yield* hold(n, between(3, 5), 'fix', { at: side }); }
    }
    n.status = 'thu dọn đồ nghề 🧰'; yield* hold(n, 1.6, 'pat', { at: side }); showKit(1, false); yield* hold(n, 0.9, 'give', { at: wall }); showKit(0, false); setGear(n, 'ladder'); n.tired += 0.12; yield* hold(n, 0.5);
  }
}
// ---- the one who looks after lamps, the wheel, the carousel, the train, the lift and the clock
const stepUp = (x, z, fx, fz) => { const g = snapGoal(x, z); return g && { x: g.x, z: g.z, fx, fz }; };
const LANTERNS = LIGHT_SPOTS.filter(l => l.street && l.x > -62 && l.x < 58 && l.z > -36 && l.z < 98 && l.y < 6).map(l => { let b = null; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = l.x + Math.sin(a) * 0.95, z = l.z + Math.cos(a) * 0.95, g = snapGoal(x, z), d = g ? Math.hypot(g.x - x, g.z - z) - (onRoad(x, z) ? 0.3 : 0) : 9; if (!b || d < b.d) b = { d, x: g ? g.x : x, z: g ? g.z : z, fx: l.x, fz: l.z }; } b.at = -1e9; return b; }).filter(b => b.d < 0.5);
const UPKEEP = [
  { n: 'đu quay 🎡', p: stepUp(WHEEL.x - 4.4, WHEEL.z + 3.4, WHEEL.x, WHEEL.z), how: ['fix', 'tighten'] }, { n: 'vòng xoay tuần lộc 🎠', p: stepUp(MERRYGO.x + 2.6, MERRYGO.z - 3, MERRYGO.x, MERRYGO.z), how: ['fix'] }, { n: 'cáp kéo Đồi Tuyết 🚡', p: stepUp(TOW_A.x - 1.8, TOW_A.z + 0.9, TOW_A.x, TOW_A.z), how: ['tighten', 'fix'] },
  { n: 'tháp đồng hồ 🕰️', p: stepUp(4.6, -11.9, 3.4, -18), how: ['tighten', 'admire'] }, { n: 'rào chắn đường tàu 🚧', p: stepUp(-41.5, 108.4, -45, 111), how: ['fix'] }, { n: 'máy arcade 🎮', p: stepUp(-14.5, -14.6, -14.5, -19), how: ['fix'] }, { n: 'loa sân khấu 🔊', p: stepUp(STAGE.x - 3.4, 7.6, STAGE.x, 4), how: ['fix'] }, { n: 'đầu tàu hơi nước 🚂', p: null, train: true, how: ['fix', 'tighten'] }
].map(q => ({ ...q, at: -1e9 })).filter(q => q.p || q.train);
function* handyman(n) {
  yield* hold(n, between(0.5, 2)); for (let job = 1; ; job++) {
    n.tempo = 1; if (isNight() && bedOf(n)) { setGear(n, 'none'); yield* perform(n, 'nap'); continue; } if (n.hungry > 0.75 || n.cold > 1 || n.tired > 1.1 || job % 6 === 0) { setGear(n, 'none'); yield* perform(n, n.hungry > 0.75 ? 'eat' : n.cold > 1 ? pick(['bonfire', 'cocoa']) : pick(['bench', 'cocoa', 'stroll'])); n.tired *= 0.5; continue; }
    if (job % 2) { // a few street lamps in a row
      n.txt = 'đi kiểm tra đèn đường'; for (let i = 0, N = 2 + Math.floor(rnd() * 3); i < N; i++) { const l = LANTERNS.filter(q => simTime - q.at > 400).sort((a, b) => dist2D(a, n) - dist2D(b, n)).slice(0, 2); if (!l.length) break; const p = pick(l); p.at = simTime; n.status = 'đi kiểm tra đèn đường 💡'; setGear(n, 'toolbag'); if (!(yield* walk(n, p))) continue; yield* hold(n, between(1.5, 3), 'admire', { at: front(p) }); n.status = 'lau chùi, siết lại cột đèn 💡'; setGear(n, rnd() < 0.5 ? 'cloth' : 'wrench'); yield* hold(n, between(5, 9), n.gear === 'cloth' ? 'glass' : 'tighten', { at: front(p) }); } setGear(n, 'none'); if (rnd() < 0.4) say(n, voice(n, 'upkeep'), 2.8); n.tired += 0.06; continue;
    }
    const L = UPKEEP.filter(q => simTime - q.at > 420).sort((a, b) => a.at - b.at || 0), q = L.length ? pick(L) : pick(UPKEEP), t = q.train ? railAt(STOP_S[0] - 5) : null, p = q.train ? stepUp(t.x, PLAT.z + PLAT.d / 2 - 0.75, t.x, t.z) : q.p; q.at = simTime; if (!p) continue; n.txt = 'đi bảo trì ' + q.n.replace(/ \S+$/, ''); n.status = 'xách đồ nghề tới ' + q.n; setGear(n, 'toolbag'); if (!(yield* walk(n, p))) { setGear(n, 'none'); yield* hold(n, 1); continue; }
    if (q.train) { n.status = 'chờ tàu vô ga để kiểm tra 🚂'; if (!(yield* hold(n, 130, 'idle', { at: front(p), until: () => TRAIN.stop === 0 && TRAIN.left > 12 }))) { setGear(n, 'none'); continue; } }
    const a = Math.atan2(p.fx - p.x, p.fz - p.z), b = { x: p.x + Math.cos(a) * 0.62 + Math.sin(a) * 0.15, z: p.z - Math.sin(a) * 0.62 + Math.cos(a) * 0.15 }; setGear(n, 'none'); showKit(2, true, b.x, b.z, a, n); n.status = 'đang bảo trì ' + q.n; yield* hold(n, 1.6, 'fix', { at: b }); setGear(n, 'wrench');
    const stop = () => q.train && (TRAIN.stop !== 0 || TRAIN.left < 5); for (const how of q.how) { yield* hold(n, between(9, 16), how, { at: front(p), until: stop }); if (rnd() < 0.35 && !n.speech) say(n, voice(n, 'upkeep'), 2.8); } setGear(n, 'clip'); n.status = 'ghi sổ bảo trì 📋'; yield* hold(n, between(3, 5), 'write', { at: front(p) }); setGear(n, 'none'); yield* hold(n, 1, 'pat', { at: b }); showKit(2, false); setGear(n, 'toolbag'); n.tired += 0.1; yield* hold(n, 0.4);
  }
}
CAST.push(
  { name: 'Chú Năm Sửa Nhà', brain: houseMender, x: -8, z: 22, coat: 0x7a5a3a, desc: 'Thợ sửa nhà của làng: vác thang đi từng căn, chỗ nào hở ván, dột mái là trèo lên đóng lại.' },
  { name: 'Anh Bảy Bảo Trì', brain: handyman, x: 12, z: 18, coat: 0x2f5f7a, desc: 'Lo đèn đường, đu quay, vòng xoay, cáp kéo, đầu tàu và tháp đồng hồ. Thứ gì quay, sáng hay kêu là việc của anh.' }
);
Object.assign(LOOKS, {
  'Chú Năm Sửa Nhà': { cut: 'overall', coat: 0x6b5a3e, hat: 'flat', hatColor: 0x8a5a34, beard: 'mous', hair: 0x4a3a2c, scarf: 0xb5533c, wrap: 'snood', pants: 0x5a4630, gloves: 0xc79a55, shoes: 'boots', shoeHex: 0x6b4426, wide: 1.1, belly: 0.3, size: 1.0, pace: 2.2, gait: 'heavy' },
  'Anh Bảy Bảo Trì': { cut: 'jacket', coat: 0x37617c, trim: 0x24404f, yoke: 0xd9a441, vest: 0xd9a441, hat: 'miner', hatColor: 0xe3b23c, hairdo: 'buzz', hair: 0x231a15, beard: 'stub', wrap: 'none', pants: 0x3d4654, gloves: 0x4a4f58, shoes: 'boots', shoeHex: 0x4a3322, wide: 1.0, size: 1.02, pace: 2.6, gait: 'brisk' }
});
dressUp(CAST);

// ---- a visitor goes by. People have things to do: most only look up, some nod, a few lift a hand, now and then somebody says something,
//      and never to the same visitor again within minutes. The one behind a counter greets whoever comes up to it.
const PASSING = { cd: 0, said: -99 }, OCCUPIED = { ski: 1, lie: 1, doze: 1, pray: 1, bow: 1, cover: 1, climb: 1, skate: 1, spin: 1, leap: 1, floor: 1, tow: 1, glide: 1, crouch: 1 }, HOST = { 'Barista': 1, 'Lễ Tân ID': 1, 'Cô Hạt Dẻ': 1, 'Chú Xúc Xích': 1 };
const warmth = n => n.warm === undefined ? n.warm = n.kid ? 0.95 : 0.2 + 0.75 * (Math.abs(Math.sin((n.id + 1) * 12.9898) * 43758.5453) % 1) : n.warm; // some are chatty, some keep to themselves
const sees = (n, q, r) => dist2D(n, q) < r && Math.abs(wrapAngle(Math.atan2(q.x - n.x, q.z - n.z) - n.yaw)) < 1.25 && Math.abs((q.y || 0) - (n.y || 0)) < 2.2 && segClear(n.x, n.z, q.x, q.z, 0.05);
function notice(n, seen, dt) {
  if (n.lookAt && !n.chat && (n.lookAt.isPlayer || n.lookAt.isFriend) && Math.abs(wrapAngle(Math.atan2(n.lookAt.x - n.x, n.lookAt.z - n.z) - n.yaw)) > 1.7) { n.lookAt = null; n.lookT = 0; } // nobody turns their head like an owl
  if (n.nod > 0) n.nod -= dt; if (n.hi > 0) n.hi -= dt; const M = n.meet; if (M && M.do) { if ((M.t -= dt) <= 0) greet(n, M); return; }
  n.eye = (n.eye === undefined ? rnd() * 0.4 : n.eye) - dt; if (n.eye > 0) return; n.eye = 0.35; if (M) { if (dist2D(n, M.who) > 8) { M.away += 0.35; if (M.away > 6) n.meet = null; } else M.away = 0; return; } if (n.chat || n.speech || OCCUPIED[n.pose] || n.locked || n.fest && fest.show) return;
  const host = HOST[n.name] || n.shop, q = seen.find(p => sees(n, p, host ? 3.6 : 4.4)); if (!q) return; const w = warmth(n), K = n.known || (n.known = new Map()), last = K.get(q), odd = q.hoof || q.isPlayer && isSanta(q), busy = n.anchored && !n.seat && !host || TWO_HANDS[n.gear] || n.pose !== 'walk' && n.pose !== 'idle' && n.pose !== 'admire' && n.pose !== 'sit' && !host;
  const talk = simTime - PASSING.said > 16 && (last === undefined || simTime - last > (host ? 150 : 420)) && rnd() < (host ? 0.75 : busy ? 0.04 : (last === undefined ? 0.42 : 0.14) * w * (odd ? 2 : 1)), r = rnd() * (busy ? 0.45 : 1), what = talk ? 'say' : r > 1 - 0.16 * w ? 'hi' : r > 0.76 - 0.18 * w ? 'nod' : r > 0.3 ? 'glance' : ''; if (talk) PASSING.said = simTime;
  n.meet = { who: q, away: 0, t: between(0.2, 1), do: what };
}
function greet(n, M) {
  const k = M.do, q = M.who; M.do = ''; if (n.chat || OCCUPIED[n.pose] || !sees(n, q, 6.5)) return; n.lookAt = q; n.lookT = k === 'glance' ? between(0.7, 1.5) : between(1.4, 2.4); if (k === 'nod' || k === 'say' && rnd() < 0.6) n.nod = 0.9; else if (k === 'hi' || k === 'say') n.hi = 1.25; if (k === 'say' && !n.speech) { n.known.set(q, simTime); say(n, hello(n, q), 2.8); }
}
