'use strict';

// =========================================================
// 11. PLAYER
// =========================================================
const $ = id => document.getElementById(id);
const player = makeActor({ name: '★ TanPPhat', isPlayer: true, id: 99, x: -0.6, z: 16.6, yaw: Math.PI, coat: 0xc8282e, scarf: 0xffe9a8, hat: 'santa' });
player.task = null; player.wantSeat = null; actors.push(player);
const GEAR = { none: ['none', ''], cocoa: ['cup', '☕ cacao'], skates: ['skates', '⛸️ giày băng'], skis: ['skis', '🎿 ván trượt'], rod: ['rod', '🎣 cần câu'], candle: ['candle', '🕯️ nến ước'], lantern: ['lantern', '🏮 đèn lồng'], nuts: ['nuts', '🌰 hạt dẻ'], book: ['book', '📖 sách'] };
let playerGear = 'none';
const keys = {};
window.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (e.code === 'KeyE' && !e.repeat) toggleSit(); });
window.addEventListener('keyup', e => { if (e.key === 'Meta') for (const k in keys) keys[k] = false; keys[e.code] = false; }); // macOS drops keyups while Cmd is held
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function setSitButton() { $('btn-sit').textContent = player.seat ? '🧍 Đứng dậy (E)' : '🪑 Ngồi ghế (E)'; }
function* playerSit(seat) {
  const ok = yield* walk(player, seat.ap, 4.6); if (!ok || (seat.by && seat.by !== player)) { showToast(ok ? 'Ghế vừa có người ngồi mất rồi!' : 'Không tới được ghế đó.'); player.wantSeat = null; return; }
  seat.by = player; player.seat = seat; setSitButton(); yield* slide(player, seat.x, seat.z, seat.yaw, 0.6, 'sit'); showToast('Đã ngồi xuống'); for (;;) { player.pose = playerGear === 'cocoa' ? 'sip' : playerGear === 'nuts' ? 'nibble' : playerGear === 'book' || seat.tag === 'study' ? 'study' : playerGear === 'rod' ? 'fish' : seat.tag === 'fire' ? 'warm' : 'sit'; yield; }
}
function* playerStand() { const s = player.seat; yield* standUp(player); if (s && s.by === player) s.by = null; setSitButton(); }
function goSit(seat) { if (seat.by && seat.by !== player) return showToast('Ghế này đang có người ngồi rồi!'); if (seat === player.seat) return toggleSit(); stopNav(player); player.wantSeat = seat;
  const from = player.seat; if (from && player.pose === 'idle') return; player.task = from ? (function* () { yield* playerStand(); yield* playerSit(seat); })() : playerSit(seat); showToast('Đang đi tới ghế…'); }
function toggleSit() {
  if (player.seat) { if (player.pose !== 'idle') player.task = playerStand(); return; }
  let best = null, bd = 16; for (const s of SEATS) { if (!s.ap || s.by) continue; const d = dist2D(s, player); if (d < bd) { bd = d; best = s; } } best ? goSit(best) : showToast('Không có ghế trống gần đây');
}
$('btn-sit').addEventListener('click', toggleSit);

const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 32), new THREE.MeshBasicMaterial({ color: lin(0xffc94d), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.userData.noBake = true; scene.add(ring);
function settle() { if (cam.fresh === false || cam.touched > 0) { cam.fresh = false; return; } cam.fresh = false; if (cam.follow === player && cam.pitch < 0.2) cam.tween = { yaw: cam.yaw, pitch: 0.34, t: 2.2 }; } // the page opens on a low view through the gate; the first step lifts the camera to a walking view
function playerGo(x, z) {
  settle();
  player.wantSeat = null; const go = () => { if (goTo(player, x, z, keys.ShiftLeft ? 8 : 5.6)) { const g = player.nav.goal; ring.position.set(g.x, groundY(g.x, g.z) + 0.05, g.z); ring.material.opacity = 0.95; } else showToast('Chỗ đó không đi tới được'); };
  if (player.seat) player.task = (function* () { yield* playerStand(); go(); })(); else { player.task = null; player.anchored = false; go(); }
}

function updatePlayer(dt) {
  player.dt = dt; let mx = 0, mz = 0; if (keys.KeyW || keys.ArrowUp) mz--; if (keys.KeyS || keys.ArrowDown) mz++; if (keys.KeyA || keys.ArrowLeft) mx--; if (keys.KeyD || keys.ArrowRight) mx++;
  const ice = isOnLake(player.x, player.z) && groundY(player.x, player.z) <= LAKE.y + 0.01, slope = terrainY(player.x, player.z) > 0.6; player.drive = null;
  if (mx || mz) {
    settle();
    if (player.seat) { if (player.pose !== 'idle') player.task = playerStand(); }
    else { if (player.task) { player.task = null; player.wantSeat = null; player.anchored = false; } stopNav(player); const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), wx = mx * c + mz * s, wz = -mx * s + mz * c, l = Math.hypot(wx, wz); let v = keys.ShiftLeft || keys.ShiftRight ? 8 : 5; if (playerGear === 'skates') v = ice ? 8.5 : 2.6; if (playerGear === 'skis') v = slope ? 9.5 : 4; player.drive = { x: wx / l * v, z: wz / l * v }; }
  }
  if (player.task) { if (player.task.next().done) { player.task = null; } } else if (player.nav && player.nav.failed) stopNav(player);
  if (!player.seat && !player.anchored) player.pose = playerGear === 'skates' && ice && player.sp > 0.6 ? 'skate' : playerGear === 'skis' && player.sp > 0.6 ? (slope ? 'ski' : 'glide') : playerGear === 'candle' && player.sp < 0.3 && dist2D(player, SHRINE) < 7 ? 'pray' : playerGear === 'cocoa' && player.sp < 0.2 ? 'drink' : playerGear === 'nuts' && player.sp < 0.2 ? 'nibble' : fest.show && player.sp < 0.2 && playerGear === 'none' ? 'watch' : 'idle';
  ring.material.opacity = player.nav ? 0.95 : Math.max(0, ring.material.opacity - dt * 3); ring.scale.setScalar(1 + Math.sin(simTime * 6) * 0.08);
}

// =========================================================
// 12. CAMERA & INPUT
// =========================================================
const cam = { yaw: 0.03, pitch: -0.05, dist: 40, wantDist: 29, clip: 1, tween: null, touched: -99, at: new THREE.Vector3(-1, 2, 12), want: new THREE.Vector3(-1, 2, 12), follow: player, lift: 0, indoor: false };
const setFollow = who => { cam.follow = who; $('btn-follow').classList.toggle('active', !!who); };
const touches = new Map(); let downX = 0, downY = 0, moved = 0, pinch = 0;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (touches.size === 1) { downX = e.clientX; downY = e.clientY; moved = 0; } else moved = 99; pinch = 0; cam.tween = null; cam.touched = time; });
cv.addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) cam.wantDist = clamp(cam.wantDist * pinch / d, 7, 90); pinch = d; return; }
  if (p.b === 2) { setFollow(null); const k = cam.dist * 0.0016, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); cam.want.x = clamp(cam.want.x - (dx * c + dy * s) * k, WORLD.x0 + 6, WX1 - 6); cam.want.z = clamp(cam.want.z - (-dx * s + dy * c) * k, WORLD.z0 + 6, WZ1 - 6); cam.want.y = damp(cam.want.y, terrainY(cam.want.x, cam.want.z) + 1.5, 12, 0.016); }
  else { cam.yaw -= dx * 0.006; cam.pitch = clamp(cam.pitch + dy * 0.005, -0.75, 1.4); }
});
const lift = e => { const p = touches.get(e.pointerId); touches.delete(e.pointerId); pinch = 0; if (p && e.type === 'pointerup' && p.b === 0 && moved < 7 && !touches.size) sceneClick(e.clientX, e.clientY); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); cam.tween = null; cam.touched = time; cam.wantDist = clamp(cam.wantDist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0011), 7, 90); }, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); ray.layers.enableAll();
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function sceneClick(x, y) {
  ndc.set(x / window.innerWidth * 2 - 1, -y / window.innerHeight * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(CLICKABLES, true).concat(ray.intersectObjects(picks, false)).sort((a, b) => a.distance - b.distance).find(h => shown(h.object.userData.home || h.object)), ground = ray.intersectObjects([...terrain.children, lake])[0];
  if (hit && (!ground || hit.distance < ground.distance + 0.1)) { let o = hit.object; while (o && !o.userData.clickInfo) o = o.parent; const info = o.userData.clickInfo; if (info.seats) { if (info.seats.includes(player.seat)) return toggleSit(); const free = info.seats.filter(s => !s.by).sort((a, b) => dist2D(a, hit.point) - dist2D(b, hit.point)); return goSit(free[0] || info.seats[0]); } if (info.npc && !info.npc.chat) { info.npc.wave = info.npc.pose === 'lie' ? 0 : 1.4; info.npc.lookAt = player; info.npc.lookT = 2.5; } return openInspector(info); }
  if (ground) { setFollow(player); playerGo(ground.point.x, ground.point.z); }
}

// =========================================================
// 13. MUSIC & HUD
// =========================================================
const TRACKS = [
  { name: 'Lo-Fi', chords: [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 349.23]] },
  { name: 'Jingle Chill', chords: [[329.63, 392, 493.88], [293.66, 349.23, 440], [261.63, 329.63, 392], [349.23, 440, 523.25]] },
  { name: 'Jazz Đêm', chords: [[293.66, 349.23, 440, 523.25], [196, 246.94, 329.63, 392], [261.63, 329.63, 392, 493.88], [220, 277.18, 329.63, 392]] }
];
let track = 0, audio = null, playing = false, beat = null, step = 0; const setText = (id, icon, txt) => { $(id).innerHTML = icon + ' <span class="txt"></span>'; $(id).lastChild.textContent = txt; };
function playChord() { if (!playing) return; if (audio.state !== 'running') { wakeAudio(); return; } const now = audio.currentTime, c = TRACKS[track].chords[step++ % TRACKS[track].chords.length]; c.forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), s = now + i * 0.06; o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.032, s + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2); o.connect(g); g.connect(audio.destination); o.start(s); o.stop(now + 2.3); }); }
const wakeAudio = () => { if (playing && audio && audio.state !== 'running') audio.resume().catch(() => {}); }; window.addEventListener('pointerup', wakeAudio); document.addEventListener('visibilitychange', wakeAudio);
function startTrack(i) { track = i; audio = audio || new (window.AudioContext || window.webkitAudioContext)(); playing = true; clearInterval(beat); audio.resume().then(playChord, () => {}); beat = setInterval(playChord, 2300); setText('btn-audio', '🔊', 'Nhạc: ' + TRACKS[i].name); $('btn-audio').classList.add('active'); showToast('💿 Đang phát: ' + TRACKS[i].name); }
$('btn-audio').addEventListener('click', () => { if (!playing) return startTrack(track); playing = false; clearInterval(beat); setText('btn-audio', '🔇', 'Nhạc: ' + TRACKS[track].name); $('btn-audio').classList.remove('active'); });

let toastT = 0; function showToast(m) { const e = $('toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2400); }
let inspecting = null;
function refreshInspector() { if (!inspecting) return; const i = inspecting; let t = ''; if (i.npc) t = 'Hiện tại: ' + (i.npc.chat ? 'đang trò chuyện 💬' : i.npc.status || 'đang dạo chơi'); else if (i.count === 'mail') t = `Đang có ${village.mail} lá thư chờ phát`; else if (i.count === 'gifts') t = `Trên xe đang có ${SLED.count}/6 hộp quà`; if ($('insp-now').textContent !== t) $('insp-now').textContent = t; }
function openInspector(info) {
  inspecting = info; const n = info.npc; $('insp-title').textContent = n ? n.name : info.name; $('insp-body').textContent = n ? n.desc : info.desc; const tags = $('insp-tags'), acts = $('insp-actions'); tags.textContent = acts.textContent = '';
  const btn = (t, f) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.addEventListener('click', f); acts.appendChild(b); };
  if (n) btn('🎥 Đi theo ' + n.name, () => { setFollow(n); cam.wantDist = 14; }); else { (info.channels || []).forEach(c => { const s = document.createElement('span'); s.className = 'insp-tag'; s.textContent = c; tags.appendChild(s); }); if (info.view) btn('🔭 Nhìn xuống làng', viewVillage); if (info.hasMusicPicker) TRACKS.forEach((k, i) => btn('💿 ' + k.name, () => startTrack(i))); }
  refreshInspector(); $('inspector').classList.add('show');
}
function viewVillage() { setFollow(null); cam.want.set(1, 5, -6); cam.wantDist = 94; cam.tween = { yaw: Math.PI + 0.02, pitch: 0.315, t: 4 }; }
$('insp-close').addEventListener('click', () => { inspecting = null; $('inspector').classList.remove('show'); });
document.querySelectorAll('.btn[data-gear]').forEach(b => b.addEventListener('click', () => { playerGear = b.dataset.gear; setGear(player, GEAR[playerGear][0]); document.querySelectorAll('.btn[data-gear]').forEach(o => o.classList.toggle('equipped', o === b)); if (playerGear === 'candle') { releaseLantern(player.x, player.z); showToast('Đã thắp nến và thả một đèn ước ✨'); } else showToast('Đang dùng: ' + b.textContent.trim()); $('gear-panel').classList.remove('open'); }));
$('btn-gear').addEventListener('click', () => $('gear-panel').classList.toggle('open'));
document.querySelectorAll('.zone-btn').forEach(b => b.addEventListener('click', () => { const z = ZONES[b.dataset.zone]; document.querySelectorAll('.zone-btn').forEach(o => o.classList.toggle('active', o === b)); setFollow(null); cam.want.set(z.x, terrainY(z.x, z.z) + 1.5, z.z); cam.wantDist = z.camDist * (camera.aspect < 0.8 ? 1.35 : 1); cam.tween = { yaw: z.yaw === undefined ? 0.45 : z.yaw, pitch: z.pitch === undefined ? 0.42 : z.pitch, t: 2.2 }; openInspector(z); }));
$('btn-follow').addEventListener('click', () => setFollow(cam.follow ? null : player));

// Sharpness: auto starts crisp and only gives up pixels if the machine cannot keep up
const DPR = window.devicePixelRatio || 1, QUALITY = [['Tự động', null], ['Siêu nét', Math.min(Math.max(DPR, 2), 3)], ['Nhẹ máy', Math.min(DPR, 1)]];
const startRatio = () => QUALITY[quality][1] || Math.min(Math.max(DPR, 1.5), 2);
let quality = 0, ratio = startRatio(), slow = 0, frames = 0, span = 0, tuning = true, before = null, lite = false, odd = false; renderer.setPixelRatio(ratio); // lite: a slow processor, so shadows are redrawn every other frame
const setRatio = r => { ratio = r; renderer.setPixelRatio(r); };
$('btn-quality').addEventListener('click', () => { quality = (quality + 1) % 3; tuning = quality === 0; before = null; slow = 0; lite = false; setRatio(startRatio()); sun.castShadow = quality !== 2; setText('btn-quality', '🖥️', 'Nét: ' + QUALITY[quality][0]); });
function tuneQuality(raw) {
  if (!tuning) return; if (raw > 0.25) { frames = span = 0; return; } frames++; span += raw; if (span < 1.5) return; const fps = frames / span; frames = 0; span = 0;
  if (before) { // did fewer pixels actually help? if not, the limit is elsewhere (battery saver, busy CPU): give the sharpness back
    if (fps < before.fps * 1.12) { setRatio(before.ratio); tuning = false; lite = fps < 45; return; } before = null;
  }
  slow = fps < 40 ? slow + 1 : 0; if (slow >= 2 && ratio > 1) { before = { fps, ratio }; slow = 0; setRatio(Math.max(1, ratio * 0.8)); }
}

// ---- time of day: the village runs on the visitor's clock; these buttons only move it
const TIME_BTN = { live: () => { useRealTime(); showToast('🕒 Làng chạy theo giờ máy của bạn'); }, aurora: () => { setVillageTime(22, 10); weather.snow = 0.1; showToast('🌌 22:10, trời quang có cực quang'); }, sunset: () => { setVillageTime(17, 12); showToast('🌅 17:12, mặt trời sắp lặn'); }, day: () => { setVillageTime(9, 20); showToast('❄️ 9:20, buổi sáng trong làng'); }, noel: () => { setVillageTime(23, 59, 38, [24, 12]); setFollow(player); if (dist2D(player, PLAZA) > 16) playerGo(2, 14); showToast('🎆 Còn 22 giây nữa là Giáng Sinh, nhìn lên trời nha!'); } };
function markTime(k) { for (const b in TIME_BTN) $('btn-time-' + b).classList.toggle('active', b === k); }
for (const k in TIME_BTN) $('btn-time-' + k).addEventListener('click', () => { TIME_BTN[k](); markTime(k); blendSky(hourOf(villageNow()), false); });
let hudT = 0; const two = v => String(v).padStart(2, '0');
function updateHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.25; const d = villageNow(), y = d.getMonth() === 11 && d.getDate() > 25 ? d.getFullYear() + 1 : d.getFullYear(), left = new Date(y, 11, 25) - d, s = Math.floor(left / 1000), days = Math.floor(s / 86400), txt = `${two(d.getHours())}:${two(d.getMinutes())}`;
  const c = $('hud-clock'); if (c.textContent !== txt) c.textContent = txt; const n = left <= 0 ? 'Giáng Sinh an lành! 🎄' : days > 0 ? `còn ${days} ngày ${Math.floor(s % 86400 / 3600)} giờ tới Giáng Sinh` : `còn ${two(Math.floor(s / 3600))}:${two(Math.floor(s % 3600 / 60))}:${two(s % 60)} tới Giáng Sinh`; if ($('hud-left').textContent !== n) $('hud-left').textContent = n; tidySigns();
}

// ---- floating names and speech
const layer = $('labels-layer');
function makeTag(a) { const w = document.createElement('div'); w.className = 'tag-3d'; w.innerHTML = '<div class="tag-in"><div class="speech-bubble" hidden></div><div class="npc-pill"><span></span><span class="npc-state"></span></div></div>'; w.querySelector('.npc-pill').classList.toggle('player', !!a.isPlayer); w.querySelector('.npc-pill span').textContent = a.name; layer.appendChild(w); return { w, bubble: w.querySelector('.speech-bubble'), state: w.querySelector('.npc-state'), s: null, b: null, on: null, far: null }; }
for (const a of actors) { a.tag = makeTag(a); if (!a.isPlayer) clickable(a.rig.root, { npc: a }); }
const signTags = Object.values(ZONES).map(z => { const e = document.createElement('div'); e.className = 'zone-sign'; e.textContent = z.name; layer.appendChild(e); return { z, e, on: null }; });
const pv = new THREE.Vector3(), project = (x, y, z) => { pv.set(x, y, z).project(camera); return pv.z < 1 && Math.abs(pv.x) < 1.15 && Math.abs(pv.y) < 1.2 ? { x: (pv.x * 0.5 + 0.5) * window.innerWidth, y: (0.5 - pv.y * 0.5) * window.innerHeight } : null; };
// where two zone signs would overlap, only the nearer one stays
function tidySigns() { const kept = []; for (const s of signTags.filter(q => q.p).sort((a, b) => a.d - b.d)) { const w = (s.w = s.w || s.e.offsetWidth) + 10, hit = kept.some(k => Math.abs(k.p.x - s.p.x) < (k.w + w) / 2 && Math.abs(k.p.y - s.p.y) < 26); s.e.style.visibility = hit ? 'hidden' : ''; if (!hit) kept.push(s); } }
const show = (o, e, on) => { if (o.on !== on) { o.on = on; e.style.display = on ? '' : 'none'; } };
function updateTags() {
  for (const a of actors) {
    const t = a.tag, r = a.rig.root.position, d = camera.position.distanceTo(r), p = d < 80 || a.isPlayer ? project(r.x, r.y + (a.pose === 'lie' ? 0.9 : (a.seat || a.pose === 'crouch' || a.pose === 'floor' || a.pose === 'open' ? 2.5 : 2.85) * a.rig.size + 0.12), r.z) : null; show(t, t.w, !!p); if (!p) continue;
    t.w.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; t.w.style.zIndex = a.speech ? 999 : Math.round(500 - d * 4); const far = d > 24 && a !== cam.follow; if (far !== t.far) { t.far = far; t.w.classList.toggle('far', far); }
    const s = a.isPlayer ? (a.seat ? '🪑 đang ngồi' : GEAR[playerGear][1]) : a.chat ? 'đang trò chuyện 💬' : a.fest ? '' : a.status; if (s !== t.s) { t.s = s; t.state.textContent = s ? '· ' + s : ''; } if (a.speech !== t.b) { t.b = a.speech; t.bubble.textContent = a.speech; t.bubble.hidden = !a.speech; }
  }
  for (const s of signTags) { const y = terrainY(s.z.x, s.z.z) + 9.4, d = camera.position.distanceTo(pv.set(s.z.x, y, s.z.z)), p = d > 34 && d < 125 && cam.pitch > 0.12 ? project(s.z.x, y, s.z.z) : null; s.p = p; s.d = d; show(s, s.e, !!p); if (p) { s.e.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-100%)`; s.e.style.zIndex = Math.round(400 - d * 3); } }
}

// =========================================================
// 14. MERGE STATIC GEOMETRY  (thousands of parts -> a few dozen draw calls)
// =========================================================
// one material per texture and finish: colour and glow both travel with the vertices
const baked = {};
function bakedMat(u) {
  const k = u.tex + '|' + u.flat + '|' + u.shiny; if (baked[k]) return baked[k];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: u.tex ? TEX[u.tex] : null, flatShading: u.flat, roughness: u.shiny ? 0.32 : 0.82, metalness: u.shiny ? 0.45 : 0.02 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec3 emi;\nvarying vec3 vEmi;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmi = emi;'); sh.fragmentShader = 'varying vec3 vEmi;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEmi;'); };
  return (baked[k] = m);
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
      const glass = o.material === glassMat, kind = glass ? 'glass' : u.tex + '|' + u.flat + '|' + u.shiny + '|' + o.castShadow;
      if (!dyn) { const e = o.matrixWorld.elements; add(Math.floor((e[12] - WORLD.x0) / 84) + ',' + Math.floor((e[14] - WORLD.z0) / 84) + '|' + kind, o, glass ? null : u, null, click); }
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
  const s = new THREE.Sphere(), beasts = new Set(BEASTS.map(b => b.rig.root)); (function visit(o, dyn) { if (people.has(o) || beasts.has(o)) return; dyn = dyn || !!o.userData.dyn; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.parent !== scene && o.parent !== terrain && o.frustumCulled && (dyn || o.material.map)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); small.push({ o, r: s.radius, cast: o.castShadow }); } for (const c of o.children) visit(c, dyn); })(scene, false);
}
function cullSmall(dt) { if ((smallT -= dt) > 0) return; smallT = 0.2; const c = camera.position; for (const s of small) { const e = s.o.matrixWorld.elements, k = s.r / Math.max(1, Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z)); s.o.layers.mask = k > (s.o.layers.mask ? 0.003 : 0.0037) ? 1 : 0; s.o.castShadow = s.cast && k > (s.o.castShadow ? 0.015 : 0.019); } }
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
  const c = cam.at; for (const s of LIGHT_SPOTS) s.d = Math.hypot(s.x - c.x, s.z - c.z, (s.y - c.y) * 0.8) - s.power * 3 - (s.used ? 5 : 0); // a lamp that is on keeps its place until another is clearly nearer
  LIGHT_SPOTS.sort((a, b) => a.d - b.d); const want = LIGHT_SPOTS.slice(0, lightPool.length);
  for (const p of lightPool) if (p.spot && !want.includes(p.spot)) { p.k -= dt * 3; if (p.k <= 0) { p.spot.used = false; p.spot = null; } } else if (p.spot) p.k = Math.min(1, p.k + dt * 2.5);
  for (const s of want) if (!s.used) { const p = lightPool.find(q => !q.spot); if (!p) break; p.spot = s; p.k = 0; s.used = true; p.l.position.set(s.x, s.y, s.z); p.l.color.copy(s.color); p.l.distance = s.range; }
  for (const p of lightPool) p.l.intensity = p.spot ? p.spot.power * smooth(clamp(p.k, 0, 1)) * mode.lamp * (1 + p.spot.flicker * (Math.sin(t * 11) * 0.09 + Math.sin(t * 17.3) * 0.06)) : 0;
}
function updateProps(dt, t) {
  for (const d of DOORS) { let near = false; for (const a of actors) if (Math.abs(a.x - d.x) < 2.6 && Math.abs(a.z - d.z) < 2.6) { near = true; break; } d.open = near ? 0.8 : Math.max(0, d.open - dt); const a = d.open > 0 ? 1.4 : 0; d.L.rotation.y = damp(d.L.rotation.y, -a, 7, dt); d.R.rotation.y = damp(d.R.rotation.y, a, 7, dt); }
  let gate = false; for (const a of actors) if (Math.abs(a.x) < 3 && Math.abs(a.z - 28.8) < 4.6) { gate = true; break; } barrier.k = damp(barrier.k, gate ? 1 : 0, 5, dt); barrier.o.rotation.z = -1.42 * barrier.k; const sawing = npcs[4].pose === 'saw'; sawPlank.visible = sawing; if (sawing) { sawBlade.rotation.x += dt * 24; sawPlank.position.z = -2.1 + Math.sin(t * 1.3) * 0.22; }
  for (const p of animated) {
    if (p.type === 'spin') p.o.rotation.y += dt * p.speed; else if (p.type === 'beacon') { const r = Math.sin(t * 3.4) > 0; p.o.material.color.copy(r ? RED : BLUE); p.o.material.emissive.copy(r ? RED : BLUE); }
    else if (p.type === 'fire') { p.f1.scale.set(1 + Math.sin(t * 9) * 0.1, 1 + Math.sin(t * 11.3) * 0.15, 1 + Math.cos(t * 8) * 0.1); p.f2.scale.set(1 + Math.cos(t * 13) * 0.12, 1 + Math.sin(t * 15) * 0.18, 1); p.f1.rotation.y = t * 1.3; const h = 4.8 + Math.sin(t * 10) * 0.35; p.halo.scale.set(h, h, 1); for (const e of p.embers) { const u = (t * 0.45 + e.ph) % 1; e.e.position.set(e.rx + Math.sin(t * 3 + e.ph * 9) * 0.25, 0.8 + u * 3.6, e.rz); e.e.scale.setScalar(1 - u); } }
    else if (p.type === 'hearth') { p.f1.scale.set(1 + Math.sin(t * 9.3) * 0.1, 1 + Math.sin(t * 12.1) * 0.16, 1); p.f2.scale.set(1, 1 + Math.sin(t * 15.7) * 0.2, 1); p.f1.rotation.y = t; const h = p.size || (p.size = p.halo.scale.x); p.halo.scale.setScalar(h * (1 + Math.sin(t * 10.7) * 0.06)); }
    else if (p.type === 'eq') p.bars.forEach((b, i) => { b.scale.y = 0.3 + Math.abs(Math.sin(t * 4.6 + i * 0.85) * Math.sin(t * 2.1 + i * 0.4)) * 0.95; b.position.y = 2.2 + b.scale.y; });
    else if (p.type === 'steam') for (const s of p.puffs) { const u = (t * 0.28 + s.ph / 3.3) % 1; s.p.position.set((s.x || 0) + Math.sin(u * 5 + s.ph) * 0.35, p.y + u * 3.4, s.z || 0); const k = 0.9 + u * 2; s.p.scale.set(k, k, 1); s.p.material.opacity = 0.26 * Math.sin(u * Math.PI); }
    else if (p.type === 'belt') { const u = (t * 0.07 + p.ph) % 1; p.o.position.set(p.x, p.y, lerp(p.z0, p.z1, u)); p.o.scale.setScalar(Math.min(1, u * 9, (1 - u) * 9)); } else if (p.type === 'candles') p.fl.forEach((f, i) => f.scale.set(1, 1.35 + Math.sin(t * 9 + i * 2) * 0.28, 1)); else if (p.type === 'screen') p.o.material.color.setScalar(0.82 + Math.sin(t * 7 + p.ph * 3) * 0.14);
  }
  tow.bars.forEach(b => { const up = b.u < 0.5, u = up ? b.u * 2 : 2 - b.u * 2, x = lerp(TOW_A.x, TOW_B.x, u) - (up ? 0 : 1.4), z = lerp(TOW_A.z, TOW_B.z, u); b.b.position.set(x, terrainY(x, z) + 3.2, z); });
  for (let i = lanterns.length - 1; i >= 0; i--) { const l = lanterns[i]; l.age += dt; l.l.position.y += dt * 1.5; l.l.position.x += (l.dx + Math.sin(t + i) * 0.2) * dt; l.l.position.z += l.dz * dt; if (l.age > 20) { scene.remove(l.l); l.l.geometry.dispose(); l.l.material.dispose(); lanterns.splice(i, 1); } }
  cam.indoor = false; snowU.inside.value.set(1, 0, 1, 0); for (const r of ROOFS) { if (r.open) continue; const p = cam.follow || cam.at, inside = p.x > r.x0 - 0.3 && p.x < r.x1 + 0.3 && p.z > r.z0 - 0.3 && p.z < r.z1 + 0.3 && cam.dist < 46; if (inside) { cam.indoor = true; snowU.inside.value.set(r.x0 - 0.4, r.x1 + 0.4, r.z0 - 0.4, r.z1 + 0.4); snowU.top.value = r.top || 6; } r.k = damp(r.k, inside ? 0 : 1, 7, dt); if (!r.mats) { r.mats = []; r.g.traverse(o => { if (o.material && o.layers.mask === 1) { const f = o.material.onBeforeCompile; o.material = o.material.clone(); o.material.onBeforeCompile = f; r.mats.push([o.material, o.material.transparent, o.material.opacity, o]); } }); } const k = r.k > 0.985 ? 1 : r.k; r.g.visible = k > 0.03; if (k !== r.last) { r.last = k; for (const [m, tr, op] of r.mats) { m.transparent = tr || k < 1; if (!tr) m.opacity = op * k; } } }
}
function updateClock(dt, t) {
  const d = villageNow(), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60; for (const [hh, mm] of CLOCK.hands) { hh.rotation.z = -h / 12 * TAU; mm.rotation.z = -m / 60 * TAU; } CLOCK.face.emissiveIntensity = 0.12 + mode.lamp * 0.62;
  const hour = d.getHours(); if (CLOCK.hour !== undefined && hour !== CLOCK.hour && d.getMinutes() === 0) { CLOCK.ring = (hour % 12 || 12); CLOCK.next = 0; } CLOCK.hour = hour;
  if (CLOCK.ring > 0 && (CLOCK.next -= dt) <= 0) { CLOCK.ring--; CLOCK.next = 2.1; CLOCK.swing = 1; chime(); } CLOCK.swing = Math.max(0, (CLOCK.swing || 0) - dt * 0.35); CLOCK.bell.rotation.z = Math.sin(t * 5) * 0.5 * CLOCK.swing;
}
// a bell stroke, only when the visitor has turned sound on
function chime(f = 196, vol = 0.09) { if (!playing || !audio || audio.state !== 'running') return; const now = audio.currentTime; [[1, 1], [2.0, 0.5], [2.4, 0.35], [3.0, 0.22], [4.2, 0.12]].forEach(([k, v]) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol * v, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4 / Math.sqrt(k)); o.connect(g); g.connect(audio.destination); o.start(now); o.stop(now + 3.6); }); }
const RED = lin(0xff3b30), BLUE = lin(0x3fa9f5), snapV = new THREE.Vector3(), snapQ = new THREE.Matrix4(), lookV = new THREE.Vector3();
function updateCamera(dt) {
  const f = cam.follow; if (f) cam.want.set(f.rig.root.position.x, f.rig.root.position.y + 1.5, f.rig.root.position.z); cam.at.lerp(cam.want, 1 - Math.exp(-6.5 * dt)); cam.dist = damp(cam.dist, cam.wantDist, 7, dt); cam.lift = damp(cam.lift, cam.indoor ? Math.max(0, 0.8 - cam.pitch) : 0, 4, dt); if (cam.tween) { const w = cam.tween; cam.yaw += wrapAngle(w.yaw - cam.yaw) * (1 - Math.exp(-3.2 * dt)); cam.pitch = damp(cam.pitch, w.pitch, 3.2, dt); if ((w.t -= dt) <= 0) cam.tween = null; }
  const look = cam.pitch + cam.lift, pitch = Math.max(look, 0.1), cp = Math.cos(pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(pitch); // indoors, look over the walls; below 0.1 the camera stays put and tilts up to the sky
  let free = 1; for (let i = 3; i <= 24; i++) { const u = i / 24, d = cam.dist * u; if (terrainY(cam.at.x + d * sy * cp, cam.at.z + d * cy * cp) > cam.at.y + d * sp - 0.4) { free = Math.max(0.16, u - 0.06); break; } } cam.clip = free < cam.clip ? damp(cam.clip, free, 14, dt) : damp(cam.clip, free, 2.5, dt); // a hillside in the way pulls the camera closer
  const D = cam.dist * cam.clip; camera.position.set(cam.at.x + D * sy * cp, cam.at.y + D * sp, cam.at.z + D * cy * cp); camera.position.y = Math.max(camera.position.y, terrainY(camera.position.x, camera.position.z) + 0.9);
  if (look >= 0.1) camera.lookAt(cam.at); else { const cl = Math.cos(look); lookV.set(camera.position.x - sy * cl * 10, camera.position.y - Math.sin(look) * 10, camera.position.z - cy * cl * 10); camera.lookAt(lookV); }
  // the shadow map covers only what is on screen, snapped to whole texels so edges stay crisp and still
  const ext = clamp(Math.ceil(cam.dist * 1.15 / 8) * 8, 24, 72), sc = sun.shadow.camera; if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); }
  snapQ.lookAt(SUN_DIR, new THREE.Vector3(), camera.up); snapV.copy(cam.at).applyMatrix4(snapQ.clone().transpose()); const tx = ext * 2 / sun.shadow.mapSize.x; snapV.x = Math.round(snapV.x / tx) * tx; snapV.y = Math.round(snapV.y / tx) * tx; snapV.applyMatrix4(snapQ); sun.target.position.copy(snapV); sun.position.copy(snapV).addScaledVector(SUN_DIR, 120);
}

// people and animals nobody can see (shadow included) cost nothing: no bones, no draw calls
const cullF = new THREE.Frustum(), cullM = new THREE.Matrix4(), cullS = new THREE.Sphere(), protoUpdate = THREE.Object3D.prototype.updateMatrixWorld;
for (const a of [...actors, ...BEASTS]) a.rig.root.updateMatrixWorld = function (f) { if (this.visible) protoUpdate.call(this, f); };
function cullCrowd() {
  camera.updateMatrixWorld(); cullF.setFromProjectionMatrix(cullM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const r = 1.8 + 1.5 / Math.max(0.3, SUN_DIR.y);
  for (const a of actors) { const p = a.rig.root.position; cullS.center.set(p.x, p.y + 1.2, p.z); cullS.radius = r; a.rig.root.visible = cullF.intersectsSphere(cullS); }
  for (const a of BEASTS) { const o = a.rig.root; if (!o.visible) continue; cullS.center.copy(o.position); cullS.radius = r; o.visible = cullF.intersectsSphere(cullS); }
}

let time = 0; const clock = new THREE.Clock();
function simulate(dt) { time += dt; updatePlayer(dt); updateVillage(dt); }
function tick(dt) {
  simulate(dt); for (const a of actors) animate(a, dt, time);
  updateProps(dt, time); updateClock(dt, time); updateAnimals(dt, time); updateCamera(dt); cullCrowd(); cullSmall(dt); drawSteam(); updateFest(dt, time); updateSky(dt, time, camera.position); updateLights(dt, time); renderer.shadowMap.autoUpdate = !lite; if (lite && (odd = !odd)) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); updateTags(); refreshInspector(); updateHud(dt);
}
function frame() { requestAnimationFrame(frame); const raw = clock.getDelta(); tuneQuality(raw); tick(Math.min(raw, 0.05)); }
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

unflicker(scene); bakeStatics(); markTime(vclock.live ? 'live' : ''); updateCamera(1); blendSky(hourOf(villageNow()), false);
if (DEBUG) window.__v = { BEASTS, BIRDS, OWL, skein, startShow, flySleigh, launch, show12, FW, fwPts, crumbs, banner, THREE, tick, scene, camera, renderer, cam, actors, npcs, player, SOLIDS, SPOTS, SEATS, badPlaces, simStats, clearance, segClear, snapGoal, findPath, goTo, simulate, seedRandom, village, cafe, seek, SLED, BODY_R, NAV_R, groundY, reach, cost, GN, posX, posZ, setVillageTime, useRealTime, villageNow, weather, mode, fest, fam, lightPool, coplanarPairs, setGear, book, ACTS, BEDS, CLOCK, trailAt, terrainY, slopeAt, POSES, updateSky, say, setFollow, goSit, playerGo, toggleSit, updateCamera, animate, LIGHT_SPOTS, ROOFS, onRoad, CAST, HIDES, perform, freeAll, get time() { return time; } };
if (!new URLSearchParams(location.search).has('noloop')) frame();
$('boot').classList.add('done'); setTimeout(() => $('boot').remove(), 700); window.__villageReady = true;
