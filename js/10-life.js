'use strict';

// =========================================================
// 10. VILLAGE LIFE
//     Each villager runs a script (generator) that reads top to bottom: walk, wait, act.
//     Seats, machines and queue places are booked, so two people never fight over one.
// =========================================================
const village = { mail: 3, gifts: 3 };
const cafe = { line: [], orders: [] }, desk = { line: [], job: null }, seek = { by: null, found: false, spot: null, on: false };
const fest = { gather: false, cheer: 0 }; // set by the Christmas show: villagers come to the square and look up
const drop = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); };
let simTime = 0, lastSki = -99;

function makeActor(c) {
  const rig = buildPerson(c); scene.add(rig.root);
  return { ...c, rig, yaw: c.yaw || 0, vx: 0, vz: 0, sp: 0, phase: Math.random(), stride: 1.9, seed: (c.id || 0) * 1.37 + 0.4, pose: 'idle', gear: 'none', nav: null, anchored: false, drive: null, lookAt: null, lookT: 0, wave: 0, seat: null, booked: [], speech: '', speechT: 0, status: '', dt: 0 };
}
function say(n, text, sec = 3) { if (!text || n.isFriend) return; n.speech = text; n.speechT = sec; }
function book(n, list) { const f = list.filter(s => !s.by); if (!f.length) return null; const s = pick(f); s.by = n; n.booked.push(s); return s; }
function unbook(n, s) { if (s && s.by === n) s.by = null; drop(n.booked, s); }
function freeAll(n) { n.booked.forEach(s => { if (s.by === n) s.by = null; }); n.booked.length = 0; drop(cafe.line, n); drop(desk.line, n); if (seek.by === n) { seek.by = null; seek.on = false; } if (n.meal) { n.meal.visible = false; n.meal = null; } cafe.orders.forEach(o => { if (o.who === n && o.state !== 'done') o.state = 'void'; }); STALLS.forEach(q => { if (q.order && q.order.who === n) q.order = null; }); if (desk.job && desk.job.who === n) desk.job.state = 'done'; }

// ---- building blocks
function* hold(n, sec, pose = 'idle', o = {}) {
  n.pose = pose; let t = sec; while (t > 0) { if (o.at) face(n, o.at.x, o.at.z, n.dt); if (o.each) o.each(sec - t); if (o.until && o.until()) break; t -= n.dt; yield; } n.pose = 'idle'; return t > 0;
}
const front = s => ({ x: s.fx, z: s.fz });
function* walk(n, p, speed = n.pace) {
  if (n.seat) yield* standUp(n); if (!goTo(n, p.x, p.z, speed)) return false; n.pose = 'walk';
  while (n.nav) { if (n.nav.failed) { stopNav(n); n.pose = 'idle'; return false; } yield; }
  n.pose = 'idle'; if (p.fx !== undefined) { let t = 0; while (t < 1 && face(n, p.fx, p.fz, n.dt, 9) > 0.08) { t += n.dt; yield; } } return true;
}
const nearestBin = n => BINS.slice().sort((a, b) => dist2D(a, n) - dist2D(b, n))[0];
function* dropCup(n) { // wait for whoever is at the bin instead of throwing from a metre away
  const B = nearestBin(n); for (let i = 0; i < 6; i++) { if (!(yield* walk(n, B))) return; if (dist2D(n, B) < 0.5) break; yield* hold(n, 1.2, 'idle', { at: front(B) }); }
  yield* hold(n, 0.8, 'reach', { at: front(B) });
}
// what somebody dropped on the snow; it stays there until it is picked up
const LITTER = [];
function dropLitter(x, z, gear) { const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.rotation.y = rnd() * TAU; const s = new Sculpt(); if (gear === 'empty') s.add(cyl(0.115, 0.09, 0.22), 0xf6ead0, 0, 0.11, 0, { rz: 1.5 }).ball(0.05, 0.03, 0.05, 0x4a2412, 0.17, 0.02, 0.02); else s.ball(0.09, 0.07, 0.08, 0xf1ead8, 0, 0.07, 0).box(0.13, 0.05, 0.1, 0xe2d6bb, 0.03, 0.09, 0, 0.02, { rz: 0.5 }); s.mesh(g); g.traverse(o => { o.raycast = NO_HIT; o.userData.noBake = true; }); scene.add(g); const l = { x, z, gear, g, by: null }; LITTER.push(l); if (LITTER.length > 24) pickLitter(LITTER[0]); return l; }
function pickLitter(l) { drop(LITTER, l); scene.remove(l.g); l.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
function* slide(n, x, z, yaw, sec, pose) { // scripted move onto furniture, ignores collision
  n.anchored = true; if (pose) n.pose = pose; const x0 = n.x, z0 = n.z, y0 = n.yaw, dy = wrapAngle(yaw - y0); let t = 0; while (t < sec) { t = Math.min(sec, t + n.dt); const k = smooth(t / sec); n.x = lerp(x0, x, k); n.z = lerp(z0, z, k); n.yaw = y0 + dy * k; yield; }
}
function* sitOn(n, seat, pose = 'sit') { if (!(yield* walk(n, seat.ap))) return false; if (seat.by && seat.by !== n) return false; n.seat = seat; yield* slide(n, seat.x, seat.z, seat.yaw, 0.75, pose); return true; }
function* standUp(n) { const s = n.seat; n.pose = 'idle'; if (s) yield* slide(n, s.ap.x, s.ap.z, Math.atan2(s.ap.x - s.x, s.ap.z - s.z), 0.65); n.seat = null; n.anchored = false; }
const seller = S => npcs.find(q => q.name === (S.kind ? 'Chú Xúc Xích' : 'Cô Hạt Dẻ'));
function* queue(n, line, slots) {
  if (line.length >= slots.length) return false; line.push(n); let at = -1;
  for (;;) { const i = line.indexOf(n); if (i < 0) return false; if (i !== at) { at = i; n.status = i ? 'đang xếp hàng' : 'tới lượt mình'; if (!(yield* walk(n, slots[i], n.pace * 0.75))) { drop(line, n); return false; } continue; } if (i === 0) return true; yield* hold(n, 0.4, 'idle', { at: front(slots[i]) }); }
}
// Small talk between people sharing a table or the fire
function* linger(n, sec, pose, lines, mates, stop) {
  n.pose = pose; let t = sec, next = between(3, 7); while (t > 0) { if (stop && stop()) return; t -= n.dt; next -= n.dt; if (next <= 0) { next = between(11, 22); const m = mates().filter(o => o !== n && o.seat && !o.speech); if (!n.speech && (m.length || rnd() < 0.4)) { const o = m.length ? pick(m) : null, line = typeof lines === 'string' ? voice(n, lines, o) : pick(lines); if (line) say(n, line, 3); if (o) { o.lookAt = n; o.lookT = 3; n.lookAt = o; n.lookT = 3; } } } yield; }
}

// ---- things villagers do. txt fits "Mình đang ..." in conversation
const CAFE_DOOR = spot('cafe-door', -29.6, 9, -31, 9);
const MAIL_STOPS = [
  ['Quầy Nhận Phòng', spot('mail-stop', -8.7, 30.4, -8.7, 29)], ['Library', spot('mail-stop', -47.7, -12.6, -49.5, -12.6)], ['Xưởng Rùa', spot('mail-stop', -3.6, -36.7, -3.6, -38)],
  ['Đền Nến Cổ', spot('mail-stop', -54, -41.4, -54, -44)], ['Gác Đĩa Than', spot('mail-stop', -24.5, -15.4, -24.5, -17)], ['Nhà Trọ AFK', spot('mail-stop', -41.6, 46.6, -44, 46.6)], ['Nhà Ông Bà', spot('mail-stop', -5.0, 43.0, -7, 43)], ['Nhà Ăn', spot('mail-stop', 12.4, -11.9, 12.4, -14)]
];
const INSPECT = [['Sảnh Cacao', spot('inspect', -34.2, 7.2, -41, 8)], ['Library', spot('inspect', -51.2, -12, -54, -12)], ['xưởng', spot('inspect', -4.4, -39.6, -3, -44)], ['cổng', spot('inspect', 1.2, 31.4, 0, 28)], ['sân khấu', spot('inspect', 6.4, 7.6, 11, 4)], ['tháp đồng hồ', spot('inspect', 4.6, -11.9, 3.4, -18)], ['chợ', spot('inspect', 25.2, -9.6, 28.6, -13)]];

// Lie down in a bed that is already reached: sit on the foot end, lean back, sleep, sit up again
function* sleepIn(n, b, sec, stop) {
  const size = n.rig.size, sitY = 0.12 + 0.7 * (1 - size), fx = lerp(b.ex, b.ex - Math.sin(b.yaw) * 2.6, 1 - size), fz = lerp(b.ez, b.ez - Math.cos(b.yaw) * 2.6, 1 - size); yield* slide(n, b.x, b.z, b.yaw, 0.9, 'sit'); n.floor = b.base; n.lift = sitY; yield* hold(n, 1, 'sit'); n.pose = 'lie'; const x0 = n.x, z0 = n.z; let t = 0;
  while (t < 1.2) { t += n.dt; const k = smooth(Math.min(1, t / 1.2)); n.x = lerp(x0, fx, k); n.z = lerp(z0, fz, k); n.pitch = -Math.PI / 2 * k; n.lift = lerp(sitY, b.y + 0.24 * size, k); yield; }
  n.status = 'đang ngủ 💤'; b.quilt.position.y = 0.14 + 0.44 * size; let z = 0; yield* hold(n, sec, 'lie', { until: stop, each: e => { if (e > z) { z += 9; say(n, 'Zzz…', 2.6); } } }); b.quilt.position.y = 0; t = 0; n.pose = 'sit'; while (t < 0.9) { t += n.dt; const k = 1 - smooth(Math.min(1, t / 0.9)); n.x = lerp(x0, fx, k); n.z = lerp(z0, fz, k); n.pitch = -Math.PI / 2 * k; n.lift = lerp(sitY, b.y + 0.24 * size, k); n.pose = 'sit'; yield; }
  n.pitch = 0; n.lift = sitY; yield* hold(n, 0.9, 'sit'); n.lift = 0; yield* slide(n, b.spot.x, b.spot.z, b.yaw, 0.7); n.anchored = false; n.floor = null; n.tired = 0;
}
// the village goes to bed around eleven, except on Christmas Eve and New Year's Eve
function isNight() { const d = villageNow(), h = hourOf(d), m = d.getMonth(), q = d.getDate(), eve = m === 11 && (q === 24 || q === 31), day = m === 11 && q === 25 || m === 0 && q === 1; return eve && h >= 20 || day && h < 1.4 ? false : h >= 22.8 || h < 5.6; }
const awake = () => !isNight();
function* dozeOff(n, sec, stop) { n.status = 'gà gật ngủ quên 💤'; setGear(n, 'none'); let z = 4; yield* hold(n, sec, 'doze', { until: () => awake() || (stop && stop()), each: e => { if (e > z) { z += 13; say(n, 'Zzz…', 2.6); } } }); n.tired = 0; }
// at the front of the queue: order, move to the pick-up side, wait for the barista, take the cup. Returns the pick-up place
function* orderCocoa(n) {
    n.status = 'đang gọi món'; say(n, voice(n, 'orderCocoa', npcs[0]), 2.4); yield* hold(n, 2.2, 'talk', { at: front(CAFE_LINE[0]) });
    let slot = book(n, PICKUPS); while (!slot) { n.status = 'chờ tới lượt lấy món'; yield* hold(n, 0.5, 'idle', { at: front(CAFE_LINE[0]) }); slot = book(n, PICKUPS); }
    const o = { who: n, slot, state: 'new' }; cafe.orders.push(o); drop(cafe.line, n); n.status = 'đang chờ pha món'; if (!(yield* walk(n, slot, n.pace * 0.8))) { o.state = 'void'; return null; }
    if (!(yield* hold(n, 60, 'idle', { at: front(slot), until: () => o.state === 'ready' }))) { o.state = 'void'; return null; }
    yield* hold(n, 0.8, 'reach', { at: front(slot) }); o.state = 'done'; setGear(n, 'cup'); say(n, voice(n, 'thanks', npcs[0]), 1.8); return slot;
}
// at a market stall: order, wait for the seller, take it over the counter
function* orderSnack(n, S, p) {
    const o = S.order = { who: n, spot: p, state: 'new' }; say(n, voice(n, S.kind ? 'orderSausage' : 'orderNuts', seller(S)), 2.4); yield* hold(n, 1.8, 'talk', { at: front(p) }); n.status = 'chờ người bán làm'; if (!(yield* hold(n, 30, 'idle', { at: front(p), until: () => o.state === 'ready' }))) { S.order = null; return false; } yield* hold(n, 0.8, 'reach', { at: front(p) }); o.state = 'done'; S.order = null; return true;
}
// the tow up, the run down. locked: nobody can step off halfway
function* skiRun(n) {
    n.status = 'vác ván ra cáp kéo'; if (!(yield* walk(n, TOW_ENTRY))) return false;
    n.status = 'đang xỏ ván'; yield* hold(n, 1.8, 'pat', { at: TOW_B }); setGear(n, 'skis'); n.status = 'chờ móc cáp'; let bar = null; while (!bar) { bar = tow.bars.find(b => !b.by && b.u < 0.012) || null; n.pose = 'tow'; yield; } bar.by = n; n.locked = true;
    n.status = 'đang lên đỉnh bằng cáp kéo'; n.anchored = true; const yaw = Math.atan2(TOW_B.x - TOW_A.x, TOW_B.z - TOW_A.z), sx = n.x, sz = n.z; let k = 0;
    while (bar.u < 0.485) { k = Math.min(1, k + n.dt / 0.8); const u = bar.u * 2; n.x = lerp(sx, lerp(TOW_A.x, TOW_B.x, u), smooth(k)); n.z = lerp(sz, lerp(TOW_A.z, TOW_B.z, u) + 0.3, smooth(k)); n.yaw += wrapAngle(yaw - n.yaw) * Math.min(1, n.dt * 5); n.pose = 'tow'; yield; } bar.by = null;
    const p0 = SKI_LINE.getPointAt(0); yield* slide(n, (n.x + p0.x) / 2 + 0.4, -52.6, 1.5, 1.7, 'glide'); yield* slide(n, p0.x, p0.z, 0, 1.6, 'glide'); while (simTime - lastSki < 4.5) { n.pose = 'tow'; yield; } lastSki = simTime; say(n, voice(n, 'skiGo'), 1.8);
    n.status = 'đang đổ đèo 🎿'; const L = SKI_LINE.getLength(); let d = 0, v = 1.5; while (d < L - 0.05) { v = damp(v, d > L - 7 ? 1.6 : 8.4, d > L - 7 ? 2.6 : 0.8, n.dt); d = Math.min(L, d + v * n.dt); const u = d / L, p = SKI_LINE.getPointAt(u), q = SKI_LINE.getPointAt(Math.min(1, u + 0.012)), tx = q.x - p.x, tz = q.z - p.z; if (Math.hypot(tx, tz) > 1e-4) { const y = Math.atan2(tx, tz), dy = wrapAngle(y - n.yaw); n.yaw += dy * Math.min(1, n.dt * 9); n.lean = damp(n.lean || 0, clamp(dy * 3.2, -0.45, 0.45), 6, n.dt); n.pitch = damp(n.pitch || 0, clamp(Math.atan2(terrainY(p.x, p.z) - terrainY(q.x, q.z), Math.hypot(tx, tz)), -0.1, 0.6), 7, n.dt); } n.x = p.x; n.z = p.z; n.pose = 'ski'; yield; }
    n.pitch = n.lean = 0; n.anchored = n.locked = false; n.cold += 0.35; n.tired += 0.3; if (rnd() < 0.6) { say(n, voice(n, 'skiEnd'), 2.2); yield* hold(n, 1.4, 'cheer'); } n.status = 'tháo ván'; yield* hold(n, 1.5, 'pat'); setGear(n, 'skisCarry'); return true;
}
const crumbs = []; crumbs.deer = -99; // food on the ground: birds and deer look for it
const ACTS = {
  cocoa: { txt: 'qua Sảnh Cacao làm ly nóng', ok: () => cafe.line.length < CAFE_LINE.length, *run(n) {
    n.status = 'đang tới Sảnh Cacao ☕'; if (!(yield* walk(n, { x: CAFE_DOOR.x, z: CAFE_DOOR.z + between(-0.6, 0.6) }))) return false;
    if (!(yield* queue(n, cafe.line, CAFE_LINE))) { say(n, voice(n, 'full')); return true; }
    const slot = yield* orderCocoa(n); if (!slot) return false;
    const clean = CAFE_SEATS.filter(s => !s.table.dirty), seat = book(n, clean.length ? clean : CAFE_SEATS); unbook(n, slot);
    if (seat) {
      n.status = 'bưng ly ra bàn'; if (!(yield* sitOn(n, seat, 'sip'))) return false; n.status = 'đang uống cacao ☕';
      yield* linger(n, between(34, 58), 'sip', 'cocoa', () => seat.table.seats.map(s => s.by).filter(Boolean));
      yield* standUp(n); unbook(n, seat);
      if (rnd() < 0.68) { setGear(n, 'empty'); n.status = 'mang ly đi bỏ thùng ♻️'; yield* dropCup(n); } else { seat.table.dirty = true; seat.table.cup.visible = true; }
    } else { n.status = 'mua mang đi, ra lò sưởi uống'; const f = book(n, FIRE_STAND); if (f && (yield* walk(n, f))) yield* hold(n, 16, 'drink', { at: FIRE }); setGear(n, 'empty'); yield* dropCup(n); }
    n.cold = 0; n.tired *= 0.6; n.hungry *= 0.7; return true;
  } },
  bonfire: { txt: 'ra lò sưởi sưởi ấm', *run(n) {
    const s = book(n, FIRE_SEATS); if (!s) { const f = book(n, FIRE_STAND); if (!f) return true; n.status = 'ra lò sưởi 🔥'; if (!(yield* walk(n, f))) return false; n.status = 'đứng sưởi ấm'; yield* hold(n, 16, 'idle', { at: FIRE }); n.cold = 0; return true; }
    n.status = 'ra lò sưởi 🔥'; if (!(yield* sitOn(n, s, 'warm'))) return false; n.status = 'đang sưởi ấm 🔥';
    yield* linger(n, between(32, 56), 'warm', 'fire', () => FIRE_SEATS.map(q => q.by).filter(Boolean)); n.cold = 0; n.tired *= 0.5; yield* standUp(n); return true;
  } },
  study: { txt: 'tới Library học tiếng Đức', *run(n) {
    const seat = book(n, STUDY_SEATS), sh = book(n, SHELF_SPOTS); if (!seat || !sh) return true; n.status = 'tới Library 📚'; if (!(yield* walk(n, sh))) return false;
    n.status = 'đang tìm sách'; yield* hold(n, 1.6, 'look', { at: front(sh) }); yield* hold(n, 1.1, 'reach', { at: front(sh) }); setGear(n, 'book'); unbook(n, sh); if (!(yield* sitOn(n, seat, 'study'))) return false; setGear(n, 'openbook'); n.status = 'đang học tiếng Đức 📖';
    yield* linger(n, between(48, 85), 'study', 'study', () => STUDY_SEATS.filter(q => q.table.id === seat.table.id).map(q => q.by).filter(Boolean));
    setGear(n, 'book'); yield* standUp(n); unbook(n, seat); const back = book(n, SHELF_SPOTS); n.status = 'cất sách lên kệ'; if (back && (yield* walk(n, back))) yield* hold(n, 1.1, 'reach', { at: front(back) }); n.tired += 0.2; return true;
  } },
  vinyl: { txt: 'qua Gác Đĩa Than nghe nhạc', *run(n) {
    const c = book(n, CRATE_SPOTS), d = book(n, DECKS); if (!c || !d) return true; n.status = 'tới Gác Đĩa Than 💿'; if (!(yield* walk(n, c))) return false; n.status = 'đang lựa đĩa'; yield* hold(n, between(3, 5), 'write', { at: front(c) }); setGear(n, 'record'); say(n, voice(n, 'recordPick'), 2.4); unbook(n, c);
    if (!(yield* walk(n, d))) return false; yield* hold(n, 1.2, 'reach', { at: front(d) }); setGear(n, 'none'); n.status = 'đeo tai nghe, nghe đĩa than 🎧'; yield* hold(n, between(22, 36), 'groove', { at: front(d) }); say(n, voice(n, 'record'), 2.6); yield* hold(n, 1, 'reach', { at: front(d) }); return true;
  } },
  arcade: { txt: 'ra Kệ Link Trò Chơi làm vài ván', *run(n) {
    const m = book(n, ARCADE_SPOTS); if (!m) return true; n.status = 'tới máy arcade 🎮'; if (!(yield* walk(n, m))) return false; n.status = 'đang chơi arcade 🎮';
    for (let i = 0; i < 3; i++) { yield* hold(n, between(10, 17), 'arcade', { at: front(m) }); if (rnd() < 0.5) { say(n, voice(n, 'arcadeWin'), 2.2); yield* hold(n, 1.8, 'cheer', { at: front(m) }); } else { say(n, voice(n, 'arcadeLose'), 2.2); yield* hold(n, 1.2, 'idle', { at: front(m) }); } } return true;
  } },
  checkin: { txt: 'qua Quầy Nhận Phòng làm thẻ ID', ok: n => !n.hasId && desk.line.length < RECEPTION_LINE.length, *run(n) {
    n.status = 'tới Quầy Nhận Phòng 🪪'; if (!(yield* queue(n, desk.line, RECEPTION_LINE))) return false; const at = front(RECEPTION_LINE[0]); say(n, 'Chào Lễ Tân, mình mới tới, cho mình làm thẻ ID nha.', 2.8); yield* hold(n, 2.4, 'talk', { at });
    const j = desk.job = { who: n, state: 'new' }; n.status = 'đang chờ làm thẻ'; if (!(yield* hold(n, 40, 'idle', { at, until: () => j.state === 'ready' }))) { desk.job = null; return false; } yield* hold(n, 0.8, 'reach', { at }); j.state = 'done'; n.hasId = true; setGear(n, 'card'); say(n, 'Có thẻ rồi, cảm ơn nha! 🪪', 2.4); drop(desk.line, n); n.status = 'ngắm thẻ ID mới'; yield* hold(n, 1.2, 'idle'); return true;
  } },
  rules: { txt: 'đọc Bảng Nội Quy', *run(n) { const s = book(n, RULE_SPOTS); if (!s) return true; n.status = 'tới Bảng Nội Quy 📋'; if (!(yield* walk(n, s))) return false; n.status = 'đang đọc nội quy 📋'; yield* hold(n, between(5, 8), 'read', { at: front(s) }); say(n, voice(n, 'rules'), 1.8); return true; } },
  board: { txt: 'coi Bản Tin Quản Gia', *run(n) { const s = book(n, BOARD_SPOTS); if (!s) return true; n.status = 'ra xem bản tin 📰'; if (!(yield* walk(n, s))) return false; n.status = 'đang đọc bản tin 📰'; yield* hold(n, between(5, 8), 'read', { at: front(s) }); return true; } },
  shrine: { txt: 'lên Đền Nến Cổ thắp nến', *run(n) {
    const c = book(n, CANDLE_SPOTS), p = book(n, PRAY_SPOTS); if (!c || !p) return true; n.status = 'lên Đền Nến Cổ 🕯️'; if (!(yield* walk(n, c))) return false; n.status = 'lấy nến'; yield* hold(n, 1.2, 'reach', { at: front(c) }); setGear(n, 'candle'); unbook(n, c); if (!(yield* walk(n, p, 2))) return false;
    yield* hold(n, 1.3, 'bow', { at: SHRINE }); n.status = 'đang cầu nguyện 🙏'; say(n, voice(n, 'pray'), 3); yield* hold(n, between(10, 16), 'pray', { at: SHRINE }); releaseLantern(n.x, n.z); n.status = 'nhìn đèn ước bay lên ✨'; yield* hold(n, 2.4, 'idle', { at: SHRINE }); setGear(n, 'none'); yield* hold(n, 1.2, 'bow', { at: SHRINE }); return true;
  } },
  mail: { txt: 'đi gửi thiệp Noel', ok: () => !MAILBOX.by, *run(n) { MAILBOX.by = n; n.booked.push(MAILBOX); setGear(n, 'letter'); n.status = 'đi gửi thiệp 💌'; if (!(yield* walk(n, MAILBOX))) return false; yield* hold(n, 1.3, 'reach', { at: front(MAILBOX) }); setGear(n, 'none'); village.mail++; say(n, voice(n, 'mail'), 2.2); n.status = 'vừa gửi thiệp xong'; yield* hold(n, 0.8); return true; } },
  photo: { txt: 'ra cây thông chụp hình', *run(n) { const s = book(n, PHOTO_SPOTS); if (!s) return true; n.status = 'ra cây thông lớn 🎄'; if (!(yield* walk(n, s))) return false; setGear(n, 'phone'); n.status = 'đang chụp hình 📸'; for (let i = 0; i < 2; i++) yield* hold(n, 2.4, 'photo', { at: TREE }); setGear(n, 'none'); say(n, voice(n, 'photo'), 2); return true; } },
  snowman: { txt: 'đi đắp người tuyết', *run(n) { const s = book(n, SNOW_SPOTS); if (!s) return true; n.status = 'ra đắp người tuyết ⛄'; if (!(yield* walk(n, s))) return false; n.status = 'đang đắp người tuyết ⛄'; yield* hold(n, between(14, 22), 'pat', { at: SNOWMAN }); say(n, voice(n, 'snowman'), 2); n.cold += 0.2; return true; } },
  dance: { txt: 'ra sân khấu quẩy', *run(n) { const s = book(n, DANCE_SPOTS); if (!s) return true; n.status = 'ra sân khấu 🎵'; if (!(yield* walk(n, s))) return false; n.status = 'đang quẩy trước sân khấu 🎵'; if (rnd() < 0.5) say(n, voice(n, 'dance'), 2.4); yield* hold(n, between(20, 34), 'dance', { at: STAGE }); n.cold *= 0.5; n.tired += 0.2; return true; } },

  ski: { txt: 'lên Đồi Tuyết trượt vài đường', *run(n) {
    const s = book(n, SKI_SPOTS); if (!s) return true; n.status = 'đi lấy ván 🎿'; if (!(yield* walk(n, s))) return false; yield* hold(n, 1.2, 'reach', { at: front(s) }); setGear(n, 'skisCarry'); unbook(n, s); if (!(yield* skiRun(n))) return false;
    const r = book(n, SKI_SPOTS); n.status = 'trả ván'; if (r && (yield* walk(n, r))) yield* hold(n, 1.1, 'reach', { at: front(r) }); return true;
  } },
  skate: { txt: 'ra hồ trượt băng', ok: () => RINK.lanes.some(l => !l.by), *run(n) {
    const lane = book(n, RINK.lanes), sh = book(n, SKATE_SHELF), seat = book(n, SKATE_SEATS); if (!lane || !sh || !seat) return true; n.status = 'đi lấy giày trượt ⛸️'; if (!(yield* walk(n, sh))) return false; yield* hold(n, 1.2, 'reach', { at: front(sh) }); setGear(n, 'skatesCarry'); unbook(n, sh);
    if (!(yield* sitOn(n, seat, 'laces'))) return false; n.status = 'đang xỏ giày trượt'; yield* hold(n, 2.6, 'laces'); setGear(n, 'skates'); yield* hold(n, 1.2, 'laces'); yield* standUp(n); unbook(n, seat); if (!(yield* walk(n, { x: ICE_GATE.x + between(-0.4, 0.4), z: ICE_GATE.z + between(-0.6, 0.6) }, 1.7))) return false;
    n.status = 'đang trượt băng ⛸️'; n.anchored = true; const sx = n.x, sz = n.z, T = between(34, 52); let t = 0, a = Math.PI * 0.92, v = 0.6, spin = between(7, 12), sp = 0; // counter-clockwise, one lane each
    for (;;) {
      t += n.dt; if (sp > 0) { sp -= n.dt; v = damp(v, 0.5, 3, n.dt); n.pose = 'spin'; n.yaw += 9.5 * n.dt; } else { v = damp(v, 4.7, 1.1, n.dt); n.pose = 'skate'; spin -= n.dt; if (spin <= 0 && t > 5) { spin = between(9, 15); sp = 1.7; } }
      const rx = lane.rx, rz = lane.rz, ds = Math.hypot(rx * Math.sin(a), rz * Math.cos(a)); a += v * n.dt / ds; const k = smooth(Math.min(1, t / 2.6)), x = lerp(sx, RINK.x + Math.cos(a) * rx, k), z = lerp(sz, RINK.z + Math.sin(a) * rz, k), dx = x - n.x, dz = z - n.z; if (sp <= 0 && Math.hypot(dx, dz) > 1e-4) n.yaw += wrapAngle(Math.atan2(dx, dz) - n.yaw) * Math.min(1, n.dt * 6); n.x = x; n.z = z; if (t > T && sp <= 0 && Math.abs(wrapAngle(a - Math.PI * 0.95)) < 0.12) break; yield;
    }
    yield* slide(n, ICE_GATE.x, ICE_GATE.z, -Math.PI / 2, 2, 'skate'); n.anchored = false; unbook(n, lane); n.cold += 0.35; n.tired += 0.25; n.status = 'cởi giày trượt'; const s2 = book(n, SKATE_SEATS); if (s2 && (yield* sitOn(n, s2, 'laces'))) { yield* hold(n, 2, 'laces'); setGear(n, 'skatesCarry'); yield* standUp(n); unbook(n, s2); } else setGear(n, 'skatesCarry');
    const b = book(n, SKATE_SHELF); n.status = 'trả giày trượt'; if (b && (yield* walk(n, b))) yield* hold(n, 1, 'reach', { at: front(b) }); return true;
  } },
  fish: { txt: 'ra cầu gỗ câu cá', *run(n) {
    const free = FISHING.filter(f => !f.seat.by); if (!free.length) return true; const f = pick(free); f.seat.by = n; n.booked.push(f.seat); n.status = 'đi lấy cần câu 🎣'; if (!(yield* walk(n, RODS))) return false; yield* hold(n, 1.2, 'reach', { at: front(RODS) }); setGear(n, 'rod'); n.status = 'ra chỗ câu'; if (!(yield* sitOn(n, f.seat, 'fish'))) return false;
    const rounds = n.role === 'fisher' ? 5 : 3; for (let i = 0; i < rounds; i++) { n.status = 'đang câu cá 🎣'; yield* hold(n, between(11, 20), 'fish'); n.bite = true; say(n, voice(n, 'bite'), 1.6); yield* hold(n, 1.5, 'fish'); if (rnd() < (n.role === 'fisher' ? 0.85 : 0.5)) { n.catch = true; f.caught = Math.min(3, f.caught + 1); say(n, voice(n, 'fish'), 2.2); yield* hold(n, 2, 'fish'); n.catch = false; f.fish.forEach((m, k) => { m.visible = k < f.caught; }); } else say(n, voice(n, 'fishLost'), 1.8); n.bite = false; }
    if (f.caught >= 3) { f.caught = 0; f.fish.forEach(m => { m.visible = false; }); say(n, voice(n, 'fishFull'), 2.2); } n.status = 'trả cần câu'; yield* standUp(n); unbook(n, f.seat); if (yield* walk(n, RODS)) yield* hold(n, 1, 'reach', { at: front(RODS) }); n.cold += 0.4; return true;
  } },
  nap: { txt: 'về Nhà Trọ ngủ một giấc', ok: () => BEDS.some(b => b.tag === 'inn' && !b.by), *run(n) { const b = book(n, BEDS.filter(q => q.tag === 'inn')); if (!b) return true; n.status = 'về Nhà Trọ ngủ 🌙'; if (!(yield* walk(n, b.spot))) return false; say(n, voice(n, 'sleepy'), 2.4); const late = isNight(); yield* sleepIn(n, b, late ? between(300, 600) : between(50, 90), late ? awake : null); if (!isNight()) say(n, voice(n, 'wake'), 1.8); return true; } },
  innfire: { txt: 'vô Nhà Trọ ngồi đọc báo', *run(n) { const c = book(n, INN_CHAIRS); if (!c) return true; n.status = 'vô Nhà Trọ ngồi nghỉ'; if (!(yield* sitOn(n, c, 'sit'))) return false; if (isNight() && rnd() < 0.8) { yield* hold(n, 5, 'sit'); yield* dozeOff(n, between(180, 380)); return true; } setGear(n, 'news'); n.status = 'đang đọc báo 📰'; yield* linger(n, between(42, 75), 'paper', 'innfire', () => INN_CHAIRS.map(q => q.by).filter(Boolean)); setGear(n, 'none'); n.tired *= 0.4; n.cold = 0; return true; } },
  eat: { txt: 'qua Nhà Ăn Làng ăn cơm', ok: () => HALL_SEATS.some(q => !q.by), *run(n) {
    const tr = TRAYS[0]; n.status = 'qua Nhà Ăn Làng 🍲'; const seat = book(n, HALL_SEATS); if (!seat) return true; if (!(yield* walk(n, { x: tr.x + between(-0.5, 0.3), z: tr.z + between(0, 0.5), fx: tr.fx, fz: tr.fz }))) return false; yield* hold(n, 1.1, 'reach', { at: front(tr) }); setGear(n, 'tray');
    let b = book(n, BUFFET); for (let i = 0; !b && i < 20; i++) { n.status = 'chờ tới lượt lấy đồ ăn'; yield* hold(n, 0.8); b = book(n, BUFFET); } if (b) { n.status = 'đang chọn món'; if (yield* walk(n, b, n.pace * 0.8)) { say(n, voice(n, 'buffet'), 2.4); yield* hold(n, 3.2, 'idle', { at: front(b) }); } unbook(n, b); }
    n.status = 'bưng khay ra bàn'; if (!(yield* sitOn(n, seat, 'sit'))) return false; n.meal = seat.meal; seat.meal.visible = true; setGear(n, 'fork'); n.status = 'đang ăn 🍗'; yield* linger(n, between(45, 75), 'eat', 'eat', () => seat.table.seats.map(q => q.by).filter(Boolean));
    seat.meal.visible = false; n.meal = null; n.hungry = 0; n.cold = 0; n.tired *= 0.7; setGear(n, 'cup'); n.status = 'uống trà, tám chuyện'; yield* linger(n, between(8, 16), 'sip', 'eatTea', () => seat.table.seats.map(q => q.by).filter(Boolean)); setGear(n, 'tray'); n.status = 'trả khay'; if (yield* walk(n, tr)) yield* hold(n, 1, 'reach', { at: front(tr) }); return true;
  } },
  snack: { txt: 'ra Chợ Giáng Sinh ăn vặt', ok: () => STALLS.some(q => !q.shut && q.line.some(l => !l.by)), *run(n) {
    const st = STALLS.filter(q => !q.shut && q.line.some(l => !l.by)); if (!st.length) return true; const S = pick(st), p = book(n, S.line); if (!p) return true; n.status = 'ra Chợ Giáng Sinh 🎪'; if (!(yield* walk(n, p))) return false; n.status = 'đang coi món'; yield* hold(n, between(1.5, 3.5), 'idle', { at: front(p) }); if (!(yield* hold(n, 25, 'idle', { at: front(p), until: () => !S.order }))) return true; if (!(yield* orderSnack(n, S, p))) return false;
    setGear(n, S.kind ? 'bun' : rnd() < 0.5 ? 'nuts' : 'ginger'); const food = { bun: 'xúc xích 🌭', nuts: 'hạt dẻ nóng 🌰', ginger: 'bánh gừng 🍪' }[n.gear]; unbook(n, p); const seat = book(n, PICNIC); if (seat) { n.status = 'tìm chỗ ngồi'; if (!(yield* sitOn(n, seat, 'nibble'))) return false; } else { n.status = 'đứng ăn cho nóng'; yield* walk(n, { x: n.x + between(-3, 3), z: n.z + between(2.5, 4.5) }); }
    n.status = 'đang ăn ' + food; crumbs.push({ x: n.x, z: n.z + 1.6, t: 45 }); yield* linger(n, between(34, 55), 'nibble', 'snack', () => PICNIC.map(q => q.by).filter(Boolean)); setGear(n, 'none'); n.hungry = Math.max(0, n.hungry - 0.7); n.tired *= 0.7; return true;
  } },
  bench: { txt: 'kiếm ghế ngồi nghỉ chân', ok: n => PARK.some(q => !q.by && dist2D(q, n) < 45), *run(n) {
    const near = PARK.filter(q => !q.by).sort((a, b) => dist2D(a, n) - dist2D(b, n)).slice(0, 2), s = book(n, near); if (!s) return true; n.status = 'ra ghế ngồi nghỉ'; if (!(yield* sitOn(n, s, 'sit'))) return false; const feed = rnd() < 0.4 && mode.lamp < 0.9; if (feed) { setGear(n, 'crumbs'); crumbs.push({ x: s.x + Math.sin(s.yaw) * 2.2, z: s.z + Math.cos(s.yaw) * 2.2, t: 50 }); }
    n.status = feed ? 'ngồi cho chim ăn 🐦' : mode.aur > 0.3 ? 'ngồi ngắm cực quang 🌌' : 'ngồi nghỉ, ngắm tuyết ❄️'; yield* linger(n, between(32, 60), feed ? 'scatter' : 'sit', feed ? 'feed' : 'bench', () => PARK.map(q => q.by).filter(o => o && dist2D(o, n) < 3)); setGear(n, 'none'); n.tired *= 0.35; return true;
  } },
  lookout: { txt: 'leo lên đỉnh núi ngắm cảnh', *run(n) {
    n.status = 'leo núi ngắm cảnh ⛰️'; let any = false; const stops = ['rail', rnd() < 0.5 ? 'scope' : 'bench', 'camp']; for (const k of stops) {
      if (k === 'rail') { const p = book(n, LOOKOUT); if (!p || !(yield* walk(n, p))) continue; any = true; n.status = 'đang ngắm cả làng từ trên cao 🏔️'; say(n, voice(n, 'rail'), 3); yield* hold(n, between(20, 34), 'gaze', { at: front(p) }); unbook(n, p); }
      else if (k === 'scope') { if (TELESCOPE.by) continue; TELESCOPE.by = n; n.booked.push(TELESCOPE); if (!(yield* walk(n, TELESCOPE))) continue; any = true; n.status = 'đang nhìn ống nhòm 🔭'; yield* hold(n, between(14, 24), 'scope', { at: front(TELESCOPE) }); say(n, voice(n, 'scope'), 2.6); unbook(n, TELESCOPE); }
      else { const s = book(n, k === 'camp' ? CAMP_SEATS : PEAK_SEATS); if (!s || !(yield* sitOn(n, s, k === 'camp' ? 'warm' : 'sit'))) continue; any = true; n.status = k === 'camp' ? 'ngồi bếp lửa trên núi 🔥' : 'ngồi ghế đá ngắm cảnh'; yield* linger(n, between(34, 60), k === 'camp' ? 'warm' : 'sit', 'peak', () => CAMP_SEATS.concat(PEAK_SEATS).map(q => q.by).filter(Boolean)); yield* standUp(n); unbook(n, s); if (k === 'camp') n.cold = 0; n.tired *= 0.4; }
    } return any;
  } },
  deer: { txt: 'ra bìa rừng cho nai ăn', *run(n) { const p = book(n, FEED_SPOTS); if (!p) return true; setGear(n, 'hay'); n.status = 'mang cỏ khô ra cho nai 🦌'; if (!(yield* walk(n, p, n.pace * 0.8))) return false; n.status = 'đang cho nai ăn 🦌'; crumbs.deer = simTime + 40; yield* hold(n, between(24, 38), 'feed', { at: front(p) }); setGear(n, 'none'); say(n, voice(n, 'deer'), 2.6); yield* hold(n, 3); return true; } },
  seek: { txt: 'lên núi chơi trốn tìm với Tín', ok: () => !seek.by && !seek.asleep, *run(n) {
    seek.by = n; seek.found = false; seek.on = false; n.status = 'leo núi rủ Tín chơi trốn tìm'; if (!(yield* walk(n, SEEK_BASE))) return false; say(n, 'Tín ơi! Chơi trốn tìm không?', 2.6); yield* hold(n, 2.2, 'talk'); seek.on = true; n.status = 'đang úp mặt đếm'; const nums = ['5… 10…', '15… 20…', '25… 30!', 'Mở mắt nha!']; let i = 0; yield* hold(n, 26, 'cover', { at: front(SEEK_BASE), each: e => { if (e > i * 2 && i < 4) say(n, nums[i++], 1.6); }, until: () => i >= 4 && seek.spot });
    const order = HIDES.slice().sort(() => rnd() - 0.5); n.status = 'đang đi tìm Tín 👀'; for (const h of order) { if (!(yield* walk(n, h.look, n.pace * 1.15))) continue; yield* hold(n, 1.4, 'look', { at: h }); if (seek.spot === h) { seek.found = true; say(n, 'Thấy Tín rồi nha!', 2.2); n.status = 'bắt được Tín rồi!'; yield* hold(n, 2.8, 'cheer', { at: h }); break; } }
    if (!seek.found) { say(n, 'Trốn kỹ quá, chịu thua!', 2.4); yield* hold(n, 1.5); } seek.by = null; seek.on = false; const s = book(n, CAMP_SEATS); if (s && (yield* sitOn(n, s, 'warm'))) { n.status = 'ngồi thở bên bếp lửa'; yield* linger(n, between(28, 46), 'warm', 'seek', () => CAMP_SEATS.map(q => q.by).filter(Boolean)); n.cold = 0; n.tired *= 0.5; } return true;
  } },

  // jobs that belong to one role
  inspect: { txt: 'đi kiểm tra quanh làng', *run(n) { setGear(n, 'clip'); for (const [name, p] of INSPECT.slice().sort(() => rnd() - 0.5).slice(0, 2)) { n.status = 'đi kiểm tra ' + name + ' 📋'; if (!(yield* walk(n, p))) continue; n.status = 'đang ghi chép tại ' + name; yield* hold(n, between(8, 13), 'note', { at: front(p) }); say(n, pick([`Khu ${name} ổn cả.`, 'Mọi thứ ngăn nắp, tốt lắm.', 'Ghi lại để cải thiện thêm.']), 2.4); yield* hold(n, 1); } return true; } },
  news: { txt: 'ra dán bản tin mới', *run(n) { const s = book(n, BOARD_SPOTS); if (!s) return true; setGear(n, 'letter'); n.status = 'mang bản tin mới ra bảng 📰'; if (!(yield* walk(n, s))) return false; setGear(n, 'hammer'); n.status = 'đang đóng bản tin lên bảng'; yield* hold(n, 3, 'hammer', { at: front(s) }); setGear(n, 'none'); yield* hold(n, 2, 'read', { at: front(s) }); say(n, 'Bản tin mới lên rồi bà con ơi!', 2.6); yield* hold(n, 1.2); return true; } },
  keep: { txt: 'dọn dẹp Đền Nến Cổ', *run(n) {
    setGear(n, 'broom'); n.status = 'đi quét sân đền 🧹'; for (const p of SHRINE_SWEEP.slice().sort(() => rnd() - 0.5).slice(0, 3)) { if (!(yield* walk(n, p))) continue; n.status = 'đang quét sân đền 🧹'; yield* hold(n, between(9, 14), 'sweep', { at: front(p) }); } setGear(n, 'none');
    const c = book(n, CANDLE_SPOTS), p = book(n, PRAY_SPOTS); if (c && p) { n.status = 'lấy nến mới'; if (yield* walk(n, c)) yield* hold(n, 1.1, 'reach', { at: front(c) }); setGear(n, 'candle'); if (yield* walk(n, p, 2)) { n.status = 'châm lại nến bệ thờ 🕯️'; yield* hold(n, 2.2, 'reach', { at: SHRINE }); setGear(n, 'none'); yield* hold(n, 1.4, 'bow', { at: SHRINE }); n.status = 'đang tĩnh tâm'; yield* hold(n, between(12, 18), 'pray', { at: SHRINE }); } } return true;
  } },
  deliver: { txt: 'đi phát thư', ok: () => village.mail > 0 && !MAILBOX.by, *run(n) {
    MAILBOX.by = n; n.booked.push(MAILBOX); n.status = 'ra gom thư ở hòm thư 📮'; if (!(yield* walk(n, MAILBOX))) return false; yield* hold(n, 1.8, 'reach', { at: front(MAILBOX) }); const k = Math.min(3, village.mail); village.mail -= k; unbook(n, MAILBOX); setGear(n, 'letter');
    for (const [name, p] of MAIL_STOPS.slice().sort(() => rnd() - 0.5).slice(0, k)) { n.status = 'mang thư tới ' + name + ' 💌'; if (!(yield* walk(n, p, n.pace * 1.1))) continue; say(n, 'Có thư cho ' + name + ' đây!', 2.4); yield* hold(n, 1.6, 'give', { at: front(p) }); } return true;
  } },
  haul: { txt: 'chở quà ra cây thông', ok: () => SLED.count >= 2 && !SLED.pick.by, *run(n) {
    SLED.pick.by = n; n.booked.push(SLED.pick); n.status = 'tới Xưởng Rùa lấy quà 🎁'; if (!(yield* walk(n, SLED.pick))) return false; if (SLED.count < 1) return true; yield* hold(n, 1.2, 'reach', { at: front(SLED.pick) }); SLED.count--; SLED.boxes.forEach((b, i) => { b.visible = i < SLED.count; }); setGear(n, 'gift'); unbook(n, SLED.pick);
    n.status = 'bưng quà ra cây thông 🎁'; if (!(yield* walk(n, TREE_DROP, n.pace * 0.9))) return false; yield* hold(n, 1.2, 'give', { at: front(TREE_DROP) }); setGear(n, 'none'); village.gifts = village.gifts >= treeGifts.length ? 4 : village.gifts + 1; treeGifts.forEach((g, i) => { g.visible = i < village.gifts; }); say(n, 'Thêm một hộp dưới gốc thông!', 2.4); yield* hold(n, 1); return true;
  } }
};
POSES.note = (a, t) => { stand(1.045); P.hx = 0.32; armL(-0.35, -1.3, 0.02); armR(-0.55 + Math.sin(t * 8) * 0.04, -1.15 + Math.sin(t * 6) * 0.05, -0.28 + Math.sin(t * 2) * 0.05); };

// ---- who does what, and how often
const ROLES = {
  butler: { inspect: 5, news: 3, innfire: 3, eat: 2, cocoa: 2, bonfire: 1, bench: 1.5, mail: 0.6, nap: 0.6 },
  gamer: { arcade: 7, vinyl: 4, dance: 2.5, cocoa: 2, eat: 2, snack: 2, seek: 0.5, bonfire: 1, bench: 0.5, nap: 1 },
  fisher: { fish: 8, bonfire: 2, cocoa: 1.5, eat: 2, snack: 1.5, bench: 1.5, innfire: 1, nap: 0.8 },
  student: { study: 8, cocoa: 3, eat: 2, board: 1, vinyl: 1, seek: 0.5, bonfire: 1, bench: 1, snack: 1, mail: 0.6, nap: 1, lookout: 0.4 },
  keeper: { keep: 8, bonfire: 1, cocoa: 1, eat: 2, bench: 2, deer: 2.5, nap: 0.8 },
  athlete: { ski: 6, skate: 6, bonfire: 1.5, cocoa: 1.5, eat: 2.5, snack: 1.5, bench: 1, lookout: 1, nap: 0.8 },
  postman: { deliver: 6, haul: 6, cocoa: 2, eat: 2.5, bonfire: 1.5, bench: 2.5, snack: 1.5, nap: 0.6 },
  guest: { photo: 3, shrine: 2, skate: 2, ski: 1.6, snowman: 2.5, dance: 2, cocoa: 2, arcade: 1.5, vinyl: 1.5, mail: 1.2, seek: 0.7, fish: 1, study: 0.8, board: 1, eat: 2.5, snack: 3, bench: 2, lookout: 1.6, deer: 1.6, nap: 0.6 }
};
// where each thing happens (people prefer what is near) and what need it answers
const PLACE = { cocoa: [-36, 9], bonfire: [-2, 8], study: [-54, -12], vinyl: [-24, -20], arcade: [-15, -19], checkin: [-8, 32], rules: [4, 24], board: [-8, -34], shrine: [-54, -47], mail: [-28, 3], photo: [-6, 4], snowman: [10, 18], dance: [6, 3], ski: [42, -16], skate: [39, 34], fish: [48, 44], nap: [-48, 48], innfire: [-45, 48], eat: [15, -17], snack: [31, -10], seek: [2, -100], lookout: [2, -92], deer: [-29, -32], inspect: [-10, -5], news: [-8, -34], keep: [-54, -46], deliver: [-26, 3], haul: [-4, -36] };
const NEED = { cocoa: 'warm', bonfire: 'warm', innfire: 'rest', bench: 'rest', nap: 'sleep', eat: 'food', snack: 'food', ski: 'out', skate: 'out', fish: 'out', snowman: 'out', deer: 'out', lookout: 'far', seek: 'far' };
const MERRY = { dance: 5, photo: 3, bonfire: 3, cocoa: 3, snack: 3, eat: 2, snowman: 2, shrine: 2, bench: 1.5, sofa: 2, storybook: 2 }; // the hours after midnight on Christmas
function chooseAct(n, w = ROLES[n.role]) {
  const opts = [], h = hourOf(villageNow()), night = isNight(), meal = (h >= 6 && h < 8.5) || (h >= 11 && h < 13.5) || (h >= 17.5 && h < 20.5); let sum = 0;
  for (const id in w) {
    if (id === n.last || (ACTS[id].ok && !ACTS[id].ok(n))) continue; let k = w[id]; const q = NEED[id], p = PLACE[id]; if (p) k *= 1.5 / (0.6 + Math.hypot(p[0] - n.x, p[1] - n.z) / 42);
    if (q === 'food') k *= (n.hungry < 0.35 ? 0.12 : 0.6 + n.hungry * 4.5) * (meal ? 1.5 : night ? 0.3 : 1); else if (q === 'warm') k *= n.cold > 0.65 ? 4.5 : 1; else if (q === 'rest') k *= 0.35 + n.tired * 2.6; else if (q === 'sleep') k *= night ? 60 : (n.tired > 0.85 ? 5 : 0.35) * (h > 7 && h < 12 ? 0.3 : 1);
    if (q === 'out' || q === 'far') k *= (n.cold > 0.65 || n.tired > 0.9 ? 0.2 : 1) * (night ? 0.12 : 1); if (night && id === 'innfire') k *= 9; if (n.hungry > 0.95 && q !== 'food') k *= 0.35; if (n.party > simTime) k *= MERRY[id] || 0.5; sum += k; opts.push([id, sum]);
  }
  const x = rnd() * sum; return (opts.find(o => x <= o[1]) || opts[0] || ['bonfire'])[0];
}
function* perform(n, id) {
  n.act = id; n.last = id; if (fest.gather && !n.fest) { yield; return true; } n.txt = ACTS[id].txt; const ok = yield* ACTS[id].run(n); if (n.seat) yield* standUp(n);
  const st = ok ? simStats.done : simStats.failed, key = n.name + ':' + id; st[key] = (st[key] || 0) + 1; freeAll(n); if (n.gear !== 'card') setGear(n, 'none'); n.anchored = false; n.pitch = n.lean = n.lift = 0; n.floor = null; n.bite = n.catch = false; return ok;
}
function* villager(n) {
  yield* hold(n, between(0.2, 2.5));
  for (;;) {
    if (n.role === 'guest') { // arrive, get an ID, read the rules, tour the village, go home, come back another day
      if (!n.toured) { n.hasId = false; setGear(n, 'none'); } if (!n.toured && !(yield* perform(n, 'checkin'))) { yield* hold(n, 2); continue; } if (!n.toured) yield* perform(n, 'rules'); n.toured = false; setGear(n, 'none'); const tour = Math.round(between(8, 12));
      for (let i = 0; i < tour; i++) { yield* perform(n, chooseAct(n)); n.status = 'nhìn quanh làng'; yield* hold(n, between(2, 5), 'idle'); }
      n.txt = 'ra cổng về nhà'; n.status = 'ra cổng về nhà 👋'; if (yield* walk(n, GUEST_EXIT)) { n.wave = 1.8; say(n, 'Làng vui quá, mai mình quay lại!', 3); yield* hold(n, 7, 'idle', { at: front(GUEST_EXIT) }); } n.status = 'vừa tới làng'; continue;
    }
    yield* perform(n, chooseAct(n)); n.status = 'đứng thở chút'; yield* hold(n, between(2, 5), 'idle');
  }
}

// ---- staff
function* barista(n) {
  for (;;) {
    cafe.orders = cafe.orders.filter(o => o.state !== 'void' && o.state !== 'done'); const o = cafe.orders.find(q => q.state === 'new'), c = cafe.line[0];
    if (o) {
      o.state = 'making'; n.status = 'đang pha cacao cho ' + o.who.name.replace('★ ', '') + ' ☕'; const m = pick(BARISTA.brew); yield* walk(n, m); yield* hold(n, between(2.6, 3.8), 'brew', { at: front(m) }); setGear(n, 'cup'); yield* walk(n, { x: BARISTA.till.x, z: o.slot.z, fx: o.slot.x, fz: o.slot.z });
      if (o.state === 'making') { o.state = 'ready'; n.status = 'đang đưa ly cho khách'; say(n, fill(pick(['Cacao nóng của {you} đây!', 'Xong rồi, coi chừng nóng nha {you}!', 'Thêm marshmallow cho {you} luôn đó.']), n, o.who), 2.4); yield* hold(n, 14, 'give', { at: o.slot, until: () => o.state !== 'ready' }); } setGear(n, 'none');
    } else if (c && dist2D(c, CAFE_LINE[0]) < 0.8) { n.status = 'đang ghi món'; if (dist2D(n, BARISTA.till) > 0.4) yield* walk(n, BARISTA.till); yield* hold(n, 0.6, 'type', { at: c }); }
    else if (n.tired > 0.4 && rnd() < 0.5) { n.status = 'tranh thủ uống ly cacao ☕'; setGear(n, 'cup'); if (dist2D(n, BARISTA.till) > 0.4) yield* walk(n, BARISTA.till); yield* hold(n, 18, 'drink', { at: front(BARISTA.till), until: () => cafe.line.length > 0 || cafe.orders.length > 0 }); setGear(n, 'none'); n.tired *= 0.6; }
    else if (rnd() < 0.4) { setGear(n, 'cloth'); n.status = 'đang lau quầy'; yield* walk(n, BARISTA.wipe); yield* hold(n, 4, 'wipe', { at: front(BARISTA.wipe), until: () => cafe.line.length > 0 || cafe.orders.length > 0 }); setGear(n, 'none'); }
    else { n.status = 'đang chờ khách'; if (dist2D(n, BARISTA.till) > 0.4) yield* walk(n, BARISTA.till); yield* hold(n, 4, 'idle', { at: front(BARISTA.till), until: () => cafe.line.length > 0 || cafe.orders.length > 0 }); }
  }
}
function* cleaner(n) {
  for (let job = 0; ; job++) {
    if (isNight() && BEDS.some(b => b.tag === 'inn' && !b.by)) { yield* perform(n, 'nap'); continue; }
    const t = TABLES.find(q => q.dirty), lit = LITTER.find(q => !q.by);
    if (!t && lit) { lit.by = n; n.status = 'đi nhặt rác ai làm rơi 🧹'; if (yield* walk(n, lit)) { yield* hold(n, 1.1, 'pat', { at: lit }); if (LITTER.includes(lit)) { setGear(n, lit.gear); pickLitter(lit); say(n, voice(n, 'litter'), 2.6); } n.status = 'mang rác đi bỏ thùng ♻️'; if (n.gear !== 'none') yield* dropCup(n); setGear(n, 'none'); } else lit.by = null; yield* hold(n, 0.5); continue; }
    if (t) { n.status = 'gom ly khách để quên'; if (yield* walk(n, t.clean)) { yield* hold(n, 1, 'reach', { at: t }); t.dirty = false; t.cup.visible = false; setGear(n, 'empty'); n.status = 'mang ly đi bỏ thùng ♻️'; yield* dropCup(n); setGear(n, 'cloth'); n.status = 'quay lại lau bàn'; if (yield* walk(n, t.clean)) yield* hold(n, 3, 'wipe', { at: t }); setGear(n, 'none'); } yield; continue; }
    if (job % 5 === 4) { if (n.hungry > 0.6) { yield* perform(n, 'eat'); continue; } const seat = book(n, CAFE_SEATS); if (seat) { n.status = 'ngồi nghỉ giải lao 🍪'; setGear(n, 'ginger'); if (yield* sitOn(n, seat, 'nibble')) yield* linger(n, between(26, 40), 'nibble', ['Nghỉ tay chút.', 'Sàn sạch rồi, khỏe ghê.'], () => seat.table.seats.map(q => q.by).filter(Boolean), () => TABLES.some(q => q.dirty)); yield* standUp(n); unbook(n, seat); setGear(n, 'none'); n.tired *= 0.4; n.hungry *= 0.7; } }
    else if (job % 3 === 0) { setGear(n, 'broom'); n.status = 'đang quét sàn quán 🧹'; for (const p of SWEEP_CAFE.slice().sort(() => rnd() - 0.5).slice(0, 3)) { if (yield* walk(n, p)) yield* hold(n, between(6, 10), 'sweep', { at: front(p) }); if (TABLES.some(q => q.dirty)) break; } }
    else if (job % 3 === 1) { const free = TABLES.filter(q => !q.seats.some(s => s.by)); if (free.length) { const q = pick(free); setGear(n, 'cloth'); n.status = 'đi lau bàn trống 🧽'; if (yield* walk(n, q.clean)) yield* hold(n, 6, 'wipe', { at: q }); } else yield* hold(n, 1); }
    else { const g = pick(GLASS_SPOTS); setGear(n, 'cloth'); n.status = 'đi lau kính ✨'; if (yield* walk(n, g)) yield* hold(n, 8, 'glass', { at: front(g) }); if (rnd() < 0.4) say(n, 'Trong veo, nhìn rõ cả bên trong!', 2.4); }
    setGear(n, 'none'); yield* hold(n, 1.6);
  }
}
const ROUNDS = [[[-0.9, 17], [-14, 9.8], [-23.2, 27]], [[-2.2, -21], [13, -8.3], [23.2, 22]], [[-23.2, -11.3], [-38, -26.2], [6.6, 8.4]]].map(r => r.map(([x, z]) => spot('patrol', x, z, 0, 0)));
function* guard(n) {
  for (let r = 0; ; r = (r + 1) % ROUNDS.length) {
    n.status = 'về bàn trực'; if (yield* walk(n, GUARD_DESK)) { n.status = 'đang ghi Sổ Trực Đêm 📖'; yield* hold(n, between(12, 20), 'write', { at: front(GUARD_DESK) }); say(n, 'Ghi sổ: cổng an toàn.', 2.2); }
    n.status = 'đang gác cổng 🛡️'; if (yield* walk(n, GUARD_GATE)) yield* hold(n, between(24, 38), 'idle', { at: front(GUARD_GATE) }); yield* perform(n, n.hungry > 0.5 ? 'eat' : rnd() < 0.5 ? 'bonfire' : 'cocoa'); setGear(n, mode.lamp > 0.4 ? 'lantern' : 'none');
    for (const p of ROUNDS[r]) { n.status = 'đang tuần tra 🔦'; if (yield* walk(n, { x: p.x, z: p.z })) { yield* hold(n, between(5, 9), 'look'); if (rnd() < 0.3) say(n, pick(['Khu này yên ổn.', 'Không có gì bất thường.']), 2); } } setGear(n, 'none');
  }
}
function* receptionist(n) {
  n.anchored = true; const pc = { x: -7.85, z: 29.2 };
  for (;;) {
    const j = desk.job, c = desk.line[0]; if (j && j.state === 'new') { n.status = 'đang làm thẻ cho ' + j.who.name + ' 🪪'; yield* hold(n, 3.4, 'type', { at: pc }); setGear(n, 'card'); say(n, 'Thẻ ID của bạn đây, chào mừng tới làng!', 2.8); j.state = 'ready'; yield* hold(n, 10, 'give', { at: RECEPTION_LINE[0], until: () => j.state !== 'ready' }); setGear(n, 'none'); desk.job = null; }
    else if (c && dist2D(c, RECEPTION_LINE[0]) < 1) { n.status = 'đang tiếp khách'; yield* hold(n, 0.6, 'listen', { at: c }); }
    else if (rnd() < 0.3) { n.status = 'uống trà gừng 🍵'; setGear(n, 'cup'); yield* hold(n, 16, 'drink', { at: { x: -6.8, z: 34 }, until: () => desk.line.length > 0 && dist2D(desk.line[0], RECEPTION_LINE[0]) < 1 }); setGear(n, 'none'); }
    else if (rnd() < 0.5) { n.status = 'đang nhập sổ khách'; yield* hold(n, 4, 'type', { at: pc, until: () => desk.line.length > 0 && dist2D(desk.line[0], RECEPTION_LINE[0]) < 1 }); } else { n.status = 'đang trực quầy 🪪'; yield* hold(n, 4, 'idle', { at: { x: -6.8, z: 34 }, until: () => desk.line.length > 0 && dist2D(desk.line[0], RECEPTION_LINE[0]) < 1 }); }
  }
}
function* carpenter(n) {
  for (let job = 1; ; job++) {
    if (job % 3 === 0) yield* perform(n, n.hungry > 0.45 ? 'eat' : rnd() < 0.5 ? 'bonfire' : 'bench');
    n.status = 'ra bãi lấy gỗ 🪵'; if (yield* walk(n, LOGS)) { yield* hold(n, 1.5, 'reach', { at: front(LOGS) }); setGear(n, 'plank'); } n.status = 'vác gỗ vào xưởng'; yield* walk(n, SAW, n.pace * 0.85); setGear(n, 'none');
    n.status = 'đang cưa gỗ ⚙️'; yield* hold(n, between(11, 16), 'saw', { at: front(SAW) }); n.status = 'đang đóng hộp quà 🔨'; yield* walk(n, PACK); setGear(n, 'hammer'); yield* hold(n, between(9, 14), 'hammer', { at: front(PACK) }); setGear(n, 'gift'); n.status = 'mang quà ra xe trượt 🎁';
    if (yield* walk(n, SLED.spot)) { if (SLED.count >= 6) { n.status = 'xe đầy quà, chờ người chở đi'; say(n, 'Đầy xe rồi, đợi bạn đưa thư tới chở thôi.', 2.6); yield* perform(n, n.hungry > 0.45 ? 'eat' : 'bonfire'); } yield* hold(n, 1, 'give', { at: front(SLED.spot) }); if (SLED.count < 6) SLED.count++; SLED.boxes.forEach((b, i) => { b.visible = i < SLED.count; }); if (rnd() < 0.5) say(n, 'Xong thêm một hộp quà!', 2); } setGear(n, 'none');
  }
}
// The two on stage take turns to climb down for a meal or a drink by the fire; the music keeps playing meanwhile
const onBreak = { by: null };
function* toStage(n, p) {
  if (Math.hypot(n.x - p.x, n.z - p.z) > 0.3 || !n.anchored) { const g = snapGoal(p.x, p.z); for (let i = 0; g && i < 5 && !(yield* walk(n, g)); i++) yield* hold(n, 1.5, 'idle'); n.floor = STAGE.y; yield* slide(n, p.x, p.z, p.yaw, 1.3, 'walk'); }
  n.anchored = true; n.floor = STAGE.y; n.yaw = p.yaw;
}
function* stageBreak(n, p) {
  if (onBreak.by || fest.gather || fest.show) return; onBreak.by = n; const g = snapGoal(p.x, p.z); setGear(n, 'none'); n.status = 'xuống sân khấu nghỉ giải lao'; n.floor = null; yield* slide(n, g.x, g.z, Math.atan2(g.x - p.x, g.z - p.z), 1.3, 'walk'); n.anchored = false;
  yield* perform(n, n.hungry > 0.45 ? 'eat' : isNight() ? 'nap' : pick(['cocoa', 'bonfire', 'snack'])); n.status = 'quay lại sân khấu 🎵'; yield* toStage(n, p); onBreak.by = null;
}
function* mixi(n) {
  if (onBreak.by === n) onBreak.by = null; yield* toStage(n, DJ_SPOT);
  for (let k = 1; ; k++) { n.status = 'đang mix nhạc 🎛️'; yield* hold(n, between(24, 40), 'dj'); if (rnd() < 0.35) { n.status = 'nghỉ tay uống nước 🥤'; setGear(n, 'cup'); yield* hold(n, 14, 'drink'); setGear(n, 'none'); } if (rnd() < 0.6) say(n, pick(['Mọi người quẩy lên nào!', 'Bài tiếp theo còn cháy hơn!', 'Gác Radio Mixi xin chào làng!']), 2.8); if (k % 5 === 0 || n.hungry > 0.9) yield* stageBreak(n, DJ_SPOT); }
}
function* lofi(n) {
  if (onBreak.by === n) onBreak.by = null; yield* toStage(n, LOFI_SEAT); setGear(n, 'openbook');
  for (let k = 1; ; k++) { n.status = 'đang học bài, bật lo-fi 🎧'; yield* hold(n, between(14, 22), 'study'); if (rnd() < 0.5) say(n, pick(['Thêm một trang nữa thôi…', 'Nhạc này học vô lắm.']), 2.6); yield* hold(n, 2.6, 'sit'); if (rnd() < 0.4) { n.status = 'nhấp ngụm cacao ☕'; setGear(n, 'cup'); yield* hold(n, 16, 'sip'); setGear(n, 'openbook'); } if (k % 9 === 0 || n.hungry > 0.9) { yield* stageBreak(n, LOFI_SEAT); setGear(n, 'openbook'); } }
}
const seeking = () => seek.on;
function* hider(n) { // lives on the summit: plays when someone comes, otherwise has a life of his own
  let prev = null; seek.asleep = false; for (let k = 0; ; k++) {
    yield; if (seek.on || (k % 4 === 0 && !isNight())) {
      const h = pick(HIDES.filter(q => q !== prev)); prev = h; seek.spot = null; n.status = seek.on ? 'chạy đi trốn 🏃' : 'tập chỗ trốn mới 🏃'; if (!(yield* walk(n, h, seek.on ? 4.6 : 3))) { yield* hold(n, 1); continue; } seek.spot = h; n.status = 'đang trốn, suỵt 🤫'; if (rnd() < 0.6) say(n, 'Đố ai tìm ra mình!', 2.2); const real = seek.on;
      let t = 0; const max = between(14, 22); while (!seek.found && t < 120 && (real ? seek.on : t < max && !seek.on)) { t += n.dt; face(n, h.fx, h.fz, n.dt); n.pose = 'crouch'; yield; } n.pose = 'idle'; seek.spot = null;
      if (seek.found) { seek.found = false; n.status = 'bị tìm thấy rồi 😆'; if (seek.by) { n.lookAt = seek.by; n.lookT = 3; } say(n, 'Ơ hay, sao thấy hay vậy!', 2.4); yield* hold(n, 2.6, 'cheer'); const s = book(n, CAMP_SEATS); if (s) { if (yield* sitOn(n, s, 'warm')) yield* linger(n, between(24, 40), 'warm', ['Ngồi nghỉ, lát chơi tiếp.', 'Chỗ đó mà cũng tìm ra!'], () => CAMP_SEATS.map(q => q.by).filter(Boolean), seeking); yield* standUp(n); unbook(n, s); } } continue;
    }
    if (n.hungry > 0.5) { const s = book(n, CAMP_SEATS); n.status = 'nướng bánh gừng ăn 🍪'; if (!s) { setGear(n, 'ginger'); yield* hold(n, 16, 'nibble', { until: seeking }); setGear(n, 'none'); n.hungry = 0.2; } if (s && (yield* sitOn(n, s, 'sit'))) { setGear(n, 'ginger'); yield* linger(n, between(34, 52), 'nibble', ['Đồ nướng trên núi ngon hơn hẳn.', 'Có ai lên chơi thì chia cho một miếng.'], () => CAMP_SEATS.map(q => q.by).filter(Boolean), seeking); setGear(n, 'none'); n.hungry = 0.1; } if (n.seat) yield* standUp(n); freeAllBut(n); }
    else if ((n.tired > 0.85 || isNight()) && !TIN_BED.by) { TIN_BED.by = n; n.booked.push(TIN_BED); seek.asleep = true; n.status = 'vô chòi ngủ 🌙'; if (yield* walk(n, TIN_BED.spot)) yield* sleepIn(n, TIN_BED, isNight() ? between(300, 600) : between(45, 80), isNight() ? () => seek.on || awake() : seeking); seek.asleep = false; freeAllBut(n); }
    else if (rnd() < 0.5) { const p = book(n, LOOKOUT); n.status = 'ngắm làng từ trên cao 🏔️'; if (p && (yield* walk(n, p))) yield* hold(n, between(20, 34), 'gaze', { at: front(p), until: seeking }); freeAllBut(n); }
    else if (!TELESCOPE.by && rnd() < 0.5) { TELESCOPE.by = n; n.booked.push(TELESCOPE); n.status = 'canh coi ai sắp leo lên 🔭'; if (yield* walk(n, TELESCOPE)) yield* hold(n, between(16, 26), 'scope', { at: front(TELESCOPE), until: seeking }); freeAllBut(n); }
    else { const s = book(n, PEAK_SEATS); n.status = 'ngồi ghế hóng gió'; if (s && (yield* sitOn(n, s, 'sit'))) yield* linger(n, between(28, 48), 'sit', ['Chờ ai lên chơi với mình.', 'Nhìn ai cũng như con kiến.'], () => [], seeking); if (n.seat) yield* standUp(n); n.tired *= 0.5; freeAllBut(n); }
  }
}
function freeAllBut(n) { n.booked.slice().forEach(q => unbook(n, q)); }

const CAST = [
  { name: 'Barista', brain: barista, x: -42.4, z: 9.4, yaw: Math.PI / 2, coat: 0x8a4a22, scarf: 0xf6ead0, hat: 'cap', hatColor: 0x5a2f16, apron: true, desc: 'Nhận món, pha ở máy phía sau rồi đưa tận tay khách. Vắng khách thì lau quầy.' },
  { name: 'Nhân Viên Dọn', brain: cleaner, x: -29.2, z: 9, coat: 0x1f9d6b, scarf: 0xf3f7fd, hat: 'cap', hatColor: 0x146b49, apron: true, desc: 'Ưu tiên gom ly khách để quên, sau đó quét sàn, lau bàn trống và lau kính.' },
  { name: 'Bảo Vệ AutoMod', brain: guard, x: 6.8, z: 31.5, yaw: Math.PI, coat: 0x24407e, scarf: 0x3fa9f5, hat: 'cap', hatColor: 0x16264d, badge: true, vest: true, desc: 'Ghi Sổ Trực Đêm, gác cổng, ăn uống sưởi ấm rồi xách đèn đi tuần một vòng.' },
  { name: 'Lễ Tân ID', brain: receptionist, x: RECEPTION_POS.x, z: RECEPTION_POS.z, coat: 0x2b7bc4, scarf: 0xffe08a, hat: 'none', hatColor: 0x7cc4f2, longHair: true, hair: 0x5b3420, desc: 'Nhập thông tin và cấp thẻ ID cho khách mới tại Quầy Nhận Phòng.' },
  { name: 'Rùa-Bot', brain: carpenter, x: -4.3, z: -42.4, coat: 0x2f9a56, scarf: 0xffe08a, hat: 'cap', hatColor: 0xe2a52b, shell: true, skin: 0x9fd08a, gloves: 0x9fd08a, hair: 0x2f7a45, desc: 'Thợ mộc của xưởng: lấy gỗ, cưa, đóng hộp quà rồi chất lên xe trượt.' },
  { name: 'Lofi Girl', brain: lofi, x: LOFI_SEAT.x, z: LOFI_SEAT.z, yaw: LOFI_SEAT.yaw, coat: 0x2f8a6b, scarf: 0xe5484d, hat: 'headphones', longHair: true, hair: 0x6b3a22, desc: 'Ngồi học bài trên sân khấu, đeo tai nghe nghe lo-fi suốt đêm.' },
  { name: 'Mixi DJ', brain: mixi, x: DJ_SPOT.x, z: DJ_SPOT.z, yaw: DJ_SPOT.yaw, coat: 0x6d3fc4, scarf: 0x3fd0ff, hat: 'headphones', desc: 'Đứng bàn mix của Gác Radio Mixi, giữ không khí cho cả quảng trường.' },
  { name: 'Tín', brain: hider, x: PEAK.x + 1.5, z: PEAK.z + 0.5, size: 0.84, coat: 0xc22f55, scarf: 0xffe08a, hat: 'beanie', hatColor: 0xf59e2a, desc: 'Trùm trốn tìm, sống trong căn chòi trên đỉnh núi. Có người lên chơi thì chạy đi trốn, vắng khách thì ngắm làng, nướng bánh, ngủ.' },
  { name: 'Quản Gia', role: 'butler', x: -12, z: -12, coat: 0x1c2438, scarf: 0xf3f7fd, hat: 'none', hatColor: 0x1c2438, glasses: true, hair: 0x8b8f99, desc: 'Cầm sổ đi kiểm tra từng khu và dán bản tin mới lên bảng trước xưởng.' },
  { name: 'Gamer', role: 'gamer', x: -18, z: -12, coat: 0xd9488f, scarf: 0x3fd0ff, hat: 'headphones', desc: 'Gần như sống ở máy arcade, rảnh thì qua nghe đĩa than hoặc ra sân khấu.' },
  { name: 'Cần Thủ', role: 'fisher', x: 24, z: 36, coat: 0x3d6b4a, scarf: 0xf08a3c, hat: 'beanie', hatColor: 0x2c4d36, beard: true, hair: 0xd8d8d4, desc: 'Ngồi câu cả buổi trên cầu gỗ, lạnh quá mới về lò sưởi.' },
  { name: 'Sinh Viên Đức', role: 'student', x: -42, z: -12, coat: 0x1f7a70, scarf: 0xf2c230, hat: 'beanie', hatColor: 0x18a08c, glasses: true, pack: 0xb5532e, desc: 'Mượn sách, học tiếng Đức, trả sách rồi đi cacao nạp năng lượng.' },
  { name: 'Gác Đền', role: 'keeper', x: -54, z: -38, coat: 0x8f2323, scarf: 0xf2b83c, hat: 'none', hatColor: 0x8f2323, robe: true, beard: true, hair: 0xe5e5e0, desc: 'Quét sân đền, thay nến trên bệ thờ và ngồi tĩnh tâm.' },
  { name: 'Vận Động Viên', role: 'athlete', x: 36, z: -9, coat: 0xe8622a, scarf: 0xf3f7fd, hat: 'beanie', hatColor: 0xffffff, pants: 0x20283d, pace: 3.3, desc: 'Hết trượt tuyết lại sang trượt băng, bước đi cũng nhanh hơn người khác.' },
  { name: 'Người Gửi Thư', role: 'postman', x: -24, z: 3, coat: 0xc8323a, scarf: 0xffe08a, hat: 'santa', bag: true, pace: 3.0, desc: 'Gom thư ở Hòm Thư Noel đi phát, và chở quà từ xưởng ra cây thông.' },
  { name: 'Khách Mới', role: 'guest', x: 0, z: 38, yaw: Math.PI, coat: 0x4c4fd8, scarf: 0x7fd8ff, hat: 'beanie', hatColor: 0x7376f0, pack: 0x2f3a8a, desc: 'Vừa tới làng: làm thẻ ID, đọc nội quy rồi đi khám phá từng khu.' },
  { name: 'Bếp Trưởng', brain: chef, x: COOK.stove.x, z: COOK.stove.z, coat: 0xf3f5fa, scarf: 0xd92d2d, hat: 'chef', apron: true, pants: 0x3a4256, desc: 'Nấu súp, nướng gà, châm thêm đồ ăn ra quầy ở Nhà Ăn Làng. Hết giờ cao điểm thì tự thưởng một phần.' },
  { name: 'Cô Hạt Dẻ', brain: vendor(0), x: STALLS[0].vend.x, z: STALLS[0].vend.z, coat: 0x9b2f3f, scarf: 0xffe08a, hat: 'none', hatColor: 0xb8434f, longHair: true, hair: 0x4a2c1c, skirt: 0x5a2230, apron: true, desc: 'Rang hạt dẻ và bán bánh gừng ở Chợ Giáng Sinh.' },
  { name: 'Chú Xúc Xích', brain: vendor(1), x: STALLS[1].vend.x, z: STALLS[1].vend.z, coat: 0x2d6a45, scarf: 0xf3f7fd, hat: 'cap', hatColor: 0x1d4a30, apron: true, beard: true, hair: 0x6b4a2f, desc: 'Nướng xúc xích, nấu súp nóng. Khách tới là đưa tận tay.' }
];
function* chef(n) {
  for (;;) {
    if (isNight() && BEDS.some(b => b.tag === 'inn' && !b.by)) { n.status = 'tắt bếp, đi ngủ'; yield* perform(n, 'nap'); continue; }
    n.status = 'đang khuấy nồi súp 🍲'; setGear(n, 'ladle'); if (yield* walk(n, COOK.stove)) yield* hold(n, between(14, 24), 'stir', { at: front(COOK.stove) }); setGear(n, 'knife'); n.status = 'đang thái rau củ 🥕'; if (yield* walk(n, COOK.prep)) yield* hold(n, between(12, 20), 'chop', { at: front(COOK.prep) }); setGear(n, 'tray'); n.status = 'bưng món mới ra quầy'; const c = pick(COOK.serve); if (yield* walk(n, c)) { yield* hold(n, 1.4, 'give', { at: front(c) }); setGear(n, 'none'); if (rnd() < 0.6) say(n, pick(['Gà mới ra lò nè bà con!', 'Súp nóng đây!', 'Ai muốn thêm bánh không?']), 2.6); n.status = 'đứng quầy mời khách'; yield* hold(n, between(12, 20), 'idle', { at: front(c) }); } setGear(n, 'none');
    if (n.hungry > 0.7) { const s = book(n, HALL_SEATS); if (s) { n.status = 'tới lượt mình ăn 🍗'; if (yield* sitOn(n, s, 'sit')) { n.meal = s.meal; s.meal.visible = true; setGear(n, 'fork'); yield* linger(n, between(36, 52), 'eat', ['Tự khen: hơi bị ngon.', 'Món này thêm chút tiêu là vừa.'], () => s.table.seats.map(q => q.by).filter(Boolean)); s.meal.visible = false; n.meal = null; n.hungry = 0; } if (n.seat) yield* standUp(n); setGear(n, 'none'); unbook(n, s); } }
  }
}
function vendor(i) {
  return function* (n) {
    n.anchored = true; const S = STALLS[i], home = { x: S.x, z: S.z + 4 }, post = { x: S.vend.x, z: S.vend.z, yaw: 0 }, out = snapGoal(S.x, S.z - 2.6);
    const leave = function* () { S.shut = true; yield* slide(n, out.x, out.z, Math.PI, 1.5, 'walk'); n.anchored = false; }, open = function* () { S.shut = true; n.anchored = false; n.status = 'quay lại quầy'; for (let q = 0; q < 5 && !(yield* walk(n, out)); q++) yield* hold(n, 1.5); yield* slide(n, post.x, post.z, post.yaw, 1.5, 'walk'); n.pose = 'idle'; S.shut = false; }; // in and out through the curtain at the back
    if (dist2D(n, post) > 0.4) yield* open(); for (;;) {
      if (isNight() && !S.line.some(l => l.by) && !S.order && BEDS.some(b => b.tag === 'inn' && !b.by)) { n.status = 'đóng quầy, về ngủ 🌙'; yield* leave(); yield* perform(n, 'nap'); yield* open(); continue; }
      const o = S.order; if (o && o.state === 'new') { o.state = 'making'; n.status = 'đang làm cho ' + o.who.name.replace('★ ', ''); setGear(n, 'ladle'); yield* hold(n, between(3, 5), 'stir', { at: { x: S.x + (S.kind ? -1.2 : 1.2), z: S.z + 0.9 } }); setGear(n, S.kind ? 'bun' : 'ginger'); say(n, fill(pick(['Của {you} đây, coi chừng nóng!', 'Ăn ngon nha {you}!', 'Tặng thêm {you} một viên kẹo nè.']), n, o.who), 2.4); o.state = 'ready'; yield* hold(n, 8, 'give', { at: o.spot, until: () => o.state !== 'ready' }); setGear(n, 'none'); }
      else { const u = rnd(), stop = () => S.order && S.order.state === 'new'; if (u < 0.5) { n.status = S.kind ? 'đang trở xúc xích 🌭' : 'đang rang hạt dẻ 🌰'; setGear(n, 'ladle'); yield* hold(n, between(10, 18), 'stir', { at: { x: S.x + (S.kind ? 0.9 : 1.2), z: S.z + 0.9 }, until: stop }); setGear(n, 'none'); } else if (u < 0.75) { n.status = 'mời khách'; if (rnd() < 0.5) say(n, S.kind ? 'Xúc xích nóng đây!' : 'Hạt dẻ nóng, bánh gừng đây!', 2.4); yield* hold(n, between(8, 14), 'idle', { at: home, until: stop }); } else { n.status = 'nhâm nhi ly trà nóng'; setGear(n, 'cup'); yield* hold(n, between(12, 18), 'drink', { at: home, until: stop }); setGear(n, 'none'); } }
    }
  };
}
