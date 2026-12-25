'use strict';
// =========================================================
// 9c. TRAVELLERS: getting on and off the train, waiting for it, looking at the sea; the station master and the captain.
//     Somebody on board has a `ride`: which carriage, and where in it (lx, lz in its own axes, k: the seat once they sit).
//     The body is put there anew every frame, on every computer from its own train, so nothing slides about.
// =========================================================
const STOPS = ['Ga Làng', 'Ga Biển'], DOOR = { x: -2.45, z: 0 }, CAR_Y = LINE.y + FLOOR; // DOOR: on the platform in front of a carriage door
const doorFree = s => TRAIN.stop >= 0 && TRAIN.door > 0.97 && TRAIN.left > 1.7 + s; // wide open, and it stays so for another s seconds
for (const s of TRAIN.seats) { // a seat on the train answers like any other seat, wherever it is just now
  const at = k => ({ get: () => carPoint(s.car, s.lx, s.lz)[k] }); Object.defineProperties(s, { x: at('x'), z: at('z'), yaw: at('yaw'), ap: { get: () => doorAt(TRAIN.stop >= 0 ? TRAIN.stop : TRAIN.to, s.car) } });
}
const BOARD = STOPS.map((_, i) => [2, 3, 4].map(car => { const d = doorAt(i, car), s = Math.sin(d.yaw), c = Math.cos(d.yaw); return [[0, 1.15], [1.05, 1.0], [-1.05, 1.0]].map(([a, b]) => spot('board', d.x - s * b + c * a, d.z - c * b - s * a, d.x + s * 3, d.z + c * 3)); }));
const onTrain = car => TRAIN.seats.filter(q => q.car === car && q.by).map(q => q.by), trainNear = (stop, left) => TRAIN.stop === stop && TRAIN.left > left, untilStop = stop => TRAIN.stop === stop ? 0 : (() => { for (let t = 0.5; t < TRAIN.round; t += 0.5) if (trainPlan(TRAIN.T + t).stop === stop) return t; return 0; })();

function carryRiders(dt) { // after everybody has moved: whoever rides is where their carriage is
  for (const a of actors) {
    const R = a.ride; if (!R) { if (a.rode) { a.rode = null; if (a.isPlayer || a.isFriend) a.floor = null; } continue; }
    const p = carPoint(R.car, R.lx, R.lz), was = a.rode; if (was && a === cam.follow) { cam.at.x += p.x - was.x; cam.at.z += p.z - was.z; if (a.isPlayer && upClose()) cam.yaw += wrapAngle(p.yaw - was.yaw); }
    a.rode = { x: p.x, z: p.z, yaw: p.yaw }; a.x = p.x; a.z = p.z; a.yaw = p.yaw + (R.turn || 0); a.floor = R.car > 4 ? R.lx > CARS[R.car].edge ? CARS[R.car].yAt ? CARS[R.car].yAt(R) : CARS[R.car].y : null : R.lx > -CAR.w - 0.15 ? CAR_Y : null; a.anchored = true; a.px = a.x; a.pz = a.z; a.walked = R.step || 0; a.sp = R.step && dt > 0 ? R.step / dt : 0; R.step = 0;
  }
}
function* carMove(n, R, way, v = 2.2) { // on foot inside the carriage, or across the gap
  n.pose = 'walk'; for (const [x, z] of way) { let d; while ((d = Math.hypot(x - R.lx, z - R.lz)) > 0.02) { const k = Math.min(1, v * n.dt / d), to = Math.atan2(x - R.lx, z - R.lz); R.step = d * k; R.turn = (R.turn || 0) + wrapAngle(to - (R.turn || 0)) * Math.min(1, n.dt * 10); R.lx += (x - R.lx) * k; R.lz += (z - R.lz) * k; yield; } }
}
function* getOn(n, seat) {
  const stop = TRAIN.stop; if (stop < 0 || TRAIN.left < 6) return false; const d = doorAt(stop, seat.car); if (!(yield* walk(n, d, Math.max(n.pace, 2.8))) || TRAIN.stop !== stop) return false; for (n.pose = 'idle'; TRAIN.stop === stop && !doorFree(1) && TRAIN.left > 3;) { face(n, n.x + Math.sin(d.yaw), n.z + Math.cos(d.yaw), n.dt); yield; } if (TRAIN.stop !== stop || !doorFree(1) || seat.by && seat.by !== n || dist2D(n, d) > 1.6) return false; // the door slides open first
  const c = TRAIN.cars[seat.car].g, dx = n.x - c.position.x, dz = n.z - c.position.z, s = Math.sin(c.rotation.y), q = Math.cos(c.rotation.y), R = n.ride = { car: seat.car, lx: dx * q - dz * s, lz: dx * s + dz * q, turn: wrapAngle(n.yaw - c.rotation.y), step: 0 }; n.rode = null; n.anchored = true; n.seat = seat;
  yield* carMove(n, R, [[-1.0, DOOR.z], [0, DOOR.z], [0, seat.lz], [seat.lx, seat.lz]]); n.pose = 'sit'; R.k = seat.k; let t = 0; while (t < 0.5) { t += n.dt; R.turn -= R.turn * Math.min(1, n.dt * 9); yield; } R.turn = 0; return true;
}
function* stepOver(n, R, C, on) { // between the snow and a floor that turns: walking along with it, ever faster on the way in, ever slower on the way out
  const c = C.g, p = carPoint(R.car, R.lx, R.lz), r0 = Math.hypot(R.lx, R.lz), r1 = on ? C.deck : C.snow; let b = Math.atan2(p.x - c.position.x, p.z - c.position.z), r = r0, t = 0; n.pose = 'walk';
  while (t < STEP_OVER) {
    t = Math.min(STEP_OVER, t + n.dt); const k = t / STEP_OVER, w = C.spin * (on ? k : 1 - k), was = r; b += w * n.dt; r = lerp(r0, r1, k); const out = r - was, along = r * (r < 4.6 ? w - C.spin : w) * n.dt; // along: over the floor or the snow, whichever is underfoot
    const to = b + Math.atan2(r * w * n.dt, out) - c.rotation.y; R.lx = Math.sin(b - c.rotation.y) * r; R.lz = Math.cos(b - c.rotation.y) * r; R.step = Math.hypot(out, along); R.turn = (R.turn || 0) + wrapAngle(to - (R.turn || 0)) * Math.min(1, n.dt * 10); yield;
  }
}
// the ferry, the wheel and the carousel: C.ready(): one may step over now, C.way: the steps from the door to the aisle, C.spin: how fast the floor turns, if it does
function* getIn(n, seat) {
  const C = CARS[seat.car], d = C.at(n); if (!(yield* walk(n, d, Math.max(n.pace, 2.8)))) return false; if (C.meets) while (!C.meets(n, seat)) { if (fest.gather && !n.isPlayer) return false; face(n, C.g.position.x, C.g.position.z, n.dt); yield; } if (!C.ready() || seat.by && seat.by !== n || dist2D(n, d) > 1.8) return false; const c = C.g, dx = n.x - c.position.x, dz = n.z - c.position.z, s = Math.sin(c.rotation.y), q = Math.cos(c.rotation.y), R = n.ride = { car: seat.car, lx: dx * q - dz * s, lz: dx * s + dz * q, turn: wrapAngle(n.yaw - c.rotation.y), step: 0 };
  n.rode = null; n.anchored = true; n.seat = seat; if (C.spin) yield* stepOver(n, R, C, true); yield* carMove(n, R, [...(C.spin ? C.path(R, seat) : C.way), ...(C.spin || C.aisle === false ? [] : [[0, seat.lz]]), [seat.lx, seat.lz]]); n.pose = 'sit'; R.k = seat.k; const to = seat.turn || 0; let t = 0; while (t < 0.5) { t += n.dt; R.turn += wrapAngle(to - R.turn) * Math.min(1, n.dt * 9); R.up = smooth(Math.min(1, t / 0.5)); yield; } R.turn = to; return true;
}
function* getOut(n) {
  const C = CARS[n.ride.car], s = n.seat; while (!C.ready(s)) { if (n.pose === 'idle' || n.pose === 'walk') n.pose = 'sit'; yield; } if (n.ride === s) n.ride = { car: s.car, lx: s.lx, lz: s.lz, turn: s.turn || 0 };
  const r = n.ride; r.out = true; if (C.astride) for (let t = 0; t < 0.35;) { t += n.dt; r.up = 1 - smooth(Math.min(1, t / 0.35)); yield; } r.k = undefined; let d; // up: 0 standing beside the animal, 1 in the saddle
  if (C.spin) { const k = C.deck / Math.hypot(r.lx, r.lz); yield* carMove(n, r, [[r.lx * k, r.lz * k]]); yield* stepOver(n, r, C, false); d = carPoint(r.car, r.lx, r.lz); } else { yield* carMove(n, r, [...(C.aisle === false ? [] : [[0, r.lz]]), ...C.way.slice().reverse(), [C.door.x, C.door.z]]); d = C.at(); }
  Object.assign(n, { x: d.x, z: d.z, ride: null, floor: null, seat: null, anchored: false, pose: 'idle' }); if (s) unbook(n, s);
}
function* getOff(n) { // stays seated until the train stands long enough
  if (n.ride && n.ride.car > 4) return yield* getOut(n);
  const R = n.ride, s = n.seat; if (!R) { n.seat = null; n.anchored = false; return; } const need = (Math.abs(R.lx) + Math.abs(R.lz) + 2.5) / 2.2 + 1.9; while (TRAIN.stop < 0 || TRAIN.left < need) { if (n.pose === 'idle' || n.pose === 'walk') n.pose = 'sit'; yield; }
  if (n.ride === s) n.ride = { car: s.car, lx: s.lx, lz: s.lz }; const r = n.ride; r.k = undefined; r.out = true; yield* carMove(n, r, [[0, r.lz], [0, DOOR.z], [-0.9, DOOR.z]]); while (!doorFree(1)) { n.pose = 'idle'; r.turn = (r.turn || 0) + wrapAngle(-Math.PI / 2 - (r.turn || 0)) * Math.min(1, n.dt * 8); yield; } const stop = TRAIN.stop; yield* carMove(n, r, [[DOOR.x, DOOR.z]]); // to the door, wait until it is wide open, then out
  const d = doorAt(stop, r.car); n.x = d.x; n.z = d.z; n.ride = null; n.floor = null; n.seat = null; n.anchored = false; n.pose = 'idle'; if (s) unbook(n, s);
}
const leaveTrain = n => { if (!n.ride) return; if (n.seat && n.seat.by === n) n.seat.by = null; const d = doorAt(TRAIN.stop >= 0 ? TRAIN.stop : TRAIN.to, n.ride.car); Object.assign(n, { x: d.x, z: d.z, y: undefined, ride: null, rode: null, floor: null, seat: null, anchored: false }); }; // at once, without the walk

// wait on the right platform and get into a carriage with room. true: sitting on the train
function* catchTrain(n, stop, speed = n.pace) {
  const cars = [2, 3, 4].filter(c => TRAIN.seats.some(s => s.car === c && !s.by)).sort(() => rnd() - 0.5); let p = null, car = 0; for (const c of cars) { p = book(n, BOARD[stop][c - 2]); if (p) { car = c; break; } } if (!p) return false;
  n.status = 'ra ' + STOPS[stop] + ' đón tàu 🚂'; const rest = n.isPlayer ? null : book(n, stop ? SEA_SPOTS.bench : STATION_SEATS.slice(0, 6));
  if (rest && untilStop(stop) > 45 && (yield* sitOn(n, rest, 'sit'))) { n.status = 'ngồi chờ tàu 🚉'; yield* linger(n, 200, 'sit', 'waitTrain', () => STATION_SEATS.concat(SEA_SPOTS.bench).map(q => q.by).filter(Boolean), () => untilStop(stop) < 16 || fest.gather); yield* standUp(n); n.tired *= 0.6; } if (rest) unbook(n, rest); if (fest.gather && !n.isPlayer) return false;
  if (!(yield* walk(n, p, speed))) return false;
  for (let turn = 0; turn < 2; turn++) {
    n.status = 'chờ tàu vào ga 🚉'; if (!(yield* hold(n, 130, 'idle', { at: front(p), until: () => trainNear(stop, 8) || fest.gather && !n.isPlayer }))) return false; if (fest.gather && !n.isPlayer) return false;
    if (!n.isPlayer) yield* hold(n, between(0.2, 3), 'idle', { at: front(p) }); const s = book(n, TRAIN.seats.filter(q => q.car === car)) || book(n, TRAIN.seats.filter(q => q.car < 5)); if (s) { n.status = 'lên tàu 🚂'; unbook(n, p); if (yield* getOn(n, s)) return true; unbook(n, s); } yield* hold(n, 2, 'idle');
  } return false;
}
function* rideTo(n, stop) { // sit, look out, chat, until the train stands there (a whole round if it stands there now)
  let gone = TRAIN.stop !== stop; n.status = 'đi tàu ngắm cảnh 🚂'; yield* linger(n, 260, 'sit', 'ride', () => onTrain(n.ride ? n.ride.car : 2), () => { if (TRAIN.stop < 0) gone = true; return gone && trainNear(stop, 9); }); yield* hold(n, between(0, 2), 'sit'); n.status = 'xuống ' + STOPS[stop]; yield* standUp(n); n.tired *= 0.5;
}
// wait where one steps in, take a seat, enjoy one round (or stay for as many as you like)
function* takeRide(n, cars, wait, what) {
  const p = book(n, wait.slice()); if (!p) return false; n.status = 'ra ' + what; if (!(yield* walk(n, p, n.isPlayer ? 5 : n.pace))) return false; n.status = 'chờ ' + what; let car = 0; const pickCar = () => cars.find(c => CARS[c].ready() && TRAIN.seats.some(s => s.car === c && (!s.by || s.by === n))) || 0;
  for (let i = 0; i < 4 && !car; i++) { yield* hold(n, 130, 'idle', { at: front(p), until: () => pickCar() || fest.gather && !n.isPlayer }); if (fest.gather && !n.isPlayer) return false; const c = pickCar(), free = TRAIN.seats.filter(q => q.car === c && !q.by), next = c && CARS[c].next, s = c && book(n, next && free.length ? [next(n, free)] : free); if (s) { if (!next) unbook(n, p); n.status = 'lên ' + what; if (yield* getIn(n, s)) { car = c; unbook(n, p); } else { unbook(n, s); if (n.ride) return false; } } else yield* hold(n, 1, 'idle'); } return car;
}
function* seaVisit(n) {
  if (rnd() < 0.45) { const s = book(n, SEA_SPOTS.seats); if (s && (yield* sitOn(n, s, 'sit'))) { n.status = 'ngồi ngắm biển 🌊'; yield* linger(n, between(30, 55), 'sit', 'sea', () => SEA_SPOTS.seats.map(q => q.by).filter(Boolean)); n.tired *= 0.4; yield* standUp(n); unbook(n, s); return true; } }
  const p = book(n, SEA_SPOTS.slice()); if (!p) return true; n.status = 'ra biển hóng gió 🌊'; if (!(yield* walk(n, p))) return false; n.status = 'đang ngắm biển 🌊'; if (rnd() < 0.7) say(n, voice(n, 'sea'), 3); yield* hold(n, between(18, 32), 'gaze', { at: front(p) }); if (rnd() < 0.3) { setGear(n, 'phone'); yield* hold(n, 2.6, 'photo', { at: front(p) }); setGear(n, 'none'); } unbook(n, p); return true;
}
Object.assign(ACTS, {
  train: { txt: 'ra ga đi tàu ngắm biển', ok: n => !n.baby && !fest.gather && TRAIN.seats.filter(s => !s.by).length > 6, *run(n) {
    if (!(yield* catchTrain(n, 0))) return false; const sea = rnd() < 0.55; yield* rideTo(n, sea ? 1 : 0); if (!sea) return true; if (!(yield* seaVisit(n))) return false; if (rnd() < 0.5 && (yield* catchTrain(n, 1))) yield* rideTo(n, 0); return true;
  } },
  sea: { txt: 'ra bến cảng ngắm biển', *run(n) { const ok = yield* seaVisit(n); if (ok && rnd() < 0.35 && !n.baby && (yield* catchTrain(n, 1))) yield* rideTo(n, 0); return ok; } },
  conduct: { txt: 'đón tàu vào ga', *run(n) { // the ticket window between trains, the platform when one comes in
    for (let i = 0; i < 2; i++) {
      if (untilStop(0) > 34) { n.status = 'trực quầy vé 🎟️'; if (yield* walk(n, STATION.desk)) yield* hold(n, 110, rnd() < 0.5 ? 'write' : 'idle', { at: front(STATION.desk), until: () => untilStop(0) < 26 || fest.gather, each: e => { if (!n.speech && rnd() < n.dt * 0.02) say(n, voice(n, 'ticket'), 2.8); } }); }
      if (fest.gather) return true; n.status = 'ra sân ga đón tàu 🚂'; if (!(yield* walk(n, STATION.flag, 3))) return false; yield* hold(n, 45, 'idle', { at: front(STATION.flag), until: () => TRAIN.stop === 0 || fest.gather }); if (TRAIN.stop !== 0) return true;
      n.status = 'mời khách lên tàu'; n.wave = 1.6; say(n, 'Tàu vô ga rồi! Mời bà con lên tàu, từ từ thôi nha!', 3.2); yield* hold(n, 30, 'idle', { at: front(STATION.flag), until: () => TRAIN.stop === 0 && TRAIN.left < 4.5 }); say(n, 'Tàu chạy nha! Đứng sau vạch vàng giùm tôi!', 3); n.wave = 1.8; yield* hold(n, 7, 'idle', { at: front(STATION.flag) });
    } n.tired += 0.1; return true;
  } },
  ferry: { txt: 'ra bến đi đò ngắm biển', ok: n => !n.baby && !fest.gather && FERRY.seats.filter(s => !s.by).length > 3, *run(n) {
    const c = yield* takeRide(n, [5], FERRY.wait, 'đò Cánh Cụt ⛴️'); if (!c) return false; n.status = 'đi đò ngắm biển ⛴️'; let gone = false; yield* linger(n, 150, 'sit', 'sea', () => onTrain(5), () => { if (!CARS[5].ready()) gone = true; return gone && CARS[5].ready(); }); yield* standUp(n); n.tired *= 0.5; return true;
  } },
  fair: { txt: 'đi hội chợ 🎡', ok: n => !n.baby && !fest.gather && !isNight(), *run(n) {
    const go = n.kid ? rnd() < 0.7 ? 'merry' : 'wheel' : rnd() < 0.5 ? 'wheel' : rnd() < 0.5 ? 'merry' : 'eat';
    if (go === 'eat') { const p = book(n, FAIR.food); if (!p) return true; n.status = 'ghé quầy kẹo bông 🍭'; if (!(yield* walk(n, p))) return false; yield* hold(n, 2.4, 'reach', { at: front(p) }); unbook(n, p); const g = rnd() < 0.5 ? 'floss' : 'popcorn'; setGear(n, g); const s = book(n, FAIR.seats); n.status = `ăn ${GOODS[g].n} ${GOODS[g].i} ở hội chợ`; if (s && (yield* sitOn(n, s, 'nibble'))) { yield* linger(n, between(22, 36), 'nibble', 'fair', () => FAIR.seats.map(q => q.by).filter(Boolean)); setGear(n, 'none'); yield* standUp(n); } else { yield* hold(n, 16, 'nibble', { at: WHEEL }); setGear(n, 'none'); } if (s) unbook(n, s); if (g === 'popcorn') { setGear(n, 'wrap'); yield* dropCup(n); } return true; }
    const big = go === 'wheel', cars = big ? [6, 7, 8, 9, 10, 11, 12, 13] : [14], c = yield* takeRide(n, cars, big ? WHEEL.wait : MERRYGO.wait, big ? 'đu quay 🎡' : 'vòng xoay tuần lộc 🎠'); if (!c) return false; n.status = big ? 'ngắm làng từ đu quay 🎡' : 'cưỡi tuần lộc gỗ 🎠'; let gone = false; yield* linger(n, big ? 170 : between(38, 62), 'sit', big ? 'wheel' : 'merry', () => onTrain(c), big && (() => { if (!CARS[c].ready()) gone = true; return gone && CARS[c].ready(); })); // one round of the wheel, two or three of the carousel
    yield* standUp(n); n.tired *= 0.7;
    const q = book(n, FAIR.look); if (q && rnd() < 0.6) { n.status = 'coi người ta đập búa thần 🔨'; if (yield* walk(n, q)) yield* hold(n, between(7, 14), rnd() < 0.4 ? 'clap' : 'look', { at: front(q) }); unbook(n, q); } return true;
  } },
  harbour: { txt: 'đi một vòng bến cảng', *run(n) {
    n.status = 'coi hải đồ 🗺️'; if (yield* walk(n, HARBOUR.desk)) yield* hold(n, between(14, 26), 'write', { at: front(HARBOUR.desk) });
    for (const p of SEA_SPOTS.slice().sort(() => rnd() - 0.5).slice(0, 2)) { if (p.by) continue; p.by = n; n.booked.push(p); n.status = 'coi tàu ngoài bến ⚓'; if (!(yield* walk(n, p))) { unbook(n, p); continue; } if (rnd() < 0.6) say(n, voice(n, 'sea'), 3); yield* hold(n, between(16, 28), 'gaze', { at: front(p) }); unbook(n, p); } return true;
  } }
});
Object.assign(PLACE, { train: [12, 109], sea: [-116, 58], conduct: [4, 106], harbour: [-96, 56], ferry: [-130, 50], fair: [46, 75] }); Object.assign(NEED, { train: 'out', sea: 'out', ferry: 'out', fair: 'out' });
for (const [r, train, sea] of [['butler', 1.4, 0.6], ['gamer', 2, 0.5], ['fisher', 1.6, 3], ['student', 2.8, 1.4], ['keeper', 1.1, 0.6], ['athlete', 1.9, 1], ['postman', 2.1, 0.8], ['guest', 4, 2.4]]) Object.assign(ROLES[r], { train, sea, ferry: sea * 0.8, fair: train * 1.25 });
Object.assign(ROLES, { station: { conduct: 14, eat: 2, cocoa: 1, bonfire: 0.8, bench: 1, nap: 0.8, sea: 0.6 }, captain: { harbour: 9, sea: 2, train: 1.4, eat: 2, bonfire: 1.2, cocoa: 1, fish: 1, innfire: 1, nap: 0.8 } });
CAST.push(
  { name: 'Trưởng Ga', role: 'station', x: 1.2, z: 104, yaw: Math.PI, coat: 0x7a1f28, scarf: 0xffe08a, hat: 'cap', hatColor: 0x5a1414, beard: true, hair: 0xb9b9b4, badge: true, pants: 0x20283d, pace: 2.7, desc: 'Bán vé không đồng, phất cờ cho tàu chạy đúng từng giây. Hỏi về cột 9¾ là cười trừ.' },
  { name: 'Thuyền Trưởng', role: 'captain', x: -108, z: 56, yaw: -Math.PI / 2, coat: 0x1d3a5f, scarf: 0xf3f7fd, hat: 'cap', hatColor: 0xf3f7fd, beard: true, hair: 0xe5e5e0, pants: 0x1c2438, desc: 'Trông coi bến cảng và ngọn hải đăng. Chuyện biển kể hoài không hết.' }
);
