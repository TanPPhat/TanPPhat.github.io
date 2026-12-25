'use strict';

// =========================================================
// 11. PLAYER
// =========================================================
const $ = id => document.getElementById(id);
const player = makeActor({ name: '★ TanPPhat', isPlayer: true, id: 99, x: -0.6, z: 16.6, yaw: Math.PI, coat: 0xc8282e, scarf: 0xffe9a8, hat: 'santa' });
player.task = null; player.wantSeat = null; player.pace = 4.4; player.locked = false; actors.push(player); cam.follow = player; wearEyes(player.rig);
const keys = {};
const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || ''), EMOTE_KEYS = Object.keys(EMOTES);
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (typing(e)) { if (e.key === 'Escape') { if (says.on) return closeSay(); e.target.blur(); if (upClose() && !maker.on) closePanels(); } return; } if (maker.on) { if (e.key === 'Escape') maker.skip(); return; } if (e.code === 'Tab' && (upClose() || play.scope)) { e.preventDefault(); if (!e.repeat) openPop('gear-panel'); return; } keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (e.repeat) return;
  if (menuPick && /^Digit[1-8]$/.test(e.code)) chooseMenu(+e.code[5] - 1); else if (e.code === 'Escape') pauseKey(); else if (e.code === 'KeyE') act(0); else if (e.code === 'KeyF') act(1); else if (e.code === 'KeyG') layDown(); else if (e.code === 'KeyX') throwIt(); else if (e.code === 'KeyB') backToMe(); else if (e.code === 'Space') hop(); else if (e.code === 'KeyH') toggleBare(); else if (e.code === 'KeyV') nextView(); else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !(e.isComposing || e.keyCode === 229) && !/^(BUTTON|A)$/.test(e.target.tagName || '')) { e.preventDefault(); return openSay(); } else if (/^Digit[1-8]$/.test(e.code)) emote(EMOTE_KEYS[+e.code[5] - 1]);
  if (e.code !== 'Escape' && ownsMouse() && !cam.locked) lockMouse(); // any key picks the game up again
});
function closePanels() { if (menuPick) closeMenu(); closeInspector(); openPop(''); }
function pauseKey() { if (cam.locked || performance.now() - (cam.freedAt || -999) < 300) return; if (panelOpen()) return closePanels(); if (play.scope) return void stopTask(); openPop('set-panel', true); } // while the mouse is held the browser itself takes Esc, and pointerlockchange opens the panel
window.addEventListener('keyup', e => { if (e.key === 'Meta') for (const k in keys) keys[k] = false; keys[e.code] = false; }); // macOS drops keyups while Cmd is held
document.addEventListener('click', e => { const b = document.activeElement; if (e.detail > 0 && b && b.tagName === 'BUTTON') b.blur(); }); // a button that was clicked lets go of the keyboard, or Space and Enter would press it again
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function setSitButton() { play.t = 0; }
function* playerSit(seat) {
  const ok = yield* walk(player, seat.ap, 4.6); if (!ok || (seat.by && seat.by !== player)) { showToast(ok ? 'Ghế vừa có người ngồi mất rồi!' : 'Không tới được ghế đó.'); player.wantSeat = null; return; }
  take(seat); player.seat = seat; setSitButton(); yield* slide(player, seat.x, seat.z, seat.yaw, 0.6, 'sit');
  yield* sitting(seat);
}
function* sitting(seat) { for (;;) { const g = player.gear; if (g === 'book') setGear(player, 'openbook'); player.pose = isDrink(g) ? 'sip' : FOOD[g] ? 'nibble' : g === 'openbook' ? 'study' : seat.tag === 'fire' || seat.tag === 'camp' ? 'warm' : seat.tag === 'desk' ? 'desk' : 'sit'; player.status = isDrink(g) ? 'nhấp từng ngụm ' + GOODS[g].n + ' ' + GOODS[g].i : FOOD[g] ? 'đang ăn ' + GOODS[g].n + ' ' + GOODS[g].i : g === 'openbook' ? 'đang đọc sách 📖' : ''; yield; } }
function* playerStand() { const s = player.seat; yield* standUp(player); if (s && s.by === player) s.by = null; setSitButton(); }
function goSit(seat) { if (hooves()) return; if (player.gear.startsWith('trolley')) layDown(true); if (seat.by && seat.by !== player) return showToast('Ghế này đang có người ngồi rồi!'); if (seat === player.seat) return toggleSit(); stopNav(player); player.wantSeat = seat;
  const from = player.seat; if (player.locked || from && player.pose === 'idle') return; if (!from) stopTask(); player.task = from ? (function* () { yield* leaveSeat(); yield* playerSit(seat); })() : playerSit(seat); showToast('Đang đi tới ghế…'); }
function toggleSit() {
  if (player.hoof) return;
  if (player.seat) { if (player.pose !== 'idle') player.task = leaveSeat(); return; }
  let best = null, bd = 16; for (const s of SEATS) { if (!s.ap || s.by) continue; const d = dist2D(s, player); if (d < bd) { bd = d; best = s; } } best ? goSit(best) : showToast('Không có ghế trống gần đây');
}
$('act-e').addEventListener('click', () => act(0)); $('act-f').addEventListener('click', () => act(1)); $('act-g').addEventListener('click', () => layDown()); $('act-x').addEventListener('click', throwIt); $('act-b').addEventListener('click', backToMe); $('menu-close').addEventListener('click', closeMenu);

const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 32), new THREE.MeshBasicMaterial({ color: lin(0xffc94d), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.userData.noBake = true; scene.add(ring);
function settle() { if (cam.fresh === false || cam.touched > 0) { cam.fresh = false; return; } cam.fresh = false; if (cam.mode === 'follow' && cam.follow === player && cam.pitch < 0.2) cam.tween = { yaw: cam.yaw, pitch: 0.34, t: 2.2 }; } // the page opens on a low view through the gate; the first step lifts the camera to a walking view
function playerGo(x, z) {
  if (player.aloft) return; if (player.locked) return lockedNote(); settle();
  player.wantSeat = null; const go = () => { if (player.deck && LOFT.inside(x, z)) { if (goLoft(player, x, z, 4)) { ring.position.set(x, LOFT.y1 + 0.05, z); ring.material.opacity = 0.95; } return; } if (goTo(player, x, z, keys.ShiftLeft ? 8 : 5.6)) { const g = player.nav.goal; ring.position.set(g.x, groundY(g.x, g.z) + 0.05, g.z); ring.material.opacity = 0.95; } else showToast('Chỗ đó không đi tới được'); };
  if (player.seat) player.task = (function* () { yield* leaveSeat(); go(); })(); else { stopTask(); go(); }
}

// nobody runs up a slope as fast as on the flat
const climbing = (a, dx, dz) => clamp(1 - 0.95 * Math.max(0, hillAt(a.x, a.z, dx, dz) - 0.04), 0.4, 1);
// on skis the body follows the slope and leans into the curve
function skiLean(n, dt) {
  const on = n.gear === 'skis' && !n.seat && !n.task && !n.anchored; if (!on) { if (n.skiing) { n.skiing = false; n.pitch = n.lean = 0; } return; } n.skiing = true;
  const v = Math.hypot(n.vx, n.vz), h = v > 0.4 ? Math.atan2(n.vx, n.vz) : n.yaw, d = n.wasDir === undefined ? 0 : wrapAngle(h - n.wasDir) / Math.max(dt, 0.001); n.wasDir = h; n.lean = damp(n.lean || 0, v > 3 ? clamp(d * v * 0.034, -0.5, 0.5) : 0, 6, dt); n.pitch = damp(n.pitch || 0, n.fly ? 0.06 : clamp(-Math.atan(hillAt(n.x, n.z, Math.sin(n.yaw), Math.cos(n.yaw))), -0.5, 0.6), 7, dt);
}
function updatePlayer(dt) {
  player.dt = dt; if (player.speechT > 0 && (player.speechT -= dt) <= 0) player.speech = ''; const g = player.gear; let mx = 0, mz = 0; if (keys.KeyW || keys.ArrowUp) mz--; if (keys.KeyS || keys.ArrowDown) mz++; if (keys.KeyA || keys.ArrowLeft) mx--; if (keys.KeyD || keys.ArrowRight) mx++;
  if (cam.mode === 'first') { const turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0); if (turn) { mx += turn; cam.yaw += turn * 2.1 * dt; cam.tween = null; cam.touched = time; } } // the arrow keys turn the head
  if (maker.on) mx = mz = 0; keepPlace();
  if (stick.on) { mx += stick.x; mz += stick.y; } const push = Math.min(1, Math.hypot(mx, mz));
  if ((mx || mz) && cam.mode === 'free' && !play.scope) { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), v = clamp(cam.dist * 0.8, 9, 40) * (keys.ShiftLeft || keys.ShiftRight ? 2.4 : 1) * dt; cam.tween = null; cam.touched = time; cam.want.x = clamp(cam.want.x + (mx * c + mz * s) * v, WORLD.x0 + 6, WX1 - 6); cam.want.z = clamp(cam.want.z + (-mx * s + mz * c) * v, WORLD.z0 + 6, WZ1 - 6); cam.want.y = damp(cam.want.y, terrainY(cam.want.x, cam.want.z) + 1.5, 6, dt); mx = mz = 0; } // the camera flies, the figure stays
  else if ((mx || mz) && cam.follow !== player && !play.scope) setFollow(player);
  const ice = onIce(player); player.drive = null; player.grip = ice && !player.nav ? g === 'skates' ? (mx || mz ? 2.6 : 0.95) : 1.5 : 11;
  if ((mx || mz) && !player.locked && !player.aloft) {
    settle();
    if (player.ride && player.ride.car > 4) { const C = CARS[player.ride.car]; if (!C.ready()) { if (!player.ride.out && time - (play.told || -9) > 5) { play.told = time; showToast(`Còn ${Math.ceil(C.wait() || 1)} giây mới về tới ${C.where}. Bấm E để xuống ở đó`); } } else if (!player.ride.out) { player.ride.out = true; player.task = leaveSeat(); } }
    else if (player.ride) { if (TRAIN.stop < 0) { if (!player.ride.out && time - (play.told || -9) > 5) { play.told = time; showToast(`Tàu đang chạy, còn ${Math.ceil(TRAIN.left)} giây tới ${STOPS[TRAIN.to]}. Bấm E để xuống ở đó`); } } else if (!player.ride.out) { player.ride.out = true; player.task = leaveSeat(); } }
    else if (player.seat) { if (player.pose !== 'idle') player.task = leaveSeat(); }
    else if (player.pose !== 'floor') { if (player.task) stopTask(); stopNav(player); const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), wx = mx * c + mz * s, wz = -mx * s + mz * c, l = Math.hypot(wx, wz); let v = (keys.ShiftLeft || keys.ShiftRight ? 8 : 5) * (player.hoof ? 1.3 : 1); if (g === 'skates') v = ice ? 8.5 : 2.6; if (g === 'tray' || g === 'trayDone') v = Math.min(v, 4); if (push < 1) v *= push; v *= climbing(player, wx, wz); player.drive = { x: wx / l * v, z: wz / l * v }; }
  }
  if ((g === 'skates' && (ice || player.fly) || g === 'skis') && !player.nav && !player.seat && !player.task && !player.anchored) { const d = player.drive, l = d ? Math.hypot(d.x, d.z) || 1 : 1; player.drive = null; glideOn(player, dt, d ? d.x / l : 0, d ? d.z / l : 0); }
  skiLean(player, dt);
  player.aim = cam.mode === 'first' && !player.nav && !player.task && !player.seat && !player.anchored && !cam.tween ? cam.yaw + Math.PI : undefined; if (cam.mode === 'first' && player.drive) cam.touched = time;
  if (player.task) { if (player.task.next().done) { player.task = null; } } else if (player.nav && player.nav.failed) stopNav(player);
  if (!player.seat && !player.anchored && !player.task) player.pose = g === 'skates' && ice && player.sp > 0.6 ? 'skate' : g === 'skis' && player.sp > 0.6 ? (player.sp > 5 || player.fly ? 'ski' : 'glide') : isDrink(g) && player.sp < 0.2 ? 'drink' : FOOD[g] && player.sp < 0.2 ? 'nibble' : fest.cheer > 0 && player.sp < 0.2 && g === 'none' ? 'cheer' : fest.show && player.sp < 0.2 && g === 'none' ? 'watch' : 'idle';
  updatePlay(dt);
  ring.material.opacity = player.nav ? 0.95 : Math.max(0, ring.material.opacity - dt * 3); ring.scale.setScalar(1 + Math.sin(simTime * 6) * 0.08);
}

// =========================================================
// 13. MUSIC & HUD
// =========================================================
const setText = (id, icon, txt) => { $(id).innerHTML = icon + ' <span class="txt"></span>'; $(id).lastChild.textContent = txt; };
$('btn-audio').addEventListener('click', () => music.on ? stopMusic() : startTrack(music.track)); $('btn-next').addEventListener('click', nextTune); showMusic();
// small panels that drop down from the buttons: one at a time
const POPS = { 'gear-panel': 'btn-gear', 'room-panel': 'btn-room', 'set-panel': 'btn-set' };
function openPop(id, keep = false) { for (const k in POPS) { const on = k === id && (keep || !$(k).classList.contains('open')); $(k).classList.toggle('open', on); $(POPS[k]).setAttribute('aria-expanded', on); } syncMouse(); }
for (const k in POPS) $(POPS[k]).addEventListener('click', () => openPop(k));
$('btn-resume').addEventListener('click', closePanels); const drawSounds = () => setText('btn-sounds', sounds.on ? '🔔' : '🔕', 'Chuông, pháo hoa: ' + (sounds.on ? 'Bật' : 'Tắt')); $('btn-sounds').addEventListener('click', () => { setSounds(!sounds.on); drawSounds(); if (sounds.on) setTimeout(() => chime(), 150); }); drawSounds();
function toggleBare() { const on = document.body.classList.toggle('bare'); openPop(''); $('btn-bare').textContent = on ? '👁️' : '🙈'; $('btn-bare').title = on ? 'Hiện lại bảng điều khiển (H)' : 'Ẩn hết bảng, chỉ ngắm cảnh (H)'; }
$('btn-bare').addEventListener('click', toggleBare);

let toastT = 0; function showToast(m) { const e = $('toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2400); }
let inspecting = null;
function refreshInspector() { if (!inspecting) return; const i = inspecting; let t = ''; if (i.npc) t = i.npc.isFriend ? HOLDING[i.npc.gear] || '' : 'Hiện tại: ' + (i.npc.chat ? 'đang trò chuyện 💬' : i.npc.status || 'đang dạo chơi'); else if (i.count === 'mail') t = `Đang có ${village.mail} lá thư chờ phát`; else if (i.count === 'gifts') t = `Trên xe đang có ${SLED.count}/6 hộp quà`; if ($('insp-now').textContent !== t) $('insp-now').textContent = t; }
function openInspector(info) {
  inspecting = info; const n = info.npc; $('insp-title').textContent = n ? n.name : info.name; $('insp-body').textContent = n ? n.desc : info.desc; const tags = $('insp-tags'), acts = $('insp-actions'); tags.textContent = acts.textContent = '';
  const btn = (t, f) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.addEventListener('click', f); acts.appendChild(b); };
  if (n) { if (!n.isFriend) btn('💬 Hỏi chuyện', () => { if (n.chat || n.talking || n.pose === 'lie') return showToast(n.name + (n.chat || n.talking ? ' đang dở câu chuyện, chờ chút nha' : ' đang ngủ mà')); askPlayer(n); const show = () => { if (inspecting && inspecting.npc === n && n.speech) $('insp-body').textContent = '“' + n.speech + '”'; }; net.guest ? setTimeout(show, 700) : show(); }); btn('🎥 Đi theo ' + n.name, () => { setFollow(n); cam.wantDist = 14; }); } else { (info.channels || []).forEach(c => { const s = document.createElement('span'); s.className = 'insp-tag'; s.textContent = c; tags.appendChild(s); }); if (info.view) btn('🔭 Ghé mắt nhìn', () => { closeInspector(); errand('scope'); }); if (info.hasMusicPicker) TRACKS.forEach((k, i) => btn('💿 ' + k.name, () => startTrack(i))); }
  refreshInspector(); $('inspector').classList.add('show'); syncMouse();
}
function closeInspector() { inspecting = null; $('inspector').classList.remove('show'); syncMouse(); }
$('insp-close').addEventListener('click', closeInspector);
document.querySelectorAll('.btn[data-do]').forEach(b => b.addEventListener('click', () => { openPop(''); errand(b.dataset.do); }));
{ const box = $('emotes'); Object.keys(EMOTES).forEach((k, i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = EMOTES[k][0]; b.title = EMOTES[k][1] + ' (' + (i + 1) + ')'; b.setAttribute('aria-label', EMOTES[k][1]); b.addEventListener('click', () => { if (k === 'rocket' || k === 'dance' || k === 'photo') openPop(''); emote(k); }); box.appendChild(b); }); }
document.querySelectorAll('.zone-btn').forEach(b => b.addEventListener('click', () => { const z = ZONES[b.dataset.zone]; document.querySelectorAll('.zone-btn').forEach(o => o.classList.toggle('active', o === b)); setFollow(null); cam.want.set(z.x, terrainY(z.x, z.z) + 1.5, z.z); cam.wantDist = z.camDist * (camera.aspect < 0.8 ? 1.35 : 1); cam.tween = { yaw: z.yaw === undefined ? 0.45 : z.yaw, pitch: z.pitch === undefined ? 0.42 : z.pitch, t: 2.2 }; openInspector(z); }));
$('btn-view').addEventListener('click', nextView); document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { openPop(''); setView(b.dataset.view); })); showView();
// phones: a stick to walk with while the camera is up close, and a button to jump
{ const s = $('stick'), k = s.firstElementChild; let id = null; const move = e => { const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.on = l > 0.16; stick.x = x; stick.y = y; k.style.transform = `translate(${x * R * 0.55}px,${y * R * 0.55}px)`; }; const end = e => { if (e.pointerId !== id) return; id = null; stick.on = false; stick.x = stick.y = 0; k.style.transform = ''; };
  s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); move(e); e.preventDefault(); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); } $('act-j').addEventListener('click', () => hop());

// Picture quality: auto starts crisp and only gives up pixels if the machine cannot keep up. "Max" turns everything on, wherever it is
const DPR = window.devicePixelRatio || 1, QUALITY = [['auto', '⚙️ Tự động', null], ['lite', '🍃 Nhẹ máy', Math.min(DPR, 1)], ['sharp', '💎 Siêu nét', Math.min(Math.max(DPR, 2), 3)], ['max', '🔥 Max hết', Math.min(Math.max(DPR, 2), 3)]];
const startRatio = () => Math.min(QUALITY[quality][2] || Math.min(Math.max(DPR, 1.5), 2), quality > 1 ? Math.max(1, Math.sqrt(16e6 / (window.innerWidth * window.innerHeight))) : 9); // never more than 16 million pixels a frame
let quality = 0, ratio = startRatio(), slow = 0, frames = 0, span = 0, tuning = true, before = null, lite = false, odd = false; renderer.setPixelRatio(ratio); // lite: a slow processor, so shadows are redrawn every other frame
const setRatio = r => { ratio = r; renderer.setPixelRatio(r); };
function setQuality(q, tell = true) {
  quality = q; tuning = q === 0; before = null; slow = 0; lite = false; const max = q === 3; sun.castShadow = q !== 1; setRatio(startRatio());
  if (max !== MAXED) { // more real lamps, finer and wider shadows, thicker snow, clearer air, nothing left out for being small or far
    MAXED = max; lampCount(max ? (COARSE ? 6 : 14) : LAMPS); const size = COARSE ? 2048 : max ? Math.min(6144, renderer.capabilities.maxTextureSize) : 4096; if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (max && !moreSnow) moreSnow = snowField(); if (moreSnow) moreSnow.visible = max; smallT = 0;
  }
  document.querySelectorAll('[data-quality]').forEach(b => b.classList.toggle('active', b.dataset.quality === QUALITY[q][0])); try { localStorage.setItem('lang.net', QUALITY[q][0]); } catch (e) { /* private window */ }
  if (tell) showToast(max ? '🔥 Bật hết: đèn, bóng đổ, tuyết, nhìn xa. Tên và lời thoại vẫn theo nút 🏷️' : q === 1 ? '🍃 Tắt bóng đổ, giảm độ nét cho nhẹ máy' : q === 2 ? '💎 Vẽ nét gấp đôi' : '⚙️ Tự động chỉnh theo sức máy');
}
document.querySelectorAll('[data-quality]').forEach(b => b.addEventListener('click', () => { const q = QUALITY.findIndex(k => k[0] === b.dataset.quality); if (q !== 3 && !MAXED) return setQuality(q); showToast('⏳ Đang đổi đồ họa, chờ vài giây…'); setTimeout(() => setQuality(q), 80); })); // the shaders are built again, which stops the picture for a moment
let meterN = 0, meterT = 0; function meter(raw) { meterN++; meterT += raw; if (meterT < 1) return; const fps = meterN / meterT; meterN = meterT = 0; if (!$('set-panel').classList.contains('open')) return; $('fps').textContent = `${Math.round(fps)} khung/giây` + (quality > 1 && fps < 28 ? ', máy hơi đuối, thử Tự động' : ''); }
function tuneQuality(raw) {
  if (!tuning) return; if (raw > 0.25) { frames = span = 0; return; } frames++; span += raw; if (span < 1.5) return; const fps = frames / span; frames = 0; span = 0;
  if (before) { // did fewer pixels actually help? if not, the limit is elsewhere (battery saver, busy CPU): give the sharpness back
    if (fps < before.fps * 1.12) { setRatio(before.ratio); tuning = false; lite = fps < 45; return; } before = null;
  }
  slow = fps < 40 ? slow + 1 : 0; if (slow >= 2 && ratio > 1) { before = { fps, ratio }; slow = 0; setRatio(Math.max(1, ratio * 0.8)); }
}

// ---- time of day: the village runs on the visitor's clock; these buttons only move it
const TIME_BTN = { live: () => { useRealTime(); showToast('🕒 Làng chạy theo giờ máy của bạn'); }, aurora: () => { setVillageTime(22, 10); weather.snow = 0.1; showToast('🌌 22:10, trời quang có cực quang'); }, sunset: () => { setVillageTime(17, 12); showToast('🌅 17:12, mặt trời sắp lặn'); }, day: () => { setVillageTime(9, 20); showToast('❄️ 9:20, buổi sáng trong làng'); }, noel: () => { setVillageTime(23, 59, 38, [24, 12]); if (!music.on && musicSaved.on === undefined) startTrack(0, true); setFollow(player); if (dist2D(player, PLAZA) > 16) playerGo(2, 14); showToast('🎆 Còn 22 giây nữa là Giáng Sinh, nhìn lên trời nha!'); } };
function markTime(k) { for (const b in TIME_BTN) $('btn-time-' + b).classList.toggle('active', b === k); }
for (const k in TIME_BTN) $('btn-time-' + k).addEventListener('click', () => { if (net.guest) return showToast('Giờ trong phòng do chủ phòng chỉnh, để mọi người cùng xem một cảnh'); if (k === 'noel') openPop(''); TIME_BTN[k](); markTime(k); blendSky(hourOf(villageNow()), false); });
let hudT = 0; const two = v => String(v).padStart(2, '0');
function updateHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.25; const d = villageNow(), y = d.getMonth() === 11 && d.getDate() > 25 ? d.getFullYear() + 1 : d.getFullYear(), left = new Date(y, 11, 25) - d, s = Math.floor(left / 1000), days = Math.floor(s / 86400), txt = `${two(d.getHours())}:${two(d.getMinutes())}`;
  const c = $('hud-clock'); if (c.textContent !== txt) c.textContent = txt; const n = left <= 0 ? 'Giáng Sinh an lành! 🎄' : days > 0 ? `còn ${days} ngày ${Math.floor(s % 86400 / 3600)} giờ tới Giáng Sinh` : `còn ${two(Math.floor(s / 3600))}:${two(Math.floor(s % 3600 / 60))}:${two(s % 60)} tới Giáng Sinh`; if ($('hud-left').textContent !== n) $('hud-left').textContent = n; let here = null, hd = 24; const at = cam.follow || cam.at; for (const z of Object.values(ZONES)) { const q = Math.hypot(z.x - at.x, z.z - at.z); if (q < hd) { hd = q; here = z; } } const p = '📍 ' + (here ? here.name : 'Đường làng'); if ($('hud-place').textContent !== p) $('hud-place').textContent = p; tidySigns();
}

// ---- floating names and speech
const layer = $('labels-layer');
function makeTag(a) { const w = document.createElement('div'); w.className = 'tag-3d' + (a.isPlayer || a.isFriend ? ' mate' : ''); w.innerHTML = '<div class="tag-in"><div class="speech-bubble" hidden></div><div class="npc-pill"><span></span><span class="npc-state"></span></div></div>'; w.querySelector('.npc-pill').classList.toggle('player', !!a.isPlayer); w.querySelector('.npc-pill').classList.toggle('friend', !!a.isFriend); w.querySelector('.npc-pill span').textContent = a.name; layer.appendChild(w); return { w, bubble: w.querySelector('.speech-bubble'), pillE: w.querySelector('.npc-pill'), state: w.querySelector('.npc-state'), s: null, b: null, on: null, far: null, pill: null, near: false }; }
for (const a of actors) { a.tag = makeTag(a); if (!a.isPlayer) clickable(a.rig.root, { npc: a }); }
const signTags = Object.values(ZONES).map(z => { const e = document.createElement('div'); e.className = 'zone-sign'; e.textContent = z.name; layer.appendChild(e); return { z, e, on: null }; });
const pv = new THREE.Vector3(), project = (x, y, z) => { pv.set(x, y, z).project(camera); return pv.z < 1 && Math.abs(pv.x) < 1.15 && Math.abs(pv.y) < 1.2 ? { x: (pv.x * 0.5 + 0.5) * window.innerWidth, y: (0.5 - pv.y * 0.5) * window.innerHeight } : null; };
// where two zone signs would overlap, only the nearer one stays
function tidySigns() { const kept = []; for (const s of signTags.filter(q => q.p).sort((a, b) => a.d - b.d)) { const w = (s.w = s.w || s.e.offsetWidth) + 10, hit = kept.some(k => Math.abs(k.p.x - s.p.x) < (k.w + w) / 2 && Math.abs(k.p.y - s.p.y) < 26); s.e.style.visibility = hit ? 'hidden' : ''; if (!hit) kept.push(s); } }
const show = (o, e, on) => { if (o.on !== on) { o.on = on; e.style.display = on ? '' : 'none'; } };
// Names and speech: by default only for whoever is close to you (or to the camera), so a view from afar stays a view.
const NAMES = [['near', 'Tên: Khi lại gần'], ['all', 'Tên: Luôn hiện'], ['off', 'Tên: Tắt hết']]; let names = 0; try { names = Math.max(0, NAMES.findIndex(q => q[0] === localStorage.getItem('lang.ten'))); } catch (e) { /* private window */ }
$('btn-names').addEventListener('click', () => { names = (names + 1) % 3; try { localStorage.setItem('lang.ten', NAMES[names][0]); } catch (e) { /* private window */ } setText('btn-names', '🏷️', NAMES[names][1]); }); setText('btn-names', '🏷️', NAMES[names][1]);
function wantsTag(a, d) { // 0: nothing, 1: name and speech
  if (a.isFriend) return names === 2 ? !!a.speech && d < 60 : d < 60; if (a.isPlayer) return cam.mode !== 'first' && (names === 1 || names === 0 && !!a.speech && d < 60); if (names === 1) return d < 80; if (names === 2) return false;
  if (play.scope) return dist2D(a, cam.at) < 9; const me = dist2D(a, player), on = a.tag.near ? 1.25 : 1; return d < 15 * on || me < 5.5 * on && d < 42 || a === cam.follow && d < 42;
}
let nearT = 0; const nearest = new Set();
function updateTags() {
  if (names === 0 && (nearT -= 1) <= 0) { nearT = 12; const L = []; for (const a of npcs) { const d = camera.position.distanceTo(a.rig.root.position); a.tag.near = wantsTag(a, d); if (a.tag.near) L.push([a, Math.min(dist2D(a, player), d * 0.4) - (a === cam.follow ? 99 : 0)]); } nearest.clear(); L.sort((p, q) => p[1] - q[1]).slice(0, 5).forEach(q => nearest.add(q[0])); } // a crowd shows five names at most
  for (const a of actors) {
    const t = a.tag, r = a.rig.root.position, d = camera.position.distanceTo(r), want = names === 0 && !a.isPlayer && !a.isFriend ? nearest.has(a) : wantsTag(a, d), p = want ? project(r.x, r.y + (a.pose === 'lie' ? 0.9 : (a.seat || a.pose === 'crouch' || a.pose === 'floor' || a.pose === 'open' ? 2.3 : 2.68) * a.rig.size + 0.12), r.z) : null; show(t, t.w, !!p); if (!p) continue;
    t.w.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; t.w.style.zIndex = a.speech ? 999 : Math.round(500 - d * 4); const far = d > 24 && a !== cam.follow; if (far !== t.far) { t.far = far; t.w.classList.toggle('far', far); }
    const pill = !a.isPlayer || names === 1; if (pill !== t.pill) { t.pill = pill; t.pillE.style.display = pill ? '' : 'none'; }
    const s = a.isPlayer ? (a.seat ? '🪑 đang ngồi' : HOLDING[a.gear] || '') : a.isFriend ? HOLDING[a.gear] || '' : ''; if (s !== t.s) { t.s = s; t.state.textContent = s ? '· ' + s : ''; } if (a.speech !== t.b) { t.b = a.speech; t.bubble.textContent = a.speech; t.bubble.hidden = !a.speech; }
  }
  for (const s of signTags) { const y = terrainY(s.z.x, s.z.z) + 9.4, d = camera.position.distanceTo(pv.set(s.z.x, y, s.z.z)), p = names === 1 && d > 34 && d < 125 && cam.pitch > 0.12 ? project(s.z.x, y, s.z.z) : null; s.p = p; s.d = d; show(s, s.e, !!p); if (p) { s.e.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-100%)`; s.e.style.zIndex = Math.round(400 - d * 3); } }
}

// =========================================================
// 14. MERGE STATIC GEOMETRY  (thousands of parts -> a few dozen draw calls)
// =========================================================
// one material per texture and finish: colour and glow both travel with the vertices
const baked = {};
function bakedMat(u) {
  const k = u.tex + '|' + u.flat + '|' + u.shiny + (u.prop ? '|prop' : ''); if (baked[k]) return baked[k];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: u.tex ? TEX[u.tex] : null, flatShading: u.flat, roughness: u.shiny ? 0.32 : 0.82, metalness: u.shiny ? 0.45 : 0.02 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec3 emi;\nvarying vec3 vEmi;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmi = emi;'); sh.fragmentShader = 'varying vec3 vEmi;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEmi;'); };
  if (u.prop) { const paint = m.onBeforeCompile; m.onBeforeCompile = sh => { paint(sh); seePast(sh, SEE.prop); }; } return (baked[k] = m);
}
function mergeMeshes(list, u, inv) { // inv: world -> local space of the group the merged mesh will live in
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), M4 = new THREE.Matrix4(), p = [], n = [], c = [], e = [], t = [], ix = [];
  for (const o of list) {
    const G = o.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, b = p.length / 3, col = o.material.color, em = o.material.emissive, ek = o.material.emissiveIntensity || 0; M4.copy(o.matrixWorld); if (inv) M4.premultiply(inv); nm.getNormalMatrix(M4);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); if (u) { c.push(col.r, col.g, col.b); e.push(em.r * ek, em.g * ek, em.b * ek); if (u.tex) t.push(U.getX(i), U.getY(i)); } }
    if (G.index) for (let i = 0; i < G.index.count; i++) ix.push(G.index.getX(i) + b); else for (let i = 0; i < P.count; i++) ix.push(b + i);
  }
  const G = new THREE.BufferGeometry(), set = (k, a, s) => a.length && G.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); set('position', p, 3); set('normal', n, 3); set('color', c, 3); set('emi', e, 3); set('uv', t, 2); G.setIndex(ix); return G;
}
// lamp posts, signs, chairs, crates...: small, and not part of a building. Only these may thin out in front of the camera (01b-see.js)
const propBox = new THREE.Box3(), isProp = o => { propBox.setFromObject(o); const { min: a, max: b } = propBox, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; return b.x - a.x < 1.7 && b.z - a.z < 1.7 && b.y - terrainY(x, z) > 0.5 && !ROOFS.some(r => r.ceil && x > r.x0 - 1.3 && x < r.x1 + 1.3 && z > r.z0 - 1.3 && z < r.z1 + 1.3 && !(x > r.x0 + 1 && x < r.x1 - 1 && z > r.z0 + 1 && z < r.z1 - 1 && b.y < r.ceil - 0.5)); };
const picks = [];
function bakeStatics() {
  scene.updateMatrixWorld(true); const at = new THREE.Vector3();
  for (const c of CLICKABLES) c.traverse(o => { // rugs, doorsteps and floors count as ground: a click there means "walk here"
    if (!o.isMesh || !o.geometry.parameters) return; const p = o.geometry.parameters, w = p.width || p.radiusTop * 2, dp = p.depth || p.radiusTop * 2; o.getWorldPosition(at);
    if (p.height <= 0.2 && w > 1.1 && dp > 1.1 && at.y - terrainY(at.x, at.z) < 0.45) o.raycast = NO_HIT;
  });
  const groups = new Map(), used = [], halos = [], live = new Set(), people = new Set(actors.map(a => a.rig.root)); for (const a of animated) if (a.halo) live.add(a.halo);
  const add = (key, o, u, home, click) => { if (!groups.has(key)) groups.set(key, { list: [], u, home, cast: o.castShadow }); groups.get(key).list.push(o); used.push([o, click]); };
  (function visit(o, click, dyn) {
    if (people.has(o)) return; click = click || !!o.userData.clickInfo; dyn = dyn || !!o.userData.dyn; const u = o.material && o.material.userData;
    if (o.isMesh && !o.userData.dyn && (o.material === glassMat || (!o.userData.noBake && u.bake)) && !(CLOCK.face === o.material)) {
      const glass = o.material === glassMat, prop = !glass && !dyn && isProp(o), kind = glass ? 'glass' : u.tex + '|' + u.flat + '|' + u.shiny + '|' + o.castShadow + (prop ? '|prop' : '');
      if (!dyn) { const e = o.matrixWorld.elements; add(Math.floor((e[12] - WORLD.x0) / 84) + ',' + Math.floor((e[14] - WORLD.z0) / 84) + '|' + kind, o, glass ? null : prop ? { ...u, prop } : u, null, click); }
      else if (o.parent.isGroup && !o.parent.userData.loose && !glass) add(o.parent.uuid + '|' + kind, o, u, o.parent, click); // a roof, a door leaf, a quilt: rigid, so its parts become one
    } else if (o.isSprite && !dyn && !o.userData.own && !live.has(o) && o.material.blending === THREE.AdditiveBlending) halos.push(o);
    for (const c of o.children) visit(c, click, dyn);
  })(scene, false, false);
  const inv = new THREE.Matrix4();
  for (const g of groups.values()) {
    if (g.home && g.list.length < 2) { g.skip = true; continue; }
    const M = new THREE.Mesh(mergeMeshes(g.list, g.u, g.home ? inv.copy(g.home.matrixWorld).invert() : null), g.u ? bakedMat(g.u) : glassMat); M.castShadow = g.cast && !!g.u; M.receiveShadow = !!g.u; M.userData.noBake = true; M.raycast = NO_HIT; if (g.home) g.home.add(M); else { M.matrixAutoUpdate = false; scene.add(M); }
  }
  const single = new Set(); for (const g of groups.values()) if (g.skip) single.add(g.list[0]);
  for (const [o, click] of used) { // the originals leave the scene; clickable ones move to a list that only clicks ever look at
    if (single.has(o)) continue; const home = o.parent; let k = o; if (click && o.material !== glassMat) { while (k && !k.userData.clickInfo) k = k.parent; } else k = null; home.remove(o); if (!k) continue; o.userData.clickInfo = k.userData.clickInfo; o.userData.home = home; o.matrixAutoUpdate = false; picks.push(o);
  }
  (function tidy(o) { // what is left of a building is a few empty or motionless groups: drop the former, freeze the latter
    if (people.has(o) || o.userData.dyn) return; for (const c of o.children.slice()) tidy(c); if (o.type !== 'Group') return; if (!o.children.length && o.parent) o.parent.remove(o); else o.matrixAutoUpdate = false;
  })(scene);
  bakeHalos(halos); bakeSteam(); layPools(); listSmall(people);
  scene.traverse(o => { if (o.isSprite && !o.userData.own && o.material.blending === THREE.AdditiveBlending) glows.push({ m: o.material, o: o.material.opacity }); });
}
// every fixed glow of one texture in a single draw call: quads that turn to face the camera
const haloU = { glow: { value: 1 } }, haloMat = (map, glow, blending) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, glow }, transparent: true, depthWrite: false, blending,
vertexShader: 'attribute vec4 ic, ik; varying vec2 vUv; varying vec4 vK; void main() { vUv = uv; vK = ik; vec4 p = viewMatrix * vec4(ic.xyz, 1.0); p.xy += position.xy * ic.w; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform sampler2D map; uniform float glow; varying vec2 vUv; varying vec4 vK; void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * vK.rgb, t.a * vK.a * glow); }' });
function bakeHalos(list) {
  const by = new Map(), w = new THREE.Vector3(), s = new THREE.Vector3(); for (const h of list) { const k = h.material.map; if (!by.has(k)) by.set(k, []); by.get(k).push(h); }
  for (const [map, hs] of by) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), c = [], k = []; g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    for (const h of hs) { h.getWorldPosition(w); h.getWorldScale(s); c.push(w.x, w.y, w.z, s.x); k.push(h.material.color.r, h.material.color.g, h.material.color.b, h.material.opacity); h.parent.remove(h); h.material.dispose(); }
    g.setAttribute('ic', new THREE.InstancedBufferAttribute(new Float32Array(c), 4)); g.setAttribute('ik', new THREE.InstancedBufferAttribute(new Float32Array(k), 4)); g.instanceCount = hs.length;
    const m = new THREE.Mesh(g, haloMat(map, haloU.glow, THREE.AdditiveBlending)); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; m.renderOrder = 2; scene.add(m);
  }
}
// chimney and cup steam: the puffs keep moving as before, but are drawn together
let steam = null;
function bakeSteam() {
  const P = []; for (const a of animated) if (a.type === 'steam') for (const s of a.puffs) { s.p.layers.mask = 0; P.push(s.p); } if (!P.length) return;
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), at = () => new THREE.InstancedBufferAttribute(new Float32Array(P.length * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('ic', at()); g.setAttribute('ik', at()); g.instanceCount = P.length;
  const m = new THREE.Mesh(g, haloMat(P[0].material.map, { value: 1 }, THREE.NormalBlending)); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; m.renderOrder = 3; scene.add(m); steam = { P, c: g.attributes.ic, k: g.attributes.ik };
}
function drawSteam() { if (!steam) return; const { P, c, k } = steam; P.forEach((p, i) => { const e = p.matrixWorld.elements, b = 0.55 + 0.45 * (1 - mode.lamp); c.setXYZW(i, e[12], e[13], e[14], p.scale.x); k.setXYZW(i, b, b, b * 1.06, shown(p.parent) ? p.material.opacity : 0); }); c.needsUpdate = k.needsUpdate = true; }
// moving parts and signs that would be only a few pixels tall are left out, and slightly larger ones stop casting a shadow
const small = []; let smallT = 0;
function listSmall(people) {
  const s = new THREE.Sphere(), beasts = new Set(BEASTS.map(b => b.rig.root)); (function visit(o, dyn) { if (people.has(o) || beasts.has(o) || goblinA && o === goblinA.rig.root || hunterA && o === hunterA.rig.root) return; dyn = dyn || !!o.userData.dyn; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.parent !== scene && o.parent !== terrain && o.frustumCulled && (dyn || o.material.map)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); small.push({ o, r: s.radius, cast: o.castShadow }); } for (const c of o.children) visit(c, dyn); })(scene, false);
}
function cullSmall(dt) { if ((smallT -= dt) > 0) return; smallT = 0.2; const c = camera.position; for (const s of small) { const e = s.o.matrixWorld.elements, k = s.r / Math.max(1, Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z)) * (play.scope ? 26 / glass.fov : 1) * (MAXED ? 5 : 1); s.o.layers.mask = k > (s.o.layers.mask ? 0.003 : 0.0037) ? 1 : 0; s.o.castShadow = s.cast && k > (s.o.castShadow ? 0.015 : 0.019); } }
// warm light on the snow under every street lamp; the few real lights follow the camera, these are always there
let poolMat = null;
function layPools() {
  const L = LIGHT_SPOTS.filter(s => s.street), g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: true });
  const m = new THREE.InstancedMesh(g, poolMat, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), N = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(11, 1, 11);
  L.forEach((s, i) => { N.set(terrainY(s.x - 2, s.z) - terrainY(s.x + 2, s.z), 4, terrainY(s.x, s.z - 2) - terrainY(s.x, s.z + 2)).normalize(); m.setMatrixAt(i, M.compose(new THREE.Vector3(s.x, terrainY(s.x, s.z) + 0.1, s.z), Q.setFromUnitVectors(U, N), S)); }); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; m.renderOrder = 1; scene.add(m);
}

// =========================================================
// 15. FRAME LOOP
// =========================================================
function updateLights(dt, t) {
  const c = cam.at; if (LIGHT_SPOTS[0].in === undefined) for (const s of LIGHT_SPOTS) s.in = !!houseAt(s.x, s.z, 0.1); for (const s of LIGHT_SPOTS) s.d = Math.hypot(s.x - c.x, s.z - c.z, (s.y - c.y) * 0.8) - s.power * 3 - (s.used ? 5 : 0); // a lamp that is on keeps its place until another is clearly nearer
  LIGHT_SPOTS.sort((a, b) => a.d - b.d); const want = LIGHT_SPOTS.slice(0, lightPool.length);
  for (const p of lightPool) if (p.spot && !want.includes(p.spot)) { p.k -= dt * 3; if (p.k <= 0) { p.spot.used = false; p.spot = null; } } else if (p.spot) p.k = Math.min(1, p.k + dt * 2.5);
  for (const s of want) if (!s.used) { const p = lightPool.find(q => !q.spot); if (!p) break; p.spot = s; p.k = 0; s.used = true; p.l.position.set(s.x, s.y, s.z); p.l.color.copy(s.color); p.l.distance = s.range; }
  for (const p of lightPool) if (p.spot && p.spot.car !== undefined) p.l.position.set(p.spot.x, p.spot.y, p.spot.z); const roofed = upClose() && cam.indoor; for (const p of lightPool) p.l.intensity = p.spot ? p.spot.power * smooth(clamp(p.k, 0, 1)) * (roofed && p.spot.in ? Math.max(mode.lamp, 0.75) : mode.lamp) * (1 + p.spot.flicker * (Math.sin(t * 11) * 0.09 + Math.sin(t * 17.3) * 0.06)) : 0;
}
function updateProps(dt, t) {
  for (const d of DOORS) { let near = false; for (const a of actors) if (Math.abs(a.x - d.x) < 2.6 && Math.abs(a.z - d.z) < 2.6) { near = true; break; } d.open = near ? 0.8 : Math.max(0, d.open - dt); const a = d.open > 0 ? 1.4 : 0; d.L.rotation.y = damp(d.L.rotation.y, -a, 7, dt); d.R.rotation.y = damp(d.R.rotation.y, a, 7, dt); }
  let gate = false; for (const a of actors) if (Math.abs(a.x) < 3.7 && Math.abs(a.z - BARRIER_Z) < 6) { gate = true; break; } barrier.k = damp(barrier.k, gate ? 1 : 0, gate ? 7 : 2.5, dt); barrier.o.rotation.z = -1.42 * barrier.k; const sawing = npcs[4].pose === 'saw'; sawPlank.visible = sawing; if (sawing) { sawBlade.rotation.x += dt * 24; sawPlank.position.z = -2.1 + Math.sin(t * 1.3) * 0.22; }
  for (const p of animated) {
    if (p.type === 'spin') p.o.rotation.y += dt * p.speed; else if (p.type === 'beacon') { const r = Math.sin(t * 3.4) > 0; p.o.material.color.copy(r ? RED : BLUE); p.o.material.emissive.copy(r ? RED : BLUE); }
    else if (p.type === 'fire') { const h = 4.8 + Math.sin(t * 10) * 0.35; p.halo.scale.set(h, h, 1); for (const e of p.embers) { const u = (t * 0.45 + e.ph) % 1; e.e.position.set(e.rx + Math.sin(t * 3 + e.ph * 9) * 0.25, 0.8 + u * 3.6, e.rz); e.e.scale.setScalar(1 - u); } }
    else if (p.type === 'fn') p.f(dt, t); else if (p.type === 'hearth') { const h = p.size || (p.size = p.halo.scale.x); p.halo.scale.setScalar(h * (1 + Math.sin(t * 10.7) * 0.06)); }
    else if (p.type === 'eq') p.bars.forEach((b, i) => { b.scale.y = 0.3 + Math.abs(Math.sin(t * 4.6 + i * 0.85) * Math.sin(t * 2.1 + i * 0.4)) * 0.95; b.position.y = 2.2 + b.scale.y; });
    else if (p.type === 'steam') for (const s of p.puffs) { const u = (t * 0.28 + s.ph / 3.3) % 1; s.p.position.set((s.x || 0) + Math.sin(u * 5 + s.ph) * 0.35, p.y + u * 3.4, s.z || 0); const k = 0.9 + u * 2; s.p.scale.set(k, k, 1); s.p.material.opacity = 0.26 * Math.sin(u * Math.PI); }
    else if (p.type === 'belt') { const u = (t * 0.07 + p.ph) % 1; p.o.position.set(p.x, p.y, lerp(p.z0, p.z1, u)); p.o.scale.setScalar(Math.min(1, u * 9, (1 - u) * 9)); } else if (p.type === 'candles') p.fl.forEach((f, i) => f.scale.set(1, 1.35 + Math.sin(t * 9 + i * 2) * 0.28, 1)); else if (p.type === 'screen') p.o.material.color.setScalar(0.82 + Math.sin(t * 7 + p.ph * 3) * 0.14);
  }
  tow.bars.forEach(b => { const up = b.u < 0.5, u = up ? b.u * 2 : 2 - b.u * 2, x = lerp(TOW_A.x, TOW_B.x, u) - (up ? 0 : 1.4), z = lerp(TOW_A.z, TOW_B.z, u); b.b.position.set(x, terrainY(x, z) + 3.2, z); });
  for (let i = lanterns.length - 1; i >= 0; i--) { const l = lanterns[i]; l.age += dt; l.l.position.y += dt * 1.5; l.l.position.x += (l.dx + Math.sin(t + i) * 0.2) * dt; l.l.position.z += l.dz * dt; if (l.age > 20) { scene.remove(l.l); l.l.geometry.dispose(); l.l.material.dispose(); lanterns.splice(i, 1); } }
  cam.indoor = false; snowU.inside.value.set(1, 0, 1, 0); for (const r of ROOFS) { if (r.open) continue; const p = cam.follow || cam.at, edge = r.in ? 0.45 : 0.05, inside = r.in = !(r.low && p.deck && !upClose()) && !(upClose() && !r.ceil) && p.x > r.x0 - edge && p.x < r.x1 + edge && p.z > r.z0 - edge && p.z < r.z1 + edge && (cam.dist < 46 || upClose()); if (inside) { cam.indoor = true; snowU.inside.value.set(r.x0 - 0.4, r.x1 + 0.4, r.z0 - 0.4, r.z1 + 0.4); snowU.top.value = r.top || 6; } r.k = damp(r.k, inside && !upClose() ? 0 : 1, 7, dt); if (!r.mats) { r.mats = []; r.g.traverse(o => { if (o.material && o.layers.mask === 1) { const f = o.material.onBeforeCompile; o.material = o.material.clone(); o.material.onBeforeCompile = f; r.mats.push([o.material, o.material.transparent, o.material.opacity, o]); } }); } const k = r.k > 0.985 ? 1 : r.k; r.g.visible = k > 0.03; if (k !== r.last) { r.last = k; for (const [m, tr, op] of r.mats) { m.transparent = tr || k < 1; if (!tr) m.opacity = op * k; } } }
}
function updateClock(dt, t) {
  const d = villageNow(), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60; for (const [hh, mm] of CLOCK.hands) { hh.rotation.z = -h / 12 * TAU; mm.rotation.z = -m / 60 * TAU; } CLOCK.face.emissiveIntensity = 0.12 + mode.lamp * 0.62;
  const hour = d.getHours(), min = d.getMinutes(), sec = d.getSeconds(); if (CLOCK.hour !== undefined && hour !== CLOCK.hour && min === 0) { CLOCK.ring = (hour % 12 || 12); CLOCK.next = 0; CLOCK.tune = null; if (!show12.on && !(hour === 0 && sec < 5)) showToast(`🔔 ${hour} giờ đúng, chuông tháp đồng hồ đang đổ ${hour % 12 || 12} tiếng`); } CLOCK.hour = hour;
  // like the bells in London: a phrase on every quarter, all four of them just before the hour, then one stroke for each hour
  const q = min === 59 && sec >= 47 ? 4 : min % 15 === 0 && min > 0 && sec < 3 ? min / 15 : 0, key = q ? hour + ':' + q : ''; if (q && CLOCK.told !== key) { CLOCK.told = key; CLOCK.tune = { n: 0, len: q * 4, from: [0, 0, 4, 12, 4][q], t: 0 }; }
  if (CLOCK.tune && (CLOCK.tune.t -= dt) <= 0) { const u = CLOCK.tune, k = QUARTERS[(u.from + u.n) % 20]; chime(k, 0.05); u.n++; u.t = u.n % 4 === 0 ? 1.05 : 0.62; if (u.n >= u.len) CLOCK.tune = null; }
  if (CLOCK.ring > 0 && (CLOCK.next -= dt) <= 0) { CLOCK.ring--; CLOCK.next = 2.1; CLOCK.swing = 1; chime(); } CLOCK.swing = Math.max(0, (CLOCK.swing || 0) - dt * 0.35); CLOCK.bell.rotation.z = Math.sin(t * 5) * 0.5 * CLOCK.swing;
}
// a bell stroke: louder near the tower, still there from the far end of the village
const QUARTERS = [415.3, 369.99, 329.63, 246.94, 329.63, 415.3, 369.99, 246.94, 329.63, 369.99, 415.3, 329.63, 415.3, 329.63, 369.99, 246.94, 246.94, 369.99, 415.3, 329.63];
function chime(f = 164.8, vol = 0.16) { if (!soundReady()) return; vol *= clamp(1.25 - Math.hypot(cam.at.x - TOWER.x, cam.at.z - TOWER.z) / 130, 0.28, 1); const audio = music.ctx, now = audio.currentTime; [[1, 1], [2.0, 0.5], [2.4, 0.35], [3.0, 0.22], [4.2, 0.12]].forEach(([k, v]) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol * v, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4 / Math.sqrt(k)); o.connect(g); g.connect(music.fx); o.start(now); o.stop(now + 3.6); }); }
const RED = lin(0xff3b30), BLUE = lin(0x3fa9f5);
// people and animals nobody can see (shadow included) cost nothing: no bones, no draw calls
const cullF = new THREE.Frustum(), cullM = new THREE.Matrix4(), cullS = new THREE.Sphere(), protoUpdate = THREE.Object3D.prototype.updateMatrixWorld;
for (const a of [...actors, ...BEASTS]) a.rig.root.updateMatrixWorld = function (f) { if (this.visible) protoUpdate.call(this, f); };
function cullCrowd() {
  camera.updateMatrixWorld(); cullF.setFromProjectionMatrix(cullM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const r = 1.8 + 1.5 / Math.max(0.3, SUN_DIR.y);
  for (const a of actors) { const p = a.rig.root.position; cullS.center.set(p.x, p.y + 1.2, p.z); cullS.radius = r; const see = cullF.intersectsSphere(cullS); if (see && !a.rig.root.visible) animate(a, 0.5, time); a.rig.root.visible = see; if (see) { const c = camera.position, far = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; a.rig.body.castShadow = MAXED || far < 3600 || play.scope && dist2D(a, cam.at) < 40; } }
  for (const a of BEASTS) { const o = a.rig.root; if (!o.visible) continue; cullS.center.copy(o.position); cullS.radius = r; o.visible = cullF.intersectsSphere(cullS); }
}

let time = 0;
function simulate(dt) { time += dt; updateTrain(dt); updatePlayer(dt); moveFriends(dt); updateVillage(dt); carryRiders(dt); updateItems(dt); updateDrifts(dt); }
function tick(dt) {
  net.drawn = performance.now();  simulate(dt); for (const a of actors) if (a.rig.root.visible || a.isPlayer) animate(a, dt, time); else { placeBody(a, dt); if (a.wave > 0) a.wave -= dt; }
  updateProps(dt, time); updateClock(dt, time); updateAnimals(dt, time); updateCamera(dt); cullCrowd(); cullSmall(dt); drawSteam(); updateFest(dt, time); updateSky(dt, time, camera.position); updateLights(dt, time); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // every picture has its own shadows: one that is a frame old flickers on whoever moves
  renderer.render(scene, camera); updateTags(); refreshInspector(); updateHud(dt);
}
// The screen shows pictures at an even beat, but the browser reports it with a little noise, and noise in the step is what the eye sees as shaking. So the beat is
// measured over the last frames, each step is a whole or half number of beats, and what is then owed to the real clock is paid back in parts too small to see
let shownAt = 0, pace = 1 / 60, owed = 0, beats = 0; const lately = [];
function frame(now) {
  requestAnimationFrame(frame); const raw = shownAt ? (now - shownAt) / 1000 : 1 / 60; if (raw <= 0) return; shownAt = now; tuneQuality(raw); meter(raw); if (raw > 0.05) { owed = 0; return tick(0.05); }
  lately.push(raw); if (lately.length > 31) lately.shift(); if (++beats % 8 === 0) pace = lately.slice().sort((a, b) => a - b)[lately.length >> 1]; const near = Math.max(1, Math.round(raw / pace * 2)) / 2 * pace, step = Math.abs(near - raw) < pace * 0.17 ? near : raw;
  owed = clamp(owed + raw - step, -0.03, 0.03); const pay = clamp(owed * 0.08, -step * 0.04, step * 0.04); owed -= pay; tick(step + pay);
}
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

{ let q = 0; try { q = Math.max(0, QUALITY.findIndex(k => k[0] === localStorage.getItem('lang.net'))); } catch (e) { /* private window */ } setQuality(q, false); }
lightFlames(); measureTops(); measureTall(); unflicker(scene); bakeStatics(); comeBack(); startNet(); { const v = recall('lang.goc2'); if (v === 'first' || v === 'third') setView(v, false); } markTime(vclock.live ? 'live' : ''); updateCamera(1); blendSky(hourOf(villageNow()), false);
if (DEBUG) window.__v = { BEASTS, BIRDS, OWL, skein, startShow, flySleigh, launch, show12, FW, fwPts, crumbs, banner, THREE, tick, scene, camera, renderer, cam, actors, npcs, player, SOLIDS, SPOTS, SEATS, badPlaces, simStats, clearance, segClear, snapGoal, findPath, goTo, simulate, seedRandom, village, cafe, seek, SLED, RAMPS, rampAt, iceAt, inRun, CONES, tall, PARK_RUNS, PARK_LOOPS, downRun, flight, BODY_R, NAV_R, groundY, reach, cost, GN, posX, posZ, setVillageTime, useRealTime, villageNow, weather, mode, fest, fam, net, play, music, SONGS, TRACKS, makeSynth, ITEMS, DRIFTS, addItem, layDown, throwIt, chooseMenu, topAt, GOODS, mess, BINS, choices, act, errand, emote, DO, sync, PLACES, placeIx, world, roomPulse, toLive, toPuppets, LOOKOUT, FEAST, vclock, TABLES, STALLS, keys, lightPool, coplanarPairs, setGear, book, ACTS, BEDS, CLOCK, trailAt, terrainY, slopeAt, POSES, updateSky, say, setFollow, setView, stick, upClose, openWay, houseAt, lens, hop, setQuality, setRatio, goSit, playerGo, toggleSit, updateCamera, animate, LIGHT_SPOTS, ROOFS, onRoad, CAST, HIDES, perform, freeAll, get time() { return time; } };
if (!new URLSearchParams(location.search).has('noloop')) requestAnimationFrame(frame);
$('boot').classList.add('done'); setTimeout(() => $('boot').remove(), 700); window.__villageReady = true;
