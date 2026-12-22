'use strict';
const npcs = CAST.map((c, id) => { const n = makeActor({ pace: 2.5, id, ...c }); Object.assign(n, { cold: rnd() * 0.5, tired: rnd() * 0.6, hungry: rnd() * 0.8, chatCd: 6 + rnd() * 20, helloCd: 0, chat: null, hasId: c.role !== 'guest' }); actors.push(n); return n; });
for (const n of npcs) n.script = (n.brain || villager)(n);

// ---- meeting on the road: stop, talk, then carry on with whatever they were doing
const chats = [];
const QUIET = { none: 1, cup: 1, book: 1, letter: 1, card: 1, clip: 1, lantern: 1, nuts: 1, ginger: 1, bun: 1 };
const indoors = a => ROOFS.some(r => !r.open && a.x > r.x0 - 1.5 && a.x < r.x1 + 1.5 && a.z > r.z0 - 1.5 && a.z < r.z1 + 1.5);
function chatLines(a, b) {
  if (a.name === 'Bảo Vệ AutoMod' || b.name === 'Bảo Vệ AutoMod') { const g = a.name === 'Bảo Vệ AutoMod' ? a : b, o = g === a ? b : a; if (!o.hasId) return [[g, 'Bạn mới tới à? Qua Quầy Nhận Phòng làm thẻ ID trước nha.'], [o, 'Dạ, mình đang ' + o.txt + ' nè!']]; return [[g, `Chào ${o.name}, tối nay đi đâu đó?`], [o, `Mình ${o.txt}.`], [g, pick(['Đường trơn, đi cẩn thận nha!', 'Vui vẻ nha, có gì cứ gọi.'])]]; }
  return pick([
    [[a, `Chào ${b.name}! Đi đâu đó?`], [b, `Mình ${b.txt}. Còn bạn?`], [a, `Mình thì ${a.txt}. Lát gặp nha!`]],
    [[a, 'Lạnh ghê ha!'], [b, `Ừ, nên mình ${b.txt} đây.`], [a, 'Nghe được đó, lát mình ghé.']],
    [[a, `${b.name} ơi, tối nay ra sân khấu không?`], [b, `Để mình ${b.txt} xong đã nha.`], [a, 'Ok, hẹn ở lò sưởi!']]
  ]);
}
let chatScan = 0;
function updateChats(dt) {
  for (let i = chats.length - 1; i >= 0; i--) { const c = chats[i]; c.t -= dt; if (c.t > 0) continue; c.k++; if (c.k >= c.lines.length) { [c.a, c.b].forEach(o => { o.chat = null; o.chatCd = between(35, 70); o.pose = 'walk'; o.lookAt = null; if (o.nav) { o.nav.best = 1e9; o.nav.idle = 0; } }); chats.splice(i, 1); continue; } const [who, text] = c.lines[c.k]; c.who = who; c.t = 1.5 + text.length * 0.045; say(who, text, c.t - 0.2); }
  chatScan -= dt; if (chatScan > 0) return; chatScan = 0.5; const free = npcs.filter(n => n.txt && n.nav && !n.nav.failed && !n.chat && n.chatCd <= 0 && QUIET[n.gear] && !n.anchored && !indoors(n));
  for (let i = 0; i < free.length; i++) for (let k = i + 1; k < free.length; k++) { const a = free[i], b = free[k]; if (dist2D(a, b) > 2.5 || !segClear(a.x, a.z, b.x, b.z, 0.1)) continue; const c = { a, b, lines: chatLines(a, b), k: -1, t: 0, who: a }; a.chat = b.chat = c; chats.push(c); return; }
}
npcs[2].txt = 'tuần tra quanh làng';

// ---- Christmas: drop everything, go to the square, look up. Whoever is on a ski lift, on the ice or behind a counter stays there
function* festive(n) {
  n.fest = true; if (n.seat) yield* standUp(n); freeAll(n); setGear(n, 'none'); n.txt = 'ra quảng trường đón Giáng Sinh'; const own = n.name === 'Tín' ? LOOKOUT : FEST_SPOTS, near = own.filter(q => !q.by).sort((a, b) => dist2D(a, n) - dist2D(b, n)), p = near.length ? near[Math.floor(rnd() * Math.min(3, near.length))] : null; if (p) { p.by = n; n.booked.push(p); }
  n.status = 'ra xem pháo hoa Giáng Sinh 🎆'; if (p && !(yield* walk(n, p, Math.max(n.pace * 1.35, 2.6)))) yield* walk(n, p); n.status = 'đón Giáng Sinh cùng cả làng 🎄'; let said = false;
  while (fest.gather) { n.pose = fest.cheer > 0 ? 'cheer' : fest.show ? 'watch' : 'idle'; if (fest.cheer > 0 && !said) { said = true; say(n, pick(['Giáng Sinh an lành!', 'Merry Christmas!', 'Đẹp quá trời!', 'Woaaa!']), 3.6); } if (fest.show && !n.speech && rnd() < n.dt * 0.012) say(n, pick(['Trái đó hình trái tim kìa!', 'Đẹp ghê!', 'Bự quá!', 'Ước gì đêm nào cũng vầy.']), 2.6); const c = p || PLAZA; face(n, c.fx === undefined ? 0 : c.fx, c.fz === undefined ? -40 : c.fz, n.dt); yield; }
  freeAll(n); n.fest = false; n.pose = 'idle'; yield* hold(n, between(0.5, 6)); n.script = (n.brain || villager)(n); yield;
}
function callVillage() { for (const n of npcs) if (!n.fest && !n.chat && (!n.anchored || n.seat) && n.gear !== 'skis' && n.gear !== 'skates' && n.pose !== 'lie' && n.name !== 'Barista') { if (fam.n.includes(n)) { fam.n.splice(fam.n.indexOf(n), 1); n.atTable = false; } n.script = festive(n); } }

const HELLO = { Barista: 'Mời bạn vào làm ly cacao nóng!', 'Nhân Viên Dọn': 'Sàn mới lau, coi chừng trơn nha!', 'Bảo Vệ AutoMod': 'Chào TanPPhat, cổng vẫn an toàn!', 'Lễ Tân ID': 'Chào TanPPhat, cần gì cứ gọi mình!', 'Rùa-Bot': 'Coi chừng dằm gỗ nha!', Tín: 'Suỵt! Đừng chỉ chỗ mình trốn!', 'Bếp Trưởng': 'Đói chưa? Lấy khay đi, súp mới nấu đó!', 'Cô Hạt Dẻ': 'Hạt dẻ nóng không TanPPhat?', 'Chú Xúc Xích': 'Xúc xích nóng hổi đây!', 'Ông Nội': 'À, chủ làng ghé chơi hả con?', 'Bà Nội': 'Lạnh vầy mà không quàng khăn hả con?', Bin: 'Anh TanPPhat chơi ném tuyết không?', 'Bé Na': 'A! A!' };
function updateVillage(dt) {
  simTime += dt; tow.u = (tow.u + dt * 3 / (tow.len * 2)) % 1; tow.bars.forEach((b, i) => { b.u = (tow.u + i / tow.n) % 1; });
  updateChats(dt); updateFamily(dt); updateBalls(dt); if (fest.gather) callVillage(); for (let i = crumbs.length - 1; i >= 0; i--) if ((crumbs[i].t -= dt) <= 0) crumbs.splice(i, 1);
  for (const n of npcs) {
    n.dt = dt; if (n.speechT > 0 && (n.speechT -= dt) <= 0) n.speech = ''; if (n.lookT > 0 && (n.lookT -= dt) <= 0) n.lookAt = null; n.chatCd -= dt; n.helloCd -= dt; n.cold = clamp(n.cold + (indoors(n) ? -0.01 : 0.0035) * dt, 0, 1.5); n.tired = clamp(n.tired + (n.seat || n.pose === 'lie' ? 0 : 0.0026) * dt, 0, 1.5); n.hungry = clamp(n.hungry + 0.0028 * dt, 0, 1.5);
    if (n.chat) { const o = n.chat.a === n ? n.chat.b : n.chat.a; face(n, o.x, o.z, dt); n.pose = n.chat.who === n ? 'talk' : 'listen'; } else if (n.script.next().done) n.script = (n.brain || villager)(n);
    if (n.helloCd <= 0 && !n.chat && n.pose !== 'lie' && n.pose !== 'pray' && n.pose !== 'ski' && n.pose !== 'cover' && dist2D(n, player) < 3.2) { n.helloCd = between(50, 90); n.lookAt = player; n.lookT = 3; if (n.pose !== 'crouch') n.wave = 1.5; if (!n.speech) say(n, HELLO[n.name] || pick(['Chào TanPPhat!', 'Ủa TanPPhat, dạo này sao rồi?', 'Hello chủ làng!']), 2.6); }
  }
  for (const a of actors) walkActor(a, dt); separate();
}
