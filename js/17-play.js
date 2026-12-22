'use strict';
// =========================================================
// 17. WHAT THE VISITOR CAN DO: buy a cocoa and sit down with it, throw the cup away (or forget to), borrow skates,
//     skis, a rod, a book... Everything uses the same places, queues and staff as the villagers do.
//     choices() lists what makes sense right here and now; the bar at the bottom shows the best two (E and F).
// =========================================================
const HOLDING = { cup: '☕ cacao', empty: 'ly rỗng', wrap: 'giấy gói', nuts: '🌰 hạt dẻ', ginger: '🍪 bánh gừng', bun: '🌭 xúc xích', skatesCarry: '⛸️ xách giày trượt', skates: '⛸️ giày trượt', skisCarry: '🎿 vác ván', skis: '🎿 ván trượt', rod: '🎣 cần câu', candle: '🕯️ nến', lantern: '🏮 đèn lồng', book: '📖 sách', openbook: '📖 đang đọc', tray: '🍽️ khay cơm', fork: '🍗 đang ăn', letter: '💌 thiệp', hay: '🌾 cỏ khô', phone: '📸 chụp hình', snowball: '❄️' };
const FOOD = { cup: 52, nuts: 36, ginger: 22, bun: 30 }, TRASH = { empty: 'ly', wrap: 'giấy gói' };
const play = { left: 0, held: 0, food: false, eaten: false, worn: false, bite: 0, hooked: false, grace: 0, fish: 0, best: 0, hunt: 0, scope: false, acts: [], t: 0, run: 0, rocket: -9, binned: 0 };
const nearestOf = (list, R = 1e9) => { let b = null, bd = R; for (const s of list) { if (s.by && s.by !== player) continue; const d = dist2D(s, player); if (d < bd) { bd = d; b = s; } } return b; };
const take = s => { s.by = player; if (!player.booked.includes(s)) player.booked.push(s); return s; };
const heyPlayer = (n, text, sec = 2.8) => { if (n.chat) return; n.lookAt = player; n.lookT = 3; say(n, fill(text, n, player), sec); };
const witness = R => npcs.filter(q => !q.baby && !q.chat && !q.speech && q.pose !== 'lie' && q.pose !== 'doze' && dist2D(q, player) < R).sort((a, b) => dist2D(a, player) - dist2D(b, player))[0];

// ---- running one thing at a time
function letGo(n) { const hunting = play.hunt > 0; freeAll(n); if (hunting) { seek.by = n; seek.on = true; } } // a game of hide and seek goes on while they walk around
function stopTask() { // walking off in the middle: give back the place in the queue, the seat, the machine
  const n = player; if (n.locked) return false; n.task = null; n.wantSeat = null; if (!n.seat) n.anchored = false; letGo(n); n.pose = 'idle'; n.floor = null; n.pitch = n.lean = n.lift = 0; n.throwK = 0; n.bite = n.catch = false; n.status = ''; play.bite = 0; if (['letter', 'hay', 'snowball', 'phone'].includes(n.gear)) setGear(n, 'none'); if (n.gear === 'fork') { setGear(n, 'tray'); play.eaten = true; } if (n.gear === 'openbook') setGear(n, 'book');
  if (play.scope) { play.scope = false; setFollow(n); cam.wantDist = 18; } return true;
}
function begin(gen, look = true) { // gen: a function that returns the script
  const n = player; if (n.locked) return showToast('Đang trên cáp kéo, chờ tới đỉnh đã!'); if (n.seat && n.pose === 'idle') return; stopNav(n); if (look) { settle(); setFollow(n); } const seated = n.seat; if (!seated) stopTask();
  n.task = (function* () { if (seated) yield* leaveSeat(); yield* gen(n); n.status = ''; letGo(n); if (!n.seat) n.anchored = false; })();
}
function* leaveSeat() { const s = player.seat, g = player.gear; if (g === 'openbook') setGear(player, 'book'); player.bite = player.catch = false; play.bite = 0; yield* playerStand(); if (s && s.by === player) s.by = null; if (player.gear === 'fork') { setGear(player, 'tray'); play.eaten = true; } letGo(player); player.status = ''; }
const lost = what => { showToast('Chưa tới được ' + what + ', thử lại nha.'); };
function* fetchAt(n, spots, gear, doing, what) { // walk to a shelf, reach out, have the thing in hand
  const s = nearestOf(spots); if (!s) { showToast('Đang có người đứng đó, chờ chút nha.'); return false; } take(s); n.status = doing; if (!(yield* walk(n, s, 5))) { lost(what); return false; } yield* hold(n, 0.9, 'reach', { at: front(s) }); setGear(n, gear); unbook(n, s); return true;
}

// ---- things to do
const DO = {
  *cocoa(n) {
    n.status = 'đi tới quầy cacao'; if (cafe.line.length >= CAFE_LINE.length) return showToast('Quầy đang đông, chờ vơi bớt đã nha.'); if (n.x > -30.5 && !(yield* walk(n, { x: CAFE_DOOR.x, z: CAFE_DOOR.z }, 5.4))) return lost('quán'); if (!(yield* queue(n, cafe.line, CAFE_LINE))) return showToast('Quầy đang đông, chờ vơi bớt đã nha.');
    if (!(yield* orderCocoa(n))) return showToast('Barista đang bận tay quá, thử lại lát nữa nha.'); play.left = FOOD.cup; blip(740, 0.05); showToast('☕ Cacao của bạn đây! Kiếm ghế ngồi uống cho ấm (E)');
  },
  *snack(n, S, kind) {
    S = S || STALLS.filter(q => !q.shut).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0]; if (!S || S.shut) return showToast('Quầy đang đóng cửa, lát quay lại nha.'); let p = nearestOf(S.line); if (!p) { showToast('Quầy đang có khách, chờ chút nha.'); return; } take(p); n.status = 'đi tới quầy hàng'; if (!(yield* walk(n, p, 5))) return lost('quầy');
    n.status = 'chờ tới lượt'; if (!(yield* hold(n, 30, 'idle', { at: front(p), until: () => !S.order }))) return showToast('Người bán đang bận quá.'); if (!(yield* orderSnack(n, S, p))) return showToast('Người bán đang bận quá.'); kind = S.kind ? 'bun' : kind || 'nuts'; setGear(n, kind); play.left = FOOD[kind]; blip(740, 0.05); showToast('Mua được ' + HOLDING[kind] + '! Ngồi xuống ăn cho ngon (E)');
  },
  *bin(n) {
    const what = TRASH[n.gear] || 'rác', B = nearestBin(n); n.status = 'mang ' + what + ' đi bỏ thùng ♻️'; for (let i = 0; i < 5; i++) { if (!(yield* walk(n, B, 4.6))) return lost('thùng rác'); if (dist2D(n, B) < 0.6) break; yield* hold(n, 0.8, 'idle', { at: front(B) }); }
    yield* hold(n, 0.7, 'reach', { at: front(B) }); setGear(n, 'none'); play.held = 0; play.binned++; blip(150, 0.09, 0.12); showToast('♻️ Bỏ ' + what + ' đúng chỗ rồi, làng sạch đẹp!'); const c = npcs[1]; if (dist2D(c, n) < 22 && !c.speech) heyPlayer(c, 'Cảm ơn {hey} nha, đỡ cho {me} quá!'); else { const w = witness(9); if (w && rnd() < 0.6) heyPlayer(w, w.kid ? '{hey} bỏ đúng chỗ, giỏi ghê!' : 'Bỏ đúng thùng, làng sạch hẳn!'); }
  },
  *litter(n) {
    const g = n.gear; yield* hold(n, 0.5, 'give'); dropLitter(n.x + Math.sin(n.yaw) * 0.7, n.z + Math.cos(n.yaw) * 0.7, g); setGear(n, 'none'); play.held = 0; const w = witness(16); if (w) heyPlayer(w, w.kid ? '{hey} ơi, rớt rác kìa!' : pick(['{hey} ơi, thùng rác ở ngay kia kìa!', 'Ơ, {you} làm rơi gì kìa!']), 3.2); else showToast('Rác nằm lại trên tuyết… Nhân Viên Dọn sẽ phải đi nhặt.'); yield* hold(n, 0.4);
  },
  *pickUp(n, l) { l.by = n; n.status = 'nhặt rác'; if (!(yield* walk(n, l, 4))) { l.by = null; return; } yield* hold(n, 0.9, 'pat', { at: l }); if (LITTER.includes(l)) { setGear(n, l.gear); pickLitter(l); showToast('Nhặt lên rồi, giờ bỏ vô thùng thôi ♻️'); } },
  *skates(n) { if (!(yield* fetchAt(n, SKATE_SHELF, 'skatesCarry', 'đi lấy giày trượt ⛸️', 'kệ giày'))) return; play.worn = false; showToast('⛸️ Có giày rồi, ngồi ghế bên cạnh xỏ vô nha (E)'); },
  *lace(n, on) {
    if (!n.seat) { const s = nearestOf(SKATE_SEATS); if (!s) return showToast('Ghế xỏ giày đang có người ngồi.'); take(s); n.status = 'ra ghế xỏ giày'; if (!(yield* sitOn(n, s, 'laces'))) return lost('ghế'); setSitButton(); }
    n.status = on ? 'đang xỏ giày trượt' : 'đang cởi giày trượt'; yield* hold(n, 2.4, 'laces'); setGear(n, on ? 'skates' : 'skatesCarry'); yield* hold(n, 1, 'laces'); if (on) play.worn = true; yield* leaveSeat(); showToast(on ? '⛸️ Buộc chặt rồi, ra hồ thôi! WASD để trượt' : 'Cởi giày rồi, mang trả lên kệ nha');
  },
  *skateRound(n) { // round the lake on a free lane until a key is pressed
    const lane = nearestOf(RINK.lanes.filter(l => !l.by)) || RINK.lanes.find(l => !l.by); if (!lane) return showToast('Hồ đang đông, tự trượt bằng WASD nha.'); take(lane); if (!onIce(n) && !(yield* walk(n, { x: ICE_GATE.x, z: ICE_GATE.z }, 2.6))) return lost('hồ'); n.status = 'đang trượt vòng quanh hồ ⛸️'; n.anchored = true; const sx = n.x, sz = n.z; let a = Math.atan2((n.z - RINK.z) / lane.rz, (n.x - RINK.x) / lane.rx), t = 0, v = 0.8, spin = between(9, 14), sp = 0;
    for (;;) { t += n.dt; if (sp > 0) { sp -= n.dt; v = damp(v, 0.5, 3, n.dt); n.pose = 'spin'; n.yaw += 9.5 * n.dt; } else { v = damp(v, 5, 1.1, n.dt); n.pose = 'skate'; if ((spin -= n.dt) <= 0) { spin = between(10, 16); sp = 1.7; } } a += v * n.dt / Math.hypot(lane.rx * Math.sin(a), lane.rz * Math.cos(a)); const k = smooth(Math.min(1, t / 2.4)), x = lerp(sx, RINK.x + Math.cos(a) * lane.rx, k), z = lerp(sz, RINK.z + Math.sin(a) * lane.rz, k), dx = x - n.x, dz = z - n.z; if (sp <= 0 && Math.hypot(dx, dz) > 1e-4) n.yaw += wrapAngle(Math.atan2(dx, dz) - n.yaw) * Math.min(1, n.dt * 6); n.x = x; n.z = z; yield; }
  },
  *spin(n) { let t = 0; while (t < 1.7) { t += n.dt; n.yaw += 9.5 * n.dt; n.pose = 'spin'; yield; } n.pose = 'idle'; },
  *skis(n) { if (yield* fetchAt(n, SKI_SPOTS, 'skisCarry', 'đi lấy ván 🎿', 'trạm ván')) showToast('🎿 Vác ván ra cáp kéo bên trái, lên đỉnh rồi đổ đèo!'); },
  *skiRun(n) { if (!(yield* skiRun(n))) lost('cáp kéo'); else showToast('🏁 Tới chân dốc rồi! Trượt nữa hay trả ván đây?'); },
  *skisOn(n) { n.status = 'đang xỏ ván'; yield* hold(n, 1.5, 'pat'); setGear(n, 'skis'); }, *skisOff(n) { n.status = 'đang tháo ván'; yield* hold(n, 1.4, 'pat'); setGear(n, 'skisCarry'); },
  *rod(n) { if (yield* fetchAt(n, [RODS], 'rod', 'đi lấy cần câu 🎣', 'kệ cần câu')) showToast('🎣 Ra ghế cạnh lỗ băng ngồi câu nha (E)'); },
  *fish(n) {
    const seat = nearestOf(FISHING.map(f => f.seat)), f = FISHING.find(q => q.seat === seat); if (!f) return showToast('Chỗ câu nào cũng có người ngồi rồi.'); take(seat); n.status = 'ra chỗ câu'; if (!(yield* sitOn(n, seat, 'fish'))) return lost('chỗ câu'); setSitButton(); showToast('🎣 Ngồi yên chờ phao nhúc nhích, thấy cá cắn thì bấm E thật nhanh!');
    for (;;) {
      n.status = 'đang câu, chờ cá cắn…'; yield* hold(n, 4 + Math.random() * 9, 'fish'); n.bite = true; play.hooked = false; play.bite = 2; blip(520, 0.06, 0.08); blip(680, 0.05, 0.08, 0.1); while (play.bite > 0 && !play.hooked) { play.bite -= n.dt; n.pose = 'fish'; yield; } play.bite = 0; play.grace = 1.6;
      if (play.hooked) { n.catch = true; const k = pick(['cá hồi con', 'cá chép bạc', 'cá rô băng', 'cá thu lạc đường', 'chiếc ủng cũ']), boot = k === 'chiếc ủng cũ'; if (!boot) { play.fish++; f.caught = Math.min(3, f.caught + 1); f.fish.forEach((m, i) => { m.visible = i < f.caught; }); } showToast(boot ? '🥾 Ơ… câu được chiếc ủng cũ!' : `🐟 Được một con ${k}! Tổng cộng ${play.fish} con`); blip(880, 0.05, 0.25, 0.05); n.status = boot ? 'câu được chiếc ủng 😅' : 'câu được cá rồi! 🐟'; yield* hold(n, 2.6, 'fish'); } else { showToast('Sổng mất rồi, giật chậm một nhịp…'); yield* hold(n, 1, 'fish'); } n.bite = n.catch = false;
    }
  },
  *candle(n) { if (yield* fetchAt(n, CANDLE_SPOTS, 'candle', 'đi lấy nến 🕯️', 'bàn nến')) showToast('🕯️ Tới trước bệ thờ rồi thắp nến ước nguyện (E)'); },
  *pray(n) { const p = nearestOf(PRAY_SPOTS); if (!p) return showToast('Trước đền đang đông, chờ chút nha.'); take(p); n.status = 'tới trước bệ thờ'; if (!(yield* walk(n, p, 2.6))) return lost('đền'); yield* hold(n, 1.3, 'bow', { at: SHRINE }); n.status = 'đang ước nguyện 🙏'; yield* hold(n, 5, 'pray', { at: SHRINE }); releaseLantern(n.x, n.z); setGear(n, 'none'); tellRoom('wish'); n.status = 'nhìn đèn ước bay lên ✨'; showToast('✨ Đèn ước đã bay lên'); yield* hold(n, 3, 'look', { at: SHRINE }); },
  *wish(n) { yield* hold(n, 0.7, 'give'); releaseLantern(n.x, n.z); setGear(n, 'none'); tellRoom('wish'); showToast('✨ Đã thả một đèn ước lên trời'); yield* hold(n, 1.6, 'idle'); },
  *book(n) { if (yield* fetchAt(n, SHELF_SPOTS, 'book', 'đi tìm sách 📚', 'kệ sách')) showToast('📖 Mượn được sách rồi, kiếm ghế ngồi đọc nha (E)'); },
  *tray(n) { play.food = play.eaten = false; if (yield* fetchAt(n, TRAYS, 'tray', 'đi lấy khay 🍽️', 'chỗ lấy khay')) showToast('🍽️ Có khay rồi, qua quầy chọn món (E)'); },
  *serve(n) { const b = nearestOf(BUFFET); if (!b) return showToast('Quầy món đang có người, chờ chút nha.'); take(b); n.status = 'đang chọn món'; if (!(yield* walk(n, b, 4))) return lost('quầy món'); yield* hold(n, 2.6, 'look', { at: front(b) }); play.food = true; const c = npcs.find(q => q.name === 'Bếp Trưởng'); if (c && dist2D(c, n) < 7) heyPlayer(c, 'Ăn nhiều vô nha {you}!'); showToast('🍗 Gà nướng, súp bí, khoai nghiền. Kiếm chỗ ngồi thôi (E)'); },
  *eat(n) { const s = nearestOf(HALL_SEATS); if (!s) return showToast('Bàn nào cũng kín rồi, chờ chút nha.'); take(s); n.status = 'bưng khay ra bàn'; if (!(yield* sitOn(n, s, 'sit'))) return lost('bàn ăn'); setSitButton(); n.meal = s.meal; s.meal.visible = true; setGear(n, 'fork'); n.status = 'đang ăn 🍗'; showToast('Chúc ngon miệng! 😋'); yield* hold(n, 38, 'eat'); s.meal.visible = false; n.meal = null; setGear(n, 'tray'); play.eaten = true; play.food = false; showToast('No căng bụng. Nhớ trả khay nha!'); n.status = 'ăn xong rồi'; for (;;) { n.pose = 'sit'; yield; } },
  *mail(n) { if (MAILBOX.by) return showToast('Đang có người ở hòm thư.'); take(MAILBOX); setGear(n, 'letter'); n.status = 'đi gửi thiệp 💌'; if (!(yield* walk(n, MAILBOX, 5))) return lost('hòm thư'); yield* hold(n, 1.3, 'reach', { at: front(MAILBOX) }); setGear(n, 'none'); village.mail++; showToast(`💌 Gửi thiệp rồi, trong hòm đang có ${village.mail} lá`); },
  *deer(n) { const p = nearestOf(FEED_SPOTS); if (!p) return showToast('Đang có người cho nai ăn rồi.'); take(p); setGear(n, 'hay'); n.status = 'mang cỏ khô ra cho nai 🦌'; if (!(yield* walk(n, p, 3))) return lost('bìa rừng'); n.status = 'đang cho nai ăn, đứng yên nó mới lại 🦌'; crumbs.deer = simTime + 45; yield* hold(n, 40, 'feed', { at: front(p) }); setGear(n, 'none'); },
  *snowman(n) { const s = nearestOf(SNOW_SPOTS); if (!s) return showToast('Đang có người đắp rồi.'); take(s); n.status = 'đang đắp người tuyết ⛄'; if (!(yield* walk(n, s, 4))) return lost('người tuyết'); yield* hold(n, 9, 'pat', { at: SNOWMAN }); showToast('⛄ Người tuyết mập hơn rồi đó!'); },
  *scope(n) { if (TELESCOPE.by) return showToast('Đang có người nhìn ống nhòm.'); take(TELESCOPE); if (!(yield* walk(n, TELESCOPE, 4))) return lost('ống nhòm'); n.status = 'đang nhìn ống nhòm 🔭'; play.scope = true; viewVillage(); showToast('🔭 Đi tiếp bằng WASD để rời ống nhòm'); yield* hold(n, 90, 'scope', { at: front(TELESCOPE) }); play.scope = false; setFollow(n); cam.wantDist = 18; },
  *arcade(n) { const m = nearestOf(ARCADE_SPOTS); if (!m) return showToast('Ba máy đều có người chơi.'); take(m); if (!(yield* walk(n, m, 4))) return lost('máy game'); for (;;) { n.status = 'đang chơi arcade 🎮'; yield* hold(n, 9 + Math.random() * 6, 'arcade', { at: front(m) }); const s = Math.round(900 + Math.pow(Math.random(), 1.6) * 9000); if (s > play.best) { play.best = s; showToast(`🎮 ${s.toLocaleString('vi')} điểm, kỷ lục mới của bạn!`); blip(660, 0.05, 0.1); blip(880, 0.05, 0.2, 0.1); yield* hold(n, 1.8, 'cheer', { at: front(m) }); } else { showToast(`🎮 ${s.toLocaleString('vi')} điểm. Kỷ lục là ${play.best.toLocaleString('vi')}`); yield* hold(n, 1, 'idle', { at: front(m) }); } } },
  *vinyl(n) { const d = nearestOf(DECKS); if (!d) return showToast('Hai mâm đĩa đều có người nghe.'); take(d); if (!(yield* walk(n, d, 4))) return lost('mâm đĩa'); yield* hold(n, 1, 'reach', { at: front(d) }); openInspector(ZONES.vinyl); n.status = 'nghe đĩa than 🎧'; yield* hold(n, 120, 'groove', { at: front(d) }); },
  *seek(n) {
    seek.by = n; seek.found = false; seek.on = false; if (!(yield* walk(n, SEEK_BASE, 4))) return lost('chỗ đếm'); seek.on = true; n.status = 'úp mặt đếm tới 30'; showToast('🙈 Úp mặt đếm nào… Tín đang chạy đi trốn'); const nums = ['5… 10…', '15… 20…', '25… 30!']; let i = 0; yield* hold(n, 24, 'cover', { at: front(SEEK_BASE), each: e => { if (e > i * 2 && i < 3) say(n, nums[i++], 1.6); }, until: () => i >= 3 && seek.spot });
    play.hunt = 110; n.booked.length = 0; showToast('👀 Mở mắt! Đi quanh đỉnh núi tìm Tín, lại gần là bắt được');
  },
  *photo(n) { setGear(n, 'phone'); n.status = 'chụp hình 📸'; yield* hold(n, 2.6, 'photo'); setGear(n, 'none'); flashShot(); },
  *throwBall(n) {
    const foe = npcs.concat(friendList()).filter(q => q.pose !== 'lie' && dist2D(q, n) < 12 && Math.abs(wrapAngle(Math.atan2(q.x - n.x, q.z - n.z) - n.yaw)) < 1.3).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0], to = foe || { x: n.x + Math.sin(n.yaw) * 8, z: n.z + Math.cos(n.yaw) * 8 }; yield* hold(n, 0.6, 'pat', { at: to }); setGear(n, 'snowball'); let t = 0, gone = false;
    while (t < 0.85) { t += n.dt; n.throwK = t < 0.4 ? 0 : (t - 0.4) / 0.3; n.pose = 'throwing'; face(n, to.x, to.z, n.dt, 12); if (t > 0.55 && !gone) { gone = true; setGear(n, 'none'); throwSnow(n, foe || to, foe || null); tellRoom('ball', { x: to.x, z: to.z }); } yield; } n.throwK = 0; n.pose = 'idle';
  }
};
const onIce = a => isOnLake(a.x, a.z) && groundY(a.x, a.z) <= LAKE.y + 0.01;
function flashShot() { const e = $('flash'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function blip(f, v = 0.05, d = 0.16, at = 0) { if (!soundReady()) return; const c = music.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(music.fx); o.start(t); o.stop(t + d + 0.05); }

// put a thing back where it belongs
function* putBack(n) {
  const g = n.gear; if (g === 'none') return true; if (TRASH[g]) { yield* DO.bin(n); return n.gear === 'none'; } if (FOOD[g] && play.left > 0) { showToast(g === 'cup' ? 'Ly còn đầy mà, uống hết rồi tính tiếp nha!' : 'Ăn hết đã rồi tính tiếp nha!'); return false; }
  if (g === 'skates') { yield* DO.lace(n, false); if (n.gear !== 'skatesCarry') return false; } if (g === 'skis') yield* DO.skisOff(n);
  const back = { skatesCarry: [SKATE_SHELF, 'trả giày trượt'], skisCarry: [SKI_SPOTS, 'trả ván'], rod: [[RODS], 'trả cần câu'], book: [SHELF_SPOTS, 'cất sách lên kệ'], openbook: [SHELF_SPOTS, 'cất sách lên kệ'], tray: [TRAYS, 'trả khay'], fork: [TRAYS, 'trả khay'] }[n.gear];
  if (back) { const s = nearestOf(back[0]); if (!s) { showToast('Chỗ trả đồ đang có người, chờ chút nha.'); return false; } take(s); n.status = back[1]; if (!(yield* walk(n, s, 5))) { lost('chỗ trả đồ'); return false; } yield* hold(n, 0.9, 'reach', { at: front(s) }); unbook(n, s); showToast('Đã ' + back[1] + ' ✔️'); } setGear(n, 'none'); play.worn = play.food = play.eaten = false; return true;
}
// the list under "Làm gì?": the whole errand from wherever the visitor stands
const ERRANDS = {
  cocoa: DO.cocoa, snack: n => DO.snack(n), mail: DO.mail, deer: DO.deer, seek: DO.seek, arcade: DO.arcade,
  *skates(n) { yield* DO.skates(n); if (n.gear === 'skatesCarry') { yield* DO.lace(n, true); if (n.gear === 'skates') { yield* walk(n, { x: ICE_GATE.x, z: ICE_GATE.z }, 2.6); } } },
  *skis(n) { yield* DO.skis(n); if (n.gear === 'skisCarry') yield* DO.skiRun(n); }, *rod(n) { yield* DO.rod(n); if (n.gear === 'rod') yield* DO.fish(n); }, *candle(n) { yield* DO.candle(n); if (n.gear === 'candle') yield* DO.pray(n); },
  *book(n) { yield* DO.book(n); const s = n.gear === 'book' && nearestOf(STUDY_SEATS); if (s) { take(s); yield* playerSit(s); } }, *eat(n) { yield* DO.tray(n); if (n.gear === 'tray') yield* DO.serve(n); if (play.food) yield* DO.eat(n); }
};
function errand(k) {
  if (k === 'back') return player.gear === 'none' ? showToast('Tay đang trống mà') : begin(n => putBack(n)); if (k === 'lantern') { if (player.gear === 'lantern') return setGear(player, 'none'); if (player.gear !== 'none') return showToast('Tay đang cầm ' + (HOLDING[player.gear] || 'đồ') + ' rồi'); setGear(player, 'lantern'); return showToast('🏮 Xách đèn lồng đi dạo thôi'); }
  if (k === 'seek' && (seek.by || seek.asleep)) return showToast(seek.asleep ? 'Tín đang ngủ, mai lên chơi nha' : 'Tín đang chơi với người khác rồi');
  if (k === 'skates' && player.gear === 'skates' || k === 'skis' && player.gear === 'skis') return showToast('Đang mang sẵn rồi, đi trượt thôi!'); begin(function* (n) { if (n.gear !== 'none' && !(yield* putBack(n))) return; yield* ERRANDS[k](n); });
}
const EMOTES = { wave: ['👋', 'Vẫy tay'], cheer: ['🎉', 'Hoan hô'], dance: ['💃', 'Nhảy'], clap: ['👏', 'Vỗ tay'], sing: ['🎵', 'Hát'], throwBall: ['❄️', 'Ném tuyết'], photo: ['📸', 'Chụp hình'], rocket: ['🎆', 'Bắn một quả'] };
function emote(k) {
  const n = player; if (k === 'rocket') return shootRocket(); if (k === 'wave') { n.wave = 1.7; tellRoom('wave'); const w = witness(9); if (w) { w.wave = 1.5; heyPlayer(w, hello(w) || 'Chào {hey}!'); } return; } if (n.seat || n.locked) return showToast('Đứng dậy đã nha'); if ((k === 'photo' || k === 'throwBall' || k === 'clap') && n.gear !== 'none') return showToast('Tay đang cầm ' + (HOLDING[n.gear] || 'đồ') + ' rồi');
  begin(k === 'photo' || k === 'throwBall' ? DO[k] : m => hold(m, k === 'cheer' ? 3 : k === 'clap' ? 5 : 60, k), false);
}
function shootRocket(spec = null) { // one rocket behind the clock tower; friends in the room see the same one
  if (!spec) { if (time - play.rocket < 1.6) return; play.rocket = time; const r = Math.random; spec = { x: -34 + r() * 68, h: 40 + r() * 20, k: Math.floor(r() * 8), p: Math.floor(r() * PAIRS.length), d: r() * 6 - 3 }; tellRoom('rocket', spec); if (cam.pitch > 0.15 && !cam.indoor) lookUpFor(6); }
  const kind = ['ball', 'ring', 'willow', 'crackle', 'heart', 'star', 'tree', 'ball'][spec.k] || 'ball', p = PAIRS[spec.p] || PAIRS[0]; launch(spec.x, -54, spec.h, kind, FW[p[0]], FW[p[1]], 1.1, time, spec.d);
}
let gazeT = 0; function lookUpFor(s) { cam.touched = -99; lookUp(1.6); gazeT = s; }

// ---- what is possible here and now: [how much it matters, distance, label, action]
function choices() {
  const n = player, g = n.gear, out = [], free = g === 'none', add = (p, d, label, f, slot = '') => out.push({ p, d, label, f, slot }), at = (list, R) => { const s = nearestOf(list, R); return s ? dist2D(s, n) + 0.01 : 0; }; let d;
  if (n.locked) return out; const mate = npcs.filter(q => dist2D(q, n) < 2.9 && q.pose !== 'lie' && q.pose !== 'doze' && q.pose !== 'ski' && !q.chat).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0], talk = () => { if (mate) add(0, 5, '💬 Hỏi chuyện ' + mate.name, () => { if (mate.pose !== 'crouch') mate.wave = 0.9; heyPlayer(mate, '…'); say(mate, about(mate), 4.4); }, 'f'); };
  if (n.seat) {
    if (play.bite > 0) { add(9, 0, '‼️ GIẬT CẦN!', () => { play.hooked = true; }); return out; } if (n.pose === 'idle') return out;
    if (g === 'skatesCarry' && !play.worn && n.status.startsWith('đang xỏ')) { /* already at it */ } else if (g === 'skatesCarry' && !play.worn) add(3, 0, '⛸️ Xỏ giày trượt', () => { n.task = DO.lace(n, true); }, 'f'); else if (g === 'empty' && n.seat.table && n.seat.table.cup) add(3, 0, '🫗 Để ly lại trên bàn', () => { const T = n.seat.table; T.dirty = true; T.cup.visible = true; setGear(n, 'none'); play.held = 0; const c = npcs[1]; if (dist2D(c, n) < 14) heyPlayer(c, 'Để đó {me} dọn cho, lần sau bỏ thùng giúp {me} nha!', 3.2); else showToast('Để ly lại bàn, Nhân Viên Dọn sẽ tới gom'); }, 'f'); else talk();
    add(1, 0, '🧍 Đứng dậy', () => { if (play.grace <= 0) toggleSit(); }); return out;
  }
  if (n.task) return out; const lit = free && LITTER.filter(l => !l.by && dist2D(l, n) < 2).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0]; if (lit) add(8, 0, '🧹 Nhặt rác lên', () => begin(m => DO.pickUp(m, lit)));
  if (TRASH[g]) { if ((d = at(BINS.map(b => ({ x: b.x, z: b.z })), 4))) add(9, d, '♻️ Bỏ ' + TRASH[g] + ' vô thùng', () => begin(DO.bin)); else add(4, 0, '🙈 Thả xuống đất', () => begin(DO.litter), 'f'); }
  if (free) {
    if ((d = at(CAFE_LINE.map(s => ({ x: s.x, z: s.z })), 2.8))) add(6, d, '☕ Mua ly cacao', () => begin(DO.cocoa));
    for (const S of STALLS) if ((d = at(S.line.map(s => ({ x: s.x, z: s.z })), 2.5))) { if (S.shut) add(6, d, '🌙 Quầy đang đóng cửa', () => showToast('Người bán đi nghỉ rồi, lát quay lại nha.')); else { add(6, d, S.kind ? '🌭 Mua xúc xích' : '🌰 Mua hạt dẻ', () => begin(m => DO.snack(m, S))); if (!S.kind) add(6, d + 0.1, '🍪 Mua bánh gừng', () => begin(m => DO.snack(m, S, 'ginger')), 'f'); } }
    for (const [list, R, label, f] of [[SKATE_SHELF, 2.4, '⛸️ Lấy giày trượt', DO.skates], [SKI_SPOTS, 2.6, '🎿 Lấy ván trượt', DO.skis], [[RODS], 2.4, '🎣 Lấy cần câu', DO.rod], [CANDLE_SPOTS, 2.4, '🕯️ Lấy cây nến', DO.candle], [SHELF_SPOTS, 1.7, '📚 Mượn sách', DO.book], [TRAYS, 2.4, '🍽️ Lấy khay cơm', DO.tray], [[MAILBOX], 2.3, '💌 Gửi thiệp Noel', DO.mail], [FEED_SPOTS, 3, '🦌 Cho nai ăn', DO.deer], [SNOW_SPOTS, 2.2, '⛄ Đắp người tuyết', DO.snowman], [[TELESCOPE], 1.7, '🔭 Nhìn ống nhòm', DO.scope], [ARCADE_SPOTS, 1.6, '🎮 Chơi một ván', DO.arcade], [DECKS, 1.8, '💿 Nghe đĩa than', DO.vinyl]]) if ((d = at(list, R))) add(5, d, label, () => begin(f));
    if (!seek.by && !seek.asleep && (d = at([SEEK_BASE], 3))) add(5, d, '🙈 Trốn tìm với Tín', () => begin(DO.seek));
  }
  if (g === 'skatesCarry') { if (!play.worn && (d = at(SKATE_SEATS, 8))) add(6, d, '⛸️ Ngồi xỏ giày', () => begin(m => DO.lace(m, true))); if ((d = at(SKATE_SHELF, 9))) add(play.worn ? 7 : 2, d, '↩️ Trả giày lên kệ', () => begin(m => putBack(m)), play.worn ? '' : 'f'); }
  if (g === 'skates') { if (onIce(n)) { add(6, 0, '⛸️ Trượt vòng quanh hồ', () => begin(DO.skateRound)); add(5, 0, '🌀 Xoay một vòng', () => begin(DO.spin), 'f'); } else if ((d = at(SKATE_SEATS, 7))) { add(5, d, '👟 Ngồi cởi giày', () => begin(m => DO.lace(m, false)), 'f'); add(6, d, '⛸️ Ra hồ trượt', () => begin(DO.skateRound)); } }
  if (g === 'skisCarry') { if ((d = at([{ x: TOW_ENTRY.x, z: TOW_ENTRY.z }], 9))) add(7, d, '🚡 Đi cáp kéo rồi đổ đèo', () => begin(DO.skiRun)); if ((d = at(SKI_SPOTS, 3.4))) add(6, d, '↩️ Trả ván', () => begin(m => putBack(m)), 'f'); else add(2, 9, '🎿 Xỏ ván tại chỗ', () => begin(DO.skisOn), 'f'); } if (g === 'skis') add(3, 0, '🎿 Tháo ván', () => begin(DO.skisOff));
  if (g === 'rod') { if ((d = at(FISHING.map(f => f.seat), 16))) add(6, d, '🎣 Ngồi câu', () => begin(DO.fish)); if ((d = at([RODS], 5))) add(5, d, '↩️ Trả cần câu', () => begin(m => putBack(m)), 'f'); }
  if (g === 'candle') { if ((d = at(PRAY_SPOTS, 9))) add(6, d, '🙏 Thắp nến ước nguyện', () => begin(DO.pray)); add(3, 0, '✨ Thả đèn ước', () => begin(DO.wish), 'f'); }
  if (g === 'book' && (d = at(SHELF_SPOTS, 2))) add(4, d, '↩️ Cất sách lên kệ', () => begin(m => putBack(m)), 'f');
  if (g === 'tray') { if (play.eaten) { if ((d = at(TRAYS, 12))) add(7, d, '↩️ Trả khay', () => begin(m => putBack(m))); } else if (play.food) { if ((d = at(HALL_SEATS, 12))) add(7, d, '🪑 Bưng ra bàn ăn', () => begin(DO.eat)); } else if ((d = at(BUFFET, 9))) add(7, d, '🍗 Chọn món', () => begin(DO.serve)); }
  if (g !== 'tray' && g !== 'skis' && g !== 'skates' && g !== 'rod') { const s = nearestOf(SEATS.filter(q => q.ap), FOOD[g] || g === 'book' ? 7 : 3.2); if (s) add(FOOD[g] || g === 'book' ? 6 : 2, dist2D(s, n), g === 'cup' ? '☕ Ngồi xuống uống' : FOOD[g] ? '😋 Ngồi xuống ăn' : g === 'book' ? '📖 Ngồi đọc sách' : '🪑 Ngồi xuống', () => goSit(s)); }
  talk(); return out;
}
function updatePlay(dt) { // called every frame after the visitor has moved
  const n = player, g = n.gear; play.grace -= dt; if (gazeT > 0 && (gazeT -= dt) <= 0 && !show12.on) lookDown();
  if (FOOD[g] && play.left > 0 && (n.seat ? n.pose === 'sip' || n.pose === 'nibble' : !n.task && n.sp < 0.2)) { play.left -= dt; if (play.left <= 0) { const c = g === 'cup'; setGear(n, c ? 'empty' : g === 'ginger' ? 'none' : 'wrap'); play.held = 0; showToast(c ? '☕ Hết ly rồi, ấm cả người! Nhớ bỏ ly vô thùng rác nha' : g === 'ginger' ? '🍪 Hết bánh rồi, ngon ghê!' : '😋 Ăn hết rồi! Nhớ bỏ giấy gói vô thùng nha'); } }
  if (TRASH[g]) { const h = play.held; play.held += dt; if (h < 45 && play.held >= 45 || h < 160 && play.held >= 160) showToast(`Vẫn còn cầm ${TRASH[g]} trên tay kìa, thùng rác gần nhất cách ${Math.round(dist2D(nearestBin(n), n) * 0.8)} m`); }
  if (g !== 'none' && FOOD[g] && n.seat && n.seat.tag === 'picnic' && rnd() < dt * 0.05) crumbs.push({ x: n.x, z: n.z + 1.6, t: 30 });
  if (play.hunt > 0) { play.hunt -= dt; if (seek.spot && dist2D(n, seek.spot) < 2.5) { play.hunt = 0; seek.found = true; seek.by = n; say(n, 'Thấy Tín rồi nha!', 2.4); showToast('🎉 Bắt được Tín rồi!'); setTimeout(() => { if (seek.by === player) { seek.by = null; seek.on = false; } }, 1200); begin(m => hold(m, 2.4, 'cheer'), false); } else if (play.hunt <= 0 || dist2D(n, SEEK_BASE) > 46) { play.hunt = 0; seek.by = null; seek.on = false; showToast('Tín trốn kỹ quá, lần sau tìm tiếp nha!'); } }
  if (!n.seat && !n.locked && onIce(n) && g !== 'skates' && n.drive && n.sp > 5.6) { play.run += dt; if (play.run > 0.45) { play.run = 0; n.vx = n.vz = 0; n.pose = 'floor'; n.anchored = true; n.task = (function* () { n.anchored = true; say(n, pick(['Úi, trơn quá!', 'Ối! Té rồi…']), 2.2); yield* hold(n, 1.7, 'floor'); n.anchored = false; if (rnd() < 0.5) showToast('Băng trơn lắm, lấy giày trượt ở kệ bên hồ nha ⛸️'); })(); } } else play.run = Math.max(0, play.run - dt * 2);
  play.t -= dt; if (play.t > 0 && play.bite <= 0) return; play.t = 0.16; const L = choices().sort((a, b) => b.p - a.p || a.d - b.d), e = L.find(q => q.slot !== 'f'), f = L.find(q => q !== e && q.slot === 'f') || null; play.acts = [e, f]; [['act-e', e], ['act-f', f]].forEach(([id, a]) => { const b = $(id), t = a ? a.label : ''; if (b.lastChild.textContent !== t) b.lastChild.textContent = t; b.hidden = !a; b.classList.toggle('hot', !!a && a.p === 9); });
  const note = n.status && (n.task || n.seat) ? n.status : play.hunt > 0 ? `đi tìm Tín, còn ${Math.ceil(play.hunt)} giây` : FOOD[g] && play.left > 0 ? `${HOLDING[g]} còn ${Math.max(5, Math.round(play.left / FOOD[g] * 20) * 5)}%` : ''; if ($('act-note').textContent !== note) $('act-note').textContent = note; $('prompt').classList.toggle('show', !!(e || f || note));
}
function act(i) { const a = play.acts[i]; if (a) { a.f(); play.t = 0; } else if (i === 0 && !player.locked && !(player.task && !player.seat)) toggleSit(); }
