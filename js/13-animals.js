'use strict';
// =========================================================
// 11. ANIMALS & BIRDS
//     Animals are lighter than people: no errands, just a small "what now?" (think) that reacts to
//     food, to people coming close and to the hour. Each animal is one draw call; all birds together are three.
// =========================================================
const BEASTS = [], hoofC = 0x241a14;

// A four-legged animal from proportions: leg, body width/height/length, neck, head...
function quad(o) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.userData.dyn = true; root.scale.setScalar(o.s || 1); scene.add(root);
  const parts = [], joint = (p, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); p.add(b); return b; }, { leg: L, bw: W, bh: H, bl: B, neck: N, head: h, fur } = o, by = L + H * 0.3, muzzle = o.muzzle || shade(fur, 1.2), belly = o.belly || shade(fur, 1.35), sock = o.sock || shade(fur, 0.8), rn = Math.min(W, H) * 0.42;
  const body = joint(root, 0, by, 0), neck = joint(body, 0, H * 0.2, B * 0.42), head = joint(neck, 0, N * 0.88, N * 0.5), tail = joint(body, 0, H * 0.28, -B * 0.5), T = new Sculpt();
  T.box(W, H, B, fur, 0, 0, 0, rn).ball(W * 0.57, H * 0.6, B * 0.25, fur, 0, 0.01, B * 0.3).ball(W * 0.59, H * 0.6, B * 0.26, fur, 0, H * 0.04, -B * 0.3).ball(W * 0.47, H * 0.38, B * 0.4, belly, 0, -H * 0.24, 0); if (o.back) T.ball(W * 0.4, H * 0.3, B * 0.42, o.back, 0, H * 0.28, -0.02);
  if (o.spots) for (let i = 0; i < 10; i++) T.ball(0.03, 0.03, 0.045, 0xf6ead2, (i % 2 ? 1 : -1) * W * 0.5, H * (0.12 + (i % 3) * 0.13), B * (-0.34 + i * 0.07)); parts.push([T, body]);
  const K = new Sculpt(); K.box(W * 0.6, N * 1.12, W * 0.68, o.mane || fur, 0, N * 0.42, N * 0.22, W * 0.24, { rx: 0.5 }); if (o.mane) K.ball(W * 0.36, N * 0.44, W * 0.3, shade(o.mane, 1.1), 0, N * 0.12, N * 0.38); if (o.collar) K.add(cyl(W * 0.4, W * 0.42, N * 0.2, 12), o.collar, 0, N * 0.5, N * 0.26, { rx: 0.5 }).ball(0.045, 0.045, 0.045, 0xf2c84b, 0, N * 0.34, N * 0.26 + W * 0.42); parts.push([K, neck]);
  const M = new Sculpt(); M.box(h * 0.86, h * 0.84, h, fur, 0, h * 0.12, h * 0.1, h * 0.26).box(h * 0.52, h * 0.46, h * (o.snout + 0.3), muzzle, 0, -h * 0.02, h * (0.42 + o.snout * 0.5), h * 0.18).ball(h * 0.13, h * 0.1, h * 0.09, o.nose || 0x17120f, 0, h * 0.13, h * (0.6 + o.snout));
  [-1, 1].forEach(s => { M.ball(h * 0.09, h * 0.11, h * 0.07, 0x15110f, s * h * 0.4, h * 0.26, h * 0.36).ball(h * 0.03, h * 0.035, h * 0.03, 0xffffff, s * h * 0.44, h * 0.3, h * 0.41); if (o.ears === 'point') M.add(cone(h * 0.2, h * 0.5, 4), o.earC || fur, s * h * 0.28, h * 0.68, 0, { rz: -s * 0.16 }).add(cone(h * 0.11, h * 0.32, 4), 0xf0c4b4, s * h * 0.28, h * 0.64, h * 0.07, { rz: -s * 0.16 }); else if (o.ears === 'flop') M.box(h * 0.12, h * 0.56, h * 0.34, o.earC || shade(fur, 0.75), s * h * 0.46, h * 0.18, 0, h * 0.05, { rz: s * 0.16 }); else M.ball(h * 0.32, h * 0.15, h * 0.09, o.earC || fur, s * h * 0.6, h * 0.5, -h * 0.12, { rz: s * 0.5 }).ball(h * 0.22, h * 0.09, h * 0.06, 0xe8c6b0, s * h * 0.6, h * 0.5, -h * 0.07, { rz: s * 0.5 });
    if (o.antler) { const c = 0xc9a878, q = o.antler; const rod = (r, l, x, y, z, rx, rz) => M.add(cyl(r * 0.6, r, l, 6), c, s * x, y, z, { rx, rz: s * rz }); rod(0.032 * q, 0.42 * q, h * 0.24 + 0.07 * q, h * 0.5 + 0.18 * q, -0.05 * q, -0.35, -0.42); rod(0.026 * q, 0.44 * q, h * 0.24 + 0.2 * q, h * 0.5 + 0.54 * q, -0.1 * q, 0.05, -0.28); rod(0.02 * q, 0.24 * q, h * 0.24 + 0.1 * q, h * 0.5 + 0.3 * q, 0.07 * q, 0.95, -0.1); rod(0.02 * q, 0.24 * q, h * 0.24 + 0.27 * q, h * 0.5 + 0.5 * q, 0.0, 0.7, -0.75); rod(0.018 * q, 0.22 * q, h * 0.24 + 0.17 * q, h * 0.5 + 0.7 * q, -0.02 * q, 0.6, 0.2); } });
  if (o.whisk) [-1, 1].forEach(s => M.box(h * 0.5, 0.006, 0.006, 0xf6f1e8, s * h * 0.42, h * 0.02, h * 0.62, 0.002, { ry: s * 0.4 })); parts.push([M, head]);
  const Q = new Sculpt(); if (o.tail === 'brush') Q.ball(W * 0.34, W * 0.34, B * 0.36, fur, 0, 0, -B * 0.32).ball(W * 0.22, W * 0.22, B * 0.15, 0xf6f1e8, 0, 0, -B * 0.62); else if (o.tail === 'curl') Q.add(new THREE.TorusGeometry(H * 0.36, H * 0.15, 8, 14, 4.6), fur, 0, H * 0.32, -0.02, { ry: Math.PI / 2, rz: 0.2 }); else if (o.tail === 'long') Q.add(cyl(0.022, 0.032, B * 0.6, 7), fur, 0, 0, -B * 0.28, { rx: Math.PI / 2 }).add(cyl(0.026, 0.022, B * 0.32, 7), shade(fur, 0.7), 0, B * 0.085, -B * 0.7, { rx: -0.97 }); else Q.ball(W * 0.16, H * 0.24, 0.05, 0xf6f1e8, 0, -H * 0.12, -0.02); parts.push([Q, tail]);
  const U = (L + H * 0.12) / 2, legs = []; for (const [fz, sx] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) { const hip = joint(body, sx * W * 0.3, -H * 0.18, fz > 0 ? B * 0.36 : -B * 0.37), kn = joint(hip, 0, -U, 0), A = new Sculpt(), C = new Sculpt(); A.box(W * 0.32, U * 1.15, W * (fz > 0 ? 0.42 : 0.56), fur, 0, -U * 0.44, 0, W * 0.14); C.box(W * 0.21, U * 1.02, W * 0.25, sock, 0, -U * 0.46, 0, W * 0.09).box(W * 0.27, U * 0.16, W * 0.34, o.hoof || hoofC, 0, -U * 0.92, W * 0.03, W * 0.07); parts.push([A, hip], [C, kn]); legs.push({ hip, kn, front: fz > 0, ph: fz > 0 ? (sx > 0 ? 0 : 0.5) : (sx > 0 ? 0.5 : 0) }); }
  weld(root, parts, Math.max(B, by + N) * 1.15, by); return { root, body, neck, head, tail, legs, by, H, B, L, U, o };
}
// Rabbits and squirrels: a round body that hops, hind feet and small paws
function hopper(o) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.userData.dyn = true; root.scale.setScalar(o.s || 1); scene.add(root); const parts = [], joint = (p, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); p.add(b); return b; }, body = joint(root, 0, 0.16, -0.04), head = joint(body, 0, 0.12, 0.2), tail = joint(body, 0, 0.04, -0.2), ears = joint(head, 0, 0.1, -0.02), paws = joint(body, 0, -0.05, 0.16), feet = joint(root, 0, 0, -0.1), f = o.fur, w = o.belly;
  parts.push([new Sculpt().ball(0.15, 0.16, 0.23, f, 0, 0.02, 0).ball(0.115, 0.12, 0.17, w, 0, -0.03, 0.05), body], [new Sculpt().ball(0.105, 0.105, 0.125, f, 0, 0.03, 0.05).ball(0.06, 0.05, 0.05, w, 0, 0, 0.14).ball(0.018, 0.014, 0.014, 0xd98a8a, 0, 0.025, 0.185).ball(0.018, 0.024, 0.016, 0x15110f, 0.08, 0.055, 0.105).ball(0.018, 0.024, 0.016, 0x15110f, -0.08, 0.055, 0.105), head], [new Sculpt().ball(0.04, 0.035, 0.09, shade(f, 0.95), 0.07, -0.01, 0.03).ball(0.04, 0.035, 0.09, shade(f, 0.95), -0.07, -0.01, 0.03), paws], [new Sculpt().ball(0.055, 0.04, 0.13, shade(f, 0.92), 0.1, 0.04, 0.03).ball(0.055, 0.04, 0.13, shade(f, 0.92), -0.1, 0.04, 0.03), feet]);
  const E = new Sculpt(); if (o.long) [-1, 1].forEach(s => E.ball(0.035, 0.16, 0.022, f, s * 0.045, 0.15, 0, { rz: -s * 0.12 }).ball(0.02, 0.12, 0.012, 0xf0bdb8, s * 0.045, 0.15, 0.014, { rz: -s * 0.12 })); else [-1, 1].forEach(s => E.add(cone(0.035, 0.09, 6), f, s * 0.06, 0.05, 0, { rz: -s * 0.2 })); parts.push([E, ears]);
  parts.push([o.long ? new Sculpt().ball(0.06, 0.06, 0.05, 0xffffff, 0, 0, -0.02) : new Sculpt().ball(0.085, 0.15, 0.09, shade(f, 1.12), 0, 0.12, -0.07).ball(0.095, 0.12, 0.1, f, 0, 0.27, -0.1).ball(0.07, 0.07, 0.07, shade(f, 1.2), 0, 0.36, -0.03), tail]); if (o.nut) parts.push([new Sculpt().ball(0.035, 0.045, 0.035, 0x7a4a24, 0, 0.02, 0.1).ball(0.038, 0.02, 0.038, 0x4a2c14, 0, 0.055, 0.1), paws]);
  weld(root, parts, 0.7, 0.25); return { root, body, head, tail, ears, paws, feet, hop: true, o };
}

// ---- pose of a four-legged animal: gait from speed, otherwise graze / look / rest / sit / sleep
const ez = (b, x, k) => { b.rotation.x += (x - b.rotation.x) * k; };
function poseQuad(a, dt, t) {
  const r = a.rig, s = r.o.s || 1, k = 1 - Math.exp(-(a.v > 0.2 ? 18 : 5) * dt), T = t + a.seed * 7, st = a.v > 0.2 ? 'move' : a.state, run = clamp((a.v / s - 2.2) / 2.5, 0, 1); a.ph = (a.ph + a.v / s * dt / (r.L * lerp(1.9, 3.6, run))) % 1;
  let y = r.by, bx = 0, nx = 0, hx = 0, ny = 0, tx = 0.5; const amp = clamp(a.v / s / (r.L * 2.2), 0, 1) * lerp(0.42, 0.75, run) / 0.6;
  if (st === 'move') { nx = lerp(0.12, 0.5, run) + Math.sin(a.ph * TAU * 2) * 0.05; hx = -nx * 0.7; y += Math.abs(Math.sin(a.ph * TAU)) * 0.05 * (1 + run * 2.4); bx = Math.sin(a.ph * TAU) * 0.09 * run; tx = run ? 0 : 0.35; }
  else if (st === 'graze') { nx = 1.72 + Math.sin(T * 0.7) * 0.12; hx = 0.35 + Math.sin(T * 5) * 0.06; bx = 0.09; ny = Math.sin(T * 0.4) * 0.3; }
  else if (st === 'eat') { nx = a.eatAt || 1.05; hx = 0.4 + Math.sin(T * 6) * 0.07; }
  else if (st === 'rest') { y = r.H * 0.52; nx = 0.12 + Math.sin(T * 0.5) * 0.05; ny = Math.sin(T * 0.23) * 0.5; }
  else if (st === 'sleep') { y = r.H * 0.5; nx = 1.15; ny = 0.95; hx = 0.45; bx = Math.sin(T * 1.3) * 0.01; }
  else if (st === 'sit') { bx = -0.62; y = r.by * 0.9; nx = 0.5; hx = 0.1 + Math.sin(T * 0.9) * 0.08; ny = Math.sin(T * 0.5) * 0.35; }
  else { nx = -0.12; ny = Math.sin(T * 0.8) * 0.55; hx = Math.sin(T * 1.7) * 0.05; }
  if (a.watch && st !== 'sleep' && st !== 'move') ny = clamp(wrapAngle(Math.atan2(a.watch.x - a.x, a.watch.z - a.z) - a.yaw), -1.1, 1.1);
  r.body.position.y += (y - r.body.position.y) * k; ez(r.body, bx, k); ez(r.neck, nx, k); ez(r.head, hx, k); r.neck.rotation.y += (ny - r.neck.rotation.y) * k; const curled = st === 'sleep' && r.o.tail !== 'curl'; ez(r.tail, r.o.tail === 'curl' ? 0 : curled ? -0.3 : st === 'sit' ? 0.55 : tx * 0.4, k); r.tail.rotation.y += ((a.happy ? Math.sin(t * 15) * 0.5 : curled ? 1.75 : Math.sin(T * 1.9) * 0.14) - r.tail.rotation.y) * (a.happy ? 1 : k); // tail around the nose when asleep
  for (const g of r.legs) {
    let h = -bx, kn = 0; if (st === 'move') { const u = (a.ph + (run > 0.5 ? (g.front ? 0 : 0.42) + (g.ph ? 0.1 : 0) : g.ph)) * TAU; h = -Math.sin(u) * amp - bx; kn = Math.max(0, Math.cos(u)) * amp * 1.7; }
    else if (st === 'rest' || st === 'sleep') { h = g.front ? -1.25 : -0.95; kn = g.front ? 2.5 : 2.35; } else if (st === 'sit') { h = g.front ? 0.62 : -0.75; kn = g.front ? 0 : 2.1; } else if (!g.front) { h -= 0.12; kn = 0.2; }
    ez(g.hip, h, k); ez(g.kn, kn, k);
  }
  r.root.position.set(a.x, a.y, a.z); r.root.rotation.set(0, a.yaw, 0);
}
function poseHopper(a, dt, t) {
  const r = a.rig, k = 1 - Math.exp(-12 * dt), T = t + a.seed * 5, go = a.v > 0.15; a.ph = go ? (a.ph + dt * (2.2 + a.v * 0.5)) % 1 : 0; const j = go ? Math.sin(a.ph * Math.PI) : 0, up = !go && a.state === 'stand';
  r.root.position.set(a.x, a.y + j * (0.12 + a.v * 0.035) + (a.climb || 0), a.z); r.root.rotation.set(a.climb ? -Math.PI / 2 : go ? Math.cos(a.ph * Math.PI) * -0.3 : 0, a.yaw, 0); ez(r.body, up ? -0.85 : 0, k); ez(r.head, up ? 0.8 : a.state === 'graze' ? 0.5 + Math.sin(T * 9) * 0.06 : 0, k); ez(r.ears, go ? -0.9 : Math.sin(T * 0.8) > 0.7 ? -0.3 : 0, k); ez(r.feet, go ? j * 0.9 : 0, 1); ez(r.paws, up ? 0.3 + Math.sin(T * 14) * 0.12 : go ? -j * 0.8 : 0, k); r.tail.rotation.x = Math.sin(T * 2.3) * 0.08 - (go && !r.o.long ? 0.5 : 0);
}

// ---- moving about: straight dashes between open spots, never through anything solid
const openSpot = (x, z, R = 1) => { for (let q = 0; q < 24; q += 0.6) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (clearance(px, pz) > R) return { x: px, z: pz }; } return { x, z }; };
function beast(o) {
  const a = { v: 0, vt: 0, ph: 0, state: 'look', t: rnd() * 5, scan: rnd(), yaw: rnd() * TAU, seed: rnd() * 10, r: 0.4, shy: 0, walk: 1.1, run: 5, ...o }; a.y = groundY(a.x, a.z);
  const hit = new THREE.Mesh(pickGeo, skinMat); hit.scale.set(a.pick || 1, (a.pick || 1) * 0.6, a.pick || 1).divideScalar(a.rig.o.s || 1); hit.position.y = 0.75 * (a.pick || 1) / (a.rig.o.s || 1); hit.layers.set(5); hit.userData.noBake = true; a.rig.root.add(hit); clickable(a.rig.root, { name: a.name, desc: a.desc }); BEASTS.push(a); return a;
}
const setOff = (a, x, z, v, then) => { a.go = { x, z }; a.vt = v; a.then = then || null; };
function roam(a, away, R = a.home.r) { // a reachable open spot near home, the farthest from danger if there is any
  let best = null, bs = -1e9; for (let i = 0; i < (away ? 18 : 6); i++) { const an = rnd() * TAU, d = Math.sqrt(rnd()) * R, x = a.home.x + Math.cos(an) * d, z = a.home.z + Math.sin(an) * d; if (clearance(x, z) < a.r || dist2D(a, { x, z }) < 1.2 || !segClear(a.x, a.z, x, z, a.r)) continue; const s = away ? Math.hypot(x - away.x, z - away.z) + (Math.sign((x - a.x) * (a.x - away.x) + (z - a.z) * (a.z - away.z))) * 4 : rnd(); if (s > bs) { bs = s; best = { x, z }; } } return best;
}
const nearestPerson = a => { let b = null, bd = 99; for (const p of actors) { if (p.hoof) continue; const d = dist2D(a, p); if (d < bd) { bd = d; b = p; } } a.nd = bd; return b; };
const MOODS = ['look', 'stand', 'graze', 'eat', 'rest', 'sleep', 'sit'], beastState = a => [r2(a.x), r2(a.z), r2(wrapAngle(a.yaw)), Math.max(0, MOODS.indexOf(a.state)) + (a.happy ? 10 : 0) + (a.away ? 20 : 0), a.climb ? -r2(a.climb) : Math.round(a.v * 5) / 5];
function showBeast(a, dt, t) { // in a friend's room: just show what the host's animals do
  const s = puppet(a, roomTime()); if (s) { a.state = MOODS[s[4] % 10] || 'look'; a.happy = s[4] % 20 >= 10; if (a.kind !== 'reindeer') a.away = s[4] >= 20; a.climb = s[5] < 0 ? -s[5] : 0; a.v = damp(a.v, Math.max(0, s[5]), 8, dt); }
  if ((a.scan -= dt) <= 0) { a.scan = 0.25; const p = nearestPerson(a); a.watch = a.nd < Math.max(a.shy * 1.7, 3.5) ? p : null; } drawBeast(a, dt, t);
}
function updateBeast(a, dt, t) {
  if ((a.scan -= dt) <= 0) { a.scan = 0.25; const p = nearestPerson(a), calm = a.calm && a.calm(), shy = calm ? 1.7 : a.shy * (p && p.sp > 3 ? 1.35 : 1); a.watch = a.nd < Math.max(shy * 1.7, 3.5) ? p : null; if (shy && a.nd < shy && !(a.fear > 0) && !a.climb && !a.away) { const f = roam(a, p, a.home.r * 1.35); if (f) { a.fear = 2.5; setOff(a, f.x, f.z, a.run); } } }
  a.fear = Math.max(0, (a.fear || 0) - dt);
  if (a.go) {
    const dx = a.go.x - a.x, dz = a.go.z - a.z, d = Math.hypot(dx, dz), slow = Math.min(a.vt, 0.35 + d * 2.4); if (d < 0.14) { a.go = null; a.vt = 0; const f = a.then; a.then = null; if (f) f(); else a.t = Math.min(a.t, 0.4); }
    else { const da = wrapAngle(Math.atan2(dx, dz) - a.yaw); a.yaw += clamp(da, -dt * 7, dt * 7); a.v = damp(a.v, slow * (Math.abs(da) > 1.1 ? 0.25 : 1), 6, dt); const step = Math.min(d, a.v * dt), nx = a.x + dx / d * step, nz = a.z + dz / d * step; if (!a.free && clearance(nx, nz) < a.r * 0.6) { a.go = null; a.t = 0.5; } else { a.x = nx; a.z = nz; } }
  } else { a.v = damp(a.v, 0, 9, dt); if (a.turn !== undefined) { const da = wrapAngle(a.turn - a.yaw); a.yaw += clamp(da, -dt * 3, dt * 3); } if ((a.t -= dt) <= 0) { a.turn = undefined; a.think(a, t); } }
  drawBeast(a, dt, t);
}
function drawBeast(a, dt, t) {
  const g = groundY(a.x, a.z); a.y = damp(a.y, g, 14, dt); const far = dist2D(a, camera.position) > (a.pick || 1) * 95; a.rig.root.visible = !far && !a.away; if (a.rig.root.visible) a.rig.hop ? poseHopper(a, dt, t) : poseQuad(a, dt, t);
}
const rest = (a, state, lo, hi) => { a.state = state; a.t = between(lo, hi); }, dark = () => mode.lamp > 0.9;

// ---- deer: graze in the clearing, come to the trough when someone brings hay, run from people who walk up to them
{
  const fed = () => simTime < crumbs.deer, think = a => {
    if (fed() && a.slot < 4) { const x = HAY.x - 1.5 + a.slot, z = HAY.z - 1.28 * (a.rig.o.s || 1) - 0.1; if (Math.hypot(a.x - x, a.z - z) > 0.3) { if (segClear(a.x, a.z, x, z, 0.3)) return setOff(a, x, z, 1.7, () => { a.turn = 0; rest(a, 'eat', 5, 9); }); } else { a.turn = 0; return rest(a, 'eat', 5, 9); } }
    const q = rnd(), p = roam(a); if (dark() && q < 0.5) return rest(a, 'rest', 25, 60); if (q < 0.4) return rest(a, 'graze', 7, 18); if (q < 0.55) return rest(a, 'look', 2, 5); if (p) return setOff(a, p.x, p.z, a.walk, () => rest(a, rnd() < 0.7 ? 'graze' : 'look', 5, 14)); rest(a, 'graze', 4, 9);
  }, deer = { leg: 0.86, bw: 0.4, bh: 0.46, bl: 1.12, neck: 0.62, head: 0.29, snout: 0.55, fur: 0x9a6238, belly: 0xdcc09a, muzzle: 0xb98a5e, sock: 0x6e452a };
  [[{ ...deer, antler: 1, mane: 0x7f5030, s: 1.08 }, 'Nai đực', 'Con đầu đàn, luôn ngẩng lên canh chừng.'], [deer, 'Nai cái', 'Hay dẫn nai con ra máng cỏ khi có người mang cỏ khô tới.'], [{ ...deer, fur: 0xa8703f }, 'Nai cái', 'Nhát người, chạy vô rừng nếu bạn tới gần quá.'], [{ ...deer, s: 0.6, spots: true, head: 0.33, neck: 0.5, fur: 0xb0733f }, 'Nai con', 'Mới sinh mùa thu, lưng còn đốm trắng.']].forEach(([o, name, desc], i) => { const p = openSpot(MEADOW.x - 4 + i * 2.6, MEADOW.z - 2 - (i % 2) * 2, 0.8); beast({ kind: 'deer', rig: quad(o), name, desc, x: p.x, z: p.z, home: MEADOW, shy: 5.2, walk: 1.05, run: 6.2, slot: i, think, calm: fed, pick: o.s === 0.6 ? 0.9 : 1.5, eatAt: o.s === 0.6 ? 0.75 : 1.12 }); });
}
// ---- the two reindeer that pull the sleigh wait by the workshop, and are gone while it is in the air
{
  const p0 = openSpot(6.4, -46.5, 1.7), o = { leg: 0.78, bw: 0.46, bh: 0.52, bl: 1.16, neck: 0.55, head: 0.31, snout: 0.6, fur: 0x7d6650, belly: 0xb9a58c, muzzle: 0xd8cbb8, mane: 0xe9e0d0, sock: 0x4d3c2e, antler: 1.2, collar: 0xc0272d }, think = a => { const q = rnd(); if (dark() && q < 0.45) return rest(a, 'rest', 20, 50); const p = q > 0.6 && roam(a); if (p) return setOff(a, p.x, p.z, 0.9, () => rest(a, 'graze', 6, 15)); rest(a, q < 0.4 ? 'graze' : 'look', 5, 14); };
  [['Tuần lộc Tuyết', {}], ['Tuần lộc Mũi Đỏ', { nose: 0xff2a1a, fur: 0x8a6f55 }]].forEach(([name, x], i) => { const p = openSpot(p0.x + i * 1.8, p0.z + i, 0.7); beast({ kind: 'reindeer', rig: quad({ ...o, ...x }), name, desc: 'Kéo xe cho Ông Già Noel. Đúng giao thừa Giáng Sinh thì nhìn lên trời sẽ thấy.', x: p.x, z: p.z, home: { x: p0.x, z: p0.z, r: 4 }, shy: 0, think, pick: 1.5 }); });
}
// ---- rabbits hop at the edges of the village, a fox trots out at dusk
{
  const think = a => { const q = rnd(); if (q < 0.4) return rest(a, 'graze', 2, 7); if (q < 0.6) return rest(a, 'stand', 1.5, 4); const p = roam(a); if (p) return setOff(a, p.x, p.z, a.walk, () => rest(a, 'graze', 1, 5)); rest(a, 'look', 1, 3); };
  [[-20, 26, 0xf2f3f7], [-19, 27.5, 0xb59a7c], [24, -30, 0xf2f3f7], [-42, -34, 0x9a8a7c], [18, 52, 0xb59a7c]].forEach(([x, z, fur], i) => { const p = openSpot(x, z, 1.1); beast({ kind: 'rabbit', rig: hopper({ fur, belly: 0xffffff, long: true, s: 1.15 }), name: 'Thỏ rừng', desc: 'Dừng lại nghe ngóng rồi nhảy tiếp. Tới gần là phóng mất.', x: p.x, z: p.z, home: { x: p.x, z: p.z, r: 6.5 }, r: 0.25, shy: 4.2, walk: 1.5, run: 5.6, think, pick: 0.6 }); });
  const den = openSpot(-46, -30, 1.2), fox = beast({ kind: 'fox', rig: quad({ leg: 0.34, bw: 0.23, bh: 0.25, bl: 0.62, neck: 0.18, head: 0.2, snout: 0.6, fur: 0xd2622a, belly: 0xf6eee0, muzzle: 0xf6eee0, sock: 0x2a1c16, ears: 'point', tail: 'brush', hoof: 0x1c1410 }), name: 'Cáo lửa', desc: 'Ban ngày cuộn tròn ngủ, chạng vạng mới đi rảo quanh bìa rừng.', x: den.x, z: den.z, home: { x: den.x, z: den.z, r: 13 }, r: 0.3, shy: 6.5, walk: 1.9, run: 6.5, pick: 0.8, think: a => { if (mode.lamp < 0.45 && rnd() < 0.8) return rest(a, 'sleep', 25, 60); const p = roam(a); if (p && rnd() < 0.75) return setOff(a, p.x, p.z, a.walk); rest(a, rnd() < 0.5 ? 'look' : 'sit', 2, 7); } });
}
// ---- squirrels run between two pines, sit up with a nut, then vanish into the branches
{
  const near = PINES.filter(p => p.s > 0.75 && Math.hypot(p.x, p.z) < 48 && terrainY(p.x, p.z) < 0.5), homes = []; for (const p of near) { const q = near.filter(e => e !== p && dist2D(e, p) < 13 && dist2D(e, p) > 4.5).find(e => { const d = dist2D(e, p), ux = (e.x - p.x) / d, uz = (e.z - p.z) / d; return segClear(p.x + ux * (1.75 * p.s + 0.3), p.z + uz * (1.75 * p.s + 0.3), e.x - ux * (1.75 * e.s + 0.3), e.z - uz * (1.75 * e.s + 0.3), 0.15); }); if (q && homes.every(h => dist2D(h[0], p) > 14 && dist2D(h[1], p) > 14)) homes.push([p, q]); if (homes.length >= 4) break; }
  homes.forEach((h, i) => { const mid = u => ({ x: lerp(h[0].x, h[1].x, u) + between(-0.4, 0.4), z: lerp(h[0].z, h[1].z, u) + between(-0.4, 0.4) }), m = mid(0.5), up = a => { const p = h[a.at], d = dist2D(p, a) || 1; setOff(a, p.x + (a.x - p.x) / d * 0.3, p.z + (a.z - p.z) / d * 0.3, 4.4, () => { a.climb = 0.05; a.yaw = Math.atan2(p.x - a.x, p.z - a.z); a.t = 0; }); };
    beast({ kind: 'squirrel', rig: hopper({ fur: i % 2 ? 0x8a4a26 : 0xa8552a, belly: 0xf3e4cf, nut: true, s: 0.95 }), name: 'Sóc', desc: 'Đang giấu hạt cho mùa đông. Động một cái là leo tót lên cây.', x: m.x, z: m.z, at: 0, home: { ...m, r: 3 }, r: 0.1, free: true, shy: 0, run: 4.6, pick: 0.45, think(a) {
      if (a.away) { a.away = false; a.climb = 1.5; a.down = true; } if (a.climb) { a.climb += (a.down ? -1 : 1) * 0.05; a.t = 0.018; if (a.climb > 1.5) { a.away = true; a.t = dark() ? between(40, 90) : between(5, 14); } else if (a.climb < 0.05) { a.climb = 0; a.down = false; const p = mid(between(0.35, 0.65)); setOff(a, p.x, p.z, 3.6, () => { rest(a, 'stand', 4, 11); a.at = 1 - a.at; }); } return; }
      if (dark() || rnd() < 0.55 || a.nd < 3.6) return up(a); const p = mid(between(0.3, 0.7)); setOff(a, p.x, p.z, 3, () => rest(a, rnd() < 0.7 ? 'stand' : 'graze', 3, 9)); } }); });
}
// ---- the family's dog follows the children and greets you; the cat never leaves the hearth
{
  const K = PLAY.kennel, kid = () => npcs.filter(n => (n.name === 'Bin' || n.name === 'Mai') && !indoors(n) && dist2D(n, K) < 24)[0], dog = beast({ kind: 'dog', rig: quad({ leg: 0.38, bw: 0.27, bh: 0.3, bl: 0.66, neck: 0.2, head: 0.25, snout: 0.5, fur: 0xd59a52, belly: 0xf6ead6, muzzle: 0xf6ead6, sock: 0xf6ead6, back: 0xb97b38, ears: 'point', tail: 'curl', collar: 0xc0272d, hoof: 0xf0e2ca }), name: 'Bơ', desc: 'Chó nhà Ông Bà. Bám theo Bin với Mai cả ngày, thấy bạn là vẫy đuôi.', x: K.x, z: K.z, home: { x: K.x, z: K.z + 3, r: 8 }, r: 0.35, shy: 0, walk: 1.6, run: 4.6, pick: 0.8, think(a) {
    const guest = visitors().find(q => dist2D(q, a) < 9 && !indoors(q)), pal = guest || kid(); a.happy = false; if (pal && (!dark() || pal === guest)) { const d = dist2D(a, pal); if (d < 2.4) { a.happy = true; a.turn = Math.atan2(pal.x - a.x, pal.z - a.z); return rest(a, rnd() < 0.6 ? 'sit' : 'look', 1.2, 3); } const x = pal.x + (a.x - pal.x) / d * 1.5, z = pal.z + (a.z - pal.z) / d * 1.5; if (segClear(a.x, a.z, x, z, 0.3)) { setOff(a, x, z, d > 5 ? a.run : 2.4); a.t = 0.8; return; } const g = snapGoal(x, z), p = g && findPath(a.x, a.z, g); if (p && p.length) return setOff(a, p[0].x, p[0].z, 3); }
    if (Math.hypot(a.x - K.x, a.z - K.z) > 9) { const g = snapGoal(K.x, K.z), p = g && findPath(a.x, a.z, g); if (p && p.length) return setOff(a, p[0].x, p[0].z, 2.4); } if (dark()) return Math.hypot(a.x - K.x, a.z - K.z) < 0.7 ? rest(a, 'sleep', 20, 50) : segClear(a.x, a.z, K.x, K.z, 0.3) ? setOff(a, K.x, K.z, 1.4) : rest(a, 'rest', 6, 12); const p = roam(a); if (p && rnd() < 0.5) return setOff(a, p.x, p.z, a.walk); rest(a, pick(['sit', 'rest', 'look']), 4, 10); } });
  const spots = []; for (let x = FAM.x - 6; x <= FAM.x + 6; x += 0.5) for (let z = FAM.z - 7; z <= FAM.z; z += 0.5) if (clearance(x, z) > 0.42 && dist2D({ x, z }, { x: FAM.x + 1.4, z: FAM.z - 5.2 }) < 2.6) spots.push({ x, z }); if (!spots.length) spots.push({ x: FAM.x, z: FAM.z });
  beast({ kind: 'cat', rig: quad({ leg: 0.22, bw: 0.17, bh: 0.18, bl: 0.44, neck: 0.1, head: 0.19, snout: 0.22, fur: 0x8d8f9a, belly: 0xf2f3f7, muzzle: 0xf2f3f7, back: 0x5f626e, sock: 0xf2f3f7, ears: 'point', tail: 'long', nose: 0xe09a9a, whisk: true, hoof: 0xf2f3f7 }), name: 'Mun', desc: 'Mèo nhà Ông Bà, ngủ mười tám tiếng một ngày bên lò sưởi.', x: spots[0].x, z: spots[0].z, home: { ...spots[0], r: 2 }, r: 0.2, shy: 0, walk: 0.8, pick: 0.6, think(a) { const q = rnd(); if (q < 0.55) return rest(a, 'sleep', 25, 70); if (q < 0.8) return rest(a, 'sit', 5, 14); const p = pick(spots); if (segClear(a.x, a.z, p.x, p.z, 0.15)) return setOff(a, p.x, p.z, a.walk); rest(a, 'rest', 6, 15); } });
}
// ---- an owl on a lamp post by the woods, out at night only
const OWL = (() => { const root = new THREE.Group(); root.userData.dyn = true; scene.add(root); const j = (p, y) => { const b = new THREE.Bone(); b.position.y = y; p.add(b); return b; }, body = j(root, 0.22), head = j(body, 0.24), f = 0x8a6d4e; weld(root, [[new Sculpt().ball(0.17, 0.25, 0.16, f, 0, 0, 0).ball(0.12, 0.19, 0.08, 0xe6d6bb, 0, -0.02, 0.1).ball(0.05, 0.19, 0.12, shade(f, 0.8), 0.16, 0, -0.02).ball(0.05, 0.19, 0.12, shade(f, 0.8), -0.16, 0, -0.02).box(0.16, 0.05, 0.05, 0xd98a2a, 0, -0.23, 0.08, 0.02), body], [new Sculpt().ball(0.16, 0.14, 0.14, f, 0, 0.06, 0).ball(0.075, 0.08, 0.03, 0xf3e8d2, 0.065, 0.07, 0.115).ball(0.075, 0.08, 0.03, 0xf3e8d2, -0.065, 0.07, 0.115).ball(0.042, 0.045, 0.02, 0xffc23a, 0.065, 0.075, 0.14).ball(0.042, 0.045, 0.02, 0xffc23a, -0.065, 0.075, 0.14).ball(0.022, 0.026, 0.012, 0x120d08, 0.065, 0.075, 0.156).ball(0.022, 0.026, 0.012, 0x120d08, -0.065, 0.075, 0.156).add(cone(0.02, 0.06, 6), 0xd98a2a, 0, 0.03, 0.15, { rx: 2.6 }).add(cone(0.035, 0.1, 5), f, 0.1, 0.2, 0, { rz: -0.3 }).add(cone(0.035, 0.1, 5), f, -0.1, 0.2, 0, { rz: 0.3 }), head]], 0.6, 0.3); const p = PERCHES.slice().sort((a, b) => Math.hypot(a[0] + 44, a[2] + 36) - Math.hypot(b[0] + 44, b[2] + 36))[0] || [0, 5, 0]; root.position.set(p[0], p[1], p[2]); return { root, head, body, to: 0, t: 2, at: p }; })();

// =========================================================
// 11b. BIRDS: sparrows and robins peck where people drop crumbs, fly up when someone walks through,
//      sleep in the pines at night. By day a skein of geese crosses the sky.
// =========================================================
const BIRDS = [], BIRD_N = 26, GOOSE_N = 11, birdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), birdSet = {};
{
  const B = new Sculpt().ball(0.075, 0.075, 0.115, 0x8a7357, 0, 0, 0).ball(0.062, 0.06, 0.08, 0xf4f1ea, 0, -0.022, 0.018).ball(0.058, 0.055, 0.058, 0x7d6448, 0, 0.07, 0.085).ball(0.05, 0.045, 0.03, 0xe0592a, 0, 0.02, 0.095).add(cone(0.014, 0.045, 5), 0x3a2c1c, 0, 0.066, 0.155, { rx: Math.PI / 2 }).ball(0.009, 0.011, 0.009, 0x0c0a08, 0.045, 0.082, 0.112).ball(0.009, 0.011, 0.009, 0x0c0a08, -0.045, 0.082, 0.112).box(0.06, 0.014, 0.13, 0x5f4a34, 0, 0.012, -0.15, 0.005), wing = s => new Sculpt().ball(0.11, 0.012, 0.062, 0x6b543c, s * 0.1, 0, 0).ball(0.075, 0.009, 0.045, 0x4a3827, s * 0.2, 0, -0.018);
  for (const [k, S] of [['b', B], ['l', wing(-1)], ['r', wing(1)]]) { const m = birdSet[k] = new THREE.InstancedMesh(S.geo(), birdMat, BIRD_N + GOOSE_N); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); for (let i = 0; i < BIRD_N + GOOSE_N; i++) m.setColorAt(i, i < BIRD_N ? new THREE.Color().setScalar(i % 3 ? 1 : 1.35) : new THREE.Color(0.5, 0.52, 0.58)); }
  const home = i => { const p = PERCHES[i % PERCHES.length]; return new THREE.Vector3(p[0] + (i % 2 ? 0.12 : -0.1), p[1] + 0.06, p[2]); }; for (let i = 0; i < BIRD_N; i++) BIRDS.push({ p: home(i * 3), a: new THREE.Vector3(), b: new THREE.Vector3(), yaw: rnd() * TAU, st: 'sit', t: between(1, 14), u: 0, s: i % 3 ? 1.25 : 1.05, seed: rnd() * 9, flap: 0, hop: 0, tilt: 0 });
}
const PECK = [[2, 12], [-4, 9], [6, 9], [30, -5.5], [34, -6], [-26, 11], [-24, 5], [8, 22], [-1.5, 22], [12, 6], [-13, 57], [0, -27], [40, 23.5]].map(([x, z]) => openSpot(x, z, 0.9)), TREETOPS = PINES.filter(p => Math.hypot(p.x, p.z) < 55), skein = { t: 12, x: 0, z: 0, y: 0, dx: 1, dz: 0, on: false };
function flyTo(b, x, y, z, st) { b.a.copy(b.p); b.b.set(x, y, z); b.st = 'fly'; b.next = st; b.u = 0; b.len = Math.max(1, b.a.distanceTo(b.b)); b.arc = Math.min(5, 0.8 + b.len * 0.16); }
function birdThink(b) {
  if (dark()) { if (b.st === 'gone') { b.t = 5; return; } const p = pick(TREETOPS); return flyTo(b, p.x, p.y + 2.6 * p.s, p.z, 'gone'); } if (b.st === 'gone') { b.st = 'sit'; b.t = between(0, 8); }
  if (crumbs.length && rnd() < 0.7) { const c = pick(crumbs), x = c.x + between(-0.9, 0.9), z = c.z + between(-0.7, 0.9); if (clearance(x, z) > 0.15) { b.food = c; return flyTo(b, x, groundY(x, z) + 0.085, z, 'peck'); } }
  if (rnd() < 0.42) { const c = pick(PECK), x = c.x + between(-1.2, 1.2), z = c.z + between(-1.2, 1.2); if (clearance(x, z) > 0.1) return flyTo(b, x, groundY(x, z) + 0.085, z, 'peck'); } const p = pick(PERCHES); flyTo(b, p[0] + between(-0.14, 0.14), p[1] + 0.06, p[2] + between(-0.1, 0.1), 'sit');
}
const bM = new THREE.Matrix4(), bW = new THREE.Matrix4(), bQ = new THREE.Quaternion(), bE = new THREE.Euler(0, 0, 0, 'YXZ'), bS = new THREE.Vector3(), bV = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
function putBird(i, p, yaw, pitch, roll, s, wing, fold) { // wing: beat angle; fold: 1 = tucked in
  bM.compose(p, bQ.setFromEuler(bE.set(pitch, yaw, roll)), bS.setScalar(s)); birdSet.b.setMatrixAt(i, bM);
  for (const [k, sd] of [['l', -1], ['r', 1]]) { bE.set(0, sd * fold * 1.25, sd * (fold ? -0.5 : wing)); bW.compose(bV.set(sd * lerp(0.05, 0.068, fold), 0.03, fold * 0.02), bQ.setFromEuler(bE), ONE).premultiply(bM); birdSet[k].setMatrixAt(i, bW); }
}
const HIDDEN = new THREE.Vector3(0, -60, 0);
function updateBirds(dt, t) {
  BIRDS.forEach((b, i) => {
    if (b.st === 'fly') { b.u += dt * 6.2 / b.len; const u = Math.min(1, b.u), e = u * u * (3 - 2 * u), px = b.p.x, py = b.p.y, pz = b.p.z; b.p.lerpVectors(b.a, b.b, e); b.p.y += Math.sin(u * Math.PI) * b.arc; if (Math.hypot(b.p.x - px, b.p.z - pz) > 1e-4) b.yaw += wrapAngle(Math.atan2(b.p.x - px, b.p.z - pz) - b.yaw) * (1 - Math.exp(-9 * dt)); b.tilt = damp(b.tilt, clamp((py - b.p.y) / Math.max(dt, 0.001) * 0.09, -0.6, 0.6), 7, dt); if (u >= 1) { b.st = b.next; b.t = b.st === 'peck' ? between(6, 18) : b.st === 'gone' ? 20 : between(6, 26); b.tilt = 0; } }
    else { if ((b.t -= dt) <= 0) birdThink(b); if (b.st === 'peck') { if ((b.chk = (b.chk || 0) - dt) < 0) { b.chk = 0.2; for (const a of actors) if (a.sp > 0.3 && Math.hypot(a.x - b.p.x, a.z - b.p.z) < 1.9) { b.t = 0; const p = pick(PERCHES); flyTo(b, p[0], p[1] + 0.06, p[2], 'sit'); break; } } b.hop -= dt; if (b.hop < 0) { b.hop = between(0.5, 2.2); const an = rnd() * TAU, x = b.p.x + Math.sin(an) * 0.22, z = b.p.z + Math.cos(an) * 0.22; if (clearance(x, z) > 0.1) { b.yaw = an; b.p.x = x; b.p.z = z; } } b.tilt = Math.sin(t * 9 + b.seed) > 0.25 ? 0.75 : 0; } else b.tilt = 0; }
    if (b.st === 'gone') putBird(i, HIDDEN, 0, 0, 0, 0.01, 0, 1); else { const f = b.st === 'fly'; putBird(i, b.p, b.yaw + (f ? 0 : Math.sin(t * 0.7 + b.seed) * 0.35), b.tilt, 0, b.s, Math.sin(t * 34 + b.seed) * 0.95, f ? 0 : 1); }
  });
  const S = skein; if (!S.on && (S.t -= dt) <= 0 && mode.lamp < 0.6) { S.on = true; const d = rnd() < 0.5 ? 1 : -1, a = between(-0.35, 0.35); S.dx = d * Math.cos(a); S.dz = Math.sin(a); S.x = -S.dx * 130; S.z = between(-50, 0) - S.dz * 130; S.y = between(30, 44); } if (S.on) { S.x += S.dx * dt * 7.5; S.z += S.dz * dt * 7.5; if (Math.abs(S.x) > 150) { S.on = false; S.t = between(40, 110); } }
  for (let i = 0; i < GOOSE_N; i++) { if (!S.on) { putBird(BIRD_N + i, HIDDEN, 0, 0, 0, 0.01, 0, 1); continue; } const r = Math.ceil(i / 2), s = i % 2 ? 1 : -1, bx = -S.dx * r * 2.3 - S.dz * s * r * 1.9, bz = -S.dz * r * 2.3 + S.dx * s * r * 1.9; bS.set(S.x + bx, S.y + Math.sin(t * 0.9 + i) * 0.35, S.z + bz); putBird(BIRD_N + i, bV.copy(bS).clone(), Math.atan2(S.dx, S.dz), 0, 0, 7, Math.sin(t * 6.5 - r * 0.7) * 0.5, 0); }
  birdSet.b.instanceMatrix.needsUpdate = birdSet.l.instanceMatrix.needsUpdate = birdSet.r.instanceMatrix.needsUpdate = true;
}
function updateBeasts(dt, t) { for (const a of BEASTS) { if (a.kind === 'reindeer') { a.away = fest.sleigh; if (a.away) { a.rig.root.visible = false; continue; } } net.guest ? showBeast(a, dt, t) : updateBeast(a, dt, t); } }
function updateAnimals(dt, t) {
  updateBeasts(dt, t);
  updateBirds(dt, t); const O = OWL; O.root.visible = mode.lamp > 0.8; if (O.root.visible) { if ((O.t -= dt) < 0) { O.t = between(1.5, 6); O.to = between(-1.9, 1.9); } O.head.rotation.y = damp(O.head.rotation.y, O.to, 7, dt); O.body.scale.y = 1 + Math.sin(t * 1.6) * 0.012; }
}
