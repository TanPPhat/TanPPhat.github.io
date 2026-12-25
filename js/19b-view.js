'use strict';
// =========================================================
// 11b. CAMERA & INPUT: four ways to look at the village
//      follow: from above, behind you or whoever you picked   third: right behind your shoulder
//      first: through your own eyes                           free: the camera flies, your figure stays where it is
// =========================================================
const cam = { mode: 'follow', rise: 0, calm: 0, over: 0, eyeOut: 2.5, yaw: 0.03, pitch: -0.05, dist: 23, wantDist: 20.5, clip: 1, reach: 9, tween: null, touched: -99, at: new THREE.Vector3(-1, 2, 12), want: new THREE.Vector3(-1, 2, 12), follow: null, lift: 0, indoor: false, far: 18, locked: false, noLock: false, hug: false };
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
  if (had && ownsMouse()) { cam.freedAt = performance.now(); if (says.on) return closeSay(); if (document.hasFocus()) { if (play.scope) stopTask(); else openPop('set-panel', true); } } // Esc: the game pauses and the settings open
});
document.addEventListener('pointerlockerror', () => { if (cam.hadLock) { clearTimeout(cam.again); cam.again = setTimeout(() => { if (ownsMouse() && document.hasFocus()) lockMouse(); }, 1400); return; } cam.refused = (cam.refused || 0) + 1; if (cam.refused > 1) { cam.noLock = true; showToast('Trình duyệt không cho giữ chuột, kéo chuột để nhìn quanh nha'); } }); // a browser that has held the mouse before only asks for a second of patience after Esc
document.addEventListener('mousemove', e => { if (!cam.locked) return; const leap = Math.hypot(e.movementX, e.movementY), odd = leap > 110 && leap > 7 * (cam.stir || 0) + 60; cam.stir = lerp(cam.stir || 0, Math.min(leap, 160), 0.4); if (odd) return; if (play.scope) return turnGlass(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); cam.tween = null; cam.touched = time; const k = 0.0024 * OPT.mouse / 100; cam.yaw -= clamp(e.movementX, -200, 200) * k; cam.pitch = clamp(cam.pitch + clamp(e.movementY, -200, 200) * k * upDown(), -1.3, 1.3); });
const upDown = () => OPT.invert ? -1 : 1; const touches = new Map(); let downX = 0, downY = 0, moved = 0, pinch = 0;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => { if (cam.locked) return; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* the mouse is about to be locked */ } touches.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (touches.size === 1) { downX = e.clientX; downY = e.clientY; moved = 0; } else moved = 99; pinch = 0; cam.tween = null; cam.touched = time; });
cv.addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
  if (play.scope && touches.size === 1) return turnGlass(-dx * 1.4, -dy * 1.4);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomBy(pinch / d); pinch = d; return; }
  if (p.b === 2 && !upClose()) { setFollow(null); const k = cam.dist * 0.0016, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); cam.want.x = clamp(cam.want.x - (dx * c + dy * s) * k, WORLD.x0 + 6, WX1 - 6); cam.want.z = clamp(cam.want.z - (-dx * s + dy * c) * k, WORLD.z0 + 6, WZ1 - 6); cam.want.y = damp(cam.want.y, terrainY(cam.want.x, cam.want.z) + 1.5, 12, 0.016); }
  else { const kx = 0.006 * OPT.drag / 100, ky = 0.005 * OPT.drag / 100 * upDown(); cam.yaw -= dx * kx; cam.pitch = clamp(cam.pitch + dy * ky, upClose() ? -1.2 : -0.75, 1.4); const s = Math.max(0.004, (e.timeStamp - (cam.draggedAt || 0)) / 1000); cam.draggedAt = e.timeStamp; if (s < 0.1) { cam.spin = lerp(cam.spin || 0, clamp(-dx * kx / s, -5, 5), 0.35); cam.tip = lerp(cam.tip || 0, clamp(dy * ky / s, -3, 3), 0.35); } else cam.spin = cam.tip = 0; }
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
function turnGlass(dx, dy) { const k = 0.0021 * glass.fov / 44 * OPT.mouse / 100; glass.yaw -= dx * k; glass.pitch = clamp(glass.pitch + dy * k * upDown(), -1.3, 0.95); }
function openGlass() { const dx = PLAZA.x - TELESCOPE.fx, dz = PLAZA.z - TELESCOPE.fz; glass.yaw = Math.atan2(dx, dz); glass.pitch = Math.atan2(PEAK.h + 1, Math.hypot(dx, dz)); glass.fov = 17; play.scope = true; syncMouse(); }
function glassCamera(dt) {
  const T = { x: TELESCOPE.fx, z: TELESCOPE.fz }, cp = Math.cos(glass.pitch), x = Math.sin(glass.yaw) * cp, y = -Math.sin(glass.pitch), z = Math.cos(glass.yaw) * cp, c = camera.position; c.set(T.x + x * 0.95, PEAK.h + 2.3 + y * 0.6, T.z + z * 0.95); lookV.set(c.x + x * 10, c.y + y * 10, c.z + z * 10); camera.lookAt(lookV);
  let s = 6; while (s < 260 && c.y + y * s > groundY(c.x + x * s, c.z + z * s) + 1) s += 2; snapV.set(c.x + x * s, 0, c.z + z * s); snapV.y = groundY(snapV.x, snapV.z) + 1.5; cam.at.lerp(snapV, 1 - Math.exp(-9 * dt)); cam.want.copy(cam.at); cam.clip = 1; eyes.value = 0; cam.indoor = false;
}
// one near plane per view: changing it while you walk makes everything far away shiver
const nearPlane = () => play.scope || cam.mirror ? 0.5 : upClose() ? 0.08 : 0.15;
// how things thin out in front of the lens, for this view (01b-see.js). Called when the camera stands where it will stay
const seeV = new THREE.Vector3(), seeM = new THREE.Matrix4();
function lookPast(dt) {
  const first = cam.mode === 'first' && cam.dist < 0.4, off = play.scope || cam.mirror, h = Math.tan(camera.fov * Math.PI / 360), near = camera.near, n = player, up = n.seat || n.pose === 'lie' ? 0.9 : midOf(n) - 0.3;
  SEE.screen.value.set(renderer.domElement.width, renderer.domElement.height, h * camera.aspect, h); camera.updateMatrixWorld(true); seeV.copy(n.rig.root.position); seeV.y += up; SEE.to.value.copy(seeV).applyMatrix4(seeM.copy(camera.matrixWorld).invert());
  const on = off || first || cam.follow !== n || n.aloft || n.ride ? 0 : upClose() ? clamp((cam.reach - 0.8) / 0.8, 0, 1) : cam.indoor ? 0 : 1; SEE.on.value = damp(SEE.on.value, on, 8, dt);
  const k = upClose() ? 0 : smooth(clamp((cam.dist * cam.clip - 2.5) / 5, 0, 1)), set = (g, a, b, c, d) => off ? g.value.set(0, 0, 0, 0) : g.value.set(a, b, c, d); // k: how far away the camera is, 0 right behind you, 1 from above
  if (first) { set(SEE.tree, 0.1, 0.4, 0.5, 1.4); set(SEE.prop, near, 0.16, 0.2, 0.5); set(SEE.folk, 0.18, 0.6, 0.3, 0.7); set(SEE.solid, 0, 0, 0, 0); } else { set(SEE.tree, lerp(0.3, 0.7, k), lerp(1.1, 2.4, k), lerp(0.55, 0.7, k), lerp(1.4, 1.7, k)); set(SEE.prop, lerp(0.14, 0.6, k), lerp(0.5, 1.6, k), lerp(0.22, 0.35, k), lerp(0.6, 0.8, k)); set(SEE.folk, lerp(0.4, 0.6, k), lerp(1.1, 1.6, k), k > 0.5 ? 0 : 0.35, k > 0.5 ? 0 : 0.8); set(SEE.solid, lerp(0.1, 0.5, k), lerp(0.35, 1.3, k), 0, 0); }
}
function updateCamera(dt) {
  ghost.want = 0;
  if (!touches.size && Math.abs(cam.spin || 0) + Math.abs(cam.tip || 0) > 0.02 && !cam.tween) { if (performance.now() - (cam.draggedAt || 0) > 90 && !cam.gliding) cam.spin = cam.tip = 0; else { cam.gliding = true; cam.yaw += cam.spin * dt; cam.pitch = clamp(cam.pitch + cam.tip * dt, upClose() ? -1.2 : -0.75, 1.4); cam.spin *= Math.exp(-6 * dt); cam.tip *= Math.exp(-6 * dt); } } else cam.gliding = false;
  markPanels(); play.scope ? glassCamera(dt) : cam.mirror ? mirrorCamera(dt) : upClose() || cam.follow === player && player.aloft ? closeCamera(dt) : farCamera(dt); tubeCamera(dt); const near = upClose() && !play.scope && !cam.mirror;
  const fov = play.scope ? glass.fov : damp(Math.max(lens.fov, 30), cam.mirror ? 36 : cam.mode === 'first' ? OPT.fov : cam.mode === 'third' ? 54 + (OPT.fov - 64) * 0.75 + 4 * smooth(clamp((player.sp - 5.4) / 2.4, 0, 1)) * (player.ride || player.aloft ? 0 : 1) : 44 + (OPT.fov - 64) * 0.4, 6, dt), nz = nearPlane(); if (Math.abs(fov - lens.fov) > 0.01 || nz !== lens.near) { camera.fov = lens.fov = fov; camera.near = lens.near = nz; camera.updateProjectionMatrix(); }
  // the shadow map covers only what is on screen, snapped to whole texels so edges stay crisp and still
  const ext = near ? (OPT.shadow === 3 ? 64 : 40) : cam.mirror ? 24 : play.scope ? (glass.fov > 20 ? 56 : 32) : clamp(Math.ceil(cam.dist * 1.15 / 8) * 8, 24, OPT.shadow === 3 ? 104 : 72), sc = sun.shadow.camera; if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); }
  snapQ.lookAt(SUN_DIR, new THREE.Vector3(), camera.up); snapV.copy(cam.at); if (near) { snapV.x -= Math.sin(cam.yaw) * 22; snapV.z -= Math.cos(cam.yaw) * 22; } snapV.applyMatrix4(snapQ.clone().transpose()); const tx = ext * 2 / sun.shadow.mapSize.x; snapV.x = Math.round(snapV.x / tx) * tx; snapV.y = Math.round(snapV.y / tx) * tx; snapV.applyMatrix4(snapQ); sun.target.position.copy(snapV); sun.position.copy(snapV).addScaledVector(SUN_DIR, 120);
  ghost.value = ghost.want > ghost.value ? damp(ghost.value, ghost.want, 22, dt) : damp(ghost.value, ghost.want, 9, dt); lookPast(dt);
}
// From above, and flying: the camera follows on an arm that never ends inside a hill or a house. When a house comes in between, the camera
// climbs until it can look over the roof, and as long as that takes it comes closer
// a spring without bounce: unlike damp() it also starts gently, so the camera never jolts. o[k] moves, o['v' + k] is how fast it goes, t: about how long it takes
function ease(o, k, to, t, dt) { const w = 2 / t, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), v = 'v' + k, d = o[k] - to, q = ((o[v] || 0) + w * d) * dt; o[v] = ((o[v] || 0) - w * q) * e; return (o[k] = to + (d + q) * e); }
const RISES = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.86];
function farWay(pitch, len) { const c = Math.cos(pitch), { x, y, z } = cam.at, dx = Math.sin(cam.yaw) * c, dy = Math.sin(pitch), dz = Math.cos(cam.yaw) * c; return eavesFor(x, y, z, dx, dy, dz, wayFor(x, y, z, dx, dy, dz, len, 0.55, true)); }
function farCamera(dt) {
  cam.hug = false; eyes.value = 0; const f = cam.follow; if (f) cam.want.set(f.rig.root.position.x, f.rig.root.position.y + midOf(f), f.rig.root.position.z); cam.at.lerp(cam.want, 1 - Math.exp(-6.5 * dt)); cam.dist = damp(cam.dist, cam.wantDist, 7, dt); cam.lift = damp(cam.lift, cam.indoor ? Math.max(0, 0.8 - cam.pitch) : 0, 4, dt); if (cam.tween) { const w = cam.tween; cam.yaw += wrapAngle(w.yaw - cam.yaw) * (1 - Math.exp(-3.2 * dt)); cam.pitch = damp(cam.pitch, w.pitch, 3.2, dt); if ((w.t -= dt) <= 0) cam.tween = null; }
  const own = Math.max(cam.pitch + cam.lift, 0.1); gatherOutside(cam.at.x, cam.at.y, cam.at.z, cam.dist + 2);
  if (f) { // how much higher: the smallest climb that gives a good view, and in no hurry to come down again
    const good = Math.min(cam.dist * 0.92, 15); let best = -1, to = 0; for (const r of RISES) { const p = Math.min(own + r, 1.35), w = farWay(p, cam.dist); if (w >= good) { best = w; to = p - own; break; } if (w > best + 0.6) { best = w; to = p - own; } }
    if (to < cam.rise - 0.02) { if ((cam.calm -= dt) <= 0) ease(cam, 'rise', to, 0.9, dt); else ease(cam, 'rise', cam.rise, 0.4, dt); } else { cam.calm = 0.5; ease(cam, 'rise', to, 0.45, dt); }
  } else ease(cam, 'rise', 0, 0.8, dt);
  const look = cam.pitch + cam.lift + cam.rise, pitch = Math.max(look, 0.1), cp = Math.cos(pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(pitch); // indoors, look over the walls; below 0.1 the camera stays put and tilts up to the sky
  let way = farWay(pitch, cam.dist); if (f) { const a = cam.at, vx = (f.vx || 0) * 0.35, vz = (f.vz || 0) * 0.35; a.x += vx; a.z += vz; way = Math.min(way, farWay(pitch, cam.dist) + 1); a.x -= vx; a.z -= vz; } // and from where you will be in a moment
  const free = clamp(way / cam.dist, Math.min(1, 1.6 / cam.dist), 1); // flying over the roofs of the whole village only the hills pull the camera in, see below
  ease(cam, 'clip', f ? free : 1, f && free < cam.clip ? 0.2 : 0.8, dt);
  const D = cam.dist * cam.clip; let x = cam.at.x + D * sy * cp, y = cam.at.y + D * sp, z = cam.at.z + D * cy * cp, over = 0; for (const h of LENS.homes) { const gap = Math.max(h.x0 - x, x - h.x1, h.z0 - z, z - h.z1); if (gap < 2.5 && lensNear.includes(h)) over = Math.max(over, (h.top + 1.2 - y) * smooth(clamp(1 - gap / 2.5, 0, 1))); }
  cam.over = damp(cam.over, f ? 0 : Math.max(0, over), 5, dt); camera.position.set(x, y + cam.over, z); camera.position.y = Math.max(camera.position.y, terrainY(x, z) + 0.9);
  if (look >= 0.1) camera.lookAt(cam.at); else { const cl = Math.cos(look); lookV.set(camera.position.x - sy * cl * 10, camera.position.y - Math.sin(look) * 10, camera.position.z - cy * cl * 10); camera.lookAt(lookV); }
}
// riding through the mountain there is no room outside the carriage: well before the mouth the camera glides in and sits a few rows behind you, and glides out again on the far side
const underground = a => !!a.ride && a.ride.car < 5 && TUNNELS.some(t => { const s = TRAIN.s - CARS[a.ride.car].off; return s > t[0] - 14 - TRAIN.v * 1.3 && s < t[1] + 9; }), tubeP = new THREE.Vector3(), tubeQ = new THREE.Quaternion(), tubeM = new THREE.Matrix4();
let gloom = 0; function tubeCamera(dt) {
  { const p = camera.position, dim = p.y < 6 && Math.abs(railD(p.x, p.z)) < 3.4 && overTunnel(p.x, p.z) ? 1 : 0; if (dim || gloom > 0.001) { gloom = damp(gloom, dim, 5, dt); } } // the eyes need a moment to get used to the dark
  const n = player, on = cam.follow === n && cam.mode !== 'first' && !play.scope && !cam.mirror && underground(n); cam.tube = clamp((cam.tube || 0) + (on ? dt : -dt) / 1.5, 0, 1); if (!cam.tube || !n.ride || n.ride.car > 4) { cam.tube = 0; return; }
  const c = CARS[n.ride.car].g.rotation.y, d = wrapAngle(cam.yaw + Math.PI - c) * (upClose() ? 1 : 0.25), back = 3.1, R = n.ride, p = carPoint(R.car, clamp(R.lx * 0.45 - Math.sin(d) * back, -1.25, 1.25), clamp(R.lz - Math.cos(d) * back, -5.5, 5.5)), y = CAR_Y + 2.4, a = c + d, tilt = clamp(cam.pitch, -0.5, 0.5) * 0.45, k = smooth(cam.tube);
  tubeP.set(p.x, y, p.z); lookV.set(p.x + Math.sin(a) * 10, y - Math.tan(tilt) * 10 - 0.6, p.z + Math.cos(a) * 10); tubeM.lookAt(tubeP, lookV, camera.up); tubeQ.setFromRotationMatrix(tubeM); camera.position.lerp(tubeP, k); camera.quaternion.slerp(tubeQ, k); eyes.value = 0;
}
const houseAt = (x, z, m, y) => ROOFS.find(r => r.ceil && !(r.low && !r.loft && y > r.ceil) && x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m);
const pastShip = (x, y, z, dx, dy, dz) => { const g = BOATS[5].g, s0 = Math.sin(g.rotation.y), c0 = Math.cos(g.rotation.y); for (let s = 1; s < 20; s += 0.5) { const u = x + dx * s - g.position.x, w = z + dz * s - g.position.z; if (Math.abs(u * s0 + w * c0) < 28 && Math.abs(u * c0 - w * s0) < 5.4 && y + dy * s < 16) return s - 0.8; } return 20; }; // the ferry sails close to the big ship
function openWay(x, y, z, dx, dy, dz, len) { gather(x, z, len + 1); const l = Math.hypot(dx, dy, dz) || 1; return wayFor(x, y, z, dx / l, dy / l, dz / l, len * l, 0.3, true) / l; }
function closeCamera(dt) {
  const n = player, first = cam.mode === 'first', root = n.rig.root.position; cam.follow = n;
  const down = !!n.seat && (n.pose === 'eat' || n.pose === 'study' || n.pose === 'fish'); if (n.seat !== cam.sat || down !== cam.down) { cam.settle = n.seat && !(cam.down && !down) ? 2 : 0; cam.sat = n.seat; cam.down = down; } const settle = (cam.settle -= dt) > 0 && n.anchored; // just sat down: look the way the chair looks
  if (cam.tween) { const w = cam.tween, k = 1 - Math.exp(-6 * dt); cam.yaw += wrapAngle(w.yaw - cam.yaw) * k; cam.pitch = lerp(cam.pitch, w.pitch, k); if ((w.t -= dt) <= 0) cam.tween = null; }
  else if (time - cam.touched > 1.3 && (n.nav || n.task || n.aloft || settle || !first && !cam.locked && OPT.turn && n.sp > 0.8) && n.pose !== 'floor' && n.pose !== 'lie' && !(n.twirl > 0)) { // walking somewhere on their own: look where they are going
    const d = wrapAngle(n.yaw + Math.PI - cam.yaw), own = n.nav || n.task || n.aloft || settle; if (own ? settle || !n.seat || n.sp > 0.4 : Math.abs(d) < 2.2) { const k = 1 - Math.exp(-(own ? 3 : 1.1) * dt); cam.yaw += d * k; if (own) cam.pitch = lerp(cam.pitch, first ? (settle ? n.pose === 'fish' ? 0.24 : down ? 0.62 : 0.14 : 0.08) : 0.2, k); } }
  const floored = n.seat || n.hoof ? 0 : clamp((n.low || 0) - 1, 0, 1), bent = n.seat || n.hoof ? 0 : clamp(n.low || 0, 0, 1), sinking = Math.abs((n.low || 0) - (n.lowTo || 0)) > 0.02 || Math.abs((n.flat || 0) - 0.5) < 0.45, skull = n.hoof && n.deer ? n.deer.rig.head : n.rig.head; skull.updateWorldMatrix(true, false); eyeV.set(0, n.hoof ? 0.62 : 0.21, n.hoof ? 0 : 0.04).applyMatrix4(skull.matrixWorld).sub(root); if (relV.distanceTo(eyeV) > 2.5) relV.copy(eyeV); { const out = Math.hypot(eyeV.x, eyeV.z), max = cam.eyeOut = damp(cam.eyeOut, first && !n.seat && !n.anchored && !n.hoof && !n.aloft ? 0.12 + 0.24 * bent + (0.18 + 0.1 * (n.flat || 0)) * floored : 2.5, 9, dt); if (out > max) { eyeV.x *= max / out; eyeV.z *= max / out; } if (!first && floored) { eyeV.x *= 1 - 0.75 * floored; eyeV.z *= 1 - 0.75 * floored; } } // on your feet the eyes stay over them: a body is wider than its nose, so no wall is ever inside the lens
  if (first && !OPT.bob && cam.eyeOut < 0.4 + 0.5 * bent) { const o = 0.3 * bent + (0.2 + 0.12 * (n.flat || 0)) * floored; eyeV.x = Math.sin(n.yaw) * o; eyeV.z = Math.cos(n.yaw) * o; relV.x = eyeV.x; relV.z = eyeV.z; relV.y = damp(relV.y, eyeV.y, sinking ? 11 : 1.2, dt); } else relV.lerp(eyeV, 1 - Math.exp(-13 * dt)); // without the bob the eyes glide along at one height
  const riding = n.aloft || !!n.ride && !n.ride.out; cam.dist = damp(cam.dist, first ? 0 : riding ? Math.max(n.aloft ? 11 : 8.5, Math.min(cam.wantDist, 14)) : clamp(cam.wantDist, 2.2, 9) * (camera.aspect < 0.8 ? 1.35 : 1), cam.dist > 9 ? 5 : 8, dt); if (first && cam.dist < 0.05) cam.dist = 0;
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), tx = sy * cp, tz = cy * cp, S = camArm, c = camera.position, far = cam.dist;
  // the point the camera hangs from. Behind the shoulder it glides after the body, through your own eyes it is the head itself
  if (!S.on || Math.hypot(root.x - S.x, root.z - S.z) > 2.6 || Math.abs(root.y - S.y) > 2.2) Object.assign(S, { on: true, x: root.x, y: root.y, z: root.z, ox: 0, oy: 0, drop: 0, hold: 0, arm: Math.min(cam.reach, far), varm: 0 }); const soft = riding || first && far < 0.4 ? 0 : 1; if (soft) { S.x = damp(S.x, root.x, 20, dt); S.z = damp(S.z, root.z, 20, dt); S.y = damp(S.y, root.y, 14, dt); } else { S.x = root.x; S.y = root.y; S.z = root.z; }
  const hx = S.x + relV.x, hy = S.y + relV.y, hz = S.z + relV.z; cam.hug = false; cam.at.set(root.x, root.y + midOf(n), root.z); cam.want.copy(cam.at); cam.clip = 1; cam.lift = cam.rise = cam.over = cam.vclip = cam.vrise = 0;
  if (!far) { eyes.value = 1; S.arm = S.varm = cam.reach = 0; S.ox = S.oy = S.drop = 0; { const fwd = cam.eyeOut < 0.4 ? 0.07 : 0.17; c.set(hx - sy * fwd, Math.max(hy, terrainY(hx, hz) + 0.25), hz - cy * fwd); } lookV.set(c.x - tx * 10, c.y - sp * 10, c.z - tz * 10); camera.lookAt(lookV); return; }
  gather(hx, hz, far + 3); const k3 = Math.min(1, far / 3), slim = clamp(camera.aspect, 0.35, 1);
  if (riding) { // out in the open, on rails or in the air: only the big ship is ever in the way
    S.ox = damp(S.ox, 0, 6, dt); S.oy = damp(S.oy, 0.55 * k3, 6, dt); S.drop = damp(S.drop, 0, 6, dt); const by = hy + S.oy, free = n.ride && n.ride.car === 5 ? pastShip(hx, by, hz, tx, sp, tz) : 20; S.arm = free < S.arm ? damp(S.arm, free, 10, dt) : damp(S.arm, Math.min(far, free), 4, dt); S.varm = 0; cam.reach = S.arm; const D = Math.min(far, S.arm);
    c.set(hx + tx * D, Math.max(by + sp * D, terrainY(hx + tx * D, hz + tz * D) + 0.25), hz + tz * D); eyes.value = D < 0.6 ? 1 : 0; lookV.set(c.x - tx * 10, c.y - sp * 10, c.z - tz * 10); camera.lookAt(lookV); return;
  }
  // over which shoulder: the side with the longest free view, never through a wall, and in no hurry to change
  const slab = topOver(n), roof = ceilingAt(hx, hy, hz); if (slab < 1e9) S.slab = slab; ease(S, 'tuck', slab < 1e9 ? 1 : 0, 0.55, dt); if (S.tuck < 0.001) S.tuck = 0; /* under a table: down as well, but in no hurry */ const room = 0.7 * k3 * slim * slim, wantY = (1 - S.tuck) * clamp(Math.min(0.55 * k3, Math.min(roof, duckAt(hx, hz, tx, tz, far, hy + 0.55)) - hy - 0.08), 0, 1); const shut = ceilingAt(hx, hy, hz, true); S.oy = Math.min(damp(S.oy, wantY, 7, dt), Math.max(0, shut - hy - 0.02)); const by = hy + S.oy, wR = wayFor(hx, by, hz, cy, 0, -sy, 1.3, 0.3), wL = wayFor(hx, by, hz, -cy, 0, sy, 1.3, 0.3); let best = -1e9, to = 0;
  for (const q of [1, 0.5, 0, -0.5, -1]) { const o = q > 0 ? Math.min(q * room, wR) : -Math.min(-q * room, wL), v = wayFor(hx + cy * o, by, hz - sy * o, tx, sp, tz, far, 0.24) - (1 - q) * 0.42 - Math.abs(o - S.ox) * 0.5; if (v > best) { best = v; to = o; } }
  S.ox = clamp(damp(S.ox, to, 4.5, dt), -wL, wR); const bx = hx + cy * S.ox, bz = hz - sy * S.ox;
  // under a ceiling or a lintel the camera ducks, a little ahead of time, and rises again slowly
  const top = by + sp * far, open = Math.min(top, Math.max(by - 0.4, Math.min(roof, ceilingAt(bx + tx * far, Math.min(top, by), bz + tz * far), duckAt(bx, bz, tx, tz, far, top)))), low = S.tuck ? lerp(open, Math.min(open, Math.max(S.slab, S.y + 0.25)), S.tuck) : open; S.drop = damp(S.drop, top - low, top - low > S.drop ? 13 : 3.5, dt); if (top - S.drop > shut) S.drop = top - shut;
  let ex = tx * far, ey = sp * far - S.drop, ez = tz * far; const len = Math.hypot(ex, ey, ez) || 1; ex /= len; ey /= len; ez /= len;
  // how much room: straight behind, a little to both sides, and from where you will be in a moment. The outer feelers only make it start early
  const hard = wayFor(bx, by, bz, ex, ey, ez, len, 0.18, true), feel = (a, x, z) => { const s = Math.sin(a), q = Math.cos(a); return wayFor(x, by, z, ex * q + ez * s, ey, ez * q - ex * s, len, 0.2); }; let want = Math.min(len, hard); want = Math.min(want, feel(0.13, bx, bz) * 1.25 + 0.2, feel(-0.13, bx, bz) * 1.25 + 0.2, feel(0.3, bx, bz) * 1.6 + 0.5, feel(-0.3, bx, bz) * 1.6 + 0.5);
  S.vy = damp(S.vy, clamp((S.y - S.wasY) / Math.max(dt, 0.001), -4, 4), 10, dt); S.wasY = S.y; if (n.sp > 0.6) { const v = Math.hypot(n.vx, n.vz) || 1, go = wayFor(bx, by, bz, n.vx / v, 0, n.vz / v, v * 0.3, 0.2); want = Math.min(want, wayFor(bx + n.vx / v * go, by + S.vy * go / v, bz + n.vz / v * go, ex, ey, ez, len, 0.2) + 0.25); }
  want = Math.max(want, Math.min(hard, 1.1)); if (want < S.arm - 0.01) { ease(S, 'arm', want, 0.13, dt); S.hold = 0.22; } else if ((S.hold -= dt) <= 0) ease(S, 'arm', want, 0.6, dt); else ease(S, 'arm', S.arm, 0.2, dt); if (S.arm > hard) { // something stands between you and the camera. Behind a corner or a thin wall it may slip through in a blink; it never stays inside anything
    // a few pictures of a quick glide read as one movement, a jump in a single picture reads as a flicker
    const px = bx + ex * S.arm, py = by + ey * S.arm, pz = bz + ez * S.arm, shutOut = homeOf(bx, by, bz) !== homeOf(px, py, pz) || lensIn(px, py, pz, 0.12); if ((S.blind += dt) > 0.3 || py < terrainY(px, pz) + 0.3) ease(S, 'arm', hard, 0.05, dt); else ease(S, 'arm', hard, shutOut ? 0.085 : 0.2, dt); } else S.blind = 0; cam.reach = S.arm;
  const D = S.arm, inHead = D < 0.5, fwd = 0.07 * clamp(1 - D / 0.5, 0, 1); eyes.value = inHead ? 1 : 0; ghost.want = first ? 0 : clamp((0.95 - D) / 0.4, 0, 1); // too close to see past yourself: you fade, all of you before the camera reaches your head
  c.set(bx + ex * D - sy * fwd, by + ey * D, bz + ez * D - cy * fwd); c.y = Math.max(c.y, terrainY(c.x, c.z) + 0.25);
  const arc = Math.asin(clamp(ey, -1, 1)), tilt = lerp(clamp(cam.pitch, arc - 0.3, arc + 0.3), arc + clamp((cam.pitch - 0.2) * 0.5, -0.3, 0.3), n.low > 1 ? n.flat || 0 : 0), lc = Math.cos(tilt); lookV.set(c.x - sy * lc * 10, c.y - Math.sin(tilt) * 10, c.z - cy * lc * 10); camera.lookAt(lookV);
}
const camArm = { on: false, x: 0, y: 0, z: 0, ox: 0, oy: 0, drop: 0, hold: 0, blind: 0, arm: 4, vy: 0, wasY: 0, tuck: 0, slab: 0 }, ghost = { value: 0, want: 0 };
// the wearer's own head is left out of the picture while the camera sits inside it; the shadow keeps it
function wearEyes(rig) {
  const m = boneMat.clone(), b = rig.body.skeleton.bones, H = b.indexOf(rig.head), E = b.indexOf(rig.eyes);
  m.onBeforeCompile = sh => { boneMat.onBeforeCompile(sh); sh.uniforms.seeRange = SEE.own; sh.uniforms.seeOn = { value: 0 }; sh.uniforms.inHead = eyes; sh.uniforms.ghost = ghost; sh.vertexShader = 'varying float vHead;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvHead = (abs(skinIndex.x - ${H}.0) < 0.5 || abs(skinIndex.x - ${E}.0) < 0.5) ? 1.0 : 0.0;`); sh.fragmentShader = 'uniform float inHead;\nuniform float ghost;\nvarying float vHead;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (inHead > 0.5 && vHead > 0.5) discard;\nif (ghost > 0.01 && dotted(ghost)) discard;'); };
  rig.body.material = m;
}
