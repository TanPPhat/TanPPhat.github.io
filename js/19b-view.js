'use strict';
// =========================================================
// 11b. CAMERA & INPUT: four ways to look at the village
//      follow: from above, behind you or whoever you picked   third: right behind your shoulder
//      first: through your own eyes                           free: the camera flies, your figure stays where it is
// =========================================================
const cam = { mode: 'follow', yaw: 0.03, pitch: -0.05, dist: 40, wantDist: 29, clip: 1, reach: 9, tween: null, touched: -99, at: new THREE.Vector3(-1, 2, 12), want: new THREE.Vector3(-1, 2, 12), follow: null, lift: 0, indoor: false, far: 18, locked: false, noLock: false, hug: false };
const VIEWS = { follow: ['🎥', 'Theo dõi', 'Theo dõi: camera đi theo nhân vật, kéo để xoay, lăn chuột để phóng'], third: ['🧍', 'Góc thứ 3', 'Góc thứ 3: đi ngay sau lưng nhân vật'], first: ['👀', 'Góc thứ 1', 'Góc thứ 1: nhìn bằng mắt nhân vật'], free: ['🕊️', 'Tự do', 'Tự do: WASD bay camera khắp làng, Shift bay nhanh, kéo để xoay'] };
const upClose = () => cam.mode === 'first' || cam.mode === 'third', eyes = { value: 0 }, stick = { x: 0, y: 0, on: false };
function setView(v, tell = true) {
  const was = upClose(), n = player; if (play.scope && v !== 'free') play.scope = false; cam.mode = v; cam.tween = null; cam.touched = time; cam.fresh = false;
  if (v === 'free') { cam.want.copy(cam.at); cam.follow = null; } else cam.follow = n;
  if (upClose()) { if (!was) { cam.far = clamp(cam.wantDist, 12, 34); cam.reach = 9; } cam.wantDist = v === 'first' ? 0 : 4.6; const p = v === 'first' ? 0.04 : 0.2; if (was) cam.pitch = clamp(cam.pitch, -1.2, 1.2); else cam.tween = { yaw: n.yaw + Math.PI, pitch: p, t: 0.9 }; }
  else { unlock(); if (was) { cam.wantDist = cam.far; cam.tween = { yaw: cam.yaw, pitch: 0.36, t: 1.2 }; } }
  showView(); if (tell) showToast(VIEWS[v][2] + (upClose() && !COARSE ? '. Bấm chuột để nhìn quanh, Esc thả chuột' : ''));
}
const nextView = () => { const k = Object.keys(VIEWS); setView(k[(k.indexOf(cam.mode) + 1) % k.length]); };
function showView() { document.body.classList.toggle('closeup', upClose()); setText('btn-view', VIEWS[cam.mode][0], VIEWS[cam.mode][1]); document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === cam.mode)); }
// other parts of the village hand the camera over: to the player, to a villager, or to nobody (a zone, the telescope)
function setFollow(who) { const v = !who ? 'free' : who === player && upClose() ? cam.mode : 'follow'; if (v !== 'free' && cam.mode !== v && upClose()) cam.wantDist = cam.far; cam.follow = who; if (v !== cam.mode) { if (upClose()) { unlock(); cam.pitch = Math.max(cam.pitch, 0.3); } cam.mode = v; showView(); } }
// the mouse is the head while you look through your own eyes; Esc gives it back
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
function lockMouse() { if (COARSE || cam.noLock || !renderer.domElement.requestPointerLock) return; const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => 0); }
document.addEventListener('pointerlockchange', () => { cam.locked = document.pointerLockElement === renderer.domElement; if (cam.locked) { cam.refused = 0; cam.hadLock = true; } document.body.classList.toggle('locked', cam.locked); });
document.addEventListener('pointerlockerror', () => { if (cam.hadLock) return; cam.refused = (cam.refused || 0) + 1; if (cam.refused > 1) { cam.noLock = true; showToast('Trình duyệt không cho giữ chuột, kéo chuột để nhìn quanh nha'); } }); // a browser that has held the mouse before only asks for a second of patience after Esc
document.addEventListener('mousemove', e => { if (!cam.locked) return; cam.tween = null; cam.touched = time; const k = 0.0024; cam.yaw -= clamp(e.movementX, -200, 200) * k; cam.pitch = clamp(cam.pitch + clamp(e.movementY, -200, 200) * k, -1.3, 1.3); });
const touches = new Map(); let downX = 0, downY = 0, moved = 0, pinch = 0;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => { if (cam.locked) return; cv.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (touches.size === 1) { downX = e.clientX; downY = e.clientY; moved = 0; } else moved = 99; pinch = 0; cam.tween = null; cam.touched = time; });
cv.addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomBy(pinch / d); pinch = d; return; }
  if (p.b === 2 && !upClose()) { setFollow(null); const k = cam.dist * 0.0016, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); cam.want.x = clamp(cam.want.x - (dx * c + dy * s) * k, WORLD.x0 + 6, WX1 - 6); cam.want.z = clamp(cam.want.z - (-dx * s + dy * c) * k, WORLD.z0 + 6, WZ1 - 6); cam.want.y = damp(cam.want.y, terrainY(cam.want.x, cam.want.z) + 1.5, 12, 0.016); }
  else { cam.yaw -= dx * 0.006; cam.pitch = clamp(cam.pitch + dy * 0.005, upClose() ? -1.2 : -0.75, 1.4); }
});
const lift = e => { const p = touches.get(e.pointerId); touches.delete(e.pointerId); pinch = 0; if (p && e.type === 'pointerup' && p.b === 0 && moved < 7 && !touches.size) { if (upClose() && e.pointerType === 'mouse' && !cam.noLock) return lockMouse(); sceneClick(e.clientX, e.clientY); } };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); cam.tween = null; cam.touched = time; zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0011)); }, { passive: false });
cv.addEventListener('click', () => { if (cam.locked) sceneClick(window.innerWidth / 2, window.innerHeight / 2, true); });
function zoomBy(k) { // up close the wheel also steps between your eyes and your shoulder
  if (!upClose()) { cam.wantDist = clamp(cam.wantDist * k, 7, 90); return; } if (cam.mode === 'first') { if (k > 1.02) { setView('third', false); cam.wantDist = 2.6; } return; }
  const d = cam.wantDist * k; if (d < 2.1 && k < 1) setView('first', false); else cam.wantDist = clamp(d, 2.2, 9);
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); ray.layers.enableAll();
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function sceneClick(x, y, aim = false) { // aim: the click came from the dot in the middle, so the ground does not mean "walk there"
  ndc.set(x / window.innerWidth * 2 - 1, -y / window.innerHeight * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(CLICKABLES, true).concat(ray.intersectObjects(picks, false)).sort((a, b) => a.distance - b.distance).find(h => shown(h.object.userData.home || h.object)), ground = ray.intersectObjects([...terrain.children, lake])[0];
  if (hit && (!ground || hit.distance < ground.distance + 0.1) && !(aim && hit.distance > 14)) { let o = hit.object; while (o && !o.userData.clickInfo) o = o.parent; const info = o.userData.clickInfo; if (info.seats) { if (info.seats.includes(player.seat)) return toggleSit(); const free = info.seats.filter(s => !s.by).sort((a, b) => dist2D(a, hit.point) - dist2D(b, hit.point)); return goSit(free[0] || info.seats[0]); } if (info.item) return player.gear === 'none' ? begin(m => DO.pickUp(m, info.item)) : showToast('Tay đang cầm đồ, bấm G đặt xuống trước đã'); if (info.npc && !info.npc.chat && !net.guest) { info.npc.wave = info.npc.pose === 'lie' ? 0 : 1.4; info.npc.lookAt = player; info.npc.lookT = 2.5; } unlock(); return openInspector(info); }
  if (ground && !aim) { setFollow(player); playerGo(ground.point.x, ground.point.z); }
}


const snapV = new THREE.Vector3(), snapQ = new THREE.Matrix4(), lookV = new THREE.Vector3(), eyeV = new THREE.Vector3(), relV = new THREE.Vector3(0, 2.2, 0), lens = { fov: 44, near: 0.5 };
function updateCamera(dt) {
  upClose() ? closeCamera(dt) : farCamera(dt);
  const fov = damp(lens.fov, cam.mode === 'first' ? 64 : cam.mode === 'third' ? 54 : 44, 6, dt), nz = upClose() && cam.dist < 6 ? (cam.dist < 1.6 || cam.reach < 1.6 ? 0.1 : 0.25) : 0.5; if (Math.abs(fov - lens.fov) > 0.01 || nz !== lens.near) { camera.fov = lens.fov = fov; camera.near = lens.near = nz; camera.updateProjectionMatrix(); }
  // the shadow map covers only what is on screen, snapped to whole texels so edges stay crisp and still
  const near = upClose(), ext = near ? (MAXED ? 64 : 40) : clamp(Math.ceil(cam.dist * 1.15 / 8) * 8, 24, MAXED ? 104 : 72), sc = sun.shadow.camera; if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); }
  snapQ.lookAt(SUN_DIR, new THREE.Vector3(), camera.up); snapV.copy(cam.at); if (near) { snapV.x -= Math.sin(cam.yaw) * 22; snapV.z -= Math.cos(cam.yaw) * 22; } snapV.applyMatrix4(snapQ.clone().transpose()); const tx = ext * 2 / sun.shadow.mapSize.x; snapV.x = Math.round(snapV.x / tx) * tx; snapV.y = Math.round(snapV.y / tx) * tx; snapV.applyMatrix4(snapQ); sun.target.position.copy(snapV); sun.position.copy(snapV).addScaledVector(SUN_DIR, 120);
}
function farCamera(dt) {
  cam.hug = false; eyes.value = 0; const f = cam.follow; if (f) cam.want.set(f.rig.root.position.x, f.rig.root.position.y + 1.5, f.rig.root.position.z); cam.at.lerp(cam.want, 1 - Math.exp(-6.5 * dt)); cam.dist = damp(cam.dist, cam.wantDist, 7, dt); cam.lift = damp(cam.lift, cam.indoor ? Math.max(0, 0.8 - cam.pitch) : 0, 4, dt); if (cam.tween) { const w = cam.tween; cam.yaw += wrapAngle(w.yaw - cam.yaw) * (1 - Math.exp(-3.2 * dt)); cam.pitch = damp(cam.pitch, w.pitch, 3.2, dt); if ((w.t -= dt) <= 0) cam.tween = null; }
  const look = cam.pitch + cam.lift, pitch = Math.max(look, 0.1), cp = Math.cos(pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(pitch); // indoors, look over the walls; below 0.1 the camera stays put and tilts up to the sky
  let free = 1; for (let i = 3; i <= 24; i++) { const u = i / 24, d = cam.dist * u; if (terrainY(cam.at.x + d * sy * cp, cam.at.z + d * cy * cp) > cam.at.y + d * sp - 0.4) { free = Math.max(0.16, u - 0.06); break; } } cam.clip = free < cam.clip ? damp(cam.clip, free, 14, dt) : damp(cam.clip, free, 2.5, dt); // a hillside in the way pulls the camera closer
  const D = cam.dist * cam.clip; camera.position.set(cam.at.x + D * sy * cp, cam.at.y + D * sp, cam.at.z + D * cy * cp); camera.position.y = Math.max(camera.position.y, terrainY(camera.position.x, camera.position.z) + 0.9);
  if (look >= 0.1) camera.lookAt(cam.at); else { const cl = Math.cos(look); lookV.set(camera.position.x - sy * cl * 10, camera.position.y - Math.sin(look) * 10, camera.position.z - cy * cl * 10); camera.lookAt(lookV); }
}
// how far the camera may sit behind the head before a wall, a ceiling or the snow is in the way
const houseAt = (x, z, m) => ROOFS.find(r => r.ceil && x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m);
function openWay(x, y, z, dx, dy, dz, len) {
  const H = houseAt(x, z, 0.2); for (let s = 0.15; s <= len; s += 0.12) {
    const px = x + dx * s, py = y + dy * s, pz = z + dz * s; if (py < terrainY(px, pz) + 0.3) return s - 0.15;
    if (H) { if (px < H.x0 + 0.62 || px > H.x1 - 0.62 || pz < H.z0 + 0.62 || pz > H.z1 - 0.62 || py > H.ceil) return s - 0.2; if (py < H.floor + 3.4) for (const q of solidsNear(px, pz)) if (q.tag === 'room-wall' && Math.abs(px - q.x) < q.hw + 0.12 && Math.abs(pz - q.z) < q.hd + 0.12) return s - 0.2; }
    else { const h = houseAt(px, pz, -0.1); if (h && py < h.top) return s - 0.2; }
  } return len;
}
function inTheWay(a) { // third person in a crowd: whoever stands right at the lens, or between it and you, is not drawn for a moment
  if (cam.mode !== 'third' || a === cam.follow || play.scope || cam.dist > 9.5) return false; const m = a.hid ? 0.16 : 0, c = camera.position, dx = player.x - c.x, dz = player.z - c.z, L = Math.hypot(dx, dz) || 1, x = a.x - c.x, z = a.z - c.z, s = (x * dx + z * dz) / L, w = Math.abs(x * dz - z * dx) / L;
  return a.hid = a.y < c.y + 0.4 && a.y > c.y - 3.6 && (Math.hypot(x, z) < 1.15 + m || s > 0 && s < Math.min(L - 0.8, 3) && w < 0.52 + m);
}
function closeCamera(dt) {
  const n = player, first = cam.mode === 'first', root = n.rig.root.position; cam.follow = n;
  const down = !!n.seat && (n.pose === 'eat' || n.pose === 'study' || n.pose === 'fish'); if (n.seat !== cam.sat || down !== cam.down) { cam.settle = n.seat && !(cam.down && !down) ? 2 : 0; cam.sat = n.seat; cam.down = down; } const settle = (cam.settle -= dt) > 0 && n.anchored; // just sat down: look the way the chair looks
  if (cam.tween) { const w = cam.tween, k = 1 - Math.exp(-6 * dt); cam.yaw += wrapAngle(w.yaw - cam.yaw) * k; cam.pitch = lerp(cam.pitch, w.pitch, k); if ((w.t -= dt) <= 0) cam.tween = null; }
  else if (time - cam.touched > 1.3 && (n.nav || n.task || settle || !first && !cam.locked && n.sp > 0.8) && n.pose !== 'floor' && !(n.twirl > 0)) { // walking somewhere on their own: look where they are going
    const d = wrapAngle(n.yaw + Math.PI - cam.yaw), own = n.nav || n.task || settle; if (own ? settle || !n.seat || n.sp > 0.4 : Math.abs(d) < 2.2) { const k = 1 - Math.exp(-(own ? 3 : 1.1) * dt); cam.yaw += d * k; if (own) cam.pitch = lerp(cam.pitch, first ? (settle ? n.pose === 'fish' ? 0.24 : down ? 0.62 : 0.14 : 0.08) : 0.2, k); } }
  n.rig.head.updateWorldMatrix(true, false); eyeV.set(0, 0.34, 0.05).applyMatrix4(n.rig.head.matrixWorld).sub(root); if (relV.distanceTo(eyeV) > 2.5) relV.copy(eyeV); relV.lerp(eyeV, 1 - Math.exp(-13 * dt));
  cam.dist = damp(cam.dist, first ? 0 : clamp(cam.wantDist, 2.2, 9) * (camera.aspect < 0.8 ? 1.35 : 1), cam.dist > 9 ? 5 : 8, dt); if (first && cam.dist < 0.05) cam.dist = 0;
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), hx = root.x + relV.x, hy = root.y + relV.y, hz = root.z + relV.z, tx = sy * cp, tz = cy * cp;
  let ox = 0, oy = 0; const slim = clamp(camera.aspect, 0.35, 1), side = Math.min(1, cam.dist / 3) * 0.7 * slim * slim; if (side > 0.02) ox = Math.min(side, openWay(hx, hy, hz, cy, 0, -sy, side + 0.2)); oy = Math.min(1, cam.dist / 3) * 0.55; const bx = hx + cy * ox, bz = hz - sy * ox, by = hy + oy;
  const free = cam.dist > 0.1 ? openWay(bx, by, bz, tx, sp, tz, cam.dist) : 9; cam.reach = free < cam.reach ? free : damp(cam.reach, free, 4, dt); const D = Math.max(0, Math.min(cam.dist, cam.reach)), inHead = D < 0.75, fwd = inHead ? 0.17 * (1 - D / 0.75) : 0;
  eyes.value = inHead ? 1 : 0; cam.hug = false; camera.position.set(bx + tx * D - sy * fwd, Math.max(by + sp * D, terrainY(bx + tx * D, bz + tz * D) + 0.25), bz + tz * D - cy * fwd);
  lookV.set(camera.position.x - tx * 10, camera.position.y - sp * 10, camera.position.z - tz * 10); camera.lookAt(lookV); cam.at.set(root.x, root.y + 1.5, root.z); cam.want.copy(cam.at); cam.clip = 1; cam.lift = 0;
}
// the wearer's own head is left out of the picture while the camera sits inside it; the shadow keeps it
function wearEyes(rig) {
  const m = boneMat.clone(), b = rig.body.skeleton.bones, H = b.indexOf(rig.head), E = b.indexOf(rig.eyes);
  m.onBeforeCompile = sh => { sh.uniforms.inHead = eyes; sh.vertexShader = 'varying float vHead;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvHead = (abs(skinIndex.x - ${H}.0) < 0.5 || abs(skinIndex.x - ${E}.0) < 0.5) ? 1.0 : 0.0;`); sh.fragmentShader = 'uniform float inHead;\nvarying float vHead;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (inHead > 0.5 && vHead > 0.5) discard;'); };
  rig.body.material = m;
}
