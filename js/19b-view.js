'use strict';
// =========================================================
// 11b. CAMERA & INPUT: four ways to look at the village
//      follow: from above, behind you or whoever you picked   third: right behind your shoulder
//      first: through your own eyes                           free: the camera flies, your figure stays where it is
// =========================================================
const cam = { mode: 'follow', yaw: 0.03, pitch: -0.05, dist: 23, wantDist: 20.5, clip: 1, reach: 9, tween: null, touched: -99, at: new THREE.Vector3(-1, 2, 12), want: new THREE.Vector3(-1, 2, 12), follow: null, lift: 0, indoor: false, far: 18, locked: false, noLock: false, hug: false };
const VIEWS = { follow: ['🎥', 'Theo dõi', 'Theo dõi: camera đi theo nhân vật, kéo để xoay, lăn chuột để phóng'], third: ['🧍', 'Góc thứ 3', 'Góc thứ 3: đi ngay sau lưng nhân vật'], first: ['👀', 'Góc thứ 1', 'Góc thứ 1: nhìn bằng mắt nhân vật'], free: ['🕊️', 'Tự do', 'Tự do: WASD bay camera khắp làng, Shift bay nhanh, kéo để xoay'] };
const upClose = () => cam.mode === 'first' || cam.mode === 'third', eyes = { value: 0 }, stick = { x: 0, y: 0, on: false };
function setView(v, tell = true) {
  const was = upClose(), n = player; if (play.scope && v !== 'free') play.scope = false; cam.mode = v; cam.tween = null; cam.touched = time; cam.fresh = false;
  if (v === 'free') { cam.want.copy(cam.at); cam.follow = null; } else cam.follow = n;
  if (upClose()) { if (!was) { cam.far = clamp(cam.wantDist, 12, 34); cam.reach = 9; } cam.wantDist = v === 'first' ? 0 : 4.6; const p = v === 'first' ? 0.04 : 0.2; if (was) cam.pitch = clamp(cam.pitch, -1.2, 1.2); else cam.tween = { yaw: n.yaw + Math.PI, pitch: p, t: 0.9 }; }
  else if (was) { cam.wantDist = cam.far; cam.tween = { yaw: cam.yaw, pitch: 0.36, t: 1.2 }; }
  showView(); syncMouse(); if (v !== 'free') remember('lang.goc2', v); if (tell) showToast(VIEWS[v][2]);
}
const nextView = () => { const k = Object.keys(VIEWS); setView(k[(k.indexOf(cam.mode) + 1) % k.length]); };
function showView() { document.body.classList.toggle('closeup', upClose()); document.body.classList.toggle('flying', cam.mode === 'free');  setText('btn-view', VIEWS[cam.mode][0], VIEWS[cam.mode][1]); document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === cam.mode)); }
// other parts of the village hand the camera over: to the player, to a villager, or to nobody (a zone, the telescope)
function setFollow(who) { const v = !who ? 'free' : who === player && upClose() ? cam.mode : 'follow'; if (v !== 'free' && cam.mode !== v && upClose()) cam.wantDist = cam.far; cam.follow = who; if (v !== cam.mode) { if (upClose()) cam.pitch = Math.max(cam.pitch, 0.3); cam.mode = v; showView(); syncMouse(); } }
// Like in GTA, one rule: up close (or at the eyepiece) the mouse is your head from the first moment; any open panel hands it back, closing the panel takes it again.
const PANELS = '.pop.open, #menu.show, #inspector.show, #maker.show', panelOpen = () => !!document.querySelector(PANELS), ownsMouse = () => !COARSE && !cam.noLock && (upClose() || play.scope) && !panelOpen();
function syncMouse() { if (!ownsMouse()) unlock(); else if (!cam.locked) lockMouse(); }
let wasPaused = null; function markPanels() { const p = ownsMouse() && !cam.locked, o = panelOpen(), k = (p ? 1 : 0) + (o ? 2 : 0) + (play.scope ? 4 : 0); if (k === wasPaused) return; wasPaused = k; const c = document.body.classList; c.toggle('loose', p); c.toggle('paneled', o); c.toggle('scope', !!play.scope); }
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
function lockMouse() { if (COARSE || cam.noLock || cam.locked || !renderer.domElement.requestPointerLock) return; const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => 0); }
document.addEventListener('pointerlockchange', () => {
  const had = cam.locked; cam.locked = document.pointerLockElement === renderer.domElement; document.body.classList.toggle('locked', cam.locked);
  if (cam.locked) { cam.refused = 0; cam.hadLock = true; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (!ownsMouse()) unlock(); return; }
  if (had && ownsMouse()) { cam.freedAt = performance.now(); if (document.hasFocus()) { if (play.scope) stopTask(); else openPop('set-panel', true); } } // Esc: the game pauses and the settings open
});
document.addEventListener('pointerlockerror', () => { if (cam.hadLock) { clearTimeout(cam.again); cam.again = setTimeout(() => { if (ownsMouse() && document.hasFocus()) lockMouse(); }, 1400); return; } cam.refused = (cam.refused || 0) + 1; if (cam.refused > 1) { cam.noLock = true; showToast('Trình duyệt không cho giữ chuột, kéo chuột để nhìn quanh nha'); } }); // a browser that has held the mouse before only asks for a second of patience after Esc
document.addEventListener('mousemove', e => { if (!cam.locked) return; if (play.scope) return turnGlass(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); cam.tween = null; cam.touched = time; const k = 0.0024; cam.yaw -= clamp(e.movementX, -200, 200) * k; cam.pitch = clamp(cam.pitch + clamp(e.movementY, -200, 200) * k, -1.3, 1.3); });
const touches = new Map(); let downX = 0, downY = 0, moved = 0, pinch = 0;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => { if (cam.locked) return; cv.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (touches.size === 1) { downX = e.clientX; downY = e.clientY; moved = 0; } else moved = 99; pinch = 0; cam.tween = null; cam.touched = time; });
cv.addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
  if (play.scope && touches.size === 1) return turnGlass(-dx * 1.4, -dy * 1.4);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomBy(pinch / d); pinch = d; return; }
  if (p.b === 2 && !upClose()) { setFollow(null); const k = cam.dist * 0.0016, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); cam.want.x = clamp(cam.want.x - (dx * c + dy * s) * k, WORLD.x0 + 6, WX1 - 6); cam.want.z = clamp(cam.want.z - (-dx * s + dy * c) * k, WORLD.z0 + 6, WZ1 - 6); cam.want.y = damp(cam.want.y, terrainY(cam.want.x, cam.want.z) + 1.5, 12, 0.016); }
  else { cam.yaw -= dx * 0.006; cam.pitch = clamp(cam.pitch + dy * 0.005, upClose() ? -1.2 : -0.75, 1.4); }
});
const lift = e => { const p = touches.get(e.pointerId); touches.delete(e.pointerId); pinch = 0; if (!p || e.type !== 'pointerup' || touches.size) return; if (e.pointerType === 'mouse' && (upClose() || play.scope) && !cam.noLock && !COARSE) { if (panelOpen()) closePanels(); return syncMouse(); } if (p.b === 0 && moved < 7 && !play.scope) sceneClick(e.clientX, e.clientY); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); cam.tween = null; cam.touched = time; zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0011)); }, { passive: false });
cv.addEventListener('click', () => { if (cam.locked && !play.scope) sceneClick(window.innerWidth / 2, window.innerHeight / 2, true); });
function zoomBy(k) { if (play.scope) { glass.fov = clamp(glass.fov * k * k, 3.2, 34); return; } // up close the wheel also steps between your eyes and your shoulder
  if (!upClose()) { cam.wantDist = clamp(cam.wantDist * k, 7, 90); return; } if (cam.mode === 'first') { if (k > 1.02) { setView('third', false); cam.wantDist = 2.6; } return; }
  const d = cam.wantDist * k; if (d < 2.1 && k < 1) setView('first', false); else cam.wantDist = clamp(d, 2.2, 9);
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); ray.layers.enableAll();
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function sceneClick(x, y, aim = false) { // aim: the click came from the dot in the middle, so the ground does not mean "walk there"
  ndc.set(x / window.innerWidth * 2 - 1, -y / window.innerHeight * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(CLICKABLES, true).concat(ray.intersectObjects(picks, false)).sort((a, b) => a.distance - b.distance).find(h => shown(h.object.userData.home || h.object)), ground = ray.intersectObjects([...terrain.children, lake])[0];
  if (hit && (!ground || hit.distance < ground.distance + 0.1) && !(aim && hit.distance > 14)) { let o = hit.object; while (o && !o.userData.clickInfo) o = o.parent; const info = o.userData.clickInfo; if (info.seats) { if (info.seats.includes(player.seat)) return toggleSit(); const free = info.seats.filter(s => !s.by).sort((a, b) => dist2D(a, hit.point) - dist2D(b, hit.point)); return goSit(free[0] || info.seats[0]); } if (info.item) return player.gear === 'none' ? begin(m => DO.pickUp(m, info.item)) : showToast('Tay đang cầm đồ, bấm G đặt xuống trước đã'); if (info.npc && !info.npc.chat && !net.guest) { info.npc.wave = info.npc.pose === 'lie' ? 0 : 1.4; info.npc.lookAt = player; info.npc.lookT = 2.5; } return openInspector(info); }
  if (ground && !aim) { setFollow(player); playerGo(ground.point.x, ground.point.z); }
}


const snapV = new THREE.Vector3(), snapQ = new THREE.Matrix4(), lookV = new THREE.Vector3(), eyeV = new THREE.Vector3(), relV = new THREE.Vector3(0, 2.2, 0), lens = { fov: 44, near: 0.5 };
// the telescope on the summit: you look through the tube itself. The mouse aims, the wheel zooms, walking away ends it
const glass = { yaw: 0, pitch: 0.2, fov: 17 };
function turnGlass(dx, dy) { const k = 0.0021 * glass.fov / 44; glass.yaw -= dx * k; glass.pitch = clamp(glass.pitch + dy * k, -1.3, 0.95); }
function openGlass() { const dx = PLAZA.x - TELESCOPE.fx, dz = PLAZA.z - TELESCOPE.fz; glass.yaw = Math.atan2(dx, dz); glass.pitch = Math.atan2(PEAK.h + 1, Math.hypot(dx, dz)); glass.fov = 17; play.scope = true; syncMouse(); }
function glassCamera(dt) {
  const T = { x: TELESCOPE.fx, z: TELESCOPE.fz }, cp = Math.cos(glass.pitch), x = Math.sin(glass.yaw) * cp, y = -Math.sin(glass.pitch), z = Math.cos(glass.yaw) * cp, c = camera.position; c.set(T.x + x * 0.95, PEAK.h + 2.3 + y * 0.6, T.z + z * 0.95); lookV.set(c.x + x * 10, c.y + y * 10, c.z + z * 10); camera.lookAt(lookV);
  let s = 6; while (s < 260 && c.y + y * s > groundY(c.x + x * s, c.z + z * s) + 1) s += 2; snapV.set(c.x + x * s, 0, c.z + z * s); snapV.y = groundY(snapV.x, snapV.z) + 1.5; cam.at.lerp(snapV, 1 - Math.exp(-9 * dt)); cam.want.copy(cam.at); cam.clip = 1; eyes.value = 0; cam.indoor = false;
}
function updateCamera(dt) {
  markPanels(); play.scope ? glassCamera(dt) : cam.mirror ? mirrorCamera(dt) : upClose() || cam.follow === player && player.aloft ? closeCamera(dt) : farCamera(dt); tubeCamera(dt); const near = upClose() && !play.scope && !cam.mirror;
  const fov = play.scope ? glass.fov : damp(Math.max(lens.fov, 30), cam.mirror ? 36 : cam.mode === 'first' ? 64 : cam.mode === 'third' ? 54 : 44, 6, dt), nz = play.scope ? 0.5 : upClose() && cam.dist < 6 ? (cam.dist < 1.6 || cam.reach < 1.6 ? 0.1 : 0.25) : 0.5; if (Math.abs(fov - lens.fov) > 0.01 || nz !== lens.near) { camera.fov = lens.fov = fov; camera.near = lens.near = nz; camera.updateProjectionMatrix(); }
  // the shadow map covers only what is on screen, snapped to whole texels so edges stay crisp and still
  const ext = near ? (MAXED ? 64 : 40) : cam.mirror ? 24 : play.scope ? (glass.fov > 20 ? 56 : 32) : clamp(Math.ceil(cam.dist * 1.15 / 8) * 8, 24, MAXED ? 104 : 72), sc = sun.shadow.camera; if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); }
  snapQ.lookAt(SUN_DIR, new THREE.Vector3(), camera.up); snapV.copy(cam.at); if (near) { snapV.x -= Math.sin(cam.yaw) * 22; snapV.z -= Math.cos(cam.yaw) * 22; } snapV.applyMatrix4(snapQ.clone().transpose()); const tx = ext * 2 / sun.shadow.mapSize.x; snapV.x = Math.round(snapV.x / tx) * tx; snapV.y = Math.round(snapV.y / tx) * tx; snapV.applyMatrix4(snapQ); sun.target.position.copy(snapV); sun.position.copy(snapV).addScaledVector(SUN_DIR, 120);
}
function farCamera(dt) {
  cam.hug = false; eyes.value = 0; const f = cam.follow; if (f) cam.want.set(f.rig.root.position.x, f.rig.root.position.y + 1.5, f.rig.root.position.z); cam.at.lerp(cam.want, 1 - Math.exp(-6.5 * dt)); cam.dist = damp(cam.dist, cam.wantDist, 7, dt); cam.lift = damp(cam.lift, cam.indoor ? Math.max(0, 0.8 - cam.pitch) : 0, 4, dt); if (cam.tween) { const w = cam.tween; cam.yaw += wrapAngle(w.yaw - cam.yaw) * (1 - Math.exp(-3.2 * dt)); cam.pitch = damp(cam.pitch, w.pitch, 3.2, dt); if ((w.t -= dt) <= 0) cam.tween = null; }
  const look = cam.pitch + cam.lift, pitch = Math.max(look, 0.1), cp = Math.cos(pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(pitch); // indoors, look over the walls; below 0.1 the camera stays put and tilts up to the sky
  let free = 1; for (let i = 3; i <= 24; i++) { const u = i / 24, d = cam.dist * u; if (terrainY(cam.at.x + d * sy * cp, cam.at.z + d * cy * cp) > cam.at.y + d * sp - 0.4) { free = Math.max(0.16, u - 0.06); break; } } cam.clip = free < cam.clip ? damp(cam.clip, free, 14, dt) : damp(cam.clip, free, 2.5, dt); // a hillside in the way pulls the camera closer
  const D = cam.dist * cam.clip; camera.position.set(cam.at.x + D * sy * cp, cam.at.y + D * sp, cam.at.z + D * cy * cp); camera.position.y = Math.max(camera.position.y, terrainY(camera.position.x, camera.position.z) + 0.9);
  if (look >= 0.1) camera.lookAt(cam.at); else { const cl = Math.cos(look); lookV.set(camera.position.x - sy * cl * 10, camera.position.y - Math.sin(look) * 10, camera.position.z - cy * cl * 10); camera.lookAt(lookV); }
}
// riding through the mountain there is no room outside the carriage: well before the mouth the camera glides in and sits a few rows behind you, and glides out again on the far side
const underground = a => !!a.ride && a.ride.car < 5 && TUNNELS.some(t => { const s = TRAIN.s - CARS[a.ride.car].off; return s > t[0] - 14 - TRAIN.v * 1.3 && s < t[1] + 9; }), tubeP = new THREE.Vector3(), tubeQ = new THREE.Quaternion(), tubeM = new THREE.Matrix4();
let gloom = 0; function tubeCamera(dt) {
  { const p = camera.position, dim = p.y < 6 && Math.abs(railD(p.x, p.z)) < 3.4 && overTunnel(p.x, p.z) ? 1 : 0; if (dim || gloom > 0.001) { gloom = damp(gloom, dim, 5, dt); } } // the eyes need a moment to get used to the dark
  const n = player, on = cam.follow === n && cam.mode !== 'first' && !play.scope && !cam.mirror && underground(n); cam.tube = clamp((cam.tube || 0) + (on ? dt : -dt) / 1.5, 0, 1); if (!cam.tube || !n.ride || n.ride.car > 4) { cam.tube = 0; return; }
  const c = CARS[n.ride.car].g.rotation.y, d = wrapAngle(cam.yaw + Math.PI - c) * (upClose() ? 1 : 0.25), back = 3.1, R = n.ride, p = carPoint(R.car, clamp(R.lx * 0.45 - Math.sin(d) * back, -0.95, 0.95), clamp(R.lz - Math.cos(d) * back, -4.2, 4.2)), y = CAR_Y + 2.12, a = c + d, tilt = clamp(cam.pitch, -0.5, 0.5) * 0.45, k = smooth(cam.tube);
  tubeP.set(p.x, y, p.z); lookV.set(p.x + Math.sin(a) * 10, y - Math.tan(tilt) * 10 - 0.6, p.z + Math.cos(a) * 10); tubeM.lookAt(tubeP, lookV, camera.up); tubeQ.setFromRotationMatrix(tubeM); camera.position.lerp(tubeP, k); camera.quaternion.slerp(tubeQ, k); eyes.value = 0;
}
// how far the camera may sit behind the head before a wall, a ceiling or the snow is in the way
const houseAt = (x, z, m, y) => ROOFS.find(r => r.ceil && !(r.low && !r.loft && y > r.ceil) && x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m);
const pastShip = (x, y, z, dx, dy, dz) => { const g = BOATS[5].g, s0 = Math.sin(g.rotation.y), c0 = Math.cos(g.rotation.y); for (let s = 1; s < 20; s += 0.5) { const u = x + dx * s - g.position.x, w = z + dz * s - g.position.z; if (Math.abs(u * s0 + w * c0) < 28 && Math.abs(u * c0 - w * s0) < 5.4 && y + dy * s < 16) return s - 0.8; } return 20; }; // the ferry sails close to the big ship
const roomCap = (x, y, z) => { const H = houseAt(x, z, 0.2, y), D = H && H.loft; return !H ? 1e9 : (D ? y > D.y1 || D.hole(x, z) ? D.ceil : D.y1 - 0.2 : H.ceil) - 0.16; }; // under a ceiling the camera slides back along it instead of coming closer
function openWay(x, y, z, dx, dy, dz, len, cap = 1e9) {
  const H = houseAt(x, z, 0.2, y), D = H && H.loft; for (let s = 0.15; s <= len; s += 0.12) {
    const px = x + dx * s, py = Math.min(y + dy * s, cap), pz = z + dz * s; if (py < terrainY(px, pz) + 0.3) return s - 0.15;
    if (H) { if (px < H.x0 + 0.62 || px > H.x1 - 0.62 || pz < H.z0 + 0.62 || pz > H.z1 - 0.62 || py > (D ? D.ceil : H.ceil)) return s - 0.2; const hi = D && py > D.y1; if (D && py > D.y1 - 0.24 && py < D.y1 + 0.25 && !D.hole(px, pz)) return s - 0.2; if (py < H.floor + 3.4 || hi) for (const q of hi ? D.solids : solidsNear(px, pz)) if (q.tag === 'room-wall' && Math.abs(px - q.x) < q.hw + 0.12 && Math.abs(pz - q.z) < q.hd + 0.12) return s - 0.2; }
    else { const h = houseAt(px, pz, -0.1); if (h && py < h.top) return s - 0.2; if (py < terrainY(px, pz) + 6.4) for (const q of solidsNear(px, pz)) if ((q.tag === 'pillar' || q.tag === 'pillar934') && Math.abs(px - q.x) < 1.25 && Math.abs(pz - q.z) < 1.25) return s - 0.25; }
  } return len;
}
function inTheWay(a) { // third person in a crowd: whoever stands right at the lens, or between it and you, is not drawn for a moment
  if (cam.mode !== 'third' || a === cam.follow || play.scope || cam.mirror || cam.dist > 9.5) return false; const m = a.hid ? 0.16 : 0, c = camera.position, dx = player.x - c.x, dz = player.z - c.z, L = Math.hypot(dx, dz) || 1, x = a.x - c.x, z = a.z - c.z, s = (x * dx + z * dz) / L, w = Math.abs(x * dz - z * dx) / L;
  return a.hid = a.y < c.y + 0.4 && a.y > c.y - 3.6 && (Math.hypot(x, z) < 1.15 + m || s > 0 && s < Math.min(L - 0.8, 3) && w < 0.52 + m);
}
function closeCamera(dt) {
  const n = player, first = cam.mode === 'first', root = n.rig.root.position; cam.follow = n;
  const down = !!n.seat && (n.pose === 'eat' || n.pose === 'study' || n.pose === 'fish'); if (n.seat !== cam.sat || down !== cam.down) { cam.settle = n.seat && !(cam.down && !down) ? 2 : 0; cam.sat = n.seat; cam.down = down; } const settle = (cam.settle -= dt) > 0 && n.anchored; // just sat down: look the way the chair looks
  if (cam.tween) { const w = cam.tween, k = 1 - Math.exp(-6 * dt); cam.yaw += wrapAngle(w.yaw - cam.yaw) * k; cam.pitch = lerp(cam.pitch, w.pitch, k); if ((w.t -= dt) <= 0) cam.tween = null; }
  else if (time - cam.touched > 1.3 && (n.nav || n.task || n.aloft || settle || !first && !cam.locked && n.sp > 0.8) && n.pose !== 'floor' && n.pose !== 'lie' && !(n.twirl > 0)) { // walking somewhere on their own: look where they are going
    const d = wrapAngle(n.yaw + Math.PI - cam.yaw), own = n.nav || n.task || n.aloft || settle; if (own ? settle || !n.seat || n.sp > 0.4 : Math.abs(d) < 2.2) { const k = 1 - Math.exp(-(own ? 3 : 1.1) * dt); cam.yaw += d * k; if (own) cam.pitch = lerp(cam.pitch, first ? (settle ? n.pose === 'fish' ? 0.24 : down ? 0.62 : 0.14 : 0.08) : 0.2, k); } }
  const skull = n.hoof && n.deer ? n.deer.rig.head : n.rig.head; skull.updateWorldMatrix(true, false); eyeV.set(0, n.hoof ? 0.62 : 0.21, n.hoof ? 0 : 0.04).applyMatrix4(skull.matrixWorld).sub(root); if (relV.distanceTo(eyeV) > 2.5) relV.copy(eyeV); relV.lerp(eyeV, 1 - Math.exp(-13 * dt));
  const riding = n.aloft || !!n.ride && !n.ride.out, dark = false; cam.dist = damp(cam.dist, first ? 0 : riding ? Math.max(n.aloft ? 11 : 8.5, Math.min(cam.wantDist, 14)) : clamp(cam.wantDist, 2.2, 9) * (camera.aspect < 0.8 ? 1.35 : 1), cam.dist > 9 ? 5 : 8, dt); if (first && cam.dist < 0.05) cam.dist = 0;
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), hx = root.x + relV.x, hy = root.y + relV.y, hz = root.z + relV.z, tx = sy * cp, tz = cy * cp;
  let ox = 0, oy = 0; const slim = clamp(camera.aspect, 0.35, 1), side = Math.min(1, cam.dist / 3) * 0.7 * slim * slim; if (side > 0.02 && !riding) ox = Math.min(side, openWay(hx, hy, hz, cy, 0, -sy, side + 0.2)); oy = Math.min(1, cam.dist / 3) * 0.55; const bx = hx + cy * ox, bz = hz - sy * ox, cap = riding ? 1e9 : roomCap(hx, hy, hz), by = Math.min(hy + oy, cap);
  const free = dark ? 0 : riding ? n.ride && n.ride.car === 5 ? pastShip(bx, by, bz, tx, sp, tz) : 20 : cam.dist > 0.1 ? openWay(bx, by, bz, tx, sp, tz, cam.dist, cap) : 9; cam.reach = free < cam.reach ? free : damp(cam.reach, free, 4, dt); const D = Math.max(0, Math.min(cam.dist, cam.reach)), inHead = D < 0.75, fwd = inHead ? 0.17 * (1 - D / 0.75) : 0;
  eyes.value = inHead ? 1 : 0; cam.hug = false; camera.position.set(bx + tx * D - sy * fwd, Math.max(Math.min(by + sp * D, cap), dark ? -9 : terrainY(bx + tx * D, bz + tz * D) + 0.25), bz + tz * D - cy * fwd);
  lookV.set(camera.position.x - tx * 10, camera.position.y - sp * 10, camera.position.z - tz * 10); if (by + sp * D > cap && D > 0.75) lookV.set(bx, by - 0.12, bz); camera.lookAt(lookV); cam.at.set(root.x, root.y + 1.5, root.z); cam.want.copy(cam.at); cam.clip = 1; cam.lift = 0;
}
// the wearer's own head is left out of the picture while the camera sits inside it; the shadow keeps it
function wearEyes(rig) {
  const m = boneMat.clone(), b = rig.body.skeleton.bones, H = b.indexOf(rig.head), E = b.indexOf(rig.eyes);
  m.onBeforeCompile = sh => { boneMat.onBeforeCompile(sh); sh.uniforms.inHead = eyes; sh.vertexShader = 'varying float vHead;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvHead = (abs(skinIndex.x - ${H}.0) < 0.5 || abs(skinIndex.x - ${E}.0) < 0.5) ? 1.0 : 0.0;`); sh.fragmentShader = 'uniform float inHead;\nvarying float vHead;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (inHead > 0.5 && vHead > 0.5) discard;'); };
  rig.body.material = m;
}
