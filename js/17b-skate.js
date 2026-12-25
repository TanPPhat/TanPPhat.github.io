'use strict';
// =========================================================
// 17b. SKATING: how the visitor glides, falls, jumps and flies. Whoever wears skates or skis and runs out of ground
//      under them is in the air until they land: that is worked out from the movement alone, so villagers and friends
//      in a room jump the same way on every screen.
// =========================================================
const GRAV = 12.5, SKATE_TOP = 8.8, SKI_TOP = 17;
const onIce = a => iceAt(a.x, a.z), geared = a => a.gear === 'skates' || a.gear === 'skis';
const softY = (x, z) => { const r = rampAt(x, z); if (r > 0) return LAKE.y + r; const t = terrainY(x, z) + kickAt(x, z); return t < LAKE.y && iceAt(x, z) ? LAKE.y : t; }; // snow, ice and ramps, without the steps of floors and docks
const hillAt = (x, z, dx, dz) => { const l = Math.hypot(dx, dz) || 1, e = 0.8; return (terrainY(x + dx / l * e, z + dz / l * e) - terrainY(x - dx / l * e, z - dz / l * e)) / (2 * e); }; // rise per metre in a direction
// Called for everybody after they have moved. Blades and skis glue to the ground and smooth out its facets; you only take off where
// the ground really drops away under your line of flight (a ramp, a lip), and you land with the speed of the slope, not with zero.
function flight(a, dt) {
  const still = a.seat || a.floor !== null && a.floor !== undefined, g = still ? a.y || 0 : groundY(a.x, a.z);
  if (a.h === undefined || !a.fly && !geared(a) || a.seat || a.pose === 'lie' || !(dt > 0)) { a.h = g; a.up = a.air = a.mx = a.mz = 0; a.fly = false; a.fx = a.x; a.fz = a.z; return; }
  const dx = a.x - (a.fx === undefined ? a.x : a.fx), dz = a.z - (a.fz === undefined ? a.z : a.fz), leap = Math.abs(dx) + Math.abs(dz) > 3; a.fx = a.x; a.fz = a.z; a.mx = damp(a.mx || 0, leap ? 0 : dx / dt, 18, dt); a.mz = damp(a.mz || 0, leap ? 0 : dz / dt, 18, dt);
  const T = 0.15, here = softY(a.x, a.z), ahead = (softY(a.x + a.mx * 0.07, a.z + a.mz * 0.07) - here) / 0.07, behind = (here - softY(a.x - a.mx * 0.07, a.z - a.mz * 0.07)) / 0.07, slope = behind - ahead > 3 ? behind : (ahead + behind) / 2; // right before a lip only the ground behind counts
  if (a.fly) { a.air += dt; a.up -= GRAV * dt; a.h += a.up * dt; if (a.h <= g) { a.h = g; a.fly = false; a.up = clamp(slope, -12, 9); if (a.isPlayer) landed(a); a.air = 0; a.twirl = 0; } }
  else {
    const flat = g - here > 0.03, over = t => a.h + a.up * t - GRAV * t * t / 2 - softY(a.x + a.mx * t, a.z + a.mz * t);
    if (!flat && !leap && Math.hypot(a.mx, a.mz) > 1.4 && over(T) > (a.gear === 'skis' ? 0.3 : 0.14) && over(dt * 1.2) > 0.07) { a.fly = true; a.up = clamp(a.up, -4, 8); a.h += a.up * dt; a.air = 0; a.from = { x: a.x, z: a.z }; }
    else { a.up = flat ? 0 : damp(a.up, clamp(slope, -14, 12), 30, dt); const y = a.h + a.up * dt; a.h = leap || Math.abs(g - y) > 0.3 ? damp(a.h, g, leap ? 1e3 : 26, dt) : clamp(y + (g - y) * (1 - Math.exp(-14 * dt)), g - 0.05, g + 0.12); }
  }
  if (a.twirl > 0) { const d = Math.min(a.twirl, dt * TAU / 0.6); a.twirl -= d; a.yaw += d; }
}
function jump(a, v) { if (a.fly || a.deck) return false; a.h = groundY(a.x, a.z); a.up = Math.max(0, a.up || 0) * 0.6 + v; a.fly = true; a.air = 0; a.twirl = 0; a.from = { x: a.x, z: a.z }; return true; }
// Skates on ice and skis on snow: push off, coast a long way, lean into the turns, gather speed downhill. Uphill you herring-bone, slowly.
// (wx, wz): the way the visitor wants to go, length one, or nothing
function glideOn(a, dt, wx, wz) {
  a.slip = true; if (a.fly) return; const ski = a.gear === 'skis', e = 0.9, gx = (terrainY(a.x + e, a.z) - terrainY(a.x - e, a.z)) / (2 * e), gz = (terrainY(a.x, a.z + e) - terrainY(a.x, a.z - e)) / (2 * e), grade = Math.hypot(gx, gz), s0 = Math.hypot(a.vx, a.vz), want = wx || wz, G = ski ? 7.6 : 9.5, sloped = grade > 0.045 && (ski || inRun(a.x, a.z));
  if (!want && s0 < 0.55 && (!sloped || grade < 0.82)) { a.vx *= Math.exp(-7 * dt); a.vz *= Math.exp(-7 * dt); if (s0 < 0.1) a.vx = a.vz = 0; return; } // edges dug in: nobody slides off while standing and looking around
  if (sloped) { a.vx -= gx * G * dt; a.vz -= gz * G * dt; }
  let v = Math.hypot(a.vx, a.vz);
  if (want) {
    const climb = sloped ? wx * gx + wz * gz : 0, along = a.vx * wx + a.vz * wz, top = climb > 0.03 ? Math.max(1.35, (ski ? 4.4 : 6.5) * (1 - climb * 2.5)) : ski ? 4.8 : SKATE_TOP;
    if (v > 0.3 && along > -0.35 * v) { // carve: the line bends towards where you look, a little speed is scrubbed off
      const now = Math.atan2(a.vx, a.vz), d = wrapAngle(Math.atan2(wx, wz) - now), turn = clamp(d, -1, 1) * (ski ? clamp(24 / v, 1.6, 6) : clamp(26 / v, 2.6, 7)) * dt, k = Math.abs(turn) > Math.abs(d) ? d : turn, keep = 1 - Math.min(0.5, Math.abs(d)) * (ski ? 0.5 : 0.35) * dt; v *= keep; a.vx = Math.sin(now + k) * v; a.vz = Math.cos(now + k) * v;
    } else if (v > 0.3) { const b = Math.max(0, v - (ski ? 9 : 10) * dt) / v; a.vx *= b; a.vz *= b; } // pulling back: snow plough
    const go = a.vx * wx + a.vz * wz; if (go < top) { const p = Math.min(top - go, ((ski ? 5.5 : 7.5) + Math.max(0, climb) * G) * dt); a.vx += wx * p; a.vz += wz * p; }
    else if (climb > 0.03 && go > top) { const b = Math.exp(-0.5 * dt); a.vx *= b; a.vz *= b; }
  }
  v = Math.hypot(a.vx, a.vz); if (v > 0) { const drag = ski ? (onIce(a) ? 0.02 : 0.05) * v + 0.0105 * v * v + 0.3 : want ? 0.004 * v * v : 0.32 * v + 0.12, n = Math.min(Math.max(0, v - drag * dt), ski ? SKI_TOP : 14); a.vx *= n / v; a.vz *= n / v; }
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
  const n = player; if (n.want || n.low > 0.4) return goLow(0); if (n.seat || n.locked || n.aloft || n.pose === 'floor' || n.anchored && !n.fly) return; if (n.fly) { if (geared(n) && !n.spun) { n.spun = true; n.twirl = TAU; tellRoom('jump', 2); } return; } if (n.task) stopTask(); if (jump(n, geared(n) ? 4.7 : 3.7)) { blip(300, 0.04, 0.09); tellRoom('jump', 1); }
}
