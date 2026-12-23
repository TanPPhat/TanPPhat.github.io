'use strict';
// =========================================================
// 18. TOGETHER WITH FRIENDS: everybody who opens the same room link walks around in the same village.
//     There is no server of our own. PeerJS only introduces the browsers to each other; after that they talk directly
//     (WebRTC). One browser is the host and passes messages on; if the host leaves, another one takes over.
//     Shared: people, what they do and hold, chat, rockets, snowballs, the clock and the big show; the villagers, the
//     animals and everything lying around come from the host (19-sync.js). Nothing from the network is trusted.
// =========================================================
const net = { voiced: [], fx: [], me: '', drawn: 0, order: null, orderSeq: 0, got: null, on: false, guest: false, host: false, busy: false, peer: null, link: null, room: '', links: new Map(), friends: new Map(), seq: 0, fresh: false, tries: 0, timer: 0, last: '', lastAt: 0, clockAt: 0, clockTxt: '', name: '', coat: 0, run: 0 };
const PEER_LIB = [['https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.5/peerjs.min.js'], ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js']], PEER_SRI = 'sha512-XEKeWX+mI3Ov+tg2evDlVQFzVOIp4T8J3cNcCEPaEUGpxJV3eZaN8rHuvnFPvQpGJBHPmrozJDMpm2xcDvtmyQ==';
const ROOM_PREFIX = 'xmas-village-r6-', ROOM_MAX = 12, COATS = [0xc8282e, 0x2f6fde, 0x2f9a56, 0xd9488f, 0xe8892a, 0x7a4fd0, 0x1f9aa0, 0xf2f4fa], ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), numb = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, plain = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '';
const friendList = () => [...net.friends.values()], roomCode = () => { const a = new Uint32Array(10); crypto.getRandomValues(a); return [...a].map(v => ABC[v % ABC.length]).join(''); }, askedRoom = () => { const p = new URLSearchParams(location.search).get('phong') || ''; return /^[a-z0-9]{6,16}$/.test(p) ? p : ''; };
const roomLink = () => location.href.split(/[?#]/)[0] + '?phong=' + net.room;
function loadPeer() { return window.Peer ? Promise.resolve() : PEER_LIB.reduce((p, [src]) => p.catch(() => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.integrity = PEER_SRI; s.crossOrigin = 'anonymous'; s.onload = () => window.Peer ? ok() : no(); s.onerror = no; document.head.appendChild(s); })), Promise.reject()); }

// ---- getting in: try the host first; nobody there means the room is ours
function enterRoom(code, first = false) { if (net.busy || net.on) return; net.room = code; net.busy = true; net.tries = 0; net.run++; roomSay('Đang nối vào phòng…'); drawRoom(); const run = net.run; loadPeer().then(() => { if (run === net.run) first ? hostRoom(run) : knock(run); }, () => { if (run === net.run) giveUp('Không tải được thư viện kết nối. Kiểm tra mạng hoặc trình chặn quảng cáo rồi thử lại nha.'); }); }
function giveUp(msg) { leaveRoom(true, true); roomSay(msg); drawRoom(); }
function dropPeer() { const p = net.peer; net.peer = null; net.link = null; clearTimeout(net.timer); if (p) try { p.destroy(); } catch (e) { /* already gone */ } }
function again(run, ms) { if (run !== net.run) return; dropPeer(); if (++net.tries > 12) return giveUp('Không nối được với phòng. Có thể mạng của một trong hai bên chặn kết nối trực tiếp (Wi-Fi công ty, trường học), thử dùng 4G xem sao.'); roomSay(net.tries > 2 ? `Đang thử nối lại… (lần ${net.tries})` : 'Đang nối vào phòng…'); net.timer = setTimeout(() => { if (run === net.run) knock(run); }, ms); }
function knock(run) {
  const p = net.peer = new Peer(undefined, { debug: 0 }); let open = false; net.timer = setTimeout(() => { if (!open && net.peer === p) again(run, 500); }, 9000);
  p.on('error', e => { if (run !== net.run || net.peer !== p || open) return; if (e.type === 'peer-unavailable') { dropPeer(); hostRoom(run); } else again(run, 1200 + Math.random() * 900); });
  p.on('open', () => { if (net.peer !== p) return; const c = net.link = p.connect(ROOM_PREFIX + net.room, { serialization: 'json', reliable: true });
    c.on('open', () => { if (net.peer !== p) return; open = true; clearTimeout(net.timer); net.tries = 0; joined(false); c.send({ t: 'hi', n: net.name, c: net.coat }); c.seen = Date.now(); });
    c.on('data', m => { if (net.peer === p) { c.seen = Date.now(); fromHost(m); } }); c.on('close', () => { if (net.peer === p && open) hostGone(run); }); });
}
function hostRoom(run) {
  const p = net.peer = new Peer(ROOM_PREFIX + net.room, { debug: 0 }); let open = false; net.timer = setTimeout(() => { if (!open && net.peer === p) again(run, 500); }, 9000);
  p.on('error', e => { if (run !== net.run || net.peer !== p) return; if (!open) again(run, e.type === 'unavailable-id' ? 500 + Math.random() * 900 : 1500); });
  p.on('open', () => { if (net.peer !== p || open) return; open = true; clearTimeout(net.timer); net.tries = 0; joined(true); }); p.on('disconnected', () => { setTimeout(() => { if (net.peer === p && !p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) { /* tried */ } }, 2500); });
  p.on('connection', c => { const id = 'g' + ++net.seq, L = { c, id, tokens: 60, at: Date.now(), hi: false }; c.on('open', () => { if (net.peer !== p) return c.close(); if (net.links.size >= ROOM_MAX - 1) { c.send({ t: 'full' }); setTimeout(() => c.close(), 400); return; } net.links.set(id, L); c.seen = Date.now(); });
    c.on('data', m => { if (net.peer !== p || !net.links.has(id)) return; const now = Date.now(); L.tokens = Math.min(60, L.tokens + (now - L.at) * 0.03); L.at = c.seen = now; if (--L.tokens < 0) return; fromGuest(L, m); }); c.on('close', () => { if (net.peer === p) guestLeft(id); }); c.on('error', () => { if (net.peer === p) guestLeft(id); }); });
}
function joined(host) {
  net.on = true; net.busy = false; net.host = host; net.guest = !host; net.fresh = true; net.last = net.clockTxt = ''; try { history.replaceState(null, '', '?phong=' + net.room); } catch (e) { /* a local file */ } player.name = net.name; player.tag.w.querySelector('.npc-pill span').textContent = net.name; repaintPlayer(net.coat);
  if (!host && !player.seat && !player.locked && dist2D(player, { x: -0.6, z: 16.6 }) < 1) { const s = snapGoal(-0.6 + Math.random() * 8 - 4, 16 + Math.random() * 3 - 1.5); if (s) { player.x = s.x; player.z = s.z; } } // not all on the same doorstep
  roomSay(host ? location.protocol === 'file:' ? 'Phòng đã mở, nhưng bạn đang chạy từ file trên máy nên bạn bè không mở được link này. Hãy mở phòng từ trang web nha.' : 'Phòng đã mở. Gửi link cho bạn bè vào chơi nha!' : 'Đã vào phòng, đi tìm mọi người thôi!'); if (net.guest) toPuppets(); else { listPlaces(); sync.last = {}; sync.pos = []; } startPulse(); drawRoom(); setText('btn-room', '👥', host ? 'Phòng đang mở' : 'Đang chơi chung'); $('btn-room').classList.add('active');
}
function hostGone(run) { const was = net.guest; friendList().forEach(removeFriend); net.friends.clear(); stopPulse(); net.on = net.guest = net.host = false; net.busy = true; dropPeer(); if (was) toLive(); drawRoom(); roomSay('Chủ phòng vừa thoát, đang nối lại…'); showToast('Chủ phòng vừa thoát, đang nối lại…'); net.timer = setTimeout(() => { if (run === net.run) knock(run); }, 400 + Math.random() * 1600); }
function leaveRoom(quiet = false, keep = false) { // keep: the invitation stays in the address, so "Vào phòng" is still there for another try
  net.run++; const was = net.on; if (net.host) for (const L of net.links.values()) try { L.c.close(); } catch (e) { /* gone */ } dropPeer(); stopPulse(); friendList().forEach(removeFriend); net.friends.clear(); net.links.clear(); const guest = net.guest; net.on = net.busy = net.host = net.guest = false; if (guest) { useRealTime(); markTime('live'); toLive(); } if (!keep) try { history.replaceState(null, '', location.pathname); } catch (e) { /* a local file */ } setText('btn-room', '👥', 'Chơi chung'); $('btn-room').classList.remove('active'); if (!quiet) { roomSay(''); if (was) showToast('Đã rời phòng'); } drawRoom(); }

// ---- messages. States go out ten times a second while something changes, once a second otherwise
const sendTo = (c, m) => { if (c && c.open && !(c.dataChannel && c.dataChannel.bufferedAmount > 90000)) try { c.send(m); return true; } catch (e) { /* closing */ } return false; };
const toAll = (m, but = '') => { for (const L of net.links.values()) if (L.hi && L.id !== but) sendTo(L.c, m); };
const r2 = v => Math.round(v * 100) / 100, myState = () => { const n = player; return [r2(n.x), r2(n.z), r2(wrapAngle(n.yaw)), n.pose, n.gear, n.seat ? 1 : 0, r2(n.pitch || 0), r2(n.lean || 0), n.bite ? n.catch ? 2 : 1 : n.catch ? 2 : 0]; };
function beat() {
  const now = Date.now(), s = myState(), k = JSON.stringify(s); if (k !== net.last || now - net.lastAt > 1000) { net.last = k; net.lastAt = now; if (net.host) toAll({ t: 's', id: 'h', s }); else sendTo(net.link, { t: 's', s }); }
  if (net.host) { hostSync(performance.now()); for (const L of [...net.links.values()]) if (now - L.c.seen > 26000) { try { L.c.close(); } catch (e) { /* gone */ } guestLeft(L.id); } const sig = Math.round(vclock.offset / 400) + (show12.on ? 'x' : '') + net.links.size; if (sig !== net.clockTxt || now - net.clockAt > 5000) { net.clockTxt = sig; net.clockAt = now; toAll(clockMsg()); } }
  else if (net.link && now - net.link.seen > 26000) hostGone(net.run); else sendWants(performance.now());
}
const clockMsg = () => { const d = villageNow(); return { t: 'clock', d: [d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()], show: show12.on ? [show12.big ? 1 : 0, r2(show12.t), show12.key] : 0 }; }; // the time on the host's wall, not a time zone
function tellRoom(k, d = 0) { if (!net.on) return; if (net.host) toAll({ t: 'e', id: 'h', k, d }); else sendTo(net.link, { t: 'e', k, d }); }
function fromGuest(L, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hi' && !L.hi) { L.hi = true; const f = addFriend(L.id, m.n, m.c); sendTo(L.c, { t: 'you', id: L.id }); sendTo(L.c, clockMsg()); sendTo(L.c, { t: 'in', id: 'h', n: net.name, c: net.coat }); for (const [id, o] of net.friends) if (id !== L.id) sendTo(L.c, { t: 'in', id, n: o.name, c: o.coat }); toAll({ t: 'in', id: L.id, n: f.name, c: f.coat }, L.id); net.last = ''; }
  else if (!L.hi) return; else if (m.t === 'w') { const f = net.friends.get(L.id); if (f) guestWants(f, m); } else if (m.t === 'i') { const f = net.friends.get(L.id), k = 'i' + m.k, now = Date.now(); if (f && ['take', 'found', 'mail', 'fish', 'ask', 'hey', 'put', 'deer'].includes(m.k) && now - (f.did[k] || 0) > (m.k === 'put' || m.k === 'take' ? 120 : 350)) { f.did[k] = now; guestAsks(f, m.k, m.d); } } else if (m.t === 's') { const s = cleanState(m.s), f = net.friends.get(L.id); if (s && f) { f.net = s; toAll({ t: 's', id: L.id, s }, L.id); } } else if (m.t === 'e') { const e = cleanEvent(m.k, m.d), f = net.friends.get(L.id); if (e && f && allow(f, m.k)) { playEvent(f, m.k, e); toAll({ t: 'e', id: L.id, k: m.k, d: e }, L.id); } }
}
function guestLeft(id) { if (!net.links.delete(id)) return; const f = net.friends.get(id); if (f) { removeFriend(f); net.friends.delete(id); showToast('👋 ' + f.name + ' vừa rời phòng'); } toAll({ t: 'out', id }); drawRoom(); }
function fromHost(m) {
  if (!m || typeof m !== 'object') return; if (m.t === 'm' || m.t === 'v' || m.t === 'y' || m.t === 'x' || m.t === 'got' || m.t === 'you') return fromVillage(m); const id = typeof m.id === 'string' && /^(h|g\d{1,6})$/.test(m.id) ? m.id : '', f = id && net.friends.get(id);
  if (m.t === 'full') return giveUp(`Phòng đã đủ ${ROOM_MAX} người rồi.`); if (m.t === 'in' && id && !f && net.friends.size < ROOM_MAX) addFriend(id, m.n, m.c); else if (m.t === 'out' && f) { removeFriend(f); net.friends.delete(id); showToast('👋 ' + f.name + ' vừa rời phòng'); drawRoom(); }
  else if (m.t === 's' && f) { const s = cleanState(m.s); if (s) f.net = s; } else if (m.t === 'e' && f) { const e = cleanEvent(m.k, m.d); if (e && allow(f, m.k)) playEvent(f, m.k, e); } else if (m.t === 'clock' && Array.isArray(m.d) && m.d.length === 7 && m.d.every(v => Number.isInteger(v))) {
    const [y, mo, d, h, mi, s, ms] = m.d; if (y < 2020 || y > 2100) return; const diff = new Date(y, mo, d, h, mi, s, ms) - villageNow(); if (!isFinite(diff)) return; if (Math.abs(diff) > 600) { vclock.offset += diff; vclock.live = Math.abs(vclock.offset) < 1500; markTime(vclock.live ? 'live' : ''); blendSky(hourOf(villageNow()), false); }
    if (net.fresh) { net.fresh = false; const w = m.show; if (Array.isArray(w) && w.length === 3 && !show12.on) { const from = numb(w[1], 0, 90), v = villageNow(), day = v.getDate() === 25 && v.getMonth() === 11 || v.getDate() === 1 && v.getMonth() === 0; if (!w[0] || day && v.getHours() === 0) { if (w[0]) show12.rang = true; show12.played = plain(w[2], 40); startShow(!!w[0], plain(w[2], 40), from); } } } // came in while the fireworks were already going
  }
}
function cleanState(s) { if (!Array.isArray(s) || s.length !== 9) return null; const pose = typeof s[3] === 'string' && has(POSES, s[3]) ? s[3] : 'idle', gear = typeof s[4] === 'string' && has(PROPS, s[4]) ? s[4] : 'none'; return [numb(s[0], WORLD.x0, WX1), numb(s[1], WORLD.z0, WZ1), numb(s[2], -7, 7), pose, gear, s[5] ? 1 : 0, numb(s[6], -1.6, 1.6), numb(s[7], -1, 1), s[8] === 1 ? 1 : s[8] === 2 ? 2 : 0]; }
function cleanEvent(k, d) { if (k === 'wave' || k === 'wish') return 1; if (k === 'jump') return d === 2 ? 2 : 1; if (k === 'chat') return plain(d, 80); if (!d || typeof d !== 'object') return null; if (k === 'rocket') return { x: numb(d.x, -40, 40), h: numb(d.h, 36, 64, 48), k: Math.floor(numb(d.k, 0, 7)), p: Math.floor(numb(d.p, 0, PAIRS.length - 1)), d: numb(d.d, -3, 3) }; if (k === 'ball') return { x: numb(d.x, WORLD.x0, WX1), z: numb(d.z, WORLD.z0, WZ1) }; return null; }
const GAP = { rocket: 1200, ball: 700, chat: 600, wish: 1500, wave: 700, jump: 150 }; function allow(f, k) { const now = Date.now(); if (!has(GAP, k) || now - (f.did[k] || 0) < GAP[k]) return false; f.did[k] = now; return true; }
function playEvent(f, k, d) { if (k === 'chat') { f.speech = d; f.speechT = 3 + d.length * 0.07; logChat(f.name, d); } else if (k === 'wave') { f.wave = 1.7; if (dist2D(f, player) < 9) f.lookAt = player; } else if (k === 'jump') { if (d === 2) f.twirl = f.fly ? TAU : 0; else jump(f, geared(f) ? 4.7 : 3.7); } else if (k === 'wish') releaseLantern(f.x, f.z); else if (k === 'rocket') shootRocket(d); else if (k === 'ball') throwSnow(f, d, [player, ...npcs].find(q => dist2D(q, d) < 1.3) || null); }

// ---- friends as people in the village
function addFriend(id, name, coat) {
  const n = plain(name, 16) || 'Bạn', c = COATS.includes(coat) ? coat : COATS[1], f = makeActor({ name: n, id: 200 + net.seq + net.friends.size, isFriend: true, x: 0, z: 17, coat: c, scarf: c === 0xffe9a8 ? 0xd92d2d : 0xffe9a8, hat: 'santa', desc: 'Bạn đang chơi chung phòng với bạn.' }); f.anchored = true; f.did = {}; f.status = ''; f.key = id; f.net = null; f.rig.root.visible = false;
  f.rig.root.updateMatrixWorld = function (q) { if (this.visible) protoUpdate.call(this, q); }; f.tag = makeTag(f); clickable(f.rig.root, { npc: f }); actors.push(f); net.friends.set(id, f); showToast('🎉 ' + n + ' vừa vào phòng'); blip(660, 0.05, 0.12); blip(990, 0.05, 0.2, 0.12); drawRoom(); return f;
}
function removeFriend(f) { freeAll(f); f.order = null; drop(actors, f); drop(CLICKABLES, f.rig.root); scene.remove(f.rig.root); f.rig.root.traverse(o => { if (o.isSkinnedMesh) { o.geometry.dispose(); o.skeleton.dispose(); } }); f.tag.w.remove(); if (cam.follow === f) setFollow(player); if (inspecting && inspecting.npc === f) { inspecting = null; $('inspector').classList.remove('show'); } for (const n of actors) if (n.lookAt === f) n.lookAt = null; }
function moveFriends(dt) {
  for (const f of net.friends.values()) {
    if (f.speechT > 0 && (f.speechT -= dt) <= 0) f.speech = ''; f.dt = dt; const s = f.net; if (!s) continue; const far = Math.hypot(s[0] - f.x, s[1] - f.z); if (!f.met || far > 9) { f.met = true; f.x = s[0]; f.z = s[1]; f.yaw = s[2]; f.y = undefined; } else { const k = 1 - Math.exp(-9 * dt); f.x += (s[0] - f.x) * k; f.z += (s[1] - f.z) * k; f.yaw += wrapAngle(s[2] - f.yaw) * (1 - Math.exp(-11 * dt)); }
    if (f.gear !== s[4]) setGear(f, s[4]); f.seat = s[5] ? f : null; f.pitch = damp(f.pitch || 0, s[6], 8, dt); f.lean = s[7]; f.bite = s[8] === 1; f.catch = s[8] === 2; const p = s[3]; f.throwK = p === 'throwing' ? Math.min(1, (f.throwK || 0) + dt * 1.8) : 0; f.pose = p === 'idle' || p === 'walk' ? (f.sp > 0.4 ? 'walk' : 'idle') : p; if (f.lookAt && f.wave <= 0) f.lookAt = null;
  }
}

// ---- the panel
let roomNote = ''; const roomSay = t => { roomNote = t; if ($('room-note')) $('room-note').textContent = t; };
function drawRoom() {
  const on = net.on, asked = askedRoom(); $('room-out').hidden = on || net.busy; $('room-in').hidden = !on; $('room-wait').hidden = !net.busy; $('room-join').hidden = !asked; $('room-new').textContent = asked ? 'Mở phòng khác' : '🎄 Mở phòng mới'; $('room-note').textContent = roomNote;
  if (on) { const L = $('room-list'); L.textContent = ''; [[net.name + ' (bạn)', net.coat], ...friendList().map(f => [f.name, f.coat])].forEach(([n, c]) => { const e = document.createElement('span'), dot = document.createElement('i'); dot.style.background = '#' + c.toString(16).padStart(6, '0'); e.append(dot, n); L.appendChild(e); }); $('room-count').textContent = `${net.friends.size + 1}/${ROOM_MAX} người`; $('room-link').value = roomLink(); }
}
function logChat(who, text) { const L = $('room-log'), e = document.createElement('div'), b = document.createElement('b'); b.textContent = who + ': '; e.append(b, text); L.appendChild(e); while (L.children.length > 30) L.firstChild.remove(); L.scrollTop = 1e6; }
function sendChat() { const i = $('chat-in'), t = plain(i.value, 80); i.value = ''; if (!t || !net.on) return; const now = Date.now(); if (now - (net.saidAt || 0) < 650) return; net.saidAt = now; player.speech = t; player.speechT = 3 + t.length * 0.07; logChat(net.name, t); tellRoom('chat', t); }
function startNet() { // called once by the app when everything exists
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('lang.ban') || '{}') || {}; } catch (e) { /* private window */ } const nameIn = $('room-name'); nameIn.value = plain(saved.n, 16); net.coat = COATS.includes(saved.c) ? saved.c : COATS[Math.floor(Math.random() * COATS.length)];
  const sw = $('room-coats'); COATS.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', 'Màu áo'); b.classList.toggle('on', c === net.coat); b.addEventListener('click', () => { net.coat = c; [...sw.children].forEach(o => o.classList.toggle('on', o === b)); }); sw.appendChild(b); });
  const go = first => { net.name = plain(nameIn.value, 16); if (!net.name) { nameIn.focus(); return roomSay('Đặt một cái tên để bạn bè nhận ra nha.'); } try { localStorage.setItem('lang.ban', JSON.stringify({ n: net.name, c: net.coat })); } catch (e) { /* private window */ } enterRoom(first ? roomCode() : askedRoom(), first); };
  $('room-new').addEventListener('click', () => go(true)); $('room-join').addEventListener('click', () => go(false)); $('room-leave').addEventListener('click', () => leaveRoom()); $('room-stop').addEventListener('click', () => leaveRoom(false, true)); nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') go(!askedRoom()); });
  $('room-copy').addEventListener('click', async () => { const u = roomLink(); try { if (COARSE && navigator.share) { await navigator.share({ title: 'Làng Giáng Sinh 3D', text: 'Vào làng ngắm pháo hoa chung nè!', url: u }); return; } await navigator.clipboard.writeText(u); showToast('📋 Đã chép link, gửi cho bạn bè thôi!'); } catch (e) { if (e && e.name === 'AbortError') return; $('room-link').select(); document.execCommand('copy'); showToast('📋 Đã chép link phòng'); } });
  $('chat-form').addEventListener('submit', e => { e.preventDefault(); sendChat(); }); addEventListener('pagehide', () => { if (net.peer) try { net.peer.destroy(); } catch (e) { /* leaving anyway */ } }); drawRoom(); if (askedRoom()) { roomSay('Bạn được mời vào phòng này. Đặt tên rồi bấm Vào phòng nha!'); openPop('room-panel'); }
}
