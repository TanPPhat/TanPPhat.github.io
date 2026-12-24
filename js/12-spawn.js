'use strict';
const npcs = CAST.map((c, id) => { const n = makeActor({ pace: 2.5, id, ...c }); Object.assign(n, { cold: rnd() * 0.5, tired: rnd() * 0.6, hungry: rnd() * 0.8, chatCd: 6 + rnd() * 20, helloCd: 0, chat: null, hasId: c.role !== 'guest' }); actors.push(n); return n; });
for (const n of npcs) n.script = (n.brain || villager)(n);

// ---- meeting on the road: stop, talk, then carry on with whatever they were doing
const chats = [];
const QUIET = { none: 1, book: 1, letter: 1, card: 1, clip: 1, lantern: 1 }; for (const g in { ...GOODS, ...KEEPSAKES }) if (g !== 'gift') QUIET[g] = 1;
const indoors = a => ROOFS.some(r => !r.open && a.x > r.x0 - 1.5 && a.x < r.x1 + 1.5 && a.z > r.z0 - 1.5 && a.z < r.z1 + 1.5);
let chatScan = 0;
function updateChats(dt) {
  for (let i = chats.length - 1; i >= 0; i--) { const c = chats[i]; c.t -= dt; if (c.fest && (fest.show || fest.cheer > 0)) c.k = 99; else if (c.t > 0) continue; c.k++; if (c.k >= c.lines.length) { [c.a, c.b].forEach(o => { o.chat = null; o.chatCd = c.fest ? between(14, 30) : between(35, 70); o.pose = o.nav ? 'walk' : o.was || 'idle'; o.was = ''; o.lookAt = null; if (o.nav) { o.nav.best = 1e9; o.nav.idle = 0; } }); chats.splice(i, 1); continue; } const [who, text] = c.lines[c.k]; c.who = who; c.t = 1.5 + text.length * 0.045; say(who, text, c.t - 0.2); }
  chatScan -= dt; if (chatScan > 0) return; chatScan = 0.5; const free = npcs.filter(n => n.txt && n.nav && !n.nav.failed && !n.chat && n.chatCd <= 0 && QUIET[n.gear] && !n.anchored && !indoors(n));
  for (let i = 0; i < free.length; i++) for (let k = i + 1; k < free.length; k++) { const a = free[i], b = free[k]; if (dist2D(a, b) > 2.5 || !segClear(a.x, a.z, b.x, b.z, 0.1)) continue; const c = { a, b, lines: chatLines(a, b), k: -1, t: 0, who: a }; a.chat = b.chat = c; chats.push(c); return; }
}
npcs[2].txt = 'tuần tra quanh làng';

// ---- Christmas: drop everything, go to the square, look up. Everybody: from behind the counter, off the stage, out of bed, off the
//      train. Whoever is in the middle of something they cannot let go of (a ski run, a sleep) has until a minute before midnight.
const nearDoor = p => { const s = snapGoal(p.x, p.z); return s || { x: p.x, z: p.z }; };
function pullOut(n) { // straight onto their own feet at the nearest open spot, whatever they were in
  const bed = n.booked.find(b => b.quilt), at = bed && bed.spot || (n.ride ? doorAt(TRAIN.stop >= 0 ? TRAIN.stop : TRAIN.to, n.ride.car) : n.seat && n.seat.ap) || n, s = nearDoor(at); if (bed) bed.quilt.position.y = 0; if (n.seat && n.seat.by === n) n.seat.by = null; const bar = tow.bars.find(b => b.by === n); if (bar) bar.by = null;
  freeAll(n); setGear(n, 'none'); stopNav(n); Object.assign(n, { x: s.x, z: s.z, y: undefined, ride: null, rode: null, seat: null, floor: null, pitch: 0, lean: 0, lift: 0, throwK: 0, vx: 0, vz: 0, bite: false, catch: false, fly: false, skiing: false, locked: false, anchored: false, pose: 'idle' });
}
function* stepOut(n) { // out from behind a counter or down from the stage: the only ones who are held in place without a seat
  const S = STALLS.find(q => dist2D(q.vend, n) < 0.6), to = S ? snapGoal(S.x, S.z - 2.6) : nearDoor(n); if (S) S.shut = true; n.floor = null; n.status = 'nghỉ tay, ra ngắm pháo hoa 🎆'; yield* slide(n, to.x, to.z, Math.atan2(to.x - n.x, to.z - n.z), 1.4, 'walk'); n.anchored = false; n.pose = 'idle';
}
function skipAhead(n, p, keep) { // the clock was put forward: they set out long ago and are nearly there
  const g = snapGoal(p.x, p.z), path = g && findPath(n.x, n.z, g); if (!path) return Object.assign(n, nearDoor(p), { y: undefined }); let L = 0; for (let i = path.length - 1; i > 0; i--) { const a = path[i], b = path[i - 1], d = Math.hypot(a.x - b.x, a.z - b.z); if (L + d > keep) { const u = (keep - L) / d, s = nearDoor({ x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u) }); stopNav(n); Object.assign(n, { x: s.x, z: s.z, y: undefined, vx: 0, vz: 0 }); return; } L += d; }
}
const wayTo = (n, p) => { const g = snapGoal(p.x, p.z), path = g && findPath(n.x, n.z, g); if (!path) return 1e9; let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); return L; };
function* festive(n) {
  n.fest = true; if (n.ride && fest.left < 110 || n.pose === 'lie' || n.gear === 'skis' || n.gear === 'skates' || n.locked || n.anchored && fest.left < 12) pullOut(n); else if (n.seat) yield* standUp(n); else if (n.anchored) yield* stepOut(n); freeAll(n); setGear(n, 'none'); n.floor = null; n.txt = 'ra quảng trường đón Giáng Sinh'; const own = n.name === 'Tín' ? LOOKOUT : FEST_SPOTS, near = own.filter(q => !q.by).sort((a, b) => dist2D(a, n) - dist2D(b, n)), p = near.length ? near[Math.floor(rnd() * Math.min(3, near.length))] : null; if (p) { p.by = n; n.booked.push(p); }
  n.status = 'ra xem pháo hoa Giáng Sinh 🎆'; if (p) {
    const v = Math.max(n.pace * 1.35, 2.6), can = Math.max((fest.left - 4) * v * 0.85, between(5, 11)); if (fest.left < 170 && wayTo(n, p) > can) skipAhead(n, p, can);
    for (let i = 0, late = false; i < 4 && dist2D(n, p) > 1.2; i++) { if (!goTo(n, p.x, p.z, v)) { yield* hold(n, 0.6); continue; } n.pose = 'walk'; while (n.nav && !n.nav.failed) { if (!late && fest.left < 2 && dist2D(n, p) > 16) { late = true; skipAhead(n, p, between(6, 11)); break; } yield; } stopNav(n); }
    if (dist2D(n, p) > 8) Object.assign(n, nearDoor(p), { y: undefined }); n.pose = 'idle';
  } n.status = 'đón Giáng Sinh cùng cả làng 🎄'; let said = false;
  const sky = p ? front(p) : { x: 0, z: -40 };
  while (fest.gather) {
    if (!fest.show && !fest.cheer) { yield* mingle(n, own, sky, () => fest.show || !fest.gather); continue; } if (n.gear !== 'none') setGear(n, 'none');
    n.pose = fest.cheer > 0 ? 'cheer' : 'watch'; n.status = 'xem pháo hoa 🎆'; if (fest.cheer > 0 && !said) { said = true; say(n, voice(n, 'cheer'), 3.6); } if (fest.show && !n.speech && rnd() < n.dt * 0.012) say(n, voice(n, 'fireworks'), 2.6); face(n, sky.x, sky.z, n.dt); yield;
  }
  // the show is over: hugs, carols, dancing, photos; people drift off one by one, then an ordinary (but late and merry) evening goes on
  const stay = simTime + between(25, 150); n.status = 'vui Giáng Sinh ở quảng trường 🎄'; yield* mingle(n, own, sky, () => simTime > stay); setGear(n, 'none'); if (!n.speech) say(n, voice(n, 'after'), 3); yield* hold(n, 1.2, 'clap', { at: TREE });
  freeAll(n); n.fest = false; n.party = simTime + 900; n.toured = true; n.pose = 'idle'; yield* hold(n, between(0.5, 3)); n.script = (n.brain || villager)(n); yield;
}
// What people do while they wait for midnight and once the sky is quiet again: never just stand there
function* mingle(n, spots, at, stop) {
  let last = ''; while (!stop()) {
    if (rnd() < 0.3 && !n.anchored && !(fest.left > 0 && fest.left < 16)) { // wander over to somebody else's corner of the square
      const free = spots.filter(q => !q.by && dist2D(q, n) < 14); if (free.length) { const q = pick(free); freeAllBut(n); q.by = n; n.booked.push(q); setGear(n, 'none'); if (yield* walk(n, q)) at = front(q); if (stop()) return; }
    }
    const o = n.chatCd <= 0 && npcs.filter(q => q !== n && q.fest && !q.chat && !q.nav && !q.anchored && q.chatCd <= 0 && dist2D(q, n) < 4.2 && (q.gear === 'none' || QUIET[q.gear])).sort((a, b) => dist2D(a, n) - dist2D(b, n))[0];
    if (o) { const c = { a: n, b: o, lines: chatLines(n, o, true), k: -1, t: 0, who: n, fest: true }; n.chat = o.chat = c; n.was = o.was = ''; if (o.pose !== 'idle') o.was = o.pose; chats.push(c); yield; continue; }
    const w = n.baby ? ['clap', 'dance', 'look'] : n.kid ? ['dance', 'throw', 'clap', 'sing', 'look'] : ['cup', 'cup', 'sing', 'photo', 'clap', 'dance', 'rub', 'look'], k = pick(w.filter(q => q !== last)); last = k;
    if (k === 'cup') { setGear(n, 'cup'); yield* hold(n, between(9, 16), 'drink', { at, until: stop }); setGear(n, 'none'); }
    else if (k === 'photo') { setGear(n, 'phone'); yield* hold(n, between(3, 6), 'photo', { at: rnd() < 0.6 ? TREE : at, until: stop }); setGear(n, 'none'); }
    else if (k === 'throw') { const foe = npcs.find(q => q !== n && q.kid && !q.baby && q.fest && dist2D(q, n) < 12), to = foe || TREE; yield* hold(n, 1, 'pat', { at: to, until: stop }); setGear(n, 'snowball'); let t = 0, gone = false; while (t < 0.85) { t += n.dt; n.throwK = t < 0.4 ? 0 : (t - 0.4) / 0.3; n.pose = 'throwing'; face(n, to.x, to.z, n.dt); if (t > 0.55 && !gone) { gone = true; setGear(n, 'none'); throwSnow(n, foe || { x: n.x + Math.sin(n.yaw) * 5, z: n.z + Math.cos(n.yaw) * 5 }, foe); } yield; } n.throwK = 0; }
    else { if (k === 'sing' && !n.speech) say(n, voice(n, 'sing'), 3); yield* hold(n, k === 'look' ? between(2, 4) : between(7, 14), k, { at: k === 'sing' || k === 'dance' ? TREE : at, until: stop }); }
  }
}
const WORKERS = new Set(['Lễ Tân ID', 'Mixi DJ', 'Lofi Girl', 'Cô Hạt Dẻ', 'Chú Xúc Xích']); // they stand in their place without a seat
function callVillage() { for (const n of npcs) if (!n.fest && simTime > (n.callAt || 0)) {
  const late = fest.left < 60, busy = n.chat || n.locked || n.anchored && !n.seat && !WORKERS.has(n.name) || n.gear === 'skis' || n.gear === 'skates' || n.pose === 'lie'; if (busy && !late) continue; if (n.name === 'Barista' && fest.left > 25 && cafe.orders.some(o => (o.who.isPlayer || o.who.isFriend) && (o.state === 'new' || o.state === 'making'))) continue;
  if (n.chat) { const c = n.chat; drop(chats, c); for (const o of [c.a, c.b]) { o.chat = null; o.was = ''; o.pose = o.nav ? 'walk' : 'idle'; } } if (n.name === 'Barista') cafe.orders.forEach(o => { if (o.state === 'new' || o.state === 'making') o.state = 'void'; }); if (n.name === 'Lễ Tân ID') desk.job = null; if (fam.n.includes(n)) { fam.n.splice(fam.n.indexOf(n), 1); n.atTable = false; } n.script = festive(n); } }

const visitors = () => net.friends.size ? [player, ...net.friends.values()] : [player];
function updateVillage(dt) {
  simTime += dt; tow.u = (tow.u + dt * 3 / (tow.len * 2)) % 1; tow.bars.forEach((b, i) => { b.u = (tow.u + i / tow.n) % 1; });
  updateBalls(dt); if (net.on) friendMeals(dt); for (let i = crumbs.length - 1; i >= 0; i--) if ((crumbs[i].t -= dt) <= 0) crumbs.splice(i, 1);
  if (net.guest) showVillage(dt); else { updateChats(dt); updateFamily(dt); if (fest.gather) callVillage(); const seen = visitors(); for (const n of npcs) {
    n.dt = dt; if (n.speechT > 0 && (n.speechT -= dt) <= 0) n.speech = ''; if (n.lookT > 0 && (n.lookT -= dt) <= 0) n.lookAt = null; n.chatCd -= dt; n.helloCd -= dt; n.cold = clamp(n.cold + (indoors(n) ? -0.01 : 0.0035) * dt, 0, 1.5); n.tired = clamp(n.tired + (n.seat || n.pose === 'lie' ? 0 : 0.0026) * dt, 0, 1.5); n.hungry = clamp(n.hungry + 0.0028 * dt, 0, 1.5);
    if (n.chat) { const o = n.chat.a === n ? n.chat.b : n.chat.a; face(n, o.x, o.z, dt); n.pose = n.chat.who === n ? 'talk' : 'listen'; } else if (n.script.next().done) n.script = (n.brain || villager)(n);
    if (n.helloCd <= 0 && !n.chat && n.pose !== 'lie' && n.pose !== 'pray' && n.pose !== 'ski' && n.pose !== 'cover') { const to = seen.find(q => dist2D(n, q) < 3.2); if (to) { n.helloCd = between(50, 90); n.lookAt = to; n.lookT = 3; if (n.pose !== 'crouch') n.wave = 1.5; if (!n.speech) say(n, hello(n, to), 2.8); } }
  } }
  for (const a of actors) walkActor(a, dt); separate(); for (const a of actors) flight(a, dt); updateCones(dt);
}
