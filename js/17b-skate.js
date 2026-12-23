'use strict';
// =========================================================
// 17b. SKATING: how the visitor glides, falls, jumps and flies. Whoever wears skates or skis and runs out of ground
//      under them is in the air until they land: that is worked out from the movement alone, so villagers and friends
//      in a room jump the same way on every screen.
// =========================================================
const GRAV = 12.5, SKATE_TOP = 8.8;
const onIce = a => iceAt(a.x, a.z), geared = a => a.gear === 'skates' || a.gear === 'skis';
// Called for everybody after they have moved. You leave the ground when it drops away faster than your body does.
function flight(a, dt) {
  const g = a.seat || a.floor !== null && a.floor !== undefined ? a.y || 0 : groundY(a.x, a.z); if (a.h === undefined || !a.fly && !geared(a) || a.seat || a.pose === 'lie') { a.h = g; a.up = a.air = 0; a.fly = false; return; }
  if (a.fly) { a.air += dt; a.up -= GRAV * dt; a.h += a.up * dt; if (a.h <= g) { a.h = g; a.fly = false; a.up = 0; if (a.isPlayer) landed(a); a.air = 0; a.twirl = 0; } }
  else if (dt > 0 && a.up - (g - a.h) / dt > (a.gear === 'skis' ? 3.6 : 1.9) && a.sp > 1.2) { a.fly = true; a.up = clamp(a.up, 0, 6.4); a.h += a.up * dt; a.air = 0; a.from = { x: a.x, z: a.z }; }
  else { a.up = damp(a.up, clamp((g - a.h) / Math.max(dt, 0.001), -9, 9), 24, dt); a.h = g; }
  if (a.twirl > 0) { const d = Math.min(a.twirl, dt * TAU / 0.6); a.twirl -= d; a.yaw += d; }
}
function jump(a, v) { if (a.fly) return false; a.h = groundY(a.x, a.z); a.up = Math.max(0, a.up || 0) * 0.6 + v; a.fly = true; a.air = 0; a.twirl = 0; a.from = { x: a.x, z: a.z }; return true; }
// Skates on ice: push off, coast a long way, lean into the turns, gather speed downhill
function glideOn(a, dt, wx, wz) {
  const s = Math.hypot(a.vx, a.vz); a.slip = true; if (a.fly) return;
  if (inRun(a.x, a.z) && a.x > ICEPARK.foot) { a.vx -= (terrainY(a.x + 0.5, a.z) - terrainY(a.x - 0.5, a.z)) * 11 * dt; a.vz -= (terrainY(a.x, a.z + 0.5) - terrainY(a.x, a.z - 0.5)) * 11 * dt; }
  if (wx || wz) {
    const along = a.vx * wx + a.vz * wz, sx = a.vx - wx * along, sz = a.vz - wz * along, k = 1 - Math.exp(-2.6 * dt); a.vx -= sx * k; a.vz -= sz * k; // the blades bite sideways
    if (along < SKATE_TOP) { const p = Math.min(SKATE_TOP - along, (along < 0 ? 11 : 7.5) * dt); a.vx += wx * p; a.vz += wz * p; }
  } else { const k = Math.exp(-(s < 1 ? 1.6 : 0.34) * dt); a.vx *= k; a.vz *= k; if (s < 0.12 && !inRun(a.x, a.z)) a.vx = a.vz = 0; }
  const v = Math.hypot(a.vx, a.vz); if (v > 14) { a.vx *= 14 / v; a.vz *= 14 / v; }
}
const tall = { far: 0, say: 0 };
function landed(a) {
  const far = a.from ? dist2D(a, a.from) : 0, spun = a.spun && a.twirl <= 0.7, wild = a.spun && !spun; a.spun = false; if (!geared(a)) return; blip(130, 0.05, 0.1); if (wild) return tumble('Xoay chưa hết vòng đã chạm đất 🤕');
  if (far > 2.6) { const best = far > tall.far; if (best) tall.far = far; showToast(`${spun ? '🌀 Xoay 360° và bay' : '🚀 Bay'} xa ${far.toFixed(1).replace('.', ',')} m${best && far > 4 ? ', kỷ lục của bạn!' : '!'}`); if (time - tall.say > 6) { const w = witness(16); if (w) { tall.say = time; heyPlayer(w, 'jump'); } } } else if (spun) showToast('🌀 Xoay 360° tại chỗ, mượt ghê!');
}
function tumble(why) { // falls over, sits there for a moment, gets up again
  const n = player; if (n.task && n.pose === 'floor') return; stopNav(n); n.task = null; n.vx *= 0.25; n.vz *= 0.25; n.anchored = true; n.fly = false; showToast(why); blip(110, 0.07, 0.18); n.task = (function* () { yield* hold(n, 1.7, 'floor'); n.anchored = false; n.vx = n.vz = 0; })(); const w = witness(14); if (w && time - tall.say > 5) { tall.say = time; heyPlayer(w, 'crash'); }
}
let clipT = 0; function clipped() { if (time - clipT > 1.5) { clipT = time; showToast('🚧 Đụng cọc rồi! Lách qua hai bên nha'); } }
// Space: hop; once more in the air: a full turn
function hop() {
  const n = player; if (n.seat || n.locked || n.pose === 'floor' || n.anchored && !n.fly) return; if (n.fly) { if (geared(n) && !n.spun) { n.spun = true; n.twirl = TAU; tellRoom('jump', 2); } return; } if (n.task) stopTask(); if (jump(n, geared(n) ? 4.7 : 3.7)) { blip(300, 0.04, 0.09); tellRoom('jump', 1); }
}
