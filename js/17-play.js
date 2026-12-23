'use strict';
// =========================================================
// 17. WHAT THE VISITOR CAN DO: buy a cocoa and sit down with it, throw the cup away (or forget to), borrow skates,
//     skis, a rod, a book... Everything uses the same places, queues and staff as the villagers do.
//     choices() lists what makes sense right here and now; the bar at the bottom shows the best two (E and F).
// =========================================================
const HOLDING = { empty: 'ly giấy rỗng', wrap: 'giấy gói', skatesCarry: '⛸️ đôi giày trượt', skates: '⛸️ giày trượt', skisCarry: '🎿 bộ ván', skis: '🎿 ván trượt', rod: '🎣 cần câu', candle: '🕯️ cây nến', lantern: '🏮 đèn lồng', book: '📖 cuốn sách', openbook: '📖 đang đọc sách', tray: '🍽️ khay cơm', trayDone: '🍽️ khay ăn xong', fork: '🍗 đang ăn', letter: '💌 thiệp', hay: '🌾 cỏ khô', phone: '📸 chụp hình', snowball: '❄️' };
for (const g in GOODS) HOLDING[g] = GOODS[g].i + ' ' + GOODS[g].n;
const CAFE_MENU = ['cup', 'coffee', 'tea', 'cider', 'cake', 'ginger', 'candy', 'pretzel'], STALL_MENU = [['nuts', 'ginger', 'candy', 'pretzel'], ['bun', 'soup', 'pretzel', 'cider']], HALL_MENU = ['tea', 'cider', 'coffee', 'cup'], cap = s => s[0].toUpperCase() + s.slice(1);
const FOOD = {}, MEAL = 42, STAFF_CLEAN = [1, 26, 27]; for (const g in GOODS) FOOD[g] = GOODS[g].s;
const play = { left: 0, held: 0, food: false, eaten: false, drink: '', meal: 0, table: null, worn: false, bite: 0, hooked: false, grace: 0, fish: 0, best: 0, hunt: 0, scope: false, acts: [], t: 0, run: 0, rocket: -9, binned: 0 };
const clockLeft = s => s >= 60 ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : Math.ceil(s) + ' giây';
const nearestOf = (list, R = 1e9) => { let b = null, bd = R; for (const s of list) { if (s.by && s.by !== player) continue; const d = dist2D(s, player); if (d < bd) { bd = d; b = s; } } return b; };
const take = s => { s.by = player; if (!player.booked.includes(s)) player.booked.push(s); return s; };
// What villagers answer. In a friend's room they live on the host's computer, so only the name of the line travels
const HEY = {
  bin: ['{hey} bỏ đúng chỗ, giỏi ghê!', 'Bỏ đúng thùng, làng sạch hẳn!'], binStaff: ['Cảm ơn {hey} nha, đỡ cho {me} quá!'], litter: ['{hey} ơi, thùng rác ở ngay kia kìa!', 'Ơ, {you} làm rơi gì kìa!'], cupLeft: ['Để đó {me} dọn cho nha {you}!', '{you} cứ để đó, lát {me} gom.'],
  serve: ['Ăn nhiều vô nha {you}!', 'Nhớ lấy nước nóng uống kèm nha {you}!'], hitBy: ['Ơ, ai ném vậy?', '{hey} ném trúng {me} rồi nha!', 'Úi! Suýt trúng đầu.'], hoop: ['Vô thùng luôn! Hay ghê {hey}!'], jump: ['Woa, {hey} bay cao ghê!', 'Đẹp! Làm lại coi {hey}!'], crash: ['{you} có sao không?', 'Đứng dậy đi {hey}, trượt tiếp!'], hello: ['Chào {hey}!']
};
function heyPlayer(n, key, to = player) { if (net.guest) return tellHost('hey', [n.id, key]); if (n.chat || n.pose === 'lie' || !has(HEY, key)) return; n.lookAt = to; n.lookT = 3; if (key === 'hello') { n.wave = 1.5; return say(n, hello(n, to) || fill('Chào {hey}!', n, to), 2.8); } say(n, fill(pick(HEY[key]), n, to), 2.8); }
function askPlayer(n, to = player) { if (net.guest) return tellHost('ask', n.id); if (n.chat || n.pose === 'lie') return; n.lookAt = to; n.lookT = 4; if (n.pose !== 'crouch') n.wave = 0.9; say(n, about(n, to), 4.4 + (n.name === 'Tín' ? 1 : 0)); }
const witness = R => npcs.filter(q => !q.baby && !q.chat && !q.speech && q.pose !== 'lie' && q.pose !== 'doze' && dist2D(q, player) < R).sort((a, b) => dist2D(a, player) - dist2D(b, player))[0];

// ---- running one thing at a time
function letGo(n) { const hunting = play.hunt > 0; freeAll(n); if (hunting) { seek.by = n; seek.on = true; } } // a game of hide and seek goes on while they walk around
function stopTask() { // walking off in the middle: give back the place in the queue, the seat, the machine
  const n = player; if (n.locked) return false; n.task = null; n.wantSeat = null; if (!n.seat) n.anchored = false; letGo(n); n.pose = 'idle'; n.floor = null; n.pitch = n.lean = n.lift = 0; n.throwK = 0; n.bite = n.catch = false; n.status = ''; play.bite = 0; if (['letter', 'hay', 'snowball', 'phone'].includes(n.gear)) setGear(n, 'none'); endMeal(); if (n.gear === 'openbook') setGear(n, 'book');
  if (play.scope) leaveScope(); return true;
}
function leaveScope() { if (!play.scope) return; play.scope = false; cam.fresh = false; if (cam.mode === 'follow') cam.follow = player; if (upClose()) cam.tween = null; syncMouse(); }
function begin(gen, look = true) { // gen: a function that returns the script
  const n = player; if (hooves()) return; if (n.locked) return showToast('Đang trên cáp kéo, chờ tới đỉnh đã!'); if (n.seat && n.pose === 'idle') return; stopNav(n); if (look) { settle(); setFollow(n); } const seated = n.seat; if (!seated) stopTask(); else if (n.ride && TRAIN.stop < 0) showToast(`Tới ${STOPS[TRAIN.to]} mình xuống rồi đi liền nha`);
  n.task = (function* () { if (seated) yield* leaveSeat(); yield* gen(n); n.status = ''; letGo(n); if (!n.seat) n.anchored = false; })();
}
function* leaveSeat() { const s = player.seat, g = player.gear; if (g === 'openbook') setGear(player, 'book'); player.bite = player.catch = false; play.bite = 0; endMeal(); yield* playerStand(); if (s && s.by === player) s.by = null; letGo(player); player.status = ''; }
function endMeal() { // getting up in the middle of a meal: the plate goes back on the tray, what is left of it too
  if (!play.table) return; const n = player; play.table.visible = false; play.table = null; n.meal = null; play.food = play.meal > 3; play.eaten = !play.food; setGear(n, play.food ? 'tray' : 'trayDone');
}

// ---- put down, throw, pick up: at any moment, whatever it is and however much is left of it
const PLAIN = { openbook: 'book', fork: 'tray', skates: 'skatesCarry', skis: 'skisCarry' }, layable = g => !!(GOODS[g] || TRASH[g] || HOMES[g] || PLAIN[g]), nameOf = g => TRASH[g] || (GOODS[g] ? GOODS[g].n : (HOLDING[g] || 'đồ').replace(/^\S+ (?=\p{L})/u, m => /\p{L}/u.test(m) ? m : ''));
const heldState = g => GOODS[g] ? { left: Math.round(play.left) } : g === 'tray' ? { food: play.food ? 1 : 0, eaten: play.eaten ? 1 : 0, drink: play.drink, meal: Math.round(play.meal) } : {};
function wear(gear, st = {}) { setGear(player, gear); play.held = 0; play.left = GOODS[gear] ? st.left || GOODS[gear].s : 0; play.food = !!st.food; play.eaten = !!st.eaten; play.drink = st.drink && GOODS[st.drink] ? st.drink : ''; play.meal = st.meal || 0; play.worn = false; }
function putItem(o) { if (!net.guest) return addItem({ ...o, own: player }); tellHost('put', { ...o, own: undefined }); const it = addItem({ ...o, x: r2(o.x), z: r2(o.z), id: 9e8 + (play.ghosts = (play.ghosts || 0) + 1) % 1e6 }); it.ghost = 1; } // a guest sees it at once; the host's copy takes its place a moment later
function emptyHands() { setGear(player, 'none'); play.held = play.left = play.meal = 0; play.food = play.eaten = play.worn = false; play.drink = ''; }
function layDown(quiet = false) { // G: on the table in front, or on the ground
  const n = player; if (n.hoof) return; if (n.ride) return quiet ? false : showToast('Đang ngồi trên tàu, xuống ga rồi đặt nha'); let g = n.gear; if (g === 'none') { const it = nearItem(n.seat ? 1.7 : 2.4); return it ? begin(m => DO.pickUp(m, it), false) : quiet ? false : showToast('Tay đang trống, xung quanh cũng không có gì để nhặt'); }
  if (n.locked) return showToast('Đang trên cáp kéo, chờ tới đỉnh đã!'); if (!layable(g)) return showToast('Đang dùng dở, xong là cất liền'); if (g === 'skates' || g === 'skis') { if (n.seat) return; return begin(function* (m) { yield* takeOff(m); layDown(quiet); }, false); }
  if (g === 'fork' || play.table) { endMeal(); g = n.gear; } if (g === 'openbook') g = 'book'; const st = heldState(g), p = placeSpot(n), what = nameOf(g), seat = n.seat; emptyHands(); putItem({ gear: g, x: p.x, z: p.z, y: p.y, yaw: n.yaw, st, lie: p.on || GOODS[g] || g === 'tray' || g === 'trayDone' ? 0 : 1 }); blip(210, 0.04, 0.08); if (seat && n.pose !== 'idle') { n.bite = n.catch = false; play.bite = 0; n.task = sitting(seat); } play.t = 0;
  if (!quiet) showToast(p.on ? `Đã đặt ${what} lên bàn. G để cầm lại` : `Đã đặt ${what} xuống đất. G để nhặt lại`); if (TRASH[g] && !quiet) { const c = npcs[1], w = p.on ? dist2D(c, n) < 14 && c : witness(14); if (w) heyPlayer(w, p.on ? 'cupLeft' : 'litter'); } return true;
}
function* takeOff(n) { const ski = n.gear === 'skis'; n.status = ski ? 'đang tháo ván' : 'đang cởi giày trượt'; yield* hold(n, 1.1, 'pat'); setGear(n, ski ? 'skisCarry' : 'skatesCarry'); play.worn = !ski; }
function throwIt() { // X: into a bin if one is ahead, at somebody, or just away. A full cup does not survive it
  const n = player; if (hooves()) return; if (n.ride) return showToast('Đừng ném đồ trên tàu nha 😅'); let g = n.gear; if (g === 'none') return emote('throwBall'); if (n.locked) return; if (g === 'skates' || g === 'skis') return showToast('Đang mang dưới chân, bấm G để cởi ra trước'); if (!layable(g)) return showToast('Đang dùng dở, xong là cất liền'); if (play.table || g === 'fork') { endMeal(); g = n.gear; } if (g === 'openbook') g = 'book';
  const far = GOODS[g] || TRASH[g] ? 6.5 : 3.4, ahead = (q, R, w) => { const d = dist2D(q, n); return d > 0.8 && d < R && Math.abs(wrapAngle(Math.atan2(q.x - n.x, q.z - n.z) - n.yaw)) < w; }, junk = GOODS[g] || TRASH[g], bin = junk && BINS.filter(b => ahead({ x: b.fx, z: b.fz }, 8, 0.4)).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0], foe = !bin && junk && npcs.filter(q => q.pose !== 'lie' && ahead(q, 7, 0.3)).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0];
  const spill = isDrink(g) && play.left > 1, st = spill ? {} : heldState(g), gear = spill ? 'empty' : g, go = () => { const from = [n.x + Math.sin(n.yaw) * 0.3, (n.y || 0) + 1.7 * n.rig.size, n.z + Math.cos(n.yaw) * 0.3], p = bin ? { x: bin.fx, z: bin.fz, y: groundY(bin.fx, bin.fz) + 0.9 } : foe ? { x: foe.x - Math.sin(n.yaw) * 0.5, z: foe.z - Math.cos(n.yaw) * 0.5, y: groundY(foe.x, foe.z) } : placeSpot(n, far); emptyHands(); putItem({ gear, x: p.x, z: p.z, y: p.y, yaw: Math.random() * 6, st, lie: 1, from, gone: bin ? 1 : 0 }); blip(300, 0.05, 0.12);
    if (bin) { play.binned++; showToast('🏀 Vô thùng luôn, quá đẹp!'); const w = witness(12); if (w) heyPlayer(w, 'hoop'); } else if (foe) { heyPlayer(foe, 'hitBy'); showToast(spill ? 'Đổ hết trơn, mà trúng người ta rồi kìa 😅' : 'Trúng người ta rồi kìa 😅'); } else showToast(spill ? `💦 Đổ hết ${GOODS[g].n} rồi! Lao công sẽ tới dọn` : junk ? 'Bay cái vèo… lao công sẽ tới dọn' : `Ném ${nameOf(g)} ra xa rồi, lát có người mang trả về chỗ`); play.t = 0; };
  if (n.seat || n.task || n.drive || n.nav) { const s = n.seat; go(); if (s && n.pose !== 'idle') { n.bite = n.catch = false; play.bite = 0; n.task = sitting(s); } return; }
  begin(function* (m) { let t = 0, gone = false; while (t < 0.75) { t += m.dt; m.throwK = t < 0.3 ? 0 : Math.min(1, (t - 0.3) / 0.25); m.pose = 'throwing'; if (t > 0.42 && !gone) { gone = true; go(); } yield; } m.throwK = 0; m.pose = 'idle'; }, false);
}
const nearItem = R => ITEMS.filter(q => !q.by && !q.fly && !q.gone && !q.ghost && dist2D(q, player) < R && Math.abs(q.y - (player.y || 0)) < 1.8).sort((a, b) => dist2D(a, player) - dist2D(b, player))[0];
function* grab(n, it) { // in a friend's room the host decides who was first
  if (!ITEMS.includes(it)) return false; if (net.guest) { net.got = null; tellHost('take', it.id); let t = 0; while (t < 2.5 && !(net.got && net.got.id === it.id)) { t += n.dt; yield; } if (!net.got || net.got.id !== it.id || !net.got.ok) return false; } if (ITEMS.includes(it)) takeItem(it); wear(it.gear, it.st); return true;
}

const lost = what => { showToast('Chưa tới được ' + what + ', thử lại nha.'); };
function* fetchAt(n, spots, gear, doing, what) { // walk to a shelf, reach out, have the thing in hand
  const s = nearestOf(spots); if (!s) { showToast('Đang có người đứng đó, chờ chút nha.'); return false; } take(s); n.status = doing; if (!(yield* walk(n, s, 5))) { lost(what); return false; } yield* hold(n, 0.9, 'reach', { at: front(s) }); setGear(n, gear); unbook(n, s); return true;
}

// ---- things to do
const DO = {
  *cocoa(n, item = 'cup') {
    if (npcs[0].fest) return showToast('Barista cũng ra ngắm pháo hoa rồi, lát quay lại nha ☕🎆'); n.status = 'đi tới quầy Sảnh Cacao'; if (cafe.line.length >= CAFE_LINE.length) return showToast('Quầy đang đông, chờ vơi bớt đã nha.'); if (n.x > -30.5 && !(yield* walk(n, { x: CAFE_DOOR.x, z: CAFE_DOOR.z }, 5.4))) return lost('quán'); if (!(yield* queue(n, cafe.line, CAFE_LINE))) return showToast('Quầy đang đông, chờ vơi bớt đã nha.');
    if (!(yield* orderCocoa(n, item))) return showToast('Barista đang bận tay quá, thử lại lát nữa nha.'); wear(item); blip(740, 0.05); showToast(`${GOODS[item].i} ${cap(GOODS[item].n)} của bạn đây! Ngồi xuống ${isDrink(item) ? 'uống' : 'ăn'} (E), hoặc cầm đi đâu cũng được`);
  },
  *snack(n, S, item) {
    S = S || STALLS.filter(q => !q.shut && (!item || STALL_MENU[q.kind].includes(item))).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0]; if (!S || S.shut) return showToast('Quầy đang đóng cửa, lát quay lại nha.'); let p = nearestOf(S.line); if (!p) { showToast('Quầy đang có khách, chờ chút nha.'); return; } take(p); n.status = 'đi tới quầy hàng'; if (!(yield* walk(n, p, 5))) return lost('quầy');
    n.status = 'chờ tới lượt'; if (!(yield* hold(n, 30, 'idle', { at: front(p), until: () => !S.order }))) return showToast('Người bán đang bận quá.'); item = item || STALL_MENU[S.kind][0]; if (!(yield* orderSnack(n, S, p, item))) return showToast('Người bán đang bận quá.'); wear(item); blip(740, 0.05); showToast(`Mua được ${GOODS[item].n} ${GOODS[item].i}! Ngồi xuống ${isDrink(item) ? 'uống' : 'ăn'} cho ngon (E)`);
  },
  *bin(n) {
    const g0 = n.gear, what = nameOf(g0), B = nearestBin(n); n.status = 'mang ' + what + ' đi bỏ thùng ♻️'; for (let i = 0; i < 5; i++) { if (!(yield* walk(n, B, 4.6))) return lost('thùng rác'); if (dist2D(n, B) < 0.6) break; yield* hold(n, 0.8, 'idle', { at: front(B) }); }
    yield* hold(n, 0.7, 'reach', { at: front(B) }); emptyHands(); play.binned++; blip(150, 0.09, 0.12); showToast(GOODS[g0] ? '♻️ Bỏ ' + what + ' rồi, hơi tiếc nha 😅' : '♻️ Bỏ ' + what + ' đúng chỗ rồi, làng sạch đẹp!'); const c = STAFF_CLEAN.map(i => npcs[i]).filter(q => q && !q.speech && dist2D(q, n) < 22)[0]; if (c) heyPlayer(c, 'binStaff'); else { const w = witness(9); if (w && Math.random() < 0.6) heyPlayer(w, 'bin'); }
  },
  *pickUp(n, it) {
    it.by = n; const seated = n.seat, high = () => it.y - (n.y || 0) > 0.45; n.status = 'nhặt ' + nameOf(it.gear); if (!seated && dist2D(it, n) > 1.3 && !(yield* walk(n, { x: it.x, z: it.z }, 4)) && dist2D(it, n) > 2) { if (it.by === n) it.by = null; return showToast('Không với tới chỗ đó được.'); }
    yield* hold(n, 0.55, high() ? 'reach' : 'pat', { at: it }); if (it.by === n) it.by = null; if (yield* grab(n, it)) { blip(420, 0.04, 0.08); showToast(TRASH[it.gear] ? 'Nhặt lên rồi, giờ bỏ vô thùng thôi ♻️' : `Đã cầm ${nameOf(it.gear)}` + (GOODS[it.gear] && !high() && it.lie ? ', phủi tuyết cái đã 😅' : '')); } else showToast('Có người nhặt trước mất rồi.');
  },
  *skates(n) { if (!(yield* fetchAt(n, SKATE_SHELF, 'skatesCarry', 'đi lấy giày trượt ⛸️', 'kệ giày'))) return; wear('skatesCarry'); showToast('⛸️ Có giày rồi, ngồi ghế bên cạnh xỏ vô nha (E)'); },
  *lace(n, on) {
    if (!n.seat) { const s = nearestOf(SKATE_SEATS); if (!s) return showToast('Ghế xỏ giày đang có người ngồi.'); take(s); n.status = 'ra ghế xỏ giày'; if (!(yield* sitOn(n, s, 'laces'))) return lost('ghế'); setSitButton(); }
    n.status = on ? 'đang xỏ giày trượt' : 'đang cởi giày trượt'; yield* hold(n, 2.4, 'laces'); setGear(n, on ? 'skates' : 'skatesCarry'); yield* hold(n, 1, 'laces'); if (on) play.worn = true; yield* leaveSeat(); showToast(on ? '⛸️ Buộc chặt rồi! WASD để trượt, Space để nhảy' : 'Cởi giày rồi. Trả lên kệ, hoặc bấm G đặt xuống đâu cũng được');
  },
  *skateRound(n) { // round the lake on a free lane until a key is pressed
    const lane = nearestOf(RINK.lanes.filter(l => !l.by)) || RINK.lanes.find(l => !l.by); if (!lane) return showToast('Hồ đang đông, tự trượt bằng WASD nha.'); take(lane); if (!onIce(n) && !(yield* walk(n, { x: ICE_GATE.x, z: ICE_GATE.z }, 2.6))) return lost('hồ'); n.status = 'đang trượt vòng quanh hồ ⛸️'; n.anchored = true; const sx = n.x, sz = n.z; let a = Math.atan2((n.z - RINK.z) / lane.rz, (n.x - RINK.x) / lane.rx), t = 0, v = 0.8, spin = between(9, 14), sp = 0;
    for (;;) { t += n.dt; if (sp > 0) { sp -= n.dt; v = damp(v, 0.5, 3, n.dt); n.pose = 'spin'; n.yaw += 9.5 * n.dt; } else { v = damp(v, 5, 1.1, n.dt); n.pose = 'skate'; if ((spin -= n.dt) <= 0) { spin = between(10, 16); sp = 1.7; } } a += v * n.dt / Math.hypot(lane.rx * Math.sin(a), lane.rz * Math.cos(a)); const k = smooth(Math.min(1, t / 2.4)), x = lerp(sx, RINK.x + Math.cos(a) * lane.rx, k), z = lerp(sz, RINK.z + Math.sin(a) * lane.rz, k), dx = x - n.x, dz = z - n.z; if (sp <= 0 && Math.hypot(dx, dz) > 1e-4) n.yaw += wrapAngle(Math.atan2(dx, dz) - n.yaw) * Math.min(1, n.dt * 6); n.x = x; n.z = z; yield; }
  },
  *park(n) { if (!onIce(n) && !(yield* walk(n, { x: ICE_GATE.x, z: ICE_GATE.z }, 2.6))) return lost('hồ'); n.status = 'trượt qua công viên băng ⛸️'; n.anchored = true; if (n.x < 58) yield* skateAlong(n, PARK_IN, 6.4); n.anchored = false; showToast('🧊 Tới công viên băng! WASD trượt, Space nhảy. Leo lên đỉnh dốc (E) rồi lao xuống bệ phóng nha'); },
  *climb(n) { n.status = 'đang leo lên đỉnh dốc 🥾'; if (n.x < ICEPARK.foot - 2 && !(yield* walk(n, CLIMB[0], 5))) return lost('chân dốc'); for (const p of CLIMB) if (p.x > n.x - 1) if (!(yield* walk(n, p, 3.4))) return lost('đỉnh dốc'); n.yaw = -Math.PI / 2; showToast('🚩 Bấm E để lao xuống, hoặc tự trượt bằng WASD. Bay lên rồi bấm Space để xoay'); },
  *run(n) { n.status = 'lao dốc! 🚀'; n.anchored = true; yield* downRun(n); n.anchored = false; }, // the visitor steers nothing here, Space still turns in the air
  *spin(n) { let t = 0; while (t < 1.7) { t += n.dt; n.yaw += 9.5 * n.dt; n.pose = 'spin'; yield; } n.pose = 'idle'; },
  *skis(n) { if (yield* fetchAt(n, SKI_SPOTS, 'skisCarry', 'đi lấy ván 🎿', 'trạm ván')) showToast('🎿 Vác ván ra cáp kéo bên trái, lên đỉnh rồi đổ đèo!'); },
  *skiRun(n) { if (!(yield* skiRun(n))) lost('cáp kéo'); else showToast('🏁 Tới chân dốc rồi! Trượt nữa hay trả ván đây?'); },
  *skisOn(n) { n.status = 'đang xỏ ván'; yield* hold(n, 1.5, 'pat'); setGear(n, 'skis'); }, *skisOff(n) { yield* takeOff(n); }, *skatesOff(n) { yield* takeOff(n); },
  *rod(n) { if (yield* fetchAt(n, [RODS], 'rod', 'đi lấy cần câu 🎣', 'kệ cần câu')) showToast('🎣 Ra ghế cạnh lỗ băng ngồi câu nha (E)'); },
  *fish(n) {
    const seat = nearestOf(FISHING.map(f => f.seat)), f = FISHING.find(q => q.seat === seat); if (!f) return showToast('Chỗ câu nào cũng có người ngồi rồi.'); take(seat); n.status = 'ra chỗ câu'; if (!(yield* sitOn(n, seat, 'fish'))) return lost('chỗ câu'); setSitButton(); showToast('🎣 Ngồi yên chờ phao nhúc nhích, thấy cá cắn thì bấm E thật nhanh!');
    for (;;) {
      n.status = 'đang câu, chờ cá cắn…'; yield* hold(n, 4 + Math.random() * 9, 'fish'); n.bite = true; play.hooked = false; play.bite = 2; blip(520, 0.06, 0.08); blip(680, 0.05, 0.08, 0.1); while (play.bite > 0 && !play.hooked) { play.bite -= n.dt; n.pose = 'fish'; yield; } play.bite = 0; play.grace = 1.6;
      if (play.hooked) { n.catch = true; const k = pick(['cá hồi con', 'cá chép bạc', 'cá rô băng', 'cá thu lạc đường', 'chiếc ủng cũ']), boot = k === 'chiếc ủng cũ'; if (!boot) { play.fish++; if (net.guest) tellHost('fish', FISHING.indexOf(f)); else { f.caught = Math.min(3, f.caught + 1); showCatch(f); } } showToast(boot ? '🥾 Ơ… câu được chiếc ủng cũ!' : `🐟 Được một con ${k}! Tổng cộng ${play.fish} con`); blip(880, 0.05, 0.25, 0.05); n.status = boot ? 'câu được chiếc ủng 😅' : 'câu được cá rồi! 🐟'; yield* hold(n, 2.6, 'fish'); } else { showToast('Sổng mất rồi, giật chậm một nhịp…'); yield* hold(n, 1, 'fish'); } n.bite = n.catch = false;
    }
  },
  *candle(n) { if (yield* fetchAt(n, CANDLE_SPOTS, 'candle', 'đi lấy nến 🕯️', 'bàn nến')) showToast('🕯️ Tới trước bệ thờ rồi thắp nến ước nguyện (E)'); },
  *pray(n) { const p = nearestOf(PRAY_SPOTS); if (!p) return showToast('Trước đền đang đông, chờ chút nha.'); take(p); n.status = 'tới trước bệ thờ'; if (!(yield* walk(n, p, 2.6))) return lost('đền'); yield* hold(n, 1.3, 'bow', { at: SHRINE }); n.status = 'đang ước nguyện 🙏'; yield* hold(n, 5, 'pray', { at: SHRINE }); releaseLantern(n.x, n.z); setGear(n, 'none'); tellRoom('wish'); n.status = 'nhìn đèn ước bay lên ✨'; showToast('✨ Đèn ước đã bay lên'); yield* hold(n, 3, 'look', { at: SHRINE }); },
  *wish(n) { yield* hold(n, 0.7, 'give'); releaseLantern(n.x, n.z); setGear(n, 'none'); tellRoom('wish'); showToast('✨ Đã thả một đèn ước lên trời'); yield* hold(n, 1.6, 'idle'); },
  *book(n) { if (yield* fetchAt(n, SHELF_SPOTS, 'book', 'đi tìm sách 📚', 'kệ sách')) showToast('📖 Mượn được sách rồi, kiếm ghế ngồi đọc nha (E)'); },
  *tray(n) { if (yield* fetchAt(n, TRAYS, 'tray', 'đi lấy khay 🍽️', 'chỗ lấy khay')) wear('tray'), showToast('🍽️ Có khay rồi, qua quầy chọn món với nước uống (E)'); },
  *serve(n, drink = 'tea') { const b = nearestOf(BUFFET); if (!b) return showToast('Quầy món đang có người, chờ chút nha.'); take(b); n.status = 'đang chọn món'; if (!(yield* walk(n, b, 4))) return lost('quầy món'); yield* hold(n, 2.6, 'look', { at: front(b) }); play.food = true; play.eaten = false; play.meal = MEAL; play.drink = drink; const c = npcs.find(q => q.name === 'Bếp Trưởng'); if (c && dist2D(c, n) < 7) heyPlayer(c, 'serve'); showToast(`🍗 Gà nướng, súp bí, khoai nghiền và một ly ${GOODS[drink].n}. Kiếm chỗ ngồi thôi (E)`); },
  *eat(n) { // the plate comes off the tray; a few bites, a sip, a few bites. Afterwards the tray simply stays on the table
    const s = nearestOf(HALL_SEATS); if (!s) return showToast('Bàn nào cũng kín rồi, chờ chút nha.'); take(s); n.status = 'bưng khay ra bàn'; if (!(yield* sitOn(n, s, 'sit'))) return lost('bàn ăn'); setSitButton(); const drink = play.drink; n.meal = play.table = s.meal; s.meal.visible = true; setGear(n, 'fork'); showToast('Chúc ngon miệng! 😋 Muốn dừng lúc nào cũng được: G để khay lại bàn, E đứng dậy'); let t = 0;
    while (play.meal > 0) { t += n.dt; play.meal -= n.dt; const sip = drink && t % 11 > 8, g = sip ? drink : 'fork'; if (n.gear !== g) setGear(n, g); n.pose = sip ? 'sip' : 'eat'; n.status = sip ? 'nhấp ngụm ' + GOODS[drink].n + ' ' + GOODS[drink].i : 'đang ăn 🍗'; yield; }
    s.meal.visible = false; n.meal = play.table = null; emptyHands(); const p = placeSpot(n); putItem({ gear: 'trayDone', x: p.x, z: p.z, y: p.y, yaw: n.yaw }); if (drink) { wear(drink); play.left = Math.round(GOODS[drink].s * 0.5); } showToast(drink ? `No căng bụng! Khay cứ để đó, Bếp Trưởng dọn. Còn nửa ly ${GOODS[drink].n}, nhâm nhi tiếp nha` : 'No căng bụng! Khay cứ để đó, Bếp Trưởng sẽ dọn.'); yield* sitting(s);
  },
  *mail(n) { if (MAILBOX.by) return showToast('Đang có người ở hòm thư.'); take(MAILBOX); setGear(n, 'letter'); n.status = 'đi gửi thiệp 💌'; if (!(yield* walk(n, MAILBOX, 5))) return lost('hòm thư'); yield* hold(n, 1.3, 'reach', { at: front(MAILBOX) }); setGear(n, 'none'); if (net.guest) tellHost('mail', 1); else village.mail++; showToast(`💌 Gửi thiệp rồi, trong hòm đang có ${village.mail + (net.guest ? 1 : 0)} lá`); },
  *deer(n) { const p = nearestOf(FEED_SPOTS); if (!p) return showToast('Đang có người cho nai ăn rồi.'); take(p); setGear(n, 'hay'); n.status = 'mang cỏ khô ra cho nai 🦌'; if (!(yield* walk(n, p, 3))) return lost('bìa rừng'); n.status = 'đang cho nai ăn, đứng yên nó mới lại 🦌'; crumbs.deer = simTime + 45; tellHost('deer', 1); yield* hold(n, 40, 'feed', { at: front(p) }); setGear(n, 'none'); },
  *snowman(n) { const s = nearestOf(SNOW_SPOTS); if (!s) return showToast('Đang có người đắp rồi.'); take(s); n.status = 'đang đắp người tuyết ⛄'; if (!(yield* walk(n, s, 4))) return lost('người tuyết'); yield* hold(n, 9, 'pat', { at: SNOWMAN }); showToast('⛄ Người tuyết mập hơn rồi đó!'); },
  *scope(n) { if (TELESCOPE.by && TELESCOPE.by !== n) return showToast('Đang có người nhìn ống nhòm.'); take(TELESCOPE); if (!(yield* walk(n, TELESCOPE, 4))) return lost('ống nhòm'); n.status = 'đang nhìn ống nhòm 🔭'; openGlass(); showToast(COARSE ? '🔭 Kéo để ngắm, chụm hai ngón để phóng to' : '🔭 Rê chuột để ngắm, lăn chuột để phóng to, bấm W để thôi'); yield* hold(n, 900, 'scope', { at: front(TELESCOPE) }); leaveScope(); },
  *arcade(n) { const m = nearestOf(ARCADE_SPOTS); if (!m) return showToast('Ba máy đều có người chơi.'); take(m); if (!(yield* walk(n, m, 4))) return lost('máy game'); for (;;) { n.status = 'đang chơi arcade 🎮'; yield* hold(n, 9 + Math.random() * 6, 'arcade', { at: front(m) }); const s = Math.round(900 + Math.pow(Math.random(), 1.6) * 9000); if (s > play.best) { play.best = s; showToast(`🎮 ${s.toLocaleString('vi')} điểm, kỷ lục mới của bạn!`); blip(660, 0.05, 0.1); blip(880, 0.05, 0.2, 0.1); yield* hold(n, 1.8, 'cheer', { at: front(m) }); } else { showToast(`🎮 ${s.toLocaleString('vi')} điểm. Kỷ lục là ${play.best.toLocaleString('vi')}`); yield* hold(n, 1, 'idle', { at: front(m) }); } } },
  *train(n) { if (n.gear.startsWith('trolley')) { layDown(true); showToast('🛒 Xe đẩy để lại sân ga nha'); } // from wherever: to the nearer platform, wait, get on. After that E gets off at the next stop
    const stop = n.x < -88 ? 1 : 0; if (untilStop(stop) > 20) showToast(`🚉 Tàu vào ${STOPS[stop]} sau ${Math.ceil(untilStop(stop))} giây`); if (!(yield* catchTrain(n, stop, 5))) return showToast('Lỡ chuyến rồi, hai phút nữa có chuyến sau nha.'); showToast('🚂 Lên tàu rồi! Rê chuột ngắm cảnh, V đổi góc nhìn, E để xuống ở ga tới'); setSitButton(); yield* sitting(n.seat);
  },
  *sea(n) { const p = nearestOf(SEA_SPOTS.slice()); if (!p) return showToast('Ngoài bến đang đông quá.'); take(p); n.status = 'ra biển ngắm cảnh 🌊'; if (!(yield* walk(n, p, 5.4))) return lost('bến cảng'); showToast('🌊 Tới biển rồi. Đi hết cầu gỗ là Ga Biển, đón tàu về được luôn'); yield* hold(n, 600, 'gaze', { at: front(p) }); },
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
function flashShot() { const e = $('flash'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function blip(f, v = 0.05, d = 0.16, at = 0) { if (!soundReady()) return; const c = music.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(music.fx); o.start(t); o.stop(t + d + 0.05); }

// put a thing back where it belongs
function* putBack(n) {
  const g = n.gear; if (g === 'none') return true; if (TRASH[g] || GOODS[g]) { yield* DO.bin(n); return n.gear === 'none'; } if (g === 'skates' || g === 'skis') yield* takeOff(n);
  const back = { skatesCarry: [SKATE_SHELF, 'trả giày trượt'], skisCarry: [SKI_SPOTS, 'trả ván'], rod: [[RODS], 'trả cần câu'], book: [SHELF_SPOTS, 'cất sách lên kệ'], openbook: [SHELF_SPOTS, 'cất sách lên kệ'], tray: [TRAYS, 'trả khay'], trayDone: [TRAYS, 'trả khay'], fork: [TRAYS, 'trả khay'], trolley: [[TROLLEY.spot], 'trả xe đẩy'], trolleyFull: [[TROLLEY.spot], 'trả xe đẩy'], suitcase: [CASES, 'trả vali'] }[n.gear];
  if (back) { const s = nearestOf(back[0]); if (!s) { showToast('Chỗ trả đồ đang có người, chờ chút nha.'); return false; } take(s); n.status = back[1]; if (!(yield* walk(n, s, 5))) { lost('chỗ trả đồ'); return false; } yield* hold(n, 0.9, 'reach', { at: front(s) }); unbook(n, s); showToast('Đã ' + back[1] + ' ✔️'); } emptyHands(); return true;
}
// the list under "Làm gì?": the whole errand from wherever the visitor stands
const ERRANDS = {
  mail: DO.mail, train: DO.train, sea: DO.sea, scope: DO.scope, deer: DO.deer, seek: DO.seek, arcade: DO.arcade,
  *skates(n) { yield* DO.skates(n); if (n.gear === 'skatesCarry') { yield* DO.lace(n, true); if (n.gear === 'skates') { yield* walk(n, { x: ICE_GATE.x, z: ICE_GATE.z }, 2.6); } } },
  *park(n) { if (n.gear !== 'skates') { yield* DO.skates(n); if (n.gear === 'skatesCarry') yield* DO.lace(n, true); } if (n.gear === 'skates') yield* DO.park(n); },
  *skis(n) { yield* DO.skis(n); if (n.gear === 'skisCarry') yield* DO.skiRun(n); }, *rod(n) { yield* DO.rod(n); if (n.gear === 'rod') yield* DO.fish(n); }, *candle(n) { yield* DO.candle(n); if (n.gear === 'candle') yield* DO.pray(n); },
  *book(n) { yield* DO.book(n); const s = n.gear === 'book' && nearestOf(STUDY_SEATS); if (s) { take(s); yield* playerSit(s); } }, *eat(n) { yield* DO.tray(n); if (n.gear === 'tray') yield* DO.serve(n, play.drink || 'tea'); if (play.food) yield* DO.eat(n); }
};
function errand(k) {
  if (k === 'back') return player.gear === 'none' ? showToast('Tay đang trống mà') : begin(n => putBack(n)); if (k === 'lantern') { if (player.gear === 'lantern') return setGear(player, 'none'); if (player.gear !== 'none') layDown(true); if (player.gear !== 'none') return; setGear(player, 'lantern'); return showToast('🏮 Xách đèn lồng đi dạo thôi'); }
  if (k === 'seek' && (seek.by || seek.asleep || seek.away)) return showToast(seek.asleep ? 'Tín đang ngủ, mai lên chơi nha' : seek.away ? 'Tín đang ở nhà trọ thu tiền phòng. Lên đỉnh núi chờ, nó thấy khách là chạy về liền' : 'Tín đang chơi với người khác rồi');
  if (k === 'skates' && player.gear === 'skates' || k === 'skis' && player.gear === 'skis') return showToast('Đang mang sẵn rồi, đi trượt thôi!');
  if (k === 'cocoa') return cafeMenu(); if (k === 'snack') return openMenu('🎪 Chợ Noel có gì?', [...new Set(STALL_MENU.flat())], g => begin(function* (n) { yield* freeHands(n); yield* DO.snack(n, null, g); })); if (k === 'eat') return openMenu('🍗 Cơm gà nướng, uống kèm gì?', HALL_MENU, g => { play.drink = g; begin(function* (n) { yield* freeHands(n); yield* ERRANDS.eat(n); }); });
  begin(function* (n) { if (k !== 'park' || n.gear !== 'skates') yield* freeHands(n); yield* ERRANDS[k](n); });
}
function* freeHands(n) { if (n.gear === 'none') return; if (n.gear === 'skates' || n.gear === 'skis') yield* takeOff(n); layDown(true); yield; } // whatever is in the hands is put down right here
const cafeMenu = () => openMenu('☕ Sảnh Cacao có gì?', CAFE_MENU, g => begin(function* (n) { yield* freeHands(n); yield* DO.cocoa(n, g); }));
let menuPick = null, menuList = [], menuAt = null;
function openMenu(title, list, f) { // a short list of dishes: click, or press the number
  menuList = list; menuPick = f; menuAt = { x: player.x, z: player.z }; $('menu-title').textContent = title; const box = $('menu-list'); box.textContent = ''; list.forEach((g, i) => { const b = document.createElement('button'), k = document.createElement('kbd'), s = document.createElement('span'); b.className = 'btn'; k.textContent = i + 1; s.textContent = GOODS[g].i + ' ' + cap(GOODS[g].n); b.append(k, s); b.addEventListener('click', () => chooseMenu(i)); box.appendChild(b); }); $('menu').classList.add('show'); syncMouse();
}
function closeMenu() { menuPick = null; $('menu').classList.remove('show'); syncMouse(); }
function chooseMenu(i) { const f = menuPick, g = menuList[i]; if (!f || !g) return; closeMenu(); f(g); }
const EMOTES = { wave: ['👋', 'Vẫy tay'], cheer: ['🎉', 'Hoan hô'], dance: ['💃', 'Nhảy'], clap: ['👏', 'Vỗ tay'], sing: ['🎵', 'Hát'], throwBall: ['❄️', 'Ném tuyết'], photo: ['📸', 'Chụp hình'], rocket: ['🎆', 'Bắn một quả'] };
function emote(k) {
  const n = player; if (k === 'rocket') return shootRocket(); if (k === 'wave') { n.wave = 1.7; tellRoom('wave'); const w = witness(9); if (w) heyPlayer(w, 'hello'); return; } if (n.seat || n.locked) return showToast('Đứng dậy đã nha'); if ((k === 'photo' || k === 'throwBall' || k === 'clap') && n.gear !== 'none' && !layDown(true)) return; if (n.gear !== 'none' && k !== 'cheer' && k !== 'dance' && k !== 'sing') return;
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
  if (n.locked) return out; const mate = npcs.filter(q => dist2D(q, n) < 2.9 && q.pose !== 'lie' && q.pose !== 'doze' && q.pose !== 'ski' && !q.chat).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0], talk = () => { if (mate) add(0, 5, '💬 Hỏi chuyện ' + mate.name, () => askPlayer(mate), 'f'); };
  if (menuPick) return out; if (magicChoices(add, at, g)) return out; if (n.ride) {
    if (n.ride.k === undefined && !n.ride.out) return out; talk(); if (n.ride.out) { if (TRAIN.stop < 0) add(1, 0, '↩️ Ngồi lại, đi tiếp', () => { n.ride.out = false; n.task = sitting(n.seat); }); return out; }
    add(1, 0, TRAIN.stop >= 0 ? '🚪 Xuống ' + STOPS[TRAIN.stop] : '🚪 Xuống ở ' + STOPS[TRAIN.to], () => { n.ride.out = true; n.task = leaveSeat(); if (TRAIN.stop < 0) { n.status = 'sẽ xuống ở ' + STOPS[TRAIN.to]; showToast(`Còn ${Math.ceil(TRAIN.left)} giây nữa tới ${STOPS[TRAIN.to]}, tàu đậu là mình xuống`); } }); return out;
  }
  if (n.seat) {
    if (play.bite > 0) { add(9, 0, '‼️ GIẬT CẦN!', () => { play.hooked = true; }); return out; } if (n.pose === 'idle') return out;
    if (g === 'skatesCarry' && !play.worn && n.status.startsWith('đang xỏ')) { /* already at it */ } else if (g === 'skatesCarry' && !play.worn) add(3, 0, '⛸️ Xỏ giày trượt', () => { n.task = DO.lace(n, true); }, 'f'); else { const it = free && nearItem(1.7); if (it) add(3, 0, '🤏 Cầm ' + nameOf(it.gear), () => { n.task = (function* () { yield* DO.pickUp(n, it); yield* sitting(n.seat); })(); }, 'f'); else talk(); }
    add(1, 0, '🧍 Đứng dậy', () => { if (play.grace <= 0) toggleSit(); }); return out;
  }
  if (n.task) return out; const lit = free && nearItem(2.1); if (lit) add(TRASH[lit.gear] ? 5.5 : 8, 0, (TRASH[lit.gear] ? '🧹 Nhặt ' : '🤏 Nhặt ') + nameOf(lit.gear), () => begin(m => DO.pickUp(m, lit)));
  if (GOODS[g] && (d = at(BINS.map(b => ({ x: b.x, z: b.z })), 2.6))) add(1, d, '♻️ Bỏ luôn vô thùng', () => begin(DO.bin), 'f');
  if (TRASH[g]) { if ((d = at(BINS.map(b => ({ x: b.x, z: b.z })), 4))) add(9, d, '♻️ Bỏ ' + TRASH[g] + ' vô thùng', () => begin(DO.bin)); else add(2.5, 0, '♻️ Đi tìm thùng rác', () => begin(DO.bin), 'f'); }
  { const stop = n.x < -88 ? 1 : 0; if ((stop ? Math.abs(n.x - HALT.x) < 2.4 && Math.abs(n.z - HALT.z) < 17 : Math.abs(n.z - PLAT.z) < 3.6 && Math.abs(n.x) < 36) && g !== 'skis' && g !== 'skates') { const t = untilStop(stop), here = TRAIN.stop === stop && TRAIN.left > 9; add(g.startsWith('trolley') ? 1 : here ? 7.5 : 3, 0, here ? '🚂 Lên tàu' : TRAIN.stop === stop ? '🚂 Tàu sắp chạy, chờ chuyến sau' : `🚉 Chờ lên tàu (${Math.ceil(t)} giây)`, () => begin(DO.train)); } }
  if (free) {
    if ((d = at(CAFE_LINE.map(s => ({ x: s.x, z: s.z })), 2.8))) add(6, d, '☕ Coi thực đơn', cafeMenu);
    for (const S of STALLS) if ((d = at(S.line.map(s => ({ x: s.x, z: s.z })), 2.5))) { if (S.shut) add(6, d, '🌙 Quầy đang đóng cửa', () => showToast('Người bán đi nghỉ rồi, lát quay lại nha.')); else add(6, d, S.kind ? '🌭 Mua xúc xích, súp…' : '🌰 Mua hạt dẻ, bánh kẹo…', () => openMenu(S.kind ? '🌭 Quầy Chú Xúc Xích' : '🌰 Quầy Cô Hạt Dẻ', STALL_MENU[S.kind], q => begin(m => DO.snack(m, S, q)))); }
    for (const [list, R, label, f] of [[SKATE_SHELF, 2.4, '⛸️ Lấy giày trượt', DO.skates], [SKI_SPOTS, 2.6, '🎿 Lấy ván trượt', DO.skis], [[RODS], 2.4, '🎣 Lấy cần câu', DO.rod], [CANDLE_SPOTS, 2.4, '🕯️ Lấy cây nến', DO.candle], [SHELF_SPOTS, 1.7, '📚 Mượn sách', DO.book], [TRAYS, 2.4, '🍽️ Lấy khay cơm', DO.tray], [[MAILBOX], 2.3, '💌 Gửi thiệp Noel', DO.mail], [FEED_SPOTS, 3, '🦌 Cho nai ăn', DO.deer], [SNOW_SPOTS, 2.2, '⛄ Đắp người tuyết', DO.snowman], [[TELESCOPE], 3, '🔭 Nhìn ống nhòm', DO.scope], [ARCADE_SPOTS, 1.6, '🎮 Chơi một ván', DO.arcade], [DECKS, 1.8, '💿 Nghe đĩa than', DO.vinyl]]) if ((d = at(list, R))) add(5, d, label, () => begin(f));
    if (!seek.by && !seek.asleep && !seek.away && (d = at([SEEK_BASE], 3))) add(5, d, '🙈 Trốn tìm với Tín', () => begin(DO.seek));
  }
  if (g === 'skatesCarry') { if (!play.worn && (d = at(SKATE_SEATS, 8))) add(6, d, '⛸️ Ngồi xỏ giày', () => begin(m => DO.lace(m, true))); if ((d = at(SKATE_SHELF, 9))) add(play.worn ? 7 : 2, d, '↩️ Trả giày lên kệ', () => begin(m => putBack(m)), play.worn ? '' : 'f'); }
  if (g === 'skates') { if (onIce(n)) { const top = n.x > ICEPARK.top - 2 && inRun(n.x, n.z); if (top) add(8, 0, '🚀 Lao xuống dốc!', () => begin(DO.run)); else if (n.x > 60) add(7, 0, '⛰️ Leo lên đỉnh dốc', () => begin(DO.climb)); else add(6, 0, '⛸️ Trượt vòng quanh hồ', () => begin(DO.skateRound)); if (n.x > 40 && n.x < 60) add(5, 0, '🧊 Qua công viên băng', () => begin(DO.park), 'f'); else if (!top) add(5, 0, '🌀 Xoay một vòng', () => begin(DO.spin), 'f'); } else if ((d = at(SKATE_SEATS, 7))) { add(5, d, '👟 Ngồi cởi giày', () => begin(m => DO.lace(m, false)), 'f'); add(6, d, '⛸️ Ra hồ trượt', () => begin(DO.skateRound)); } else add(3, 0, '👟 Cởi giày trượt', () => begin(DO.skatesOff)); }
  if (g === 'skisCarry') { if ((d = at([{ x: TOW_ENTRY.x, z: TOW_ENTRY.z }], 9))) add(7, d, '🚡 Đi cáp kéo rồi đổ đèo', () => begin(DO.skiRun)); if ((d = at(SKI_SPOTS, 3.4))) add(6, d, '↩️ Trả ván', () => begin(m => putBack(m)), 'f'); else add(2, 9, '🎿 Xỏ ván tại chỗ', () => begin(DO.skisOn), 'f'); } if (g === 'skis') add(3, 0, '🎿 Tháo ván', () => begin(DO.skisOff));
  if (g === 'rod') { if ((d = at(FISHING.map(f => f.seat), 16))) add(6, d, '🎣 Ngồi câu', () => begin(DO.fish)); if ((d = at([RODS], 5))) add(5, d, '↩️ Trả cần câu', () => begin(m => putBack(m)), 'f'); }
  if (g === 'candle') { if ((d = at(PRAY_SPOTS, 9))) add(6, d, '🙏 Thắp nến ước nguyện', () => begin(DO.pray)); add(3, 0, '✨ Thả đèn ước', () => begin(DO.wish), 'f'); }
  if (g === 'book' && (d = at(SHELF_SPOTS, 2))) add(4, d, '↩️ Cất sách lên kệ', () => begin(m => putBack(m)), 'f');
  if (g === 'trayDone' && (d = at(TRAYS, 12))) add(7, d, '↩️ Trả khay', () => begin(m => putBack(m)));
  if (g === 'tray') { if (play.food) { if ((d = at(HALL_SEATS, 12))) add(7, d, '🪑 Bưng ra bàn ăn', () => begin(DO.eat)); } else if ((d = at(BUFFET, 9))) add(7, d, '🍗 Chọn món', () => openMenu('🍗 Cơm gà nướng, uống kèm gì?', HALL_MENU, q => begin(m => DO.serve(m, q)))); }
  if (g !== 'tray' && g !== 'trayDone' && g !== 'skis' && g !== 'skates' && g !== 'rod') { const s = nearestOf(SEATS.filter(q => q.ap), FOOD[g] || g === 'book' ? 7 : 3.2); if (s) add(FOOD[g] || g === 'book' ? 6 : 2, dist2D(s, n), isDrink(g) ? GOODS[g].i + ' Ngồi xuống uống' : FOOD[g] ? '😋 Ngồi xuống ăn' : g === 'book' ? '📖 Ngồi đọc sách' : '🪑 Ngồi xuống', () => goSit(s)); }
  talk(); return out;
}
function updatePlay(dt) { // called every frame after the visitor has moved
  const n = player, g = n.gear; magicStep(dt); if (menuPick && dist2D(n, menuAt) > 3) closeMenu(); play.grace -= dt; // walking away closes the menu
  if (gazeT > 0 && (gazeT -= dt) <= 0 && !show12.on) lookDown();
  if (FOOD[g] && play.left > 0 && (n.seat ? n.pose === 'sip' || n.pose === 'nibble' : !n.task && n.sp < 0.2)) { play.left -= dt; if (play.left <= 0) { const G = GOODS[g]; setGear(n, G.left); play.held = 0; showToast(G.drink ? `${G.i} Hết ly rồi, ấm cả người! Bỏ thùng, để lại bàn (G) hay ném (X) đều được` : G.left === 'none' ? `${G.i} Hết ${G.n} rồi, ngon ghê!` : '😋 Ăn hết rồi! Giấy gói bỏ thùng nha'); } }
  if (TRASH[g]) { const h = play.held; play.held += dt; if (h < 45 && play.held >= 45 || h < 160 && play.held >= 160) showToast(`Vẫn còn cầm ${TRASH[g]} trên tay kìa, thùng rác gần nhất cách ${Math.round(dist2D(nearestBin(n), n) * 0.8)} m`); }
  if (g !== 'none' && FOOD[g] && n.seat && n.seat.tag === 'picnic' && rnd() < dt * 0.05) crumbs.push({ x: n.x, z: n.z + 1.6, t: 30 });
  if (play.hunt > 0) { play.hunt -= dt; if (seek.spot && dist2D(n, seek.spot) < 2.5) { play.hunt = 0; seek.found = true; seek.by = n; say(n, 'Thấy Tín rồi nha!', 2.4); if (net.guest) tellHost('found', 1); showToast('🎉 Bắt được Tín rồi!'); setTimeout(() => { if (seek.by === player) { seek.by = null; seek.on = false; } }, 1200); begin(m => hold(m, 2.4, 'cheer'), false); } else if (play.hunt <= 0 || dist2D(n, SEEK_BASE) > 46) { play.hunt = 0; seek.by = null; seek.on = false; showToast('Tín trốn kỹ quá, lần sau tìm tiếp nha!'); } }
  if (!n.seat && !n.locked && onIce(n) && g !== 'skates' && n.drive && n.sp > 5.6) { play.run += dt; if (play.run > 0.45) { play.run = 0; n.vx = n.vz = 0; n.pose = 'floor'; n.anchored = true; n.task = (function* () { n.anchored = true; say(n, pick(['Úi, trơn quá!', 'Ối! Té rồi…']), 2.2); yield* hold(n, 1.7, 'floor'); n.anchored = false; if (rnd() < 0.5) showToast('Băng trơn lắm, lấy giày trượt ở kệ bên hồ nha ⛸️'); })(); } } else play.run = Math.max(0, play.run - dt * 2);
  play.t -= dt; if (play.t > 0 && play.bite <= 0) return; play.t = 0.16; const L = n.fly ? [] : choices().sort((a, b) => b.p - a.p || a.d - b.d), e = L.find(q => q.slot !== 'f'), f = L.find(q => q !== e && q.slot === 'f') || null; play.acts = [e, f]; [['act-e', e], ['act-f', f]].forEach(([id, a]) => { const b = $(id), t = a ? a.label : ''; if (b.lastChild.textContent !== t) b.lastChild.textContent = t; b.hidden = !a; b.classList.toggle('hot', !!a && a.p === 9); });
  const lay = layable(g), pickable = !lay && g === 'none' && !!nearItem(n.seat ? 1.7 : 2.4); $('act-g').hidden = !lay && !pickable || n.locked; $('act-x').hidden = !lay || g === 'skates' || g === 'skis' || n.locked; const gt = g === 'skates' || g === 'skis' ? 'Cởi, đặt xuống' : lay ? 'Đặt xuống' : 'Nhặt lên'; if ($('act-g').lastChild.textContent !== gt) $('act-g').lastChild.textContent = gt;
  const note = n.status && (n.task || n.seat) ? n.status : n.hoof ? n.aloft ? '🛷 đang kéo xe cho Ông Già Noel' : `🦌 tuần lộc mũi đỏ, xe bay sau ${clockLeft(nextFlight())}` : play.hunt > 0 ? `đi tìm Tín, còn ${Math.ceil(play.hunt)} giây` : FOOD[g] && play.left > 0 ? `${HOLDING[g]} còn ${Math.max(5, Math.round(play.left / FOOD[g] * 20) * 5)}%` : ''; if ($('act-note').textContent !== note) $('act-note').textContent = note; const canHop = COARSE && !n.seat && !n.task && (upClose() || g === 'skates'); $('act-j').hidden = !canHop; $('prompt').classList.toggle('show', !!(e || f || note || lay || canHop));
}
function act(i) { const a = play.acts[i]; if (a) { a.f(); play.t = 0; } else if (i === 0 && !player.locked && !(player.task && !player.seat)) toggleSit(); }
