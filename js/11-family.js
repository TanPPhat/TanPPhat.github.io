'use strict';
// =========================================================
// 10b. THE FAMILY: three generations and their turkey dinner
//      day -> cook -> call (wait until everyone has sat down) -> carve -> eat -> gifts -> day ...
// =========================================================
const fam = { phase: 'day', t: 35, toast: 0, n: [], count: 0 };
const homeBound = () => fam.phase !== 'day';                 // time to drop what you are doing at home
const longDay = () => fam.phase === 'day' && fam.t > 75;     // enough time left to go out
const kin = list => () => list.map(q => q.by).filter(Boolean), FAM_CHAIRS = [...FAM_SEATS.sofa, FAM_SEATS.grandpa, FAM_SEATS.grandma];
function updateFamily(dt) {
  if (fest.gather) { if (fam.phase !== 'day') { FEAST.g.visible = false; } fam.phase = 'day'; fam.t = 150; return; } // then a late supper and the presents // everyone is out watching the sky
  fam.t -= dt; const all = fam.n.every(n => n.atTable);
  if (fam.phase === 'day' && fam.t <= 0 && isNight()) fam.t = 20; // no dinner in the small hours
  if (fam.phase === 'day' && fam.t <= 0) { fam.phase = 'cook'; fam.t = 45; FEAST.g.visible = FEAST.cut.visible = false; FEAST.turkey.visible = true; FEAST.gifts.forEach(g => { g.visible = true; }); }
  else if (fam.phase === 'cook' && fam.t <= 0) { fam.phase = 'call'; fam.t = 110; }
  else if (fam.phase === 'call' && (all || fam.t <= 0)) { fam.phase = 'carve'; fam.t = 13; FEAST.g.visible = true; }
  else if (fam.phase === 'carve' && fam.t <= 0) { fam.phase = 'eat'; fam.t = 74; FEAST.cut.visible = true; fam.toast = 12; }
  else if (fam.phase === 'eat') { fam.toast -= dt; if (fam.t <= 0) { fam.phase = 'gifts'; fam.t = 42; FEAST.g.visible = false; fam.count++; } }
  else if (fam.phase === 'gifts' && fam.t <= 0) { fam.phase = 'day'; const h = hourOf(villageNow()); fam.t = h > 17 && h < 23 ? between(120, 170) : between(170, 260); }
}

// Everyone's part in the dinner. i = chair number: 0 and 1 are the heads of the table
function* dinner(n, i) {
  const seat = DINING[i]; n.atTable = false; if (seat.by && seat.by !== n) return; seat.by = n; n.booked.push(seat); n.status = 'về ăn cơm với cả nhà 🍗'; for (let k = 0; k < 4; k++) { if (yield* sitOn(n, seat, 'sit')) break; yield* hold(n, 1.5); } if (!n.seat) return; n.atTable = true;
  const mates = () => DINING.map(q => q.by).filter(o => o && o !== n), host = fam.n.find(o => o.host); n.status = 'chờ cả nhà ngồi đủ'; while (fam.phase === 'cook' || fam.phase === 'call') { n.pose = 'sit'; yield; }
  if (fam.phase === 'carve') { if (n.host) { setGear(n, 'knife'); n.status = 'đang cắt gà tây 🦃'; say(n, 'Gà tây chín vàng rồi, ai lấy đùi nào?', 3); } else n.status = n.kid ? 'chờ bố cắt gà tây 🤤' : n.name === 'Mẹ' ? 'chờ chồng cắt gà tây' : 'chờ con trai cắt gà tây'; let t = 0, said = false; while (fam.phase === 'carve') { t += n.dt; n.pose = n.host ? 'carve' : 'sit'; if (!n.host) { n.lookAt = host; n.lookT = 0.3; } if (!n.host && !said && t > n.id % 7 * 1.4 + 2.6) { said = true; say(n, voice(n, 'table'), 2.4); } yield; } }
  if (fam.phase === 'eat') {
    setGear(n, 'fork'); n.meal = seat.meal; seat.meal.visible = true; n.status = 'ăn tiệc gà tây cùng cả nhà 🦃'; let next = between(2, 8), up = false; while (fam.phase === 'eat') {
      const toast = fam.toast < 0 && fam.toast > -5; if (toast !== up) { up = toast; setGear(n, toast ? 'cup' : 'fork'); if (toast && n.host) say(n, 'Chúc cả nhà Giáng Sinh an lành! 🥂', 3.4); else if (toast && rnd() < 0.5) say(n, voice(n, 'toast'), 2.6); }
      n.pose = toast ? 'toast' : 'eat'; next -= n.dt; if (next <= 0 && !n.speech && !toast) { next = between(12, 26); say(n, pick(n.lines), 3); const o = pick(mates()); if (o) { o.lookAt = n; o.lookT = 2.6; n.lookAt = o; n.lookT = 2.6; } } yield;
    } seat.meal.visible = false; n.meal = null; setGear(n, 'none'); n.hungry = 0; n.cold = 0;
  }
  n.atTable = false; yield* standUp(n); unbook(n, seat); if (fam.phase !== 'gifts') return; const done = () => fam.phase !== 'gifts' && fam.phase !== 'day';
  if (n.kid && !n.baby || n.baby) { const g = book(n, GIFT_SPOTS); n.status = 'chạy ra gốc thông mở quà 🎁'; if (g && (yield* walk(n, g, n.pace * 1.35))) { setGear(n, 'box'); n.status = 'đang mở quà 🎁'; const box = FEAST.gifts[GIFT_SPOTS.indexOf(g)]; if (box) box.visible = false; yield* hold(n, between(9, 13), 'open', { at: front(g) }); setGear(n, 'none'); say(n, voice(n, 'gift'), 3); yield* hold(n, 2.6, 'cheer', { at: front(g) }); n.status = 'chơi đồ chơi mới 🧸'; yield* hold(n, between(14, 22), 'floor', { at: front(g) }); } }
  else {
    if (n.cook) { setGear(n, 'tray'); n.status = 'dọn bàn'; if (yield* walk(n, FAM_COOK[1])) yield* hold(n, 2, 'give', { at: front(FAM_COOK[1]) }); setGear(n, 'none'); }
    const own = n.chair || null, c = own && !own.by ? own : FAM_CHAIRS.find(q => !q.by); if (c) { c.by = n; n.booked.push(c); n.status = 'ngồi coi tụi nhỏ mở quà 😊'; if (yield* sitOn(n, c, 'sit')) { setGear(n, 'cup'); yield* linger(n, between(30, 44), 'sip', 'watchKids', kin(FAM_CHAIRS), done); } if (n.seat) yield* standUp(n); setGear(n, 'none'); }
  }
}

// Things family members do between meals. Home activities stop when dinner is being cooked or called
const homeAct = (seatOf, gear, pose, status, lines, sec) => function* (n) { const s = seatOf(n); if (!s || s.by) return true; s.by = n; n.booked.push(s); n.status = 'vô nhà nghỉ'; if (!(yield* sitOn(n, s, 'sit'))) return false; setGear(n, gear); n.status = status; yield* linger(n, between(...sec), pose, lines, kin(FAM_CHAIRS), homeBound); setGear(n, 'none'); n.tired *= 0.4; n.cold = 0; return true; };
Object.assign(ACTS, {
  paperHome: { txt: 'ngồi đọc báo', *run(n) { return yield* homeAct(() => FAM_SEATS.grandpa, 'news', 'paper', 'đọc báo bên lò sưởi 📰', ['Hồi xưa tuyết còn dày hơn vầy.', 'Tin làng bữa nay vui ghê.'], [50, 85])(n); } },
  knit: { txt: 'đan khăn cho cháu', *run(n) { return yield* homeAct(() => FAM_SEATS.grandma, 'yarn', 'knit', 'đan khăn len cho cháu 🧶', ['Khăn này đan cho thằng Bin.', 'Mũi lên, mũi xuống…', 'Trời lạnh, phải quàng khăn nghe con.'], [55, 90])(n); } },
  sofa: { txt: 'ngồi sofa uống trà', *run(n) { return yield* homeAct(() => FAM_SEATS.sofa.find(q => !q.by), 'cup', 'sip', 'ngồi sofa uống trà ☕', 'sofa', [40, 65])(n); } },
  storybook: { txt: 'đọc truyện Noel', *run(n) { return yield* homeAct(() => FAM_SEATS.sofa.find(q => !q.by), 'openbook', 'study', 'đọc truyện Noel 📖', 'story', [45, 75])(n); } },
  toys: { txt: 'chơi đồ chơi', *run(n) { const p = book(n, PLAY.floor); if (!p) return true; n.status = 'ra thảm chơi đồ chơi 🧸'; if (!(yield* walk(n, p))) return false; yield* hold(n, between(34, 60), 'floor', { at: front(p), until: homeBound }); n.tired *= 0.7; return true; } },
  snowfight: { txt: 'ra sân ném tuyết', *run(n) {
    const p = book(n, PLAY.ball); if (!p) return true; n.status = 'ra sân sau chơi ném tuyết ❄️'; if (!(yield* walk(n, p, n.pace * 1.2))) return false; n.status = 'đang ném tuyết ❄️'; for (let i = 0; i < 7 && !homeBound(); i++) {
      const foe = PLAY.ball.map(q => q.by).find(o => o && o !== n && !o.nav && dist2D(o, n) < 16), at = foe || front(p); yield* hold(n, 1.1, 'pat', { at }); setGear(n, 'snowball'); n.pose = 'throwing'; let t = 0, gone = false; while (t < 0.85) { t += n.dt; n.throwK = t < 0.4 ? 0 : (t - 0.4) / 0.3; n.pose = 'throwing'; face(n, at.x, at.z, n.dt); if (t > 0.55 && !gone) { gone = true; setGear(n, 'none'); throwSnow(n, at, foe); } yield; } n.throwK = 0; yield* hold(n, between(1.2, 3), 'idle', { at });
      if (rnd() < 0.25) say(n, voice(n, 'hit'), 2); } n.cold += 0.25; return true;
  } },
  yardman: { txt: 'đắp người tuyết sau nhà', *run(n) { const p = book(n, PLAY.pat); if (!p) return true; n.status = 'ra đắp người tuyết ⛄'; if (!(yield* walk(n, p))) return false; n.status = 'đang đắp người tuyết ⛄'; yield* hold(n, between(20, 34), 'pat', { at: PLAY.snowman, until: homeBound }); n.cold += 0.2; return true; } },
  shovel: { txt: 'quét tuyết trước nhà', *run(n) { setGear(n, 'broom'); n.status = 'quét tuyết trước cửa 🧹'; for (const q of YARD_SWEEP) { if (homeBound()) break; if (yield* walk(n, q)) yield* hold(n, between(9, 14), 'sweep', { at: front(q), until: homeBound }); } setGear(n, 'none'); return true; } },
  prep: { txt: 'chuẩn bị đồ ăn', *run(n) { const p = book(n, FAM_COOK); if (!p) return true; n.status = 'vô bếp làm bánh 🥧'; if (!(yield* walk(n, p))) return false; setGear(n, p === FAM_COOK[0] ? 'ladle' : 'knife'); yield* hold(n, between(24, 38), p === FAM_COOK[0] ? 'stir' : 'chop', { at: front(p), until: homeBound }); setGear(n, 'none'); return true; } },
  napHome: { txt: 'chợp mắt chút xíu', ok: () => FEAST.beds.some(b => !b.by), *run(n) { const b = book(n, FEAST.beds); if (!b) return true; n.status = 'về giường nằm 😴'; if (!(yield* walk(n, b.spot))) return false; yield* sleepIn(n, b, between(45, 75), () => fam.phase === 'call'); return true; } }
});
Object.assign(PLACE, { snowfight: [-66, 64], yardman: [-59, 66], shovel: [-57, 51] }); Object.assign(NEED, { paperHome: 'rest', knit: 'rest', sofa: 'rest', storybook: 'rest', napHome: 'sleep', snowfight: 'out', yardman: 'out', shovel: 'out' });
const YARD_SWEEP = [spot('yard', -57.8, 47.4, -57.8, 45), spot('yard', -56.4, 51.2, -53, 51)];
const balls = []; const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
function throwSnow(n, at, foe) { if (net.host && !n.isPlayer && !n.isFriend) net.fx.push(['b', n.id, r2(at.x), r2(at.z), refOf(foe)]); const m = new THREE.Mesh(unitBall, ballMat); m.scale.setScalar(0.11); m.userData.noBake = true; m.raycast = NO_HIT; scene.add(m); const y0 = n.y + 1.9 * n.rig.size, d = Math.hypot(at.x - n.x, at.z - n.z), T = 0.35 + d * 0.055, miss = foe && (foe.struck || rnd() < 0.6) ? 0 : 0.9; balls.push({ m, t: 0, T, x0: n.x, y0, z0: n.z, x1: at.x + between(-miss, miss), y1: foe ? foe.y + 1.1 * foe.rig.size : 0.3, z1: at.z + between(-miss, miss), foe: miss ? null : foe }); }
function updateBalls(dt) { for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.t += dt; const u = Math.min(1, b.t / b.T); if (b.foe && b.foe.struck) { b.x1 = b.foe.x; b.z1 = b.foe.z; } b.m.position.set(lerp(b.x0, b.x1, u), lerp(b.y0, b.y1, u) + 4 * u * (1 - u) * b.T * 1.1, lerp(b.z0, b.z1, u)); if (u >= 1) { scene.remove(b.m); balls.splice(i, 1); if (b.foe && b.foe.struck) b.foe.struck(); else if (b.foe && !b.foe.speech && (!net.guest || b.foe.isPlayer) && rnd() < 0.5) say(b.foe, voice(b.foe, 'ouch'), 1.8); } } }

// at night the parents and the children share the two beds, the baby has a crib, the grandparents nod off by the fire
function* bedtime(n, i) {
  const up = () => awake() || fam.phase === 'call', b = n.baby ? FEAST.crib : i < 2 ? null : FEAST.beds[i - 2];
  if (b && !b.by) { b.by = n; n.booked.push(b); n.status = n.kid ? 'mẹ bắt đi ngủ 😴' : 'tắt đèn đi ngủ 🌙'; if (yield* walk(n, b.spot)) yield* sleepIn(n, b, between(400, 700), up); }
  else if (n.chair && !n.chair.by) { n.chair.by = n; n.booked.push(n.chair); n.status = 'ra ghế bành ngồi'; if (yield* sitOn(n, n.chair, 'sit')) { yield* hold(n, between(3, 8), 'sit'); yield* dozeOff(n, between(300, 600), up); } if (n.seat) yield* standUp(n); }
  freeAll(n); n.anchored = false; n.floor = null; yield* hold(n, between(2, 6), 'idle');
}
function relative(i, w, away) { // everyday life around the meals
  return function* (n) {
    fam.n.push(n); n.pace = n.pace || 2.3; yield* hold(n, between(0.2, 2));
    for (;;) {
      if (fam.phase === 'cook' && n.cook) { const p = FAM_COOK[i === 1 ? 0 : 1]; p.by = n; n.booked.push(p); n.status = i === 1 ? 'nấu nước sốt gà 🍲' : 'nướng gà tây 🦃'; setGear(n, i === 1 ? 'ladle' : 'knife'); if (yield* walk(n, p)) yield* hold(n, 60, i === 1 ? 'stir' : 'chop', { at: front(p), until: () => fam.phase !== 'cook' }); setGear(n, 'none'); if (n.caller) { say(n, 'Cả nhà ơi, vô ăn cơm!', 3.4); yield* hold(n, 1.4, 'cheer'); } freeAllBut(n); }
      if (fam.phase === 'call' || fam.phase === 'carve' || fam.phase === 'eat' || (fam.phase === 'cook' && !n.cook)) { if (fam.phase === 'cook' && fam.t > 22) { const c = n.baby ? null : FAM_CHAIRS.find(q => !q.by); if (c) { yield* perform(n, n.kid ? 'toys' : 'sofa'); } yield* hold(n, 2); continue; } yield* dinner(n, i); freeAll(n); setGear(n, 'none'); yield* hold(n, 1); continue; }
      if (isNight()) { yield* bedtime(n, i); continue; }
      const it = !n.kid && fam.phase === 'day' && mess(n, AREA.home); if (it) { yield* tidyUp(n, it); continue; }
      yield* perform(n, chooseAct(n, longDay() ? { ...w, ...away } : w)); n.status = 'coi nhà cửa'; yield* hold(n, between(1.5, 4), 'idle');
    }
  };
}
const inHouse = (x, z) => { const [a, b] = FM(-66 + x, 51 + z); return { x: a, z: b }; };
CAST.push(
  { name: 'Ông Nội', brain: relative(0, { paperHome: 6, napHome: 1, shovel: 1 }, { bench: 1, deer: 1, bonfire: 0.6, stroll: 4 }), ...inHouse(3, 1.6), coat: 0x6b4a2f, scarf: 0xc9a56a, hat: 'cap', hatColor: 0x54443a, beard: true, glasses: true, hair: 0xe8e8e4, pants: 0x4a4038, size: 0.97, stoop: 0.12, pace: 1.7, chair: FAM_SEATS.grandpa, lines: ['Bà nấu còn ngon hơn hồi mới cưới.', 'Ăn nhiều vô cho mau lớn.', 'Hồi ông bằng tuổi con, tuyết tới đầu gối.'], desc: 'Ngồi ghế bành đọc báo, thỉnh thoảng ra bìa rừng cho nai ăn. Đi chậm nhưng chuyện kể thì dài.' },
  { name: 'Bà Nội', brain: relative(1, { knit: 6, prep: 2, napHome: 1 }, { bench: 0.5, stroll: 3 }), ...inHouse(-3, 1.2), coat: 0x7a4a72, scarf: 0xf3e3d0, hat: 'bare', bun: true, glasses: true, hair: 0xd9d9d6, shawl: 0x9a6aa0, skirt: 0x54395a, pants: 0x4a3a44, size: 0.92, stoop: 0.14, pace: 1.6, cook: true, chair: FAM_SEATS.grandma, lines: ['Thêm miếng nữa đi con.', 'Sốt này bà nấu từ sáng đó.', 'Coi chừng xương nghe Bin.'], desc: 'Đan khăn cho cháu bên lò sưởi, tới bữa thì vô bếp nấu nước sốt.' },
  { name: 'Bố', brain: relative(2, { shovel: 3, sofa: 3, prep: 1 }, { snack: 1.5, cocoa: 1, bonfire: 1, photo: 0.6, train: 1, stroll: 2.5, jog: 2 }), ...inHouse(5, 2), coat: 0x2f5f8a, scarf: 0xf3f7fd, hat: 'beanie', hatColor: 0x24486a, hair: 0x2e2018, size: 1.03, host: true, lines: ['Ai ăn thêm ức gà không?', 'Gà năm nay nướng chuẩn thiệt.', 'Ăn xong mình mở quà nha.'], desc: 'Quét tuyết trước cửa, và là người cắt gà tây khi cả nhà đã ngồi đủ.' },
  { name: 'Mẹ', brain: relative(3, { prep: 4, sofa: 2, storybook: 2 }, { snack: 1.5, cocoa: 1, mail: 1, sea: 0.8, stroll: 3, sights: 1 }), ...inHouse(-4, -1.4), coat: 0xb5474f, scarf: 0xffe9c8, hat: 'bare', longHair: true, hair: 0x4a2a1a, apron: true, skirt: 0x7a2f3a, size: 0.97, cook: true, caller: true, lines: ['Bin, ăn rau nữa con.', 'Để mẹ lấy thêm khoai nghiền.', 'Cả nhà đông đủ vui ghê.'], desc: 'Nướng gà tây, gọi cả nhà vô bàn. Rảnh thì đọc truyện Noel cho tụi nhỏ.' },
  { name: 'Mai', brain: relative(4, { snowfight: 5, yardman: 3, storybook: 3 }, { skate: 1.6, park: 1.6, arcade: 1, snack: 1.4, train: 1.6, fair: 3 }), ...inHouse(1, 12), coat: 0xe57fb0, scarf: 0xfff0b8, hat: 'beanie', hatColor: 0xc45a92, tails: true, hair: 0x4a2a1a, skirt: 0x6a4a9a, pants: 0x3a3566, size: 0.8, kid: true, pace: 2.7, lines: ['Con ăn xong rồi mở quà được chưa?', 'Bin lấy khoai của con kìa!', 'Ngon quá bà ơi!'], desc: 'Con gái lớn, 12 tuổi. Mê trượt băng, ném tuyết với em và đọc truyện trên sofa.' },
  { name: 'Bin', brain: relative(5, { snowfight: 6, yardman: 4, toys: 2 }, { snowman: 1, snack: 1, deer: 1, train: 2.4, fair: 3.4 }), ...inHouse(4, 12), coat: 0xf2a32e, scarf: 0x2f8a56, hat: 'beanie', hatColor: 0x2f8a56, hair: 0x2e2018, size: 0.66, kid: true, pace: 2.7, lines: ['Con muốn thêm đùi gà!', 'Ông ơi kể chuyện nữa đi!', 'Con không ăn rau đâu…'], desc: 'Bảy tuổi, chạy nhiều hơn đi. Trùm ném tuyết của sân sau.' },
  { name: 'Bé Na', brain: relative(6, { toys: 7, napHome: 1.5 }, {}), ...inHouse(-2, -4), coat: 0xf6c9d4, scarf: 0xffffff, hat: 'hood', hatColor: 0xf1b3c4, hair: 0x5a3a24, pants: 0xe7a9bb, size: 0.5, kid: true, baby: true, pace: 1.5, lines: ['Măm măm!', 'Gà gà!', 'Nữa!'], desc: 'Em út mới biết đi, mặc áo tai gấu. Hay ngồi chơi trên thảm trước lò sưởi.' }
);
CAST.push( // the two who keep the streets clear
  { name: 'Cô Sáu Lao Công', brain: streetCleaner(true), x: -16, z: 14, coat: 0xe8752a, scarf: 0xf3f7fd, hat: 'cap', hatColor: 0xc4581a, vest: true, longHair: true, hair: 0x2e2018, gloves: 0x3f4a5e, pace: 2.6, desc: 'Lo nửa làng phía tây: xúc tuyết trên đường, nhặt rác và mang đồ người ta để quên về đúng chỗ.' },
  { name: 'Chú Tám Xúc Tuyết', brain: streetCleaner(false), x: 18, z: 12, coat: 0x2f6f8f, scarf: 0xffe08a, hat: 'beanie', hatColor: 0xe8752a, vest: true, beard: true, hair: 0x5a5a5a, gloves: 0x3f4a5e, pace: 2.6, desc: 'Lo nửa làng phía đông tới tận hồ băng. Xẻng không rời tay, thấy rác là nhặt.' }
);
