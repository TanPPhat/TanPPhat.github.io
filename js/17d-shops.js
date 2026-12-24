'use strict';
// =========================================================
// 17d. THE VISITOR IN THE SHOPS: buying, giving things away, shaking the globe, the mirror at the tailor's,
//      and the trunk under the stairs. Whoever puts on what lies in it is Father Christmas for as long as they like.
// =========================================================
const lockedNote = () => { if (!wild.busy) showToast('Đang trên cáp kéo, chờ tới đỉnh đã!'); };
const isSanta = a => { const k = a.isPlayer ? net.look : a.look; return !!k && OUTFITS[k[5]] && OUTFITS[k[5]][0] === 'santa' && !a.hoof; };
const santa = { given: 0, to: new Set() };
Object.assign(DO, {
  *buy(n, k, item) {
    const S = SHOPS[k], p = nearestOf(S.line), G = wareOf(item); if (!p) return showToast('Quầy đang có khách, chờ chút nha.'); take(p); n.status = 'ra quầy ' + S.name; if (!(yield* walk(n, p, 5))) return lost('quầy');
    if (!shopOpen(S)) { yield* hold(n, 1.2, 'reach', { at: front(p) }); wear(item); return showToast(`${G.i} Chủ tiệm đi vắng, có tờ giấy ghi “cứ tự lấy, Noel mà”. Bạn cầm một ${G.n}`); }
    if (net.guest) { tellHost('hey', [S.n.id, 'shop']); n.status = 'chờ ' + S.who; yield* hold(n, 3.6, 'idle', { at: front(p) }); }
    else { if (!(yield* hold(n, 25, 'idle', { at: front(p), until: () => !S.wait }))) return showToast('Chủ tiệm đang bận tay, thử lại lát nữa nha.'); const w = S.wait = { who: n, item, state: 'new' }; n.status = 'chờ ' + S.who + ' lấy hàng'; yield* hold(n, 24, 'idle', { at: front(p), until: () => w.state === 'ready' }); w.state = 'done'; if (S.wait === w) S.wait = null; }
    yield* hold(n, 0.7, 'reach', { at: front(p) }); wear(item); blip(740, 0.05); blip(980, 0.04, 0.2, 0.1); showToast(GOODS[item] ? `${G.i} ${cap(G.n)} của bạn đây! Ngồi xuống thưởng thức (E)` : `${G.i} ${cap(G.n)} là của bạn! Đem tặng ai đó, hoặc G để bày ở đâu cũng được`);
  },
  *present(n, mate) { // hand over what is held
    const g = n.gear, G = wareOf(g); n.status = `tặng ${mate.name} ${G ? G.n : 'quà'}`; mate.lookAt = n; mate.lookT = 3; yield* hold(n, 1, 'give', { at: mate }); if (dist2D(n, mate) > 4.5) return showToast('Người ta đi mất rồi, chạy theo thôi!'); emptyHands(); mate.isFriend ? tellRoom('gift', { x: r2(mate.x), z: r2(mate.z), k: has(KEEPSAKES, g) ? g : 'teddy' }) : heyPlayer(mate, 'gift'); hearts(mate); blip(660, 0.05); blip(880, 0.05, 0.25, 0.12); play.gave = (play.gave || 0) + 1; showToast(`🎁 Đã tặng ${mate.name} ${G ? G.n : 'món quà'}. Hôm nay bạn tặng ${play.gave} món rồi`);
  },
  *deliver(n, mate) { // Father Christmas: out of the sack
    n.status = 'lục trong bao quà 🎁'; mate.lookAt = n; mate.lookT = 4; yield* hold(n, 0.7, 'pat', { at: mate }); setGear(n, 'gift'); yield* hold(n, 1.1, 'give', { at: mate }); setGear(n, 'none'); if (dist2D(n, mate) > 4.5) return showToast('Người ta đi mất rồi!'); hearts(mate); jingle(); if (mate.isFriend) { const k = pick(['snowglobe', 'toytrain', 'nutcracker', 'bell', 'teddy', 'balloon']); tellRoom('gift', { x: r2(mate.x), z: r2(mate.z), k }); return showToast(`🎁 ${mate.name} vừa được Ông Già Noel tặng ${KEEPSAKES[k].i} ${KEEPSAKES[k].n}`); } heyPlayer(mate, 'santa'); const fresh = !santa.to.has(mate.id); santa.to.add(mate.id); const c = santa.to.size;
    showToast(!fresh ? `${mate.name} được thêm một gói nữa, sướng rơn 🎁` : c === npcs.length ? '🌟 Cả làng ai cũng có quà! Năm nay Ông Già Noel làm việc xuất sắc' : c % 5 === 0 ? `🎁 ${c} người có quà rồi. Bao quà sao chưa vơi ta?` : `🎁 ${mate.name} nhận quà rồi (${c}/${npcs.length})`);
  },
  *shake(n) { if (!(yield* walk(n, GLOBE.spot, 4))) return lost('quả cầu'); n.status = 'lắc quả cầu khổng lồ 🔮'; yield* hold(n, 1.6, 'arcade', { at: front(GLOBE.spot) }); storm(); tellRoom('storm'); showToast('🌨️ Trong quả cầu nổi bão… mà khoan, ngoài cửa cũng vậy luôn kìa!'); const S = SHOPS.gift; if (shopOpen(S)) heyPlayer(S.n, 'storm'); },
  *mirror(n) { const p = MIRROR[0]; if (!(yield* walk(n, p, 4))) return lost('gương'); n.yaw = Math.atan2(p.fx - n.x, p.fz - n.z); if (n.gear !== 'none') layDown(true); const S = SHOPS.tailor; if (shopOpen(S) && Math.random() < 0.7) heyPlayer(S.n, 'shop'); openMaker(null, true); },
  *trunk(n) {
    if (!(yield* walk(n, TRUNK.spot, 3.4))) return lost('cái rương'); n.status = 'mở rương…'; TRUNK.open = 9; blip(130, 0.1, 0.3); blip(98, 0.08, 0.4, 0.2); yield* hold(n, 1.5, 'pat', { at: front(TRUNK.spot) }); sparkle(n, 50); jingle(); yield* hold(n, 0.9, 'reach', { at: front(TRUNK.spot) });
    const first = !me.santa; me.santa = 1; dressSanta(true); flashShot(); showToast(first ? '🎅 Bộ đồ đỏ, đôi ủng, cái bao không đáy… vừa như may đo. Bạn là Ông Già Noel rồi đó!' : '🎅 Mặc lại bộ đồ đỏ. Ho ho ho!'); n.pose = 'cheer'; yield* hold(n, 1.8, 'cheer'); showToast('🎁 Tới gần ai cũng tặng quà được (E), F để cười “Ho ho ho”. Tới giờ xe trượt bay là bạn cầm cương');
  }
});
function hearts(a, n = 26) { const y = a.rig.root.position.y; for (let i = 0; i < n; i++) spark(a.x + between(-0.4, 0.4), y + between(1.6, 2.4), a.z + between(-0.4, 0.4), between(-0.7, 0.7), between(0.8, 2.2), between(-0.7, 0.7), pick([FW.pink, FW.red, FW.gold]), time + between(0, 0.3), between(0.7, 1.5), between(0.14, 0.26), 1.2, 0.6, 0, rnd(), 0.4); fwPts.visible = true; }
function dressSanta(on) { const was = net.look; if (on) { santa.was = was.slice(); net.look = was.map((v, i) => i === 5 ? OUTFITS.findIndex(o => o[0] === 'santa') : i === 6 ? 0 : v); } else { net.look = santa.was && !isSantaLook(santa.was) ? santa.was : was.map((v, i) => i === 5 ? 0 : v); } wearName(); saveMe(); introduce(); play.t = 0; }
const isSantaLook = k => !!OUTFITS[k[5]] && OUTFITS[k[5]][0] === 'santa';
function storm() { weather.storm = 34; } // seconds of blizzard (02-sky.js)
function letBalloonGo(n) { emptyHands(); const g = itemMesh('balloon', false), y = n.rig.root.position.y + 0.9, x = n.x + Math.cos(n.yaw) * -0.3, z = n.z; g.position.set(x, y, z); scene.add(g); let t = 0; const A = { type: 'fn', f: dt => { t += dt; g.position.set(x + Math.sin(t * 0.9) * 0.6 + t * weather.wind * 0.5, y + t * 1.5, z + Math.cos(t * 0.7) * 0.5); g.rotation.z = Math.sin(t * 1.3) * 0.1; if (t > 26) { scene.remove(g); drop(animated, A); } } }; animated.push(A); showToast('🎈 Bay rồi… tạm biệt nha, bóng đỏ'); }

Object.assign(POSES, { strike(a) { const u = a.throwK || 0; stand(1.02 - u * 0.12, 0.16, -0.12); P.tx = lerp(-0.12, 0.55, u); P.hx = lerp(-0.2, 0.1, u); armR(lerp(-2.6, -0.75, u), lerp(-0.9, -0.15, u), -0.16); armL(lerp(-2.5, -0.75, u), lerp(-0.9, -0.15, u), -0.2); } });
Object.assign(PROPS, { mallet: k => [[k.R.hand, new Sculpt().add(cyl(0.028, 0.032, 0.95, 8), 0xa9764a, 0, 0.34, 0.04).add(cyl(0.13, 0.13, 0.36, 14), 0x7a4a24, 0, 0.84, 0.04, { rx: Math.PI / 2 }).add(cyl(0.137, 0.137, 0.05, 14), 0xe8b64a, 0, 0.84, 0.17, { rx: Math.PI / 2 }).add(cyl(0.137, 0.137, 0.05, 14), 0xe8b64a, 0, 0.84, -0.09, { rx: Math.PI / 2 }), null, 'R']] }); GRIP.mallet = 1; TWO_HANDS.mallet = 1;
function fairChoices(add, at, g, free) {
  let d; if (g === 'skis' || g === 'skates') return; if ((d = at(WHEEL.wait, 3.4)) || dist2D(player, { x: WHEEL.x - 3, z: WHEEL.z }) < 3.6) add(7.6, d || 1, '🎡 Lên đu quay', () => begin(m => DO.fair(m, true))); if ((d = at(MERRYGO.wait, 3))) { const w = CARS[14].wait(); add(7.4, d, w ? `🎠 Chờ vòng xoay (${Math.ceil(w)} giây)` : '🎠 Cưỡi tuần lộc gỗ', () => begin(m => DO.fair(m, false))); }
  if (free && (d = at([STRIKER.spot], 2.4))) add(7, d, '🔨 Đập Búa Thần', () => begin(DO.strike)); if ((free || GOODS[g] || KEEPSAKES[g]) && (d = at(FAIR.food, 2.6))) add(6, d, '🍭 Lấy kẹo bông, bắp rang', () => openMenu('🍭 Quầy hội chợ', ['floss', 'popcorn', 'candy'], q => begin(function* (m) { yield* freeHands(m); yield* DO.sweets(m, q); })));
}
function shopChoices(add, at, g, mate) {
  const n = player; let d; fairChoices(add, at, g, g === 'none'); eggChoices(add, at, g, g === 'none'); const free = g === 'none', inside = Object.values(SHOPS).find(S => inShop(S, n, 0.3)), pal = friendList().filter(q => q.met && !q.hoof && !q.aloft && !q.ride && dist2D(q, n) < 2.9).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0], someone = pal && (!mate || dist2D(pal, n) < dist2D(mate, n)) ? pal : mate;
  if (inside && WARES[inside.k].length && (d = at(inside.line.concat(inside.look).map(s => ({ x: s.x, z: s.z })), 3.4)) && (free || KEEPSAKES[g])) add(free ? 6 : 2, d, `${inside.icon} Coi hàng ${inside.name}`, () => openMenu(`${inside.icon} ${inside.name}`, WARES[inside.k], q => begin(function* (m) { yield* freeHands(m); yield* DO.buy(m, inside.k, q); })));
  if ((d = at(MIRROR, 3.2)) && g !== 'skis' && g !== 'skates') add(8, d, '👗 Thay trang phục', () => begin(DO.mirror)); if (free && (d = at([GLOBE.spot], 2.2))) add(7, d, '🔮 Lắc quả cầu khổng lồ', () => begin(DO.shake));
  if (free && (d = at([TRUNK.spot], 2.4))) add(9, d, isSanta(n) ? '🧳 Cất bộ đồ đỏ vô rương' : '🧳 Mở cái rương “S. CLAUS”', () => isSanta(n) ? begin(function* (m) { TRUNK.open = 5; yield* hold(m, 1.4, 'pat', { at: front(TRUNK.spot) }); dressSanta(false); showToast('Đồ xếp lại vô rương ngay ngắn. Lúc nào nhớ thì quay lại'); }) : begin(DO.trunk));
  if (isSanta(n)) { if (free && someone) add(7.5, 0, '🎁 Tặng quà cho ' + someone.name, () => begin(m => DO.deliver(m, someone), false)); add(1.5, 0, '🎅 Ho ho ho!', () => { say(n, pick(['Ho ho ho! Giáng Sinh an lành!', 'Ho ho ho! Ai ngoan năm nay nào?', 'Ho ho ho! Tuần lộc đâu hết rồi?']), 3); if (net.on) tellRoom('chat', 'Ho ho ho! 🎅'); n.wave = 1.6; [196, 175, 165].forEach((f, i) => blip(f, 0.12, 0.26, i * 0.28)); const w = witness(9); if (w) heyPlayer(w, 'santa'); }, 'f'); }
  if (KEEPSAKES[g]) {
    if (someone) add(7, 0, `🎁 Tặng ${KEEPSAKES[g].n} cho ${someone.name}`, () => begin(m => DO.present(m, someone), false)); if (g === 'postcard' && (d = at([MAILBOX], 2.6))) add(8, d, '📮 Gửi bưu thiếp', () => begin(DO.mail));
    const f = { balloon: ['🎈 Thả bóng bay', () => letBalloonGo(n)], bell: ['🔔 Rung chuông', () => { jingle(); n.wave = 0.7; const w = witness(8); if (w) heyPlayer(w, 'ring'); }], snowglobe: ['🔮 Lắc cho tuyết rơi', () => { weather.storm = Math.max(weather.storm || 0, 7); n.wave = 0.3; showToast('🔮 Trong lòng bàn tay tuyết bay mù mịt, ngoài trời cũng rơi dày hơn một chút'); }], mistletoe: ['🌿 Giơ nhành tầm gửi', () => { n.wave = 1.4; const w = witness(3.4); if (w) { heyPlayer(w, 'kiss'); hearts(w, 14); } else showToast('Giơ lên mà xung quanh không có ai… hơi quê'); }] }[g]; if (f) add(3, 0, f[0], f[1], 'f');
  }
}
Object.assign(ERRANDS, { *wheel(n) { yield* DO.fair(n, true); }, *merry(n) { yield* DO.fair(n, false); }, mirror: DO.mirror, ferry: DO.ferry });
