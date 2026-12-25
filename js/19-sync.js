'use strict';
// =========================================================
// 19. ONE VILLAGE FOR THE WHOLE ROOM
//     The host's computer runs the villagers, everybody else in the room shows them (a little under a quarter of a
//     second later, so that they move smoothly). What a guest does with the village (take a seat, queue, order, put
//     something down, talk to somebody) is asked of the host, which decides. Leaving the room, or losing the host,
//     brings the villagers of this computer back to life where they stand.
//       host -> guest   m: where people are, ten times a second   v: anything else that changed   y: speech   x: snowballs, lanterns
//       guest -> host   w: what I have booked / ordered (a state, repeated)   i: single requests
//     Nothing from the network is trusted: every value is checked before it is used.
// =========================================================
const PLACES = [], placeIx = new Map(), LAG = 0.24, clean = s => typeof s === 'string' ? plain(s, 90) : '';
function listPlaces() { if (PLACES.length) return; for (const s of [...SEATS, ...SPOTS, ...BEDS, FEAST.crib, ...RINK.lanes, ...tow.bars, ...TRAIN.seats]) if (s && !placeIx.has(s)) { placeIx.set(s, PLACES.length); PLACES.push(s); } }
const refOf = a => !a ? -1 : a.isPlayer ? net.host ? 'h' : net.me : a.isFriend ? a.key : a.id, whoIs = r => typeof r === 'number' ? npcs[r] || null : r === net.me ? player : typeof r === 'string' && net.friends.get(r) || null;
const sync = { last: {}, at: 0, full: 0, pos: [], posAt: 0, off: null, q: [], wants: '', wantsAt: 0, lost: 0, out: 0, got: 0, t0: 0 };

// ---- host: what the village looks like right now, one small value per thing
function world() {
  const o = {}, B = (n, i) => (n.bite ? 1 : 0) + (n.catch ? 2 : 0) + (n.wave > 0 ? 4 : 0) + (n.fest ? 8 : 0) + (n.chat ? 16 : 0) + (rideOf(n) ? 32 : 0) + (n.hi > 0 ? 64 : 0) + (n.nod > 0 ? 128 : 0);
  npcs.forEach((n, i) => { o['n' + i] = [n.pose === 'walk' ? 'idle' : n.pose, n.gear, n.seat ? placeIx.get(n.seat) ?? -1 : -1, r2(n.pitch || 0), r2(n.lean || 0), r2(n.lift || 0), n.floor === null || n.floor === undefined ? 0 : r2(n.floor), refOf(n.lookAt), B(n)]; o['s' + i] = n.chat ? 'đang trò chuyện 💬' : n.status || ''; });
  const by = []; PLACES.forEach((p, i) => { if (p.by) by.push(i, refOf(p.by)); }); o.by = by; for (const it of ITEMS) o['i' + it.id] = [it.gear, r2(it.x), r2(it.z), r2(it.y), r2(it.yaw), it.lie, it.st, it.from ? it.from.map(r2) : 0, it.gone, it.by ? 1 : 0];
  const digits = f => DRIFTS.map(d => Math.round(clamp(f(d), 0, 1) * 9)).join(''); o.dk = digits(d => d.k); o.dh = digits(d => d.heap ? d.heap.k : 0); o.sh = STALLS.map(S => (S.shut ? 1 : 0) + (S.order ? 2 : 0)); o.kt = KIT.map(k => k.on ? [r2(k.x), r2(k.z), r2(k.yaw)] : 0); o.vi = [village.mail, village.gifts, SLED.count]; o.fi = FISHING.map(f => f.caught);
  o.fe = [fam.phase, FEAST.g.visible ? 1 : 0, FEAST.turkey.visible ? 1 : 0, FEAST.cut.visible ? 1 : 0, ...FEAST.gifts.map(g => g.visible ? 1 : 0)]; o.qu = [...BEDS, FEAST.crib].map(b => r2(b.quilt.position.y)); o.sk = [refOf(seek.by), seek.on ? 1 : 0, seek.found ? 1 : 0, seek.spot ? HIDES.indexOf(seek.spot) : -1, seek.asleep ? 1 : seek.away ? 2 : 0];
  o.cl = cafe.line.map(refOf); o.od = friendList().filter(f => f.order).map(f => [f.key, f.order.seq, f.order.state]); return o;
}
const sendAll = (list, m) => { const s = DEBUG ? JSON.stringify(m).length : 0; for (const L of list) { if (sendTo(L.c, m)) sync.out += s; else L.stale = true; } };
function sendValues(list, v, T, head = {}) { // PeerJS refuses anything near 16 KB, so a long list goes out in pieces
  let part = {}, size = 0, first = true; const flush = () => { sendAll(list, { t: 'v', T, ...(head.full ? { full: 1 } : {}), ...(first ? head : {}), v: part }); part = {}; size = 0; first = false; }; for (const k in v) { const s = v[k].length + k.length; if (size && size + s > 3600) flush(); part[k] = JSON.parse(v[k]); size += s; } if (size || first && head.full) flush();
}
function hostSync(now) {
  const all = [...net.links.values()].filter(L => L.hi); if (!all.length) { net.voiced.length = net.fx.length = 0; sync.last = {}; sync.pos = []; return; } const T = Math.round(now), whole = now - sync.posAt > 2500, p = [];
  npcs.forEach((n, i) => { const q = sync.pos[i]; if (q && !whole && rideOf(n)) return; if (whole || !q || Math.abs(q[0] - n.x) > 0.008 || Math.abs(q[1] - n.z) > 0.008 || Math.abs(wrapAngle(q[2] - n.yaw)) > 0.03) { sync.pos[i] = [n.x, n.z, n.yaw]; p.push(i, r2(n.x), r2(n.z), r2(wrapAngle(n.yaw))); } }); if (whole) sync.posAt = now;
  const a = []; if (whole || (sync.beastN = (sync.beastN || 0) + 1) % 2 === 0) BEASTS.forEach((b, i) => { const s = beastState(b), k = s.join(); if (whole || b.sent !== k) { b.sent = k; a.push(i, ...s); } }); if (p.length || a.length || whole) sendAll(all, { t: 'm', T, p, ...(a.length ? { a } : {}), ...(whole ? { u: Math.round(tow.u * 1e4) / 1e4 } : {}) });
  if (now - sync.at > 190) {
    sync.at = now; const w = world(), diff = {}; let any = false; for (const k in w) { const s = JSON.stringify(w[k]); w[k] = s; if (sync.last[k] !== s) { diff[k] = s; any = true; } } for (const k in sync.last) if (!(k in w)) { diff[k] = '0'; any = true; } sync.last = w;
    const fresh = all.filter(L => L.stale || !L.met); if (any) sendValues(all.filter(L => !fresh.includes(L)), diff, T); for (const L of fresh) { L.met = true; L.stale = false; sendValues([L], w, T, { full: 1, n: PLACES.length, ids: ITEMS.map(q => q.id) }); sync.posAt = 0; }
  }
  if (net.voiced.length) { sendAll(all, { t: 'y', T, s: net.voiced.slice(0, 24) }); net.voiced.length = 0; } if (net.fx.length) { sendAll(all, { t: 'x', T, s: net.fx.slice(0, 24) }); net.fx.length = 0; }
}
// what a guest has booked, ordered and is playing. The same rules as for villagers: whoever was there first keeps it
function guestWants(f, m) {
  const b = Array.isArray(m.b) ? m.b.slice(0, 5).filter(i => Number.isInteger(i) && PLACES[i]) : [], now = b.map(i => PLACES[i]); f.booked.slice().forEach(p => { if (!now.includes(p)) unbook(f, p); }); for (const p of now) if (!p.by) { p.by = f; f.booked.push(p); }
  if (m.l) { if (!cafe.line.includes(f) && cafe.line.length < CAFE_LINE.length) cafe.line.push(f); } else drop(cafe.line, f);
  const o = Array.isArray(m.o) && m.o.length === 4 && Number.isInteger(m.o[0]) && has(GOODS, m.o[3]) ? m.o : null; if (f.order && (!o || o[0] !== f.order.seq)) { const q = f.order; f.order = null; endOrder(q, q.state === 'ready' ? 'done' : 'void'); }
  if (o && !f.order && o[0] !== f.orderSeq) { f.orderSeq = o[0]; const k = o[1], p = PLACES[o[2]]; if ((k === 0 || k === 1 || k === 2) && p) { const busy = dist2D(f, p) > 7 || k && (STALLS[k - 1].order || STALLS[k - 1].shut); f.order = { who: f, seq: o[0], service: k, slot: p, spot: p, item: o[3], state: busy ? 'void' : 'new' }; if (!busy) k ? STALLS[k - 1].order = f.order : cafe.orders.push(f.order); } }
  const s = m.s === 1 || m.s === 2 ? m.s : 0; if (s && (!seek.by || seek.by === f) && !seek.asleep && !seek.away) { if (seek.by !== f) { seek.by = f; seek.found = false; } seek.on = s === 2; } else if (!s && seek.by === f && !f.foundAt) { seek.by = null; seek.on = false; }
}
function guestAsks(f, k, d) {
  if (k === 'take') { const it = ITEMS.find(q => q.id === d), ok = !!it && !it.gone && !it.fly && (!it.by || it.by === f || it.by.isPlayer !== true) && dist2D(it, f) < 6, L = net.links.get(f.key); if (ok) takeItem(it); return L && sendTo(L.c, { t: 'got', id: numb(d, 0, 1e9), ok: ok ? 1 : 0 }); }
  if (k === 'found') { if (seek.by === f && seek.spot && dist2D(f, seek.spot) < 5) { seek.found = true; f.foundAt = 1; setTimeout(() => { f.foundAt = 0; if (seek.by === f) { seek.by = null; seek.on = false; } }, 1200); } return; }
  if (k === 'deer') { if (FEED_SPOTS.some(s => dist2D(f, s) < 5)) crumbs.deer = simTime + 45; return; } if (k === 'mail') { if (dist2D(f, MAILBOX) < 5) village.mail = Math.min(99, village.mail + 1); return; } if (k === 'fish') { const q = FISHING[d]; if (q && dist2D(f, q.seat) < 4) { q.caught = Math.min(3, q.caught + 1); showCatch(q); } return; }
  if (k === 'ask') { const n = npcs[d]; if (n && dist2D(n, f) < 12) askPlayer(n, f); return; } if (k === 'hey') { const n = Array.isArray(d) && npcs[d[0]]; if (n && typeof d[1] === 'string' && has(HEY, d[1]) && dist2D(n, f) < 30) heyPlayer(n, d[1], f); return; }
  if (k === 'tree') { if (dist2D(f, TREE_DROP) < 5) giftToTree(); return; }
  if (k === 'put') { const it = cleanItem(d); if (it && Math.hypot(it.x - f.x, it.z - f.z) < 10) addItem({ ...it, own: f }); }
}
function cleanItem(d) {
  if (!d || typeof d !== 'object' || typeof d.gear !== 'string' || !(has(GOODS, d.gear) || has(TRASH, d.gear) || has(HOMES, d.gear))) return null; const x = numb(d.x, WORLD.x0, WX1), z = numb(d.z, WORLD.z0, WZ1), g = groundY(x, z), s = d.st && typeof d.st === 'object' ? d.st : {}, st = {}; if (GOODS[d.gear]) st.left = numb(s.left, 1, 90, GOODS[d.gear].s); if (d.gear === 'tray') { st.food = s.food ? 1 : 0; st.meal = numb(s.meal, 0, MEAL); st.drink = typeof s.drink === 'string' && has(GOODS, s.drink) ? s.drink : ''; }
  return { gear: d.gear, x, z, y: numb(d.y, g - 0.5, g + 2.4, g), yaw: numb(d.yaw, -7, 7), lie: d.lie ? 1 : 0, st, gone: d.gone ? 1 : 0, from: Array.isArray(d.from) && d.from.length === 3 ? [numb(d.from[0], WORLD.x0, WX1), numb(d.from[1], -3, 60), numb(d.from[2], WORLD.z0, WZ1)] : null };
}
const showCatch = f => f.fish.forEach((m, i) => { m.visible = i < f.caught; }), npcWish = n => { releaseLantern(n.x, n.z); if (net.host) net.fx.push(['l', r2(n.x), r2(n.z)]); };

// ---- guest: ask, and show
function tellHost(k, d) { if (net.guest) sendTo(net.link, { t: 'i', k, d }); }
function sendWants(now) {
  const o = net.order, m = { t: 'w', b: [...player.booked, ...tow.bars.filter(b => b.by === player)].map(p => placeIx.get(p)).filter(i => i !== undefined), l: cafe.line.includes(player) ? 1 : 0, o: o && o.state !== 'void' && o.state !== 'done' ? [o.seq, o.service, placeIx.get(o.slot), o.item] : 0, s: seek.by === player ? seek.on || play.hunt > 0 ? 2 : 1 : 0 }, k = JSON.stringify(m); if (k !== sync.wants || now - sync.wantsAt > 2000) { if (sendTo(net.link, m)) { sync.wants = k; sync.wantsAt = now; } }
}
function fromVillage(m) { // m, v, y, x, got, you
  const now = performance.now(); if (m.t === 'you') { if (typeof m.id === 'string' && /^g\d{1,6}$/.test(m.id)) net.me = m.id; return; } if (m.t === 'got') { net.got = { id: m.id, ok: !!m.ok }; return; }
  if (!sync.t0) { sync.t0 = now; sync.got = 0; } const T = numb(m.T, 0, 1e13); if (m.t === 'm' && T) { const off = T - now; sync.off = sync.off === null || off > sync.off || sync.off - off > 1500 ? off : sync.off - 0.6; } // the least delayed message tells how the two clocks compare
  if (m.t === 'm') {
    const p = m.p; if (Array.isArray(p) && p.length <= npcs.length * 4) for (let k = 0; k + 3 < p.length; k += 4) { const n = npcs[p[k]]; if (n) pushSample(n, T, numb(p[k + 1], WORLD.x0, WX1), numb(p[k + 2], WORLD.z0, WZ1), [numb(p[k + 3], -7, 7)]); } if (Array.isArray(m.a) && m.a.length <= BEASTS.length * 6) for (let k = 0; k + 5 < m.a.length; k += 6) { const b = BEASTS[m.a[k]]; if (b) { pushSample(b, T, numb(m.a[k + 1], WORLD.x0, WX1), numb(m.a[k + 2], WORLD.z0, WZ1), [numb(m.a[k + 3], -7, 7), numb(m.a[k + 4], 0, 99) | 0, numb(m.a[k + 5], -2, 9)]); } } if (m.u !== undefined) { const u = numb(m.u, 0, 1); if (Math.abs(((u - tow.u) % 1 + 1.5) % 1 - 0.5) > 0.004) tow.u = u; }
  } else if (sync.q.length < 400) sync.q.push([T, m]);
}
function pushSample(n, T, x, z, more) { const b = n.buf || (n.buf = []), l = b[b.length - 1]; if (l) { if (T <= l[0]) return; if (Math.hypot(l[1] - x, l[2] - z) > 6) b.length = 0; else if (T - l[0] > 170) b.push([T - 100, ...l.slice(1)]); } b.push([T, x, z, ...more]); if (b.length > 30) b.shift(); }
function puppet(n, R) { const b = n.buf; if (!b || !b.length) return null; while (b.length > 1 && b[1][0] <= R) b.shift(); const a = b[0], c = b[1]; if (c && R > a[0]) { const u = (R - a[0]) / (c[0] - a[0]); n.x = lerp(a[1], c[1], u); n.z = lerp(a[2], c[2], u); n.yaw = a[3] + wrapAngle(c[3] - a[3]) * u; } else { n.x = a[1]; n.z = a[2]; n.yaw = a[3]; } return a; }
const roomTime = () => sync.off === null ? 0 : performance.now() + sync.off - LAG * 1000;
const LIST = v => Array.isArray(v) ? v : [];
const APPLY = {
  n(i, v) {
    const n = npcs[i]; if (!n || !Array.isArray(v) || v.length !== 9) return; n.told = typeof v[0] === 'string' && has(POSES, v[0]) ? v[0] : 'idle'; const g = typeof v[1] === 'string' && has(PROPS, v[1]) ? v[1] : 'none'; if (n.gear !== g) setGear(n, g); const s = PLACES[v[2]]; n.seat = s && s.yaw !== undefined && (s.car || SEATS.includes(s)) ? s : null; n.toldP = numb(v[3], -1.7, 1.7); n.toldL = numb(v[4], -1, 1); n.toldU = numb(v[5], -1, 4); const fl = numb(v[6], -5, 60); n.floor = fl ? fl : null; n.lookAt = whoIs(v[7]); n.lookT = n.lookAt ? 99 : 0; const b = numb(v[8], 0, 255) | 0; if (b & 64 && !(n.hi > 0) && !n.hiSeen) n.hi = 1.25; n.hiSeen = !!(b & 64); if (b & 128 && !(n.nod > 0) && !n.nodSeen) n.nod = 0.9; n.nodSeen = !!(b & 128); n.bite = !!(b & 1); n.catch = !!(b & 2); n.waving = !!(b & 4); n.fest = !!(b & 8); n.talking = !!(b & 16); n.ride = b & 32 && n.seat && n.seat.car ? n.seat : null;
  },
  s(i, v) { if (npcs[i]) npcs[i].status = clean(v); },
  i(id, v) {
    const old = ITEMS.find(q => q.id === id); if (!Array.isArray(v) || v.length !== 10) { if (old) takeItem(old); return; } if (old) { old.by = v[9] ? old.by || npcs[1] : null; return; } const it = cleanItem({ gear: v[0], x: v[1], z: v[2], y: v[3], yaw: v[4], lie: v[5], st: v[6], from: v[7], gone: v[8] }); if (!it || !(id > 0 && id < 1e9)) return; const mine = ITEMS.find(q => q.ghost && q.gear === it.gear && Math.hypot(q.x - it.x, q.z - it.z) < 0.06); if (mine) { mine.id = id; mine.ghost = 0; mine.y = it.y; } else addItem({ ...it, id, from: sync.full ? null : it.from });
  },
  by(v) {
    const m = new Map(); v = LIST(v); for (let k = 0; k + 1 < v.length && k < 400; k += 2) if (PLACES[v[k]]) m.set(PLACES[v[k]], v[k + 1]); let lost = false;
    for (const p of PLACES) { const r = m.get(p); if (p.by === player) { if (r !== undefined && r !== net.me && r !== -1) lost = true; continue; } p.by = r === undefined || r === net.me ? null : whoIs(r); } sync.lost = lost ? sync.lost || performance.now() : 0;
  },
  dk(v) { if (typeof v === 'string') DRIFTS.forEach((d, i) => { const k = +v[i]; if (k >= 0) { d.to = k / 9; if (sync.full) d.k = d.to; } }); }, dh(v) { if (typeof v === 'string') DRIFTS.forEach((d, i) => { const k = +v[i]; if (d.heap && k >= 0) { d.heap.to = k / 9; if (sync.full) d.heap.k = d.heap.to; } }); },
  sh(v) { STALLS.forEach((S, i) => { const k = LIST(v)[i] | 0; S.shut = !!(k & 1); if (!S.order || S.order.who !== player) S.order = k & 2 ? { who: null, state: 'making' } : null; }); },
  vi(v) { v = LIST(v); village.mail = numb(v[0], 0, 99) | 0; village.gifts = numb(v[1], 0, 99) | 0; SLED.count = numb(v[2], 0, 6) | 0; SLED.boxes.forEach((b, i) => { b.visible = i < SLED.count; }); treeGifts.forEach((g, i) => { g.visible = i < village.gifts; }); },
  kt(v) { v = LIST(v); KIT.forEach((k, i) => { const q = v[i]; if (Array.isArray(q)) showKit(i, true, numb(q[0], WORLD.x0, WX1), numb(q[1], WORLD.z0, WZ1), numb(q[2], -7, 7)); else showKit(i, false); }); },
  fi(v) { FISHING.forEach((f, i) => { f.caught = numb(LIST(v)[i], 0, 3) | 0; showCatch(f); }); },
  fe(v) { v = LIST(v); fam.phase = ['day', 'cook', 'call', 'carve', 'eat', 'gifts'].includes(v[0]) ? v[0] : 'day'; FEAST.g.visible = !!v[1]; FEAST.turkey.visible = !!v[2]; FEAST.cut.visible = !!v[3]; FEAST.gifts.forEach((g, i) => { g.visible = !!v[4 + i]; }); },
  qu(v) { [...BEDS, FEAST.crib].forEach((b, i) => { b.quilt.position.y = numb(LIST(v)[i], 0, 1); }); },
  sk(v) { v = LIST(v); seek.asleep = v[4] === 1; seek.away = v[4] === 2; seek.spot = HIDES[v[3]] || null; const who = whoIs(v[0]); if (seek.by === player) { if (who && who !== player) { seek.by = who; if (player.task) stopTask(); play.hunt = 0; showToast('Có người rủ Tín chơi trước rồi, lát thử lại nha.'); } return; } seek.by = who === player ? null : who; seek.on = !!v[1]; seek.found = !!v[2]; },
  cl(v) { const mine = cafe.line.includes(player), L = LIST(v).slice(0, 8).map(whoIs).filter(a => a && (a !== player || mine)); if (mine && !L.includes(player)) L.push(player); cafe.line.splice(0, cafe.line.length, ...L); },
  od(v) { for (const q of LIST(v)) if (Array.isArray(q) && q[0] === net.me && net.order && q[1] === net.order.seq && ['making', 'ready', 'void'].includes(q[2])) net.order.state = q[2]; }
};
function applyNews(m) {
  if (m.t === 'v') { if (!m.v || typeof m.v !== 'object') return; if (m.full) sync.full = 1; if (Array.isArray(m.ids)) { const keep = new Set(m.ids.slice(0, 80)); ITEMS.slice().forEach(q => { if (!keep.has(q.id) && !q.ghost) takeItem(q); }); if (m.n !== PLACES.length) showToast('Hai máy đang chạy hai phiên bản khác nhau, tải lại trang (Ctrl+F5) nha'); } for (const k in m.v) { const q = /^([a-z]{1,2})(\d{0,9})$/.exec(k); if (q && has(APPLY, q[1])) q[2] ? APPLY[q[1]](+q[2], m.v[k]) : APPLY[k](m.v[k]); } sync.full = 0; }
  else if (m.t === 'y') { for (const q of LIST(m.s).slice(0, 24)) { const n = Array.isArray(q) && npcs[q[0]], t = n && plain(q[1], 140); if (t) { n.speech = t; n.speechT = numb(q[2], 0.5, 9, 3); } } }
  else if (m.t === 'x') for (const q of LIST(m.s).slice(0, 24)) { if (!Array.isArray(q)) continue; if (q[0] === 'l') releaseLantern(numb(q[1], WORLD.x0, WX1), numb(q[2], WORLD.z0, WZ1)); else if (q[0] === 'b' && npcs[q[1]]) throwSnow(npcs[q[1]], { x: numb(q[2], WORLD.x0, WX1), z: numb(q[3], WORLD.z0, WZ1) }, whoIs(q[4])); }
}
const drainNews = () => { while (sync.q.length) applyNews(sync.q.shift()[1]); };
function showVillage(dt) { // the guest's half of updateVillage
  const now = performance.now(), R = roomTime(); while (sync.q.length && (sync.q[0][0] <= R || sync.q.length > 200 || sync.off === null)) applyNews(sync.q.shift()[1]);
  for (const n of npcs) {
    n.dt = dt; if (n.speechT > 0 && (n.speechT -= dt) <= 0) n.speech = ''; n.anchored = true; puppet(n, R); const p = n.told || 'idle'; n.pose = p === 'idle' ? n.sp > 0.3 ? 'walk' : 'idle' : p; n.pitch = damp(n.pitch || 0, n.toldP || 0, 9, dt); n.lean = damp(n.lean || 0, n.toldL || 0, 9, dt); n.lift = damp(n.lift || 0, n.toldU || 0, 9, dt); n.throwK = p === 'throwing' ? Math.min(1, (n.throwK || 0) + dt * 1.8) : 0; if (n.waving) n.wave = Math.max(n.wave, 0.3);
  }
  for (const q of ITEMS) if (q.ghost && simTime - q.t > 4) { takeItem(q); break; } // the host never confirmed it
  if (sync.lost && now - sync.lost > 1100) { sync.lost = 0; if (player.seat || player.task) { stopNav(player); if (player.seat) player.task = leaveSeat(); else stopTask(); showToast('Có người tới chỗ đó trước rồi, tìm chỗ khác nha'); } }
}
// a plate on the table belongs to whoever is eating there
let mealT = 0; function friendMeals(dt) { if ((mealT -= dt) > 0) return; mealT = 0.25; for (const s of HALL_SEATS.concat(DINING)) { if (s.meal === play.table) continue; const e = actors.find(a => (a.isFriend || net.guest && !a.isPlayer) && a.gear === 'fork' && Math.hypot(a.x - s.x, a.z - s.z) < 0.5); if (e) { s.meal.visible = true; s.lent = simTime; } else if (s.lent !== undefined && simTime - s.lent > 7) { s.lent = undefined; s.meal.visible = false; } } }

// ---- from one kind of village to the other
function clearVillage() { // nobody is doing anything any more
  chats.length = 0; cafe.orders = []; desk.job = null; desk.line.length = 0; drop(cafe.line, null); for (const n of npcs) { drop(cafe.line, n); Object.assign(n, { chat: null, talking: false, nav: null, drive: null, lookAt: null, lookT: 0, speech: '', speechT: 0, wave: 0, pitch: 0, lean: 0, lift: 0, floor: null, ride: null, rode: null, bite: false, catch: false, fest: false, atTable: false, locked: false, throwK: 0, waving: false, shift: null }); if (n.meal) { n.meal.visible = false; n.meal = null; } n.booked.length = 0; }
  for (const p of PLACES) if (p.by && p.by !== player) p.by = null; for (const S of STALLS) S.order = null; for (const d of DRIFTS) d.by = null; seek.by = seek.spot = null; seek.on = seek.found = seek.asleep = seek.away = false; onBreak.by = null; fam.n.length = 0; cafe.line.splice(0, cafe.line.length, ...cafe.line.filter(a => a === player));
}
function toPuppets() { listPlaces(); if (player.task && !player.seat) stopTask(); clearVillage(); ITEMS.slice().forEach(takeItem); Object.assign(sync, { off: null, q: [], wants: '', wantsAt: 0, lost: 0, t0: 0 }); net.order = net.got = null; for (const n of npcs) { n.script = null; n.buf = []; n.told = 'idle'; n.toldP = n.toldL = n.toldU = 0; n.seat = null; n.anchored = true; } for (const b of BEASTS) { b.buf = []; b.go = b.then = null; b.v = 0; } }
function toLive() { // the villagers of this computer wake up where the host's villagers were last seen
  const seats = npcs.map(n => n.seat); clearVillage(); if (net.order) endOrder(net.order, 'void'); if (player.task && !player.seat) stopTask(); play.hunt = 0; Object.assign(fam, { phase: 'day', t: 60 }); FEAST.g.visible = false; for (const b of [...BEDS, FEAST.crib]) b.quilt.position.y = 0; for (const s of HALL_SEATS.concat(DINING)) if (s.meal !== play.table) s.meal.visible = false; ITEMS.forEach(q => { q.by = q.own = null; q.ghost = 0; q.t = simTime; });
  npcs.forEach((n, i) => { const s = seats[i], fixed = n.name === 'Lễ Tân ID'; n.seat = null; n.buf = null; n.pose = 'idle'; setGear(n, 'none'); n.toured = true; n.anchored = false; n.px = n.pz = 0; if (s && s.ap) { n.x = s.ap.x; n.z = s.ap.z; } if (fixed) { n.x = RECEPTION_POS.x; n.z = RECEPTION_POS.z; } const home = STALLS.find(S => dist2D(S.vend, n) < 0.5); if (!fixed && !home && clearance(n.x, n.z) < BODY_R - 0.05) { const g = snapGoal(n.x, n.z); if (g) { n.x = g.x; n.z = g.z; } } n.y = undefined; n.callAt = 0; n.script = (n.brain || villager)(n); });
  STALLS.forEach(S => { const v = seller(S); S.shut = !v || dist2D(v, S.vend) > 0.5; }); for (const b of BEASTS) { b.buf = null; b.go = b.then = null; b.v = 0; b.t = 1; b.climb = 0; b.away = false; const g = !b.free && clearance(b.x, b.z) < b.r * 0.6 && openSpot(b.x, b.z, b.r); if (g) { b.x = g.x; b.z = g.z; } }
}

// ---- keeping time while the tab is hidden: browsers stop drawing then, but the host's village has to go on for the others
let ticker = null, beatAt = 0, pumpAt = 0;
function roomPulse() {
  const now = performance.now(), idle = document.hidden || now - net.drawn > 600; if (net.on && now - beatAt > 92) { beatAt = now; beat(); }
  if (idle && net.guest) drainNews(); if (idle && net.on) { const lead = net.host && net.links.size; let left = Math.min(0.5, (now - pumpAt) / 1000); while (left > 0.001) { const d = Math.min(0.05, left); if (lead) { simulate(d); updateBeasts(d, time); updateFest(d, time); } if (SLEIGH.t >= 0) { updateSleigh(d, time); pullSleigh(d, time); } left -= d; } } pumpAt = now;
}
function startPulse() { stopPulse(); pumpAt = performance.now(); try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50);'], { type: 'text/javascript' }))); w.onmessage = roomPulse; w.onerror = () => { stopPulse(); ticker = setInterval(roomPulse, 50); }; ticker = w; } catch (e) { ticker = setInterval(roomPulse, 50); } }
function stopPulse() { if (ticker) typeof ticker === 'number' ? clearInterval(ticker) : ticker.terminate(); ticker = null; }
