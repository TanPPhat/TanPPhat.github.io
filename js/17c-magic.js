'use strict';
// =========================================================
// 17c. THE PILLAR BETWEEN NINE AND TEN. Nothing on screen explains it: a trolley from the station, a suitcase from
//     somebody's hallway, a run-up... and one reindeer more in front of Santa's sleigh the next time it flies.
//     hoof: 1 while somebody is a reindeer (sent to the friends in the room). In the air everybody's place is worked out
//     on every computer from the same clock and the same list of names, so nothing else has to be sent.
// =========================================================
function luggage(S) { // piled on a trolley
  S.box(0.62, 0.3, 0.86, 0x7a4a22, 0, 0.43, 0.12, 0.04).box(0.64, 0.31, 0.07, 0xd8a94a, 0, 0.43, -0.12, 0.01).box(0.64, 0.31, 0.07, 0xd8a94a, 0, 0.43, 0.36, 0.01).box(0.56, 0.24, 0.7, 0x2f5a48, 0.01, 0.71, 0.1, 0.04).box(0.12, 0.05, 0.03, 0xd8a94a, 0.01, 0.72, 0.46, 0.01).box(0.5, 0.2, 0.42, 0x8a2f3a, -0.02, 0.93, -0.02, 0.04);
  S.add(cyl(0.17, 0.17, 0.03, 14), 0xd8a94a, 0.04, 0.85, 0.32).ball(0.1, 0.14, 0.1, 0xffffff, 0.04, 1.0, 0.32).ball(0.08, 0.075, 0.08, 0xffffff, 0.04, 1.15, 0.33).ball(0.016, 0.02, 0.012, 0x2a2018, 0.01, 1.165, 0.4).ball(0.016, 0.02, 0.012, 0x2a2018, 0.07, 1.165, 0.4).ball(0.012, 0.02, 0.014, 0xe2a52b, 0.04, 1.135, 0.41); // a snowy owl on its perch
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; S.add(cyl(0.007, 0.007, 0.42, 4), 0xd8a94a, 0.04 + Math.cos(a) * 0.16, 1.07, 0.32 + Math.sin(a) * 0.16); } return S.add(new THREE.TorusGeometry(0.16, 0.01, 5, 16), 0xd8a94a, 0.04, 1.28, 0.32, { rx: Math.PI / 2 }).add(cone(0.16, 0.12, 12), 0xd8a94a, 0.04, 1.34, 0.32);
}
const pushed = full => k => { const g = new THREE.Group(), h = new THREE.Group(), S = trolleyShape(); g.add(h); h.position.z = 1.04; h.scale.setScalar(1.15); if (full) luggage(S); S.mesh(h); return [[k.root || k.torso, null, g]]; }, pushArms = () => { armL(-0.33, -0.8, 0); armR(-0.33, -0.8, 0); };
Object.assign(PROPS, { trolley: pushed(false), trolleyFull: pushed(true), suitcase: k => [[k.R.hand, caseShape(new Sculpt(), 0, -0.36, 0.02, 0x7a4a22), null, 'R']] });
Object.assign(CARRY, { trolley: pushArms, trolleyFull: pushArms, suitcase: () => armR(0.03, -0.08, 0.2) }); Object.assign(TWO_HANDS, { trolley: 1, trolleyFull: 1 });
Object.assign(HOMES, { trolley: [() => [TROLLEY.spot], 'xe đẩy hành lý', 'bãi xe ở ga'], trolleyFull: [() => [TROLLEY.spot], 'xe hành lý', 'bãi xe ở ga'], suitcase: [() => CASES, 'cái vali', 'chỗ để hành lý'] });
Object.assign(HOLDING, { trolley: '🛒 xe đẩy hành lý', trolleyFull: '🧳 xe chất đầy hành lý', suitcase: '🧳 cái vali' }); 

// ---- a handful of sparks and a jingle
function sparkle(a, n = 90) { const y = a.rig.root.position.y; for (let i = 0; i < n; i++) spark(a.x + between(-0.7, 0.7), y + between(0.2, 2), a.z + between(-0.7, 0.7), between(-2.4, 2.4), between(0.4, 4.2), between(-2.4, 2.4), pick([FW.gold, FW.white, FW.ice]), time + between(0, 0.25), between(0.7, 1.9), between(0.12, 0.3), 1.6, 2.2, 0, rnd(), 0.5); fwPts.visible = true; }
const jingle = () => [1318, 1568, 2093, 1568, 2637].forEach((f, i) => blip(f, 0.035, 0.35, i * 0.09));

// ---- being a reindeer
function turnDeer(on, show = true) {
  const n = player; if (!!n.hoof === on) return; if (on) emptyHands(); n.hoof = on ? 1 : 0; n.aloft = 0; n.anchored = false; n.pose = 'idle'; play.t = 0; if (!show) return; keepPlace(true); sparkle(n); jingle(); if (upClose()) flashShot();
}
const hooves = () => { if (!player.hoof) return false; showToast(player.aloft ? '🦌 Đang kéo xe giữa trời mà!' : '🦌 Tuần lộc đâu có tay. Bấm F để trở lại làm người đã'); return true; };
function deerOf(a) { return a.deer || (a.deer = { rig: quad({ leg: 0.78, bw: 0.44, bh: 0.5, bl: 1.14, neck: 0.55, head: 0.31, snout: 0.6, fur: 0x8a6f55, belly: 0xb9a58c, muzzle: 0xd8cbb8, mane: 0xe9e0d0, sock: 0x4d3c2e, antler: 1.15, collar: a.isPlayer ? 0xc0272d : 0x2f6fde, nose: 0xff2a1a, s: 1.12 }), v: 0, ph: rnd(), seed: rnd() * 9, state: 'look' }); }
function dressDeer(a, dt) { // called when the body is put in its place: the person is hidden, the animal stands there instead
  a.rig.body.visible = !a.hoof; if (!a.hoof) { if (a.deer) a.deer.rig.root.visible = false; if (!a.reins) a.aloft = 0; return; }
  const d = deerOf(a), p = a.rig.root.position; if (a.gear !== 'none') setGear(a, 'none'); d.rig.root.visible = a.rig.root.visible; d.x = p.x; d.y = p.y; d.z = p.z; d.yaw = a.yaw; d.v = damp(d.v, a.sp || 0, 12, dt); if (d.rig.root.visible && !a.aloft) { d.rig.root.scale.setScalar(1.12); poseQuad(d, dt, time); }
}
const herd = () => { const L = []; if (player.hoof) L.push([net.guest ? net.me : 'h', player]); for (const [id, f] of net.friends) if (f.hoof) L.push([id, f]); return L.sort((a, b) => a[0] < b[0] ? -1 : 1).map(q => q[1]); };
const PLACES_AHEAD = [4, 5, 2, 3, 0, 1], slotV = new THREE.Vector3(); // the first one leads, with the red nose
function pullSleigh(dt, t) { // after the sleigh has moved, before the camera looks
  const S = SLEIGH; holdReins(); if (S.t < 0) { if (S.crew) { S.deer.forEach(d => { d.rig.root.visible = true; }); S.crew.forEach(afterFlight); S.crew = null; } return; }
  if (S.t < 1.2 || !S.crew) S.crew = herd(); const taken = S.crew.map((a, j) => a.hoof ? j < 6 ? PLACES_AHEAD[j] : j : -1); S.deer.forEach((d, i) => { d.rig.root.visible = !taken.includes(i); }); S.g.updateMatrixWorld(true);
  S.crew.forEach((a, j) => {
    const i = taken[j]; if (i < 0) return; const d = deerOf(a), k = smooth(clamp(Math.min((S.t - 0.3) / 3.4, (SLEIGH_LEN - 0.1 - S.t) / 3.2), 0, 1)); if (!a.aloft) { a.ground = { x: a.x, z: a.z, y: a.y || 0, yaw: a.yaw }; if (a.isPlayer) { if (a.task || a.nav) { stopTask(); stopNav(a); } showToast('🛷 Ho ho ho! Tới lượt mình kéo xe rồi!'); jingle(); } } a.aloft = Math.max(0.001, k); a.anchored = true; const G = a.ground;
    slotV.set(i % 2 ? 0.55 : -0.55, Math.sin(t * 7 + d.seed) * 0.09, 2.9 + Math.floor(i / 2) * 1.9).applyMatrix4(S.g.matrixWorld); const yaw = S.g.rotation.y, turn = G.yaw + wrapAngle(yaw - G.yaw) * Math.min(1, k * 3), p = a.rig.root.position.set(lerp(G.x, slotV.x, k), lerp(G.y, slotV.y, k) + Math.sin(k * Math.PI) * 5, lerp(G.z, slotV.z, k));
    a.yaw = turn; d.x = p.x; d.y = p.y; d.z = p.z; d.yaw = turn; d.v = 5.4; d.rig.root.visible = true; poseQuad(d, dt, t); d.rig.root.rotation.set(S.g.rotation.x * k, turn, 0); d.rig.root.scale.setScalar(lerp(1.12, 1.7, k)); a.rig.root.rotation.set(0, turn, 0); a.rig.root.visible = true;
  });
}
// whoever wears the red suit from the trunk drives: the first of them by name, the same one on every computer
const santas = () => { const L = []; if (isSanta(player)) L.push([net.guest ? net.me : 'h', player]); for (const [id, f] of net.friends) if (isSanta(f)) L.push([id, f]); return L.sort((a, b) => a[0] < b[0] ? -1 : 1).map(q => q[1]); };
function holdReins() {
  const S = SLEIGH, a = S.boss; if (a && !a.isPlayer && !friendList().includes(a)) { S.boss = null; S.santa.visible = true; return; } if (S.t < 0) { if (a) { S.boss = null; S.santa.visible = true; offSleigh(a); } S.asked = false; return; }
  if (!S.asked) { S.asked = true; S.boss = santas()[0] || null; S.santa.visible = !S.boss; const b = S.boss; if (b) { if (b.isPlayer) { if (b.task || b.nav) { stopTask(); stopNav(b); } if (b.ride) leaveTrain(b); if (b.seat) { b.seat.by = null; b.seat = null; } emptyHands(); showToast('🛷 Tới giờ rồi! Lên xe, cầm cương nào… HO HO HO!'); jingle(); } b.ground = { x: b.x, z: b.z, y: b.y || 0, yaw: b.yaw }; b.reins = b.rig.root.scale.x || 1; } }
  const b = S.boss; if (!b || !b.reins) return; const k = smooth(clamp(Math.min((S.t - 0.3) / 3.4, (SLEIGH_LEN - 0.1 - S.t) / 3.2), 0, 1)), G = b.ground; b.aloft = Math.max(0.001, k); b.anchored = true; b.pose = 'sit'; S.g.updateMatrixWorld(true); slotV.set(0, 0.46, 0.1).applyMatrix4(S.g.matrixWorld);
  const p = b.rig.root.position.set(lerp(G.x, slotV.x, k), lerp(G.y, slotV.y, k) + Math.sin(k * Math.PI) * 5, lerp(G.z, slotV.z, k)); b.yaw = G.yaw + wrapAngle(S.g.rotation.y - G.yaw) * Math.min(1, k * 3); b.rig.root.rotation.set(S.g.rotation.x * k, b.yaw, 0); b.rig.root.scale.setScalar(b.reins * lerp(1, 1.7, k)); b.rig.root.visible = true; b.rig.body.visible = true; if (k > 0.9 && b.isPlayer && !(b.wave > 0) && Math.sin(S.t * 0.9) > 0.93) b.wave = 1.4; if (p.y > 26 && Math.random() < 0.3) spark(p.x + between(-1, 1), p.y + 1, p.z + between(-1, 1), between(-1, 1), between(-3, -1), between(-1, 1), pick([FW.red, FW.green, FW.gold]), time, between(1.6, 3), between(0.3, 0.6), 0.6, 1.4, 0, rnd(), 0.4);
}
function offSleigh(a) { const G = a.ground; a.rig.root.scale.setScalar(a.reins || 1); a.reins = 0; a.aloft = 0; if (G) a.yaw = G.yaw; if (!a.isPlayer) return; a.anchored = false; a.y = undefined; a.pose = 'idle'; if (SLEIGH.real) { const n = (recall('lang.giao') || 0) + 1; remember('lang.giao', n); a.wave = 2; showToast(`🎅 Giao hết quà trước khi trời sáng! Bạn đã làm Ông Già Noel ${n > 1 ? n + ' đêm' : 'một đêm'} rồi đó ✨`); } else showToast('🛷 Bay thử êm ru! Tới giờ bắn pháo hoa mới là chuyến thiệt'); }
function afterFlight(a) {
  if (!a.aloft) return; a.aloft = 0; const G = a.ground; if (G) a.yaw = G.yaw; if (!a.isPlayer) return; a.anchored = false; a.y = undefined;
  if (SLEIGH.real) { const n = (recall('lang.loc') || play.flown || 0) + 1; play.flown = n; remember('lang.loc', n); turnDeer(false); a.wave = 2; showToast(`🎅 “Cảm ơn con, năm nay quà tới đúng giờ!” Bạn đã kéo xe cho Ông Già Noel ${n > 1 ? n + ' lần' : 'rồi đó'} 🦌✨`); } else showToast('🦌 Bay tập xong! Tới giờ bắn pháo hoa là bay thiệt, còn đi dạo thì cứ đi');
}
const nextFlight = () => { const d = villageNow(), s = (d.getMinutes() % 5) * 60 + d.getSeconds(), left = 300 - s; return fest.left > 0 && fest.left < 420 ? Math.ceil(fest.left) + 9 : left; };

// ---- what E and F offer
function magicChoices(add, at, g) { // true: nothing else makes sense just now
  const n = player; if (n.hoof) { if (n.aloft) return true; add(4, 0, '🔔 Lắc chuông cổ', () => { jingle(); sparkle(n, 24); n.wave = 0.1; }); add(3, 0, '🧍 Trở lại làm người', () => turnDeer(false), 'f'); return true; } if (n.reins) { add(4, 0, '🪂 Thả quà xuống làng', dropGift); add(3, 0, '🎅 Ho ho ho!', hoho, 'f'); return true; } if (n.seat || n.task) return false; let d;
  const near = nearItem(2.6), pillar = Math.max(Math.abs(n.x - P934.x), Math.abs(n.z - P934.z));
  if (g === 'none' && (d = at([TROLLEY.spot], 2.8))) add(7.9, d, '🛒 Lấy xe đẩy hành lý', () => begin(function* (m) { if (!(yield* fetchAt(m, [TROLLEY.spot], 'trolley', 'đi lấy xe đẩy 🛒', 'bãi xe'))) return; wear('trolley'); showToast('🛒 Xe trống trơn. Đi xa thì phải có hành lý chứ, trong nhà chắc có sẵn vali'); }));
  if (g === 'none' && (d = at(CASES, 2.4))) add(6, d, '🧳 Lấy vali', () => begin(function* (m) { if (!(yield* fetchAt(m, CASES, 'suitcase', 'đi lấy vali 🧳', 'chỗ để vali'))) return; wear('suitcase'); showToast('🧳 Vali nặng ghê. Ra ga lấy xe đẩy cho khỏe'); }));
  if (g === 'trolley' && (d = at(CASES, 3.6))) add(8, d, '🧳 Chất vali lên xe', () => begin(m => loadUp(m)));
  if (g === 'suitcase' && (d = at([TROLLEY.spot], 3.2))) add(8, d, '🛒 Xếp vali lên xe đẩy', () => begin(m => loadUp(m)));
  if (near && (g === 'trolley' && near.gear === 'suitcase' || g === 'suitcase' && near.gear === 'trolley')) add(8.5, 0, '🧳 Chất vali lên xe', () => begin(m => loadUp(m, near)));
  if ((g === 'trolley' || g === 'trolleyFull') && (d = at([TROLLEY.spot], 3))) add(3, d, '↩️ Trả xe đẩy', () => begin(m => putBack(m)), 'f'); if (g === 'suitcase' && (d = at(CASES, 3))) add(3, d, '↩️ Trả vali', () => begin(m => putBack(m)), 'f');
  if (pillar < 12 && g === 'trolleyFull') add(9, 0, '🏃 Lấy đà, đẩy thẳng vô cột 9¾', () => begin(throughPillar)); else if (pillar < 2.4) add(2.4, 0, '🧱 Gõ thử cột 9¾', () => begin(function* (m) { yield* hold(m, 1, 'reach', { at: P934 }); blip(150, 0.12, 0.09); blip(140, 0.12, 0.09, 0.18); showToast(g === 'trolley' ? '🧱 Cốc cốc… rỗng ruột! Nhưng xe trống thì cột không cho qua' : '🧱 Cốc cốc… nghe rỗng ruột. Có người từng đẩy cả xe hành lý qua đây thì phải'); }), 'f');
  return false;
}
function* loadUp(n, it = null) {
  const had = n.gear; if (it) { yield* DO.pickUp(n, it); if (n.gear !== it.gear) return; } else { n.status = 'chất vali lên xe 🧳'; const s = nearestOf(had === 'trolley' ? CASES : [TROLLEY.spot]); if (!s || !(yield* walk(n, s, 4))) return; yield* hold(n, 1.1, 'reach', { at: front(s) }); }
  wear('trolleyFull'); blip(260, 0.06, 0.1); blip(330, 0.06, 0.12, 0.12); showToast('🦉 Xe đầy ắp, có cả cú nữa! Nghe đồn cột 9¾ ở sân ga hôm nay hơi… mềm');
}
function* throughPillar(n) { // back off, run, and do not brake
  const side = 1, z = P934.z, start = snapGoal(P934.x + side * 6.4, z); n.status = 'lấy đà… 😤'; if ((n.x < P934.x + 4.6 || Math.abs(n.z - z) > 1.2) && start && !(yield* walk(n, start, 5))) return; yield* hold(n, 0.7, 'idle', { at: P934 });
  n.status = 'CHẠY! 🏃💨'; n.anchored = true; yield* strideTo(n, P934.x + side * 0.7, z, 7.6); const yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2; n.x = P934.x; n.z = z; flashShot(); yield; const out = snapGoal(P934.x - side * 3, z + 1.6) || { x: P934.x - side * 3, z: z + 1.6 }; n.yaw = yaw; turnDeer(true); n.anchored = true; yield* slide(n, out.x, out.z, yaw, 0.7, 'walk'); n.anchored = false; n.pose = 'idle';
  showToast('🦌 Ơ… bốn chân, có sừng, mũi đỏ! Bạn thành tuần lộc rồi. Tới giờ xe của Ông Già Noel bay là bạn tự nhập đội kéo xe');
}
let bumpT = 0;
function magicStep(dt) { // running into the pillar without asking first
  const n = player; if (n.hoof && n.gear !== 'none') setGear(n, 'none'); if ((bumpT -= dt) > 0 || n.task || n.seat || n.hoof || !n.drive) return; const dx = P934.x - n.x, dz = P934.z - n.z; if (Math.max(Math.abs(dx), Math.abs(dz)) > 1.55 || Math.hypot(n.drive.x, n.drive.z) < 3.5 || (dx * n.drive.x + dz * n.drive.z) / Math.hypot(dx, dz) / Math.hypot(n.drive.x, n.drive.z) < 0.7) return;
  bumpT = 6; if (n.gear === 'trolleyFull') begin(throughPillar, false); else { blip(120, 0.14, 0.12); showToast(n.gear === 'trolley' ? '💥 Cốp! Xe trống, cột cứng ngắc. Hay là thiếu hành lý?' : '💥 Cốp! Cột gạch mà…'); }
}
animated.push({ type: 'fn', f: (dt, t) => { updateSleigh(dt, t); pullSleigh(dt, t); } });
