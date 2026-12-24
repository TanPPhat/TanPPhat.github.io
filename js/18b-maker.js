'use strict';
// =========================================================
// 18b. YOUR OWN FIGURE, AND COMING BACK
//      The maker: a camera in front of you, name, coat, hat, skin and hair. Whoever opens an invitation link is already in
//      the room while this is open; the others see them once they are done.
//      Coming back: this browser remembers the figure, where it stood and what it held. No account, no IP address: a random
//      number made here tells the host "this is the same visitor as before", and it goes to nobody else.
// =========================================================
const HATS = [['santa', '🎅', 'Mũ Noel'], ['beanie', '🧶', 'Mũ len'], ['hood', '🐻', 'Mũ tai gấu'], ['headphones', '🎧', 'Tai nghe'], ['cap', '🧢', 'Mũ lưỡi trai'], ['bare', '🙂', 'Để đầu trần'], ['ushanka', '🐻‍❄️', 'Mũ lông trùm tai'], ['beret', '🎨', 'Mũ nồi'], ['earmuffs', '🐰', 'Bịt tai'], ['flat', '🕵️', 'Mũ bê rê vải tweed'], ['top', '🎩', 'Mũ chóp cao']];
const SKINS = [0xf9dcc0, 0xf0c49a, 0xd9a06c, 0xa9713f, 0x75482a], HAIRS = [0x2a1c14, 0x6a4526, 0xd0a04a, 0xb5482a, 0xdfe3ea, 0xd77fb0], CUTS = [['short', 'Ngắn'], ['long', 'Dài'], ['bun', 'Búi'], ['tails', 'Hai chùm'], ['curl', 'Xoăn'], ['braid', 'Tết bím'], ['bob', 'Bob'], ['messy', 'Rối']], FACES = [['none', '😀', 'Không kính'], ['glasses', '🤓', 'Đeo kính'], ['beard', '🧔', 'Có râu']];
// what one can change into: [id, icon, name, what buildPerson needs, given the colour that was chosen]. A hat in there beats the chosen one
const OUTFITS = [
  ['parka', '🧥', 'Áo phao lông', c => ({ cut: 'parka', fur: 0xf3ede2, puffy: true })], ['wool', '🥼', 'Măng tô dạ', c => ({ cut: 'wool', button: 0xe8c25a, belt: true, scarf2: 0xf6f0e2 })], ['duffle', '🪵', 'Áo khoác nút gỗ', c => ({ cut: 'duffle' })], ['sweater', '🦌', 'Áo len Noel', c => ({ cut: 'sweater', knit: 0xfdf8ec, wrap: 'none' })], ['dress', '👗', 'Váy nhung mùa đông', c => ({ cut: 'dress', lace: 0xfff3e0, wrap: 'none', fem: true, shoes: 'high' })], ['suit', '🤵', 'Lễ phục', c => ({ cut: 'suit', shirt: 0xffffff, bow: 0x15181f, tailcoat: true, shoes: 'fancy', gloves: 0xffffff })],
  ['uniform', '🚂', 'Đồng phục nhà ga', c => ({ cut: 'uniform', hat: 'officer', hatColor: c, badge: true, wrap: 'none', shoes: 'fancy' })], ['elf', '🧝', 'Yêu tinh gói quà', c => ({ cut: 'tunic', coat: 0x2f8a4a, trim: 0xd3252b, hat: 'elf', hatColor: 0x2f8a4a, belt: true, shoes: 'elf', shoeHex: 0xd3252b, legs: 'slim', pants: 0xf3f0ea, wrap: 'none', gloves: 0xd3252b })], ['wizard', '🧙', 'Áo chùng phù thủy', c => ({ cut: 'robe', coat: 0x20222e, trim: c, hat: 'wizard', hatColor: 0x20222e, scarf: 0x8f1f2c, scarf2: 0xe2b04a, glasses: 'round' })], ['onesie', '🐰', 'Đồ ngủ thú bông', c => ({ cut: 'onesie', tummy: 0xfff3e0, tail: 0xfff3e0, hat: 'hood', hatColor: c, ears: 'bunny', earHex: 0xffe3e8, pants: c, shoes: 'fur', wrap: 'none', mitts: true })], ['chef', '👨‍🍳', 'Đồ đầu bếp', c => ({ cut: 'wool', hem: 0.92, coat: 0xf3f5fa, button: 0xc8ccd6, hat: 'chef', apron: c, wrap: 'snood', scarf: c })],
  ['santa', '🎅', 'Ông Già Noel', c => ({ cut: 'santa', coat: 0xc51f28, hat: 'santa', hatColor: 0xc51f28, beard: 'long', beardHex: 0xf8f8f4, browHex: 0xf8f8f4, belly: 1, wide: 1.2, pants: 0xb01b24, shoes: 'rubber', shoeHex: 0x17181d, gloves: 0x1c1c22, bag: true })]
];
const EXTRAS = [['none', '🚫', 'Không gì', {}], ['pack', '🎒', 'Balo', { pack: 0xb5532e }], ['cape', '🦸', 'Áo choàng', { cape: 0x9c1f2c }], ['cane', '🦯', 'Gậy chống', { cane: true }], ['staff', '🪄', 'Gậy phép', { cane: 'staff' }], ['bag', '👜', 'Túi đeo', { bag: true }], ['shawl', '🧣', 'Khăn choàng', { shawl: 0xb98a4a }]];
const BUILDS = [['Vừa', {}], ['Nhỏ', { size: 0.86 }], ['Cao', { size: 1.07, wide: 0.95 }], ['Mảnh', { wide: 0.86 }], ['Tròn', { wide: 1.2, belly: 0.7 }]];
const LOOK_SIZES = [HATS.length, SKINS.length, HAIRS.length, CUTS.length, FACES.length, OUTFITS.length, EXTRAS.length, BUILDS.length], cleanLook = k => LOOK_SIZES.map((n, i) => Array.isArray(k) && Number.isInteger(k[i]) && k[i] >= 0 && k[i] < n ? k[i] : i === 1 ? 1 : 0);
// everything an outfit may set, so that nothing of the last one stays on
const WORN_CLEAN = { cut: 'parka', fur: undefined, puffy: undefined, button: undefined, belt: undefined, scarf2: undefined, knit: undefined, wrap: undefined, lace: undefined, shoes: undefined, shoeHex: undefined, shirt: undefined, bow: undefined, tailcoat: undefined, gloves: undefined, badge: undefined, trim: undefined, legs: undefined, pants: undefined, tummy: undefined, tail: undefined, ears: undefined, earHex: undefined, mitts: undefined, hem: undefined, apron: undefined, beardHex: undefined, browHex: undefined, belly: undefined, wide: undefined, size: undefined, pack: undefined, cape: undefined, cane: undefined, bag: undefined, shawl: undefined };
const lookOf = (coat, k) => ({ coat, scarf: coat === 0xf2f4fa ? 0xd92d2d : 0xffe9a8, hat: HATS[k[0]][0], hatColor: HATS[k[0]][0] === 'hood' ? coat : shade(coat, 0.9), skin: SKINS[k[1]], hair: HAIRS[k[2]], longHair: CUTS[k[3]][0] === 'long', bun: CUTS[k[3]][0] === 'bun', tails: CUTS[k[3]][0] === 'tails', hairdo: k[3] > 3 ? CUTS[k[3]][0] : undefined, fem: k[3] > 0 && k[3] !== 4 && k[3] !== 7, face: 'ban', glasses: FACES[k[4]][0] === 'glasses', beard: FACES[k[4]][0] === 'beard', ...WORN_CLEAN, ...EXTRAS[k[6]][3], ...BUILDS[k[7]][1], ...OUTFITS[k[5]][3](coat), ...(k[4] === 1 ? { glasses: true } : {}) });
// build somebody again with another look, in place
function restyle(a, coat, look) {
  const o = lookOf(coat, look), key = JSON.stringify(o); if (a.styled === key) return; a.styled = key; a.gt = null; const old = a.rig, was = a.gear, seen = old.root.visible; Object.assign(a, o); scene.remove(old.root); const r = a.rig = buildPerson(a); if (a.isPlayer) wearEyes(r); r.root.visible = seen;
  r.root.updateMatrixWorld = function (f) { if (this.visible) protoUpdate.call(this, f); }; scene.add(r.root); old.body.geometry.dispose(); old.body.skeleton.dispose(); if (!a.isPlayer) { drop(CLICKABLES, old.root); clickable(r.root, { npc: a }); } a.gear = 'none'; setGear(a, was); r.root.position.copy(old.root.position); r.root.rotation.copy(old.root.rotation);
}

// ---- what this browser remembers
const KEEP = !DEBUG || new URLSearchParams(location.search).has('save');
const recall = k => { if (!KEEP) return null; try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, remember = (k, v) => { if (KEEP) try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } };
const me = { tok: '', made: false, back: false }, HELD_ON = ['none', 'skates', 'skis', 'skisCarry', 'lantern', 'candle', 'book', 'trolley', 'trolleyFull', 'suitcase', ...Object.keys(KEEPSAKES)];
const MAP = 'v9'; // raise it when houses move: a place kept from an older map may lie inside a wall today
function saveMe() { remember('lang.ban', { n: net.name, c: net.coat, k: net.look, id: me.tok, made: me.made ? 1 : 0, s: me.santa ? 1 : 0 }); }
let keptAt = 0;
function keepPlace(now = false) { // every few seconds, and when the page goes away
  const t = performance.now(); if (!KEEP || !now && t - keptAt < 4000 || maker.on && !me.made) return; keptAt = t; const n = player, s = n.seat && n.seat.ap ? n.seat.ap : n, g = GOODS[n.gear] || HELD_ON.includes(n.gear) ? n.gear : 'none';
  remember('lang.cho', { v: MAP, x: r2(s.x), z: r2(s.z), y: r2(wrapAngle(n.yaw)), g, l: Math.round(play.left || 0), f: play.fish || 0, h: n.hoof ? 1 : 0, t: Date.now(), ...(net.on ? { p: net.room } : {}) });
}
function comeBack() { // put the visitor where they stood last time, with the same thing in hand
  const s = recall('lang.cho'); if (!s || typeof s !== 'object' || s.v !== MAP || Date.now() - s.t > 14 * 864e5) return; if (s.h === 1) turnDeer(true, false); const x = numb(s.x, WORLD.x0, WX1, NaN), z = numb(s.z, WORLD.z0, WZ1, NaN); if (!isFinite(x + z)) return; const g = snapGoal(x, z); if (!g || Math.hypot(g.x - x, g.z - z) > 4) return;
  Object.assign(player, { x: g.x, z: g.z, yaw: numb(s.y, -7, 7), y: undefined }); if (!player.hoof && typeof s.g === 'string' && (has(GOODS, s.g) || HELD_ON.includes(s.g)) && has(PROPS, s.g)) { setGear(player, s.g); if (GOODS[s.g]) play.left = numb(s.l, 3, 200, GOODS[s.g].s); } play.fish = numb(s.f, 0, 9999) | 0; me.back = true;
  if (Math.hypot(g.x + 0.6, g.z - 16.6) > 3) { cam.yaw = player.yaw + Math.PI; cam.pitch = 0.34; cam.touched = 0.01; cam.at.set(g.x, groundY(g.x, g.z) + 1.5, g.z); cam.want.copy(cam.at); }
}
function goHome() { if (player.locked || player.aloft) return; turnDeer(false, false); leaveTrain(player); if (player.seat) { player.seat.by = null; player.seat = null; } stopTask(); stopNav(player); const s = snapGoal(-0.6 + Math.random() * 4 - 2, 16.6); if (s) Object.assign(player, { x: s.x, z: s.z, y: undefined, vx: 0, vz: 0, yaw: Math.PI, anchored: false, pose: 'idle' }); setFollow(player); }

// ---- the maker
const maker = { on: false, then: null, skip() { finishMaker(); } };
const GUESTS = ['Bánh Gừng', 'Người Tuyết', 'Kẹo Gậy', 'Tuần Lộc', 'Chuông Vàng', 'Hạt Dẻ', 'Ngôi Sao', 'Bông Tuyết', 'Cacao Nóng', 'Quả Thông'];
function openMaker(then = null, fitting = false) { // fitting: in front of the mirror at the tailor's
  maker.on = true; maker.then = then; closePanels(); $('me-title').textContent = fitting ? 'Phòng thử đồ Cô Lụa' : 'Tạo nhân vật của bạn'; maker.name = GUESTS[Math.floor(Math.random() * GUESTS.length)] + ' ' + (10 + Math.floor(Math.random() * 90)); $('me-name').placeholder = maker.name; $('me-name').value = net.name === '★ TanPPhat' ? '' : net.name; $('maker').classList.add('show'); document.body.classList.add('making'); cam.mirror = true; $('me-done').textContent = net.on || net.busy || askedRoom() ? '🎄 Vào chơi' : '✔️ Xong'; drawMaker(); syncMouse(); if (!COARSE) setTimeout(() => maker.on && $('me-name').focus(), 60);
}
function drawMaker() { restyle(player, net.coat, net.look); for (const b of $('me-fit').children) { const lock = OUTFITS[+b.dataset.v][0] === 'santa' && !me.santa; b.disabled = lock; b.textContent = lock ? '🔒' : OUTFITS[+b.dataset.v][1]; b.title = lock ? 'Bộ này cất trong một cái rương, dưới một gầm cầu thang' : OUTFITS[+b.dataset.v][2]; } for (const b of $('maker').querySelectorAll('[data-p]')) b.classList.toggle('on', +b.dataset.v === (b.dataset.p === 'c' ? COATS.indexOf(net.coat) : net.look[+b.dataset.p])); }
function finishMaker() {
  if (!maker.on) return; net.name = plain($('me-name').value, 16) || maker.name; maker.on = false; me.made = true; $('maker').classList.remove('show'); document.body.classList.remove('making'); cam.mirror = false; cam.at.copy(player.rig.root.position).y += 1.5; cam.want.copy(cam.at); saveMe(); wearName(); introduce(); drawRoom(); const f = maker.then; maker.then = null; if (f) f(); syncMouse(); if (net.on) showToast('Vào làng rồi nè, ' + net.name + '! 🎄');
}
function wearName() { player.name = net.name || '★ TanPPhat'; player.tag.w.querySelector('.npc-pill span').textContent = player.name; restyle(player, net.coat, net.look); $('me-now').textContent = net.name ? net.name : 'Tạo nhân vật'; }
function mirrorCamera(dt) { // the visitor turns slowly in front of the camera, a little to the left of the panel
  const r = player.rig.root.position, a = player.yaw + Math.sin(time * 0.55) * 0.5, narrow = camera.aspect < 0.9, s = Math.sin(a), c = Math.cos(a), d = Math.max(1.6, Math.min(narrow ? 6.4 : 4.7, openWay(r.x, r.y + 1.6, r.z, s, 0, c, 7))), side = narrow ? 0 : 0.95; eyes.value = 0; cam.indoor = false;
  camera.position.set(r.x + s * d, r.y + 1.75, r.z + c * d); lookV.set(r.x + c * side, r.y + (narrow ? 0.45 : 1.25), r.z - s * side); camera.lookAt(lookV); cam.at.set(r.x, r.y + 1.5, r.z); cam.want.copy(cam.at);
}
function startMaker() {
  const row = (id, p, list) => { const box = $(id); list.forEach(([v, html, label, bg]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = p; b.dataset.v = v; b.textContent = html; b.title = label; b.setAttribute('aria-label', label); if (bg !== undefined) b.style.background = '#' + bg.toString(16).padStart(6, '0'); b.addEventListener('click', () => { if (p === 'c') net.coat = COATS[v]; else net.look = net.look.map((q, i) => i === +p ? v : q); drawMaker(); }); box.appendChild(b); }); };
  row('me-coat', 'c', COATS.map((c, i) => [i, '', 'Màu áo ' + (i + 1), c])); row('me-hat', '0', HATS.map((h, i) => [i, h[1], h[2]])); row('me-skin', '1', SKINS.map((c, i) => [i, '', 'Màu da ' + (i + 1), c])); row('me-hair', '2', HAIRS.map((c, i) => [i, '', 'Màu tóc ' + (i + 1), c])); row('me-cut', '3', CUTS.map((c, i) => [i, c[1], 'Tóc ' + c[1].toLowerCase()])); row('me-face', '4', FACES.map((c, i) => [i, c[1], c[2]])); row('me-fit', '5', OUTFITS.map((c, i) => [i, c[1], c[2]])); row('me-extra', '6', EXTRAS.map((c, i) => [i, c[1], c[2]])); row('me-build', '7', BUILDS.map((c, i) => [i, c[0], 'Dáng ' + c[0].toLowerCase()]));
  $('me-form').addEventListener('submit', e => { e.preventDefault(); finishMaker(); }); $('me-roll').addEventListener('click', () => { const r = n => Math.floor(Math.random() * n); net.coat = COATS[r(COATS.length)]; net.look = LOOK_SIZES.map((n, i) => r(i === 5 ? n - 1 : n)); drawMaker(); });
  for (const id of ['set-me', 'room-me']) $(id).addEventListener('click', () => openMaker()); $('set-home').addEventListener('click', () => { closePanels(); goHome(); });
  addEventListener('pagehide', () => keepPlace(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) keepPlace(true); });
}
