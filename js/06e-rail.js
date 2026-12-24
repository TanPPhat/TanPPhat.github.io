'use strict';
// =========================================================
// 6i. THE RAILWAY: one round about the whole village: the station in the south, out over the sea, a tunnel under the
//     lookout mountain, back behind the ski hill. Where the train is depends on the village clock alone, so everybody
//     in a room sees it at the same place without a word on the network.
//     Local axes of a carriage: +z the way it goes, -x the inside of the round, where both platforms are.
// =========================================================
const LINE = { X: RAIL.hx - RAIL.R, Z: RAIL.hz - RAIL.R, q: Math.PI / 2 * RAIL.R, y: 0.44 }; LINE.len = 4 * (LINE.X + LINE.Z + LINE.q);
function railAt(s) { // s: metres from the south-east corner, clockwise as the crow sees it -> {x, z, yaw}
  s = ((s % LINE.len) + LINE.len) % LINE.len; const { X, Z, q } = LINE, { cx, cz, hx, hz, R } = RAIL, L = [2 * X, q, 2 * Z, q, 2 * X, q, 2 * Z, q]; let i = 0; while (i < 7 && s > L[i]) s -= L[i++];
  if (i % 2) { const k = (i - 1) / 2, a = Math.PI / 2 * (k + 1) + s / R; return { x: cx + [-X, -X, X, X][k] + Math.cos(a) * R, z: cz + [Z, -Z, -Z, Z][k] + Math.sin(a) * R, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) }; }
  return i === 0 ? { x: cx + X - s, z: cz + hz, yaw: -Math.PI / 2 } : i === 2 ? { x: cx - hx, z: cz + Z - s, yaw: Math.PI } : i === 4 ? { x: cx - X + s, z: cz - hz, yaw: Math.PI / 2 } : { x: cx + hx, z: cz - Z + s, yaw: 0 };
}
// ---- level crossings: three ways out of the village over the line. Their bars come down before the train does
const CROSSINGS = [[-45, 116, 'NAM'], [143, -9, 'ĐÔNG'], [-60, -140, 'BẮC']].map(([x, z, name]) => { let s = 0, b = 1e9; for (let q = 0; q < LINE.len; q += 0.5) { const p = railAt(q), d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; s = q; } } const p = railAt(s), n = [Math.round(Math.cos(p.yaw)), Math.round(-Math.sin(p.yaw))]; return { x: p.x, z: p.z, s, name, yaw: p.yaw, nx: n[0], nz: n[1], shut: 0, bars: [] }; }); // nx, nz: the way out of the village
const crossSide = (c, x, z) => [(x - c.x) * c.nx + (z - c.z) * c.nz, (x - c.x) * -c.nz + (z - c.z) * c.nx]; // how far out, how far along the line
const atCrossing = (x, z) => CROSSINGS.some(c => { const [o, u] = crossSide(c, x, z); return Math.abs(o) < 4 && Math.abs(u) < 2.9; }), overTunnel = (x, z) => landHeight(...railSpot(x, z)) > TUNNEL_H;
function keepOffLine(a, p, dt) { // nobody walks in front of the train, and whoever dawdles on the planks jumps clear
  for (const c of CROSSINGS) { if (!c.shut || Math.abs(p.x - c.x) > 7 || Math.abs(p.z - c.z) > 7) continue; const [o] = crossSide(c, p.x, p.z), [was] = crossSide(c, a.x, a.z), side = Math.sign(was) || -1; if (Math.abs(o) > 2.9) continue; const to = Math.abs(was) >= 2.9 ? 2.92 * side : side * Math.min(2.92, Math.abs(was) + dt * 7); p.x += (to - o) * c.nx; p.z += (to - o) * c.nz; if (a.isPlayer && c.shut > 0.6 && !(c.told > time)) { c.told = time + 12; showToast('🚧 Tàu sắp qua, chờ thanh chắn mở rồi hãy qua đường ray.'); } }
}
const railSide = (p, o) => [p.x + Math.cos(p.yaw) * o, p.z - Math.sin(p.yaw) * o];
// the lifting span: where the ships' channel runs under the line it is a bridge between two towers, up most of the time and down only for the train
const LIFT = { z: 66, x: RAIL.cx - RAIL.hx, a: 2 * LINE.X + LINE.q + RAIL.cz + LINE.Z - 74, b: 2 * LINE.X + LINE.q + RAIL.cz + LINE.Z - 58, k: 1, h: 9, g: new THREE.Group() }; LIFT.g.userData.dyn = true; scene.add(LIFT.g);
const TUNNELS = []; for (let s = 0, a = -1; s <= LINE.len; s++) { const p = railAt(s), in_ = landHeight(p.x, p.z) > TUNNEL_H && seaD(p.x, p.z) < 0; if (in_ && a < 0) a = s; if (!in_ && a >= 0) { TUNNELS.push([a, s]); a = -1; } }
// ---- track, bridge, tunnel: strips drawn along the line
{
  const g = new THREE.Group(); scene.add(g); let P, C, I; const open = () => { P = []; C = []; I = []; }, quad4 = (a, b, c, d, q) => { const n = P.length / 3; for (const e of [a, b, c, d]) { P.push(...e); C.push(q.r, q.g, q.b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const close = m => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); b.computeVertexNormals(); const o = new THREE.Mesh(b, m); o.receiveShadow = true; o.userData.noBake = true; o.raycast = NO_HIT; g.add(o); return o; };
  const at = (s, o, y) => { const p = railAt(s), [x, z] = railSide(p, o); return [x, y, z]; };
  const sweep = (s0, s1, prof, col, step = 2) => { const n = Math.max(1, Math.ceil((s1 - s0) / step)); for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n), c = typeof col === 'function' ? col((a + b) / 2) : col; for (let k = 0; k < prof.length - 1; k++) quad4(at(a, prof[k][0], prof[k][1]), at(b, prof[k][0], prof[k][1]), at(b, prof[k + 1][0], prof[k + 1][1]), at(a, prof[k + 1][0], prof[k + 1][1]), c); } };
  const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), bed = lin(0xa9b3c3), iron = lin(0x4c5464), wood = lin(0x5a4130), deck = lin(0x8a94a7), dark = lin(0x6d778a), rail = lin(0x7a5a3c), N = 16, U = LINE.len / N, wet = s => { const p = railAt(s); return seaD(p.x, p.z) > -8; };
  const parts = (a, b) => LIFT.b < a || LIFT.a > b ? [[a, b]] : [[a, LIFT.a], [LIFT.a, LIFT.b, true], [LIFT.b, b]].filter(q => q[1] > q[0]);
  for (let c = 0; c < N; c++) for (const [a, b, up] of parts(c * U, c * U + U)) {
    open(); sweep(a, b, [[-2.2, 0.0], [-1.55, 0.24], [1.55, 0.24], [2.2, 0.0]], bed); for (const o of [-0.72, 0.72]) sweep(a, b, [[o - 0.05, 0.28], [o - 0.05, 0.44], [o + 0.05, 0.44], [o + 0.05, 0.28]], iron);
    for (let s = Math.ceil(a / 0.95) * 0.95; s < b; s += 0.95) { const T = [at(s - 0.13, -1.25, 0.31), at(s + 0.13, -1.25, 0.31), at(s + 0.13, 1.25, 0.31), at(s - 0.13, 1.25, 0.31)], B = T.map(([x, , z]) => [x, 0.2, z]); quad4(...T, wood); for (let k = 0; k < 4; k++) quad4(T[k], T[(k + 1) % 4], B[(k + 1) % 4], B[k], wood); }
    for (let s = a; s < b; s += 2) if (wet(s)) sweep(s, Math.min(b, s + 2), [[-2.35, -1.1], [-2.35, 0.16], [2.35, 0.16], [2.35, -1.1]], deck);
    for (let s = Math.ceil(a / 7) * 7; s < b; s += 7) { const p = railAt(s); if (up || seaD(p.x, p.z) < -4) continue; const T = [at(s - 0.8, -2, -0.9), at(s + 0.8, -2, -0.9), at(s + 0.8, 2, -0.9), at(s - 0.8, 2, -0.9)], B = [at(s - 1.1, -2.4, -3.6), at(s + 1.1, -2.4, -3.6), at(s + 1.1, 2.4, -3.6), at(s - 1.1, 2.4, -3.6)]; for (let k = 0; k < 4; k++) quad4(T[k], T[(k + 1) % 4], B[(k + 1) % 4], B[k], dark); }
    for (let s = Math.ceil(a / 3) * 3; s < b; s += 3) { // a snow fence on the inside, so that it is plain where the line runs
      const p = railAt(s + 1.5), [x, z] = railSide(p, -3.8); if (seaD(x, z) > -5 || atCrossing(...railSide(p, 0)) || TUNNELS.some(t => s > t[0] - 9 && s < t[1] + 6) || z > 104 && Math.abs(x) < 38) continue;
      const [x0, z0] = railSide(railAt(s), -3.8), [x1, z1] = railSide(railAt(s + 3), -3.8), y0 = terrainY(x0, z0), y1 = terrainY(x1, z1), q = at(s + 0.1, -3.8, 0); for (const k of [0.45, 0.85]) quad4([x0, y0 + k, z0], [x1, y1 + k, z1], [x1, y1 + k + 0.12, z1], [x0, y0 + k + 0.12, z0], rail); quad4([x0, y0 - 0.1, z0], [q[0], y0 - 0.1, q[2]], [q[0], y0 + 1.12, q[2]], [x0, y0 + 1.12, z0], rail);
    }
    const m = close(M); if (up) { LIFT.g.add(m); m.castShadow = true; }
  }
  for (const [a, b] of TUNNELS) {
    open(); const lit = s => { const u = ((s - a) % 9) - 4.5, k = 0.05 + 0.5 * Math.exp(-u * u / 3.2); return new THREE.Color(k, k * 0.72, k * 0.45); }; sweep(a - 1.4, b + 1.4, [[3.05, 0.05], [3.05, 2.9], [2.4, 4.4], [1.1, 5.3], [-1.1, 5.3], [-2.4, 4.4], [-3.05, 2.9], [-3.05, 0.05], [3.05, 0.05]], lit, 1); close(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })).receiveShadow = false;
    const S = new Sculpt(); for (let s = a + 4.5; s < b; s += 9) for (const o of [-2.75, 2.75]) { const [x, y, z] = at(s, o, 3.3); S.ball(0.14, 0.18, 0.14, 0xffdca0, x, y, z); } const m = S.mesh(g); m.material = new THREE.MeshBasicMaterial({ vertexColors: true }); m.raycast = NO_HIT; m.castShadow = false;
    for (const [s, out] of [[a - 1.2, Math.PI], [b + 1.2, 0]]) {
      const p = railAt(s), G = new THREE.Group(), st = { tex: 'stone', uv: 3 }; G.position.set(p.x, 0, p.z); G.rotation.y = p.yaw + out; scene.add(G);
      [-1, 1].forEach(k => { addBox(G, 2.2, 6, 2.4, 0x8791a5, k * 4.05, 3, -0.6, st); addBox(G, 2.5, 0.3, 2.7, 0xf3f7fd, k * 4.05, 6.12, -0.6); addBox(G, 4.4, 4.6, 1.8, 0x7b869b, k * 7.1, 2.3, -1.2, st); addBox(G, 4.6, 0.26, 2, 0xf3f7fd, k * 7.1, 4.7, -1.2); addBox(G, 1.5, 1.5, 2.2, 0x8791a5, k * 2.75, 5.1, -0.6, { ...st, rz: k * 0.78 }); addBall(G, 0.2, 0xffe2a8, k * 3.1, 4.4, 0.75, { emissive: 0xffc765, emissiveIntensity: 2, cast: false }); });
      addBox(G, 6.4, 1.5, 2.3, 0x8791a5, 0, 6.3, -0.6, st); addBox(G, 6.8, 0.3, 2.7, 0xf3f7fd, 0, 7.15, -0.6); addSign(G, 'HẦM NÚI NGẮM CẢNH', 4.4, 0.5, 0, 6.35, 0.6, { bg: '#2a3346', fg: '#ffe2a0' });
      lightSpot(p.x + Math.sin(p.yaw + out) * 2, 4, p.z + Math.cos(p.yaw + out) * 2, 0xffc98a, 1.2, 14);
    }
  }
  { const S = new Sculpt(), B = new Sculpt(); for (let s = 0; s < LINE.len; s += 14) { const p = railAt(s); if (seaD(p.x, p.z) < -3) continue; const [x, z] = railSide(p, 2.2); S.add(cyl(0.04, 0.06, 1.5, 6), 0x2a3346, x, 0.85, z); B.ball(0.14, 0.14, 0.14, 0xffe2a8, x, 1.7, z); } S.mesh(g).raycast = NO_HIT; const m = B.mesh(g); m.material = new THREE.MeshBasicMaterial({ vertexColors: true }); m.castShadow = false; m.raycast = NO_HIT; } // little lamps along the bridge
}

function trolleyShape(S = new Sculpt()) { // a luggage trolley, handle at -z
  const M = 0xb9c2cf; S.box(0.72, 0.05, 1.05, 0x8c97a8, 0, 0.24, 0.1, 0.02).box(0.05, 0.05, 1.1, M, 0.36, 0.28, 0.1, 0.02).box(0.05, 0.05, 1.1, M, -0.36, 0.28, 0.1, 0.02).box(0.05, 0.86, 0.05, M, 0.34, 0.68, -0.42, 0.02).box(0.05, 0.86, 0.05, M, -0.34, 0.68, -0.42, 0.02).box(0.74, 0.06, 0.06, 0xd92d2d, 0, 1.08, -0.45, 0.03).box(0.66, 0.05, 0.05, M, 0, 0.62, -0.42, 0.02).box(0.66, 0.18, 0.04, M, 0, 0.36, 0.62, 0.02);
  for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.5], [0.32, 0.5]]) S.add(cyl(0.1, 0.1, 0.06, 12), 0x1b1d26, x, 0.1, z, { rz: Math.PI / 2 }); return S;
}

// ---- suitcases stand ready in two hallways: at the family's and at the inn
const caseShape = (S, x, y, z, c, yaw = 0) => S.box(0.17, 0.44, 0.6, c, x, y, z, 0.04, { ry: yaw }).box(0.18, 0.45, 0.06, 0xd8a94a, x + Math.sin(yaw) * 0.17, y, z + Math.cos(yaw) * 0.17, 0.01, { ry: yaw }).box(0.18, 0.45, 0.06, 0xd8a94a, x - Math.sin(yaw) * 0.17, y, z - Math.cos(yaw) * 0.17, 0.01, { ry: yaw }).box(0.05, 0.05, 0.2, 0x3a2414, x, y + 0.25, z, 0.02, { ry: yaw }), CASES = [];
[[FAM.x + 5.15, FAM.z - 2.45, FAM.x + 3.8, FAM.z - 2.3, HOUSES.home], [INN.x + 3.25, INN.z + 2.7, INN.x + 2.1, INN.z + 2.1, HOUSES.inn]].forEach(([x, z, sx, sz]) => {
  const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); scene.add(g); caseShape(caseShape(new Sculpt(), -0.12, 0.23, 0, 0x7a4a22), 0.12, 0.23, 0.04, 0x8a2f3a, 0.12).box(0.3, 0.14, 0.42, 0x2f5a48, 0, 0.53, 0.02, 0.04).mesh(g); solidBox(x, z, 0.5, 0.66, 'cases'); CASES.push(spot('case', sx, sz, x, z));
  clickable(g, { name: 'Chồng vali', desc: 'Dây da, khóa đồng, dán đầy tem ga tàu. Ai đi xa cứ lấy một cái.', channels: ['Ga Tàu'] });
});

// ---- the station
const PLAT = { x: 0, z: 110.8, w: 72, d: 7, y: 0.72 }, P934 = { x: -22, z: 110.4, r: 0.95 }, STATION = { x: 15.5, z: 101.2 }, STATION_SEATS = [], TROLLEY = {};
{
  const g = new THREE.Group(); scene.add(g); const stone = { tex: 'stone', uv: 3 }, z0 = PLAT.z - PLAT.d / 2, z1 = PLAT.z + PLAT.d / 2, Y = PLAT.y, brick = { tex: 'brick', uv: 1.6 };
  addBox(g, PLAT.w, 0.9, PLAT.d, 0x99a3b5, 0, Y - 0.45, PLAT.z, stone); addPlatform(0, PLAT.z, PLAT.w, PLAT.d, Y); addBox(g, PLAT.w, 0.05, 0.3, 0xf2c23a, 0, Y + 0.01, z1 - 0.6, { cast: false }); addBox(g, PLAT.w, 0.06, 0.5, 0xc9d2e0, 0, Y + 0.012, z1 - 0.25, { cast: false });
  addBox(g, 9, 0.28, 0.75, 0xa7b1c2, 0, 0.36, z0 - 0.36, stone); addPlatform(0, z0 - 0.36, 9, 0.75, 0.5); addBox(g, 9, 0.28, 0.75, 0xb3bccb, 0, 0.16, z0 - 1.1, stone); addPlatform(0, z0 - 1.1, 9, 0.75, 0.3);
  addBox(g, 15, 0.1, 12.2, 0x8d9bb3, -0.5, 0.045, 99.9, { tex: 'brick', uv: 3, cast: false }); addPlatform(-0.5, 99.9, 15, 12.2, 0.1); addBox(g, 17.6, 0.1, 2.9, 0x8593ab, 15.8, 0.045, 95.6, { tex: 'brick', uv: 3, cast: false }); addPlatform(15.8, 95.6, 17.6, 2.9, 0.1);
  // the gate on the promenade
  [-4.4, 4.4].forEach(x => { addBox(g, 1.1, 4.6, 1.1, 0x9a4a3a, x, 2.3, 95, brick); addBox(g, 1.35, 0.2, 1.35, 0xf3f7fd, x, 4.68, 95); addBall(g, 0.3, 0xffe2a8, x, 5.05, 95, { emissive: 0xffc765, emissiveIntensity: 1.9, cast: false }); solidBox(x, 95, 1.15, 1.15, 'station-gate'); });
  addBox(g, 9.6, 0.22, 0.5, 0x2c3a55, 0, 4.1, 95); addSign(g, 'GA LÀNG GIÁNG SINH', 6.6, 0.95, 0, 4.75, 94.9, { ry: Math.PI, bg: '#5a1414', fg: '#ffe6b0', glow: '#ff9d2e' }); addSign(g, 'TẠM BIỆT · HẸN GẶP LẠI', 6.6, 0.95, 0, 4.75, 95.1, { bg: '#5a1414', fg: '#ffe6b0' });
  // canopy: brick pillars 9, 9¾ and 10 in the west, iron posts in the east
  const rf = new THREE.Group(); rf.userData.dyn = true; g.add(rf); const cw = 68, H = 4.5; [-1, 1].forEach(s => { addBox(rf, cw, 0.14, 2.9, 0x2f5a48, 0, H + 0.2, PLAT.z - 0.3 + s * 1.4, { rx: s * 0.14 }); addBox(rf, cw + 0.1, 0.18, 2.95, 0xf3f7fd, 0, H + 0.36, PLAT.z - 0.3 + s * 1.41, { rx: s * 0.14 }); });
  addBox(rf, cw, 0.3, 0.22, 0x24463a, 0, H + 0.02, PLAT.z - 0.3); ROOFS.push({ g: rf, x0: -34, x1: 34, z0: PLAT.z - 3.1, z1: PLAT.z + 2.5, k: 1, top: H, open: true });
  animated.push({ type: 'fn', f: () => { const a = cam.follow; rf.visible = !(a && camera.position.y > H - 0.3 && Math.abs(a.x) < 38 && Math.abs(a.z - PLAT.z) < 7); } }); // not between the camera and whoever stands below it
  { const B = new Sculpt(), C = [0xff5a4d, 0xffd35a, 0x58d67a, 0x5ab4ff, 0xff8ad0]; for (let i = 0; i <= 96; i++) B.ball(0.07, 0.07, 0.07, C[i % 5], -33.6 + i * 0.7, H - 0.28 - Math.abs(Math.sin(i / 96 * Math.PI * 12)) * 0.2, PLAT.z + 2.55); const m = B.mesh(rf); m.material = new THREE.MeshBasicMaterial({ vertexColors: true }); m.castShadow = false; m.raycast = NO_HIT; }
  [-6, 3, 12, 21, 30].forEach(x => { addCyl(g, 0.12, 0.16, H, 10, 0x24463a, x, H / 2, PLAT.z - 0.3); [-1, 1].forEach(s => addBox(g, 0.1, 0.1, 1.9, 0x24463a, x, H - 0.55, PLAT.z - 0.3 + s * 0.75, { rx: -s * 0.7 })); solidCircle(x, PLAT.z - 0.3, 0.2, 'canopy-post'); if (x > 25) return; addCyl(g, 0.16, 0.3, 0.2, 12, 0x1c2538, x + 4.5, H - 0.3, PLAT.z - 0.3); addBall(g, 0.17, 0xfff0c8, x + 4.5, H - 0.45, PLAT.z - 0.3, { emissive: 0xffd27a, emissiveIntensity: 2.2, cast: false }); lightSpot(x + 4.5, H - 0.6, PLAT.z - 0.3, 0xffd9a0, 1.5, 12); });
  [[-12, '9'], [P934.x, '9¾'], [-32, '10']].forEach(([x, n], i) => {
    const q = new THREE.Group(), magic = i === 1; q.position.set(x, Y, P934.z); scene.add(q); addBox(q, 1.8, H - Y, 1.8, 0x9a4a3a, 0, (H - Y) / 2, 0, brick); addBox(q, 2.05, 0.4, 2.05, 0x7d3a2e, 0, 0.2, 0, brick); addBox(q, 2.05, 0.24, 2.05, 0xd8c9ae, 0, H - Y - 0.3, 0);
    [[0, 0.92, 0], [0.92, 0, Math.PI / 2], [0, -0.92, Math.PI], [-0.92, 0, -Math.PI / 2]].forEach(([px, pz, ry]) => addSign(q, ['SÂN GA', n], 0.95, 0.95, px, 2.35, pz, { ry, bg: magic ? '#7a1616' : '#1c2a44', fg: magic ? '#ffd98a' : '#f3f7fd' })); solidBox(x, P934.z, 1.8, 1.8, magic ? 'pillar934' : 'pillar');
    clickable(q, magic ? { name: 'Cột gạch 9¾', desc: 'Gạch ấm một cách kỳ lạ. Trưởng Ga kể có người đẩy xe đầy hành lý đâm thẳng vô đây rồi… biến mất.', channels: ['Ga Tàu'] } : { name: 'Sân ga số ' + n, desc: 'Tàu Giáng Sinh đậu ở đây, cứ hai phút một chuyến.', channels: ['Ga Tàu'] });
  });
  lightSpot(P934.x + 4, 3.6, P934.z, 0xffc98a, 1.4, 12); lightSpot(-28, 3.6, P934.z, 0xffd9a0, 1.2, 12);
  [7.5, 16.5, 25.5].forEach(x => STATION_SEATS.push(...buildBench(x, 108.6, x, 119, 'station')));
  { // luggage trolleys beside the steps
    const T = new THREE.Group(); T.position.set(-7.6, Y, 108.3); T.rotation.y = Math.PI / 2; scene.add(T); { const H = new THREE.Group(); H.position.set(P934.x - 1.0, Y, P934.z - 0.3); H.rotation.y = Math.PI / 2; scene.add(H); const S = trolleyShape(); caseShape(S, 0, 0.5, -0.16, 0x7a4a22, 1.57); S.mesh(H); clickable(H, { name: 'Xe đẩy kẹt trong cột', desc: 'Nửa ngoài, nửa trong. Chắc có người đẩy chậm quá.', channels: ['Ga Tàu'] }); solidBox(P934.x - 1.2, P934.z - 0.3, 0.7, 0.85, 'stuck'); } for (let i = 0; i < 3; i++) trolleyShape().mesh(T).position.z = i * 0.42; solidBox(-7.2, 108.3, 1.9, 1, 'trolleys'); TROLLEY.spot = spot('trolley', -7.2, 109.5, -7.2, 108.3);
    clickable(T, { name: 'Xe đẩy hành lý', desc: 'Đẩy vali cho đỡ mỏi tay. Dùng xong trả lại chỗ cũ.', channels: ['Ga Tàu'] }); addSign(g, '🧳 XE ĐẨY HÀNH LÝ', 2, 0.36, -7.2, Y + 1.75, 107.6, { bg: '#1c2a44', fg: '#f3f7fd' }); [-1, 1].forEach(k => addCyl(g, 0.04, 0.04, 1.9, 6, 0x2a3346, -7.2 + k * 0.9, Y + 0.95, 107.56));
  }
  // the station house: waiting room, ticket window, stove
  const b = HOUSES.station = buildHouse({ cx: STATION.x, cz: STATION.z, w: 16, sign: 5.6, h: 4.5, d: 8, wall: 0xa8503f, floor: 0xd6cdbb, floorTex: 'brick', skin: 'brick', quoin: 0xe8dcc0, inside: 0xf3e6cc, doorW: 2.6, doorH: 3.1, roof: 0x2f5a48, roofs: 'gable', rise: 3, f: 'N', trim: 0xf1e6cf, door: 0x2f5a48, winK: 'arch', winW: 1.5, winH: 2.3, sill: 0.9, barge: 0xf1e6cf, bulbs: 0, lamp: 0xffc98a, lamps: [[-4.6, 0.6], [4.6, 0.6]], shadeHex: 0x2f5a48 }), G = b.g, L = b.at, xz = p => [p.x, p.z], F = 0.17;
  addSign(G, '🚂 NHÀ GA · PHÒNG CHỜ', 4.6, 0.56, 0, 3.72, 4.62, { bg: '#5a1414', fg: '#ffe6b0' }); buildChimney(b, 5, -1.6, 5.4, 2.2);
  addBox(G, 4.6, 1.1, 0.7, 0x6b3f1c, 4.6, F + 0.55, -1.2, { tex: 'wood' }); addBox(G, 4.8, 0.1, 0.9, 0xe0b071, 4.6, F + 1.15, -1.2, { tex: 'wood' }); b.solid(4.6, -1.2, 4.8, 0.9, 'counter'); [3, 4.6, 6.2].forEach(x => addBox(G, 0.08, 1.3, 0.08, 0xc9a24a, x, F + 1.85, -1.2)); addBox(G, 4.6, 0.12, 0.12, 0xc9a24a, 4.6, F + 2.5, -1.2); addSign(G, 'BÁN VÉ · 0 ĐỒNG', 2.6, 0.4, 4.6, F + 2.78, -1.13, { bg: '#1c2a44', fg: '#ffe6b0' });
  addSign(G, ['GIỜ TÀU', 'Hai phút một chuyến', 'Làng ▸ Ga Biển ▸ Hầm ▸ Làng'], 3.6, 1.5, -1.6, 2.4, -3.78, { bg: '#1c2a44', fg: '#f3f7fd' }); addCyl(G, 0.5, 0.55, 1.5, 14, 0x2a3040, -6.6, F + 0.75, -2.6); addBox(G, 0.06, 0.4, 0.5, 0xff8a3c, -6.08, F + 0.7, -2.6, { emissive: 0xff6a12, emissiveIntensity: 1.8, cast: false }); addCyl(G, 0.13, 0.13, 3, 10, 0x2a3040, -6.6, 2.9, -2.6); b.solid(-6.6, -2.6, 1.1, 1.1, 'stove');
  [[-4.6, -2.9, -4.6, 1], [-5.6, 2.2, -5.6, -2], [4.8, 2.4, 4.8, -2]].forEach(([x, z, fx, fz]) => STATION_SEATS.push(...buildBench(...xz(L(x, z)), ...xz(L(fx, fz)), 'station'))); STATION.desk = spot('ticket', ...xz(L(4.6, -2.3)), ...xz(L(4.6, 2))); STATION.buy = spot('ticket-buy', ...xz(L(4.6, 0.1)), ...xz(L(4.6, -2))); clickable(G, ZONES.station); STATION.flag = spot('flag', -25.4, 112.6, -26, 119);
  { // the board with the next departure, on both sides
    const c = document.createElement('canvas'); c.width = 768; c.height = 192; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.MeshBasicMaterial({ map: t }); [[0, 1], [Math.PI, -1]].forEach(([ry, s]) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), m); o.position.set(-0.8, 3.45, PLAT.z - 0.3 + s * 0.07); o.rotation.y = ry; o.userData.noBake = true; o.raycast = NO_HIT; g.add(o); }); addBox(g, 4.6, 1.26, 0.12, 0x141b2c, -0.8, 3.45, PLAT.z - 0.3); [-2, 0.4].forEach(x => addCyl(g, 0.03, 0.03, 0.6, 6, 0x2a3346, x, 4.3, PLAT.z - 0.3)); STATION.board = { c, t, k: '' };
  }
}

// ---- the train: an engine, a tender and three carriages of eight seats
const TRAIN = { s: 0, v: 0, T: 0, stop: 0, left: 0, cars: [], seats: [], round: 120, near: 1e9, puffT: 0 }, FLOOR = 0.58; // FLOOR: above the rails
const STOP_S = [LINE.X + RAIL.cx + 30, 2 * LINE.X + LINE.q + RAIL.cz + LINE.Z - HALT.z + 29.9]; // where the nose of the engine stops: at the village, at the sea
const RUNS = [[30, 20, 6, STOP_S[1] - STOP_S[0]], [14, 56, 8, LINE.len - STOP_S[1] + STOP_S[0]]]; // seconds standing, seconds running, seconds to gather speed, metres
function trainPlan(T) {
  T = ((T % TRAIN.round) + TRAIN.round) % TRAIN.round; for (let i = 0; i < 2; i++) { const [w, r, a, D] = RUNS[i]; if (T < w) return { s: STOP_S[i], v: 0, stop: i, left: w - T, to: i }; T -= w; if (T < r) { const V = D / (r - a), u = r - T, d = T < a ? V * T * T / (2 * a) : u < a ? D - V * u * u / (2 * a) : V * (T - a / 2); return { s: STOP_S[i] + d, v: V * Math.min(1, T / a, u / a), stop: -1, left: u, to: 1 - i }; } T -= r; } return { s: STOP_S[0], v: 0, stop: 0, left: RUNS[0][0], to: 0 };
}
{
  const G = 0x1f5140, R = 0xb3202a, K = 0x1a1d25, Au = 0xe2b04a, S0 = 0xf3f7fd, car = (off, len) => { const g = new THREE.Group(); g.userData.dyn = true; scene.add(g); const c = { g, off, len }; TRAIN.cars.push(c); return c; }, wheel = (S, x, z, r) => S.add(cyl(r, r, 0.14, 18), 0x2a2f3b, x, r, z, { rz: Math.PI / 2 }).add(cyl(r * 0.35, r * 0.35, 0.17, 10), Au, x, r, z, { rz: Math.PI / 2 });
  const glow = (c, S) => { const m = S.mesh(c.g); m.material = new THREE.MeshBasicMaterial({ vertexColors: true }); m.castShadow = false; m.raycast = NO_HIT; return m; };
  { // the engine, nose at +z
    const c = car(4.6, 9.2), S = new Sculpt(); S.box(1.9, 0.3, 8.4, K, 0, 0.98, -0.1, 0.05).add(cyl(0.88, 0.88, 5.2, 22), G, 0, 2.05, 1.3, { rx: Math.PI / 2 }).add(cyl(0.94, 0.94, 1.1, 22), K, 0, 2.05, 4.0, { rx: Math.PI / 2 }).add(cyl(0.7, 0.9, 0.16, 22), R, 0, 2.05, 4.62, { rx: Math.PI / 2 }).add(cyl(0.14, 0.14, 0.2, 10), Au, 0, 2.05, 4.72, { rx: Math.PI / 2 });
    [-0.9, 0.7, 2.3].forEach(z => S.add(cyl(0.905, 0.905, 0.1, 22), Au, 0, 2.05, z, { rx: Math.PI / 2 })); S.add(cyl(0.34, 0.22, 1.0, 14), K, 0, 3.3, 3.9).add(cyl(0.4, 0.34, 0.16, 14), Au, 0, 3.86, 3.9).add(cyl(0.34, 0.4, 0.5, 14), Au, 0, 3.02, 2.0).ball(0.34, 0.2, 0.34, Au, 0, 3.27, 2.0).add(cyl(0.2, 0.24, 0.42, 12), R, 0, 3.05, 0.4).add(cyl(0.05, 0.05, 0.4, 8), Au, 0.3, 3.1, 0.4);
    S.box(2.5, 1.5, 2.2, G, 0, 1.75, -2.8, 0.06).box(2.5, 0.16, 2.3, R, 0, 1.2, -2.8, 0.04); [-1.18, 1.18].forEach(x => { S.box(0.14, 1.2, 0.2, G, x, 3.05, -1.85, 0.03).box(0.14, 1.2, 0.2, G, x, 3.05, -3.75, 0.03); }); S.box(2.5, 1.2, 0.14, G, 0, 3.0, -1.76, 0.03).box(2.9, 0.14, 2.9, K, 0, 3.68, -2.8, 0.05).box(2.7, 0.14, 2.7, S0, 0, 3.8, -2.8, 0.05).box(2.5, 0.22, 0.3, R, 0, 0.95, 4.4, 0.05);
    [-0.8, 0.8].forEach(x => S.add(cyl(0.2, 0.2, 0.3, 12), K, x, 0.95, 4.65, { rx: Math.PI / 2 })); for (let i = -4; i <= 4; i++) S.box(0.08, 0.7, 0.1, i % 2 ? R : Au, i * 0.24, 0.5, 4.75 - Math.abs(i) * 0.1, 0.02, { rx: 0.5 });
    S.box(0.3, 0.42, 1.2, K, 1.02, 0.75, 3.5, 0.06).box(0.3, 0.42, 1.2, K, -1.02, 0.75, 3.5, 0.06).add(new THREE.TorusGeometry(0.62, 0.13, 8, 22), 0x2f7a46, 0, 2.05, 4.76).box(0.34, 0.2, 0.08, R, 0, 1.44, 4.88, 0.03); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; S.ball(0.06, 0.06, 0.06, i % 2 ? R : Au, Math.cos(a) * 0.62, 2.05 + Math.sin(a) * 0.62, 4.88); } wheel(S, 0.76, 3.4, 0.42); wheel(S, -0.76, 3.4, 0.42); S.mesh(c.g);
    const L = new Sculpt(); L.add(cyl(0.24, 0.2, 0.16, 16), 0xfff2cc, 0, 3.12, 4.52, { rx: Math.PI / 2 }).box(0.7, 0.5, 0.05, 0xffd890, 0.62, 3.05, -1.68, 0.01).box(0.7, 0.5, 0.05, 0xffd890, -0.62, 3.05, -1.68, 0.01).box(0.5, 0.36, 0.05, 0xff9a3c, 0, 1.7, -1.68, 0.01); glow(c, L); TRAIN.lamp = addHalo(c.g, 0, 3.12, 4.9, 4.2, warmGlow, 0.9);
    TRAIN.wheels = [2.2, 0.6, -1.0].map(z => { const W = new Sculpt(); for (const x of [-0.78, 0.78]) { W.add(cyl(0.72, 0.72, 0.14, 24), 0x8c2a30, x, 0, 0, { rz: Math.PI / 2 }).add(cyl(0.6, 0.6, 0.16, 24), K, x, 0, 0, { rz: Math.PI / 2 }); for (let i = 0; i < 4; i++) W.box(0.18, 1.1, 0.08, 0x8c2a30, x, 0, 0, 0.02, { rx: i * Math.PI / 4 }); W.add(cyl(0.12, 0.12, 0.24, 10), Au, x, 0, 0, { rz: Math.PI / 2 }); } const m = W.mesh(c.g); m.position.set(0, 0.72, z); m.raycast = NO_HIT; return m; });
    TRAIN.rods = [-0.94, 0.94].map(x => { const m = new Sculpt().box(0.07, 0.12, 3.5, 0xc3ccd8, 0, 0, 0, 0.03).mesh(c.g); m.position.set(x, 0.72, 0.6); m.raycast = NO_HIT; return m; }); clickable(c.g, { name: 'Tàu Giáng Sinh', desc: 'Đầu máy hơi nước kéo ba toa ghế gỗ. Hai phút chạy trọn một vòng quanh làng, lên tàu lúc nó đậu ở ga nha.', channels: ['Ga Tàu'] });
  }
  { const c = car(11.6, 4.2), S = new Sculpt(); S.box(2.4, 1.5, 4, G, 0, 1.5, 0, 0.06).box(2.44, 0.14, 4.04, Au, 0, 2.2, 0, 0.03).box(1.9, 0.26, 4.1, K, 0, 0.7, 0, 0.04); for (let i = 0; i < 16; i++) S.ball(0.36, 0.26, 0.36, i % 3 ? 0x1d2028 : 0x2c313c, -0.75 + (i % 4) * 0.5, 2.25 + (i % 5) * 0.05, -1.4 + Math.floor(i / 4) * 0.9); for (const z of [-1.3, 1.3]) for (const x of [-0.76, 0.76]) wheel(S, x, z, 0.44); S.mesh(c.g); for (const s of [-1, 1]) addSign(c.g, 'NOEL EXPRESS', 2.6, 0.5, s * 1.23, 1.5, 0, { ry: s * Math.PI / 2, bg: '#1f5140', fg: '#ffd98a' }); }
  for (let k = 0; k < 3; k++) {
    const c = car(19.3 + k * 10.6, 9.8), S = new Sculpt(), W = [R, G, R][k], T = 0xf1e2c0, F = FLOOR, L = 9.6; S.box(2.8, 0.14, L, 0x8a5a34, 0, F - 0.07, 0, 0.02).box(2.3, 0.22, L, K, 0, F - 0.25, 0, 0.03);
    for (const x of [-1.42, 1.42]) { S.box(0.1, 0.92, L, W, x, F + 0.46, 0, 0.02).box(0.13, 0.07, L, Au, x, F + 0.93, 0, 0.02).box(0.12, 0.07, L, Au, x, F + 0.2, 0, 0.02).box(0.1, 0.32, L, W, x, F + 2.48, 0, 0.02).box(0.13, 0.06, L, Au, x, F + 2.34, 0, 0.02); for (let i = 0; i <= 6; i++) S.box(0.11, 1.44, 0.16, W, x, F + 1.62, -L / 2 + 0.08 + (L - 0.16) * i / 6, 0.02); }
    for (const z of [-1, 1]) S.box(0.95, 2.62, 0.1, W, 0.95, F + 1.31, z * (L / 2 - 0.05), 0.02).box(0.95, 2.62, 0.1, W, -0.95, F + 1.31, z * (L / 2 - 0.05), 0.02).box(1, 0.4, 0.1, W, 0, F + 2.42, z * (L / 2 - 0.05), 0.02).box(0.08, 2.3, 0.9, shade(W, 0.72), -1.46, F + 1.17, z * 4.1, 0.02).box(0.06, 0.6, 0.05, Au, -1.52, F + 1.0, z * 3.76, 0.02).box(0.3, 0.08, 1.0, K, -1.58, F - 0.12, z * 4.1, 0.02);
    S.box(3.0, 0.12, L + 0.3, T, 0, F + 2.68, 0, 0.03).box(2.6, 0.2, L + 0.2, 0x2a3346, 0, F + 2.82, 0, 0.08).box(1.9, 0.18, L + 0.1, 0x2a3346, 0, F + 2.98, 0, 0.08).box(2.3, 0.1, L, S0, 0, F + 3.06, 0, 0.05);
    for (let r = 0; r < 4; r++) for (const x of [-0.88, 0.88]) { const z = 2.6 - r * 1.75; S.box(0.92, 0.1, 0.52, 0xa9764a, x, F + 0.5, z, 0.03).box(0.92, 0.74, 0.08, 0xa9764a, x, F + 0.92, z - 0.32, 0.03, { rx: -0.1 }).box(0.84, 0.05, 0.46, [0x8a2430, 0x24584a, 0x8a2430][k], x, F + 0.56, z, 0.02).box(0.08, 0.46, 0.4, 0x4a3322, x * 1.36, F + 0.24, z, 0.02).box(0.08, 0.46, 0.4, 0x4a3322, x * 0.62, F + 0.24, z, 0.02); TRAIN.seats.push({ tag: 'train', by: null, car: 2 + k, lx: x, lz: z + 0.04, k: TRAIN.seats.length }); }
    for (const z of [-3.2, 3.2]) for (const x of [-0.76, 0.76]) wheel(S, x, z, 0.44); S.mesh(c.g); const l = new Sculpt(); [-3, 0, 3].forEach(z => l.ball(0.2, 0.1, 0.2, 0xffe6b0, 0, F + 2.6, z)); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) l.ball(0.05, 0.05, 0.05, [0xff5a4d, 0xffd35a, 0x58d67a, 0x5ab4ff][i % 4], s * 1.52, F + 2.5 - (i % 2) * 0.06, -L / 2 + 0.4 + i * 0.68); glow(c, l); c.halo = addHalo(c.g, 0, F + 1.7, 0, 4.4, warmGlow, 0.32); c.light = lightSpot(0, F + 2.4, 0, 0xffd9a0, 1.5, 9); c.light.car = 2 + k; clickable(c.g, { name: 'Toa ' + (k + 1), desc: 'Tám ghế gỗ bọc nhung, cửa sổ không kính nên gió biển lùa vô mát lạnh.', channels: ['Ga Tàu'] });
  }
  TRAIN.smoke = []; for (let i = 0; i < 14; i++) { const p = addHalo(scene, 0, -50, 0, 1, dotTex, 0); p.material.blending = THREE.NormalBlending; p.material.fog = true; p.userData.dyn = true; p.visible = false; TRAIN.smoke.push({ p, t: 9 }); }
}
const CARS = TRAIN.cars.slice();
// a point of a carriage in the village: lx, lz in its own axes
function carPoint(i, lx, lz) { const p = CARS[i].g.position, yaw = CARS[i].g.rotation.y, s = Math.sin(yaw), q = Math.cos(yaw); return { x: p.x + q * lx + s * lz, z: p.z - s * lx + q * lz, yaw }; }
// on the platform beside the door of a carriage at a stop
const doorAt = (stop, car) => { if (car > 4) return CARS[car].at(); const p = railAt(STOP_S[stop] - TRAIN.cars[car].off + 4.1), [x, z] = railSide(p, -2.45); return { x, z, yaw: p.yaw + Math.PI / 2 }; };
// everything one can sit in and be carried by: the engine, the tender, three carriages, then the ferry (5) and the big wheel (6 to 13): see 06f and 06h
function placeTrain() { for (const c of TRAIN.cars) { const h = c.len * 0.32, a = railAt(TRAIN.s - c.off + h), b = railAt(TRAIN.s - c.off - h); c.g.position.set((a.x + b.x) / 2, LINE.y, (a.z + b.z) / 2); c.g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); if (c.light) { c.light.x = c.g.position.x; c.light.z = c.g.position.z; } } }
const NOLOOP = DEBUG && new URLSearchParams(location.search).has('noloop'), softRnd = Math.random; // softRnd: looks only, the shared dice stay untouched
function updateTrain(dt) {
  const t = TRAIN, now = villageNow().getTime() / 1000; t.T += dt; if (!t.set || !NOLOOP && Math.abs(t.T - now) > 0.25) { if (!t.set || Math.abs(t.T - now) > 1.5) t.T = now; else t.T += (now - t.T) * Math.min(1, dt * 1.5); t.set = true; }
  const was = t.stop; Object.assign(t, trainPlan(t.T)); placeTrain(); updateLine(dt); updateFair(dt); t.near = Math.min(...t.cars.map(c => Math.hypot(c.g.position.x - camera.position.x, c.g.position.z - camera.position.z)));
  const loud = clamp(1 - t.near / 95, 0, 1); if (loud > 0 && soundReady()) { if (was >= 0 && t.stop < 0) whistle(loud); t.chuff = (t.chuff || 0) - dt * (0.6 + t.v * 0.42); if (t.v > 0.3 && t.chuff <= 0) { t.chuff = 1; puffSound(loud * 0.5); } }
  for (const w of t.wheels) w.rotation.x += t.v * dt / 0.72; const a = t.wheels[0].rotation.x; t.rods.forEach((r, i) => { const b = a + i * Math.PI / 2; r.position.y = 0.72 - Math.cos(b) * 0.36; r.position.z = 0.6 - Math.sin(b) * 0.36; });
  t.puffT -= dt * (0.35 + t.v * 0.12); if (t.puffT <= 0 && t.near < 190) { t.puffT = 0.24; const q = t.smoke.reduce((m, s) => s.t > m.t ? s : m), c = carPoint(0, 0, 3.9); q.t = 0; q.x = c.x; q.z = c.z; q.life = 2.6 + softRnd() * 0.9; q.dx = softRnd() - 0.5; }
  for (const s of t.smoke) { s.t += dt; const u = s.t / (s.life || 1); if (u >= 1) { s.p.visible = false; continue; } s.p.visible = true; s.p.position.set(s.x + s.dx * s.t + weather.wind * s.t * 0.5, LINE.y + 4 + s.t * 1.5, s.z + weather.wind * s.t * 0.2); const k = 0.9 + s.t * 1.5; s.p.scale.set(k, k, 1); s.p.material.opacity = 0.5 * (1 - u) * (1 - u); }
  t.lamp.material.opacity = 0.35 + 0.6 * mode.lamp; for (const c of t.cars) if (c.halo) c.halo.material.opacity = 0.32 * mode.lamp * clamp((Math.hypot(c.g.position.x - camera.position.x, c.g.position.z - camera.position.z) - 5) / 12, 0, 1); if (Math.hypot(camera.position.x, camera.position.z - 110) < 90) drawBoard();
}
const nextTrain = () => TRAIN.stop === 0 ? TRAIN.left : TRAIN.round - ((TRAIN.T % TRAIN.round) + TRAIN.round) % TRAIN.round; // seconds to the departure while it stands, to the arrival otherwise
function drawBoard() {
  const B = STATION.board, here = TRAIN.stop === 0, m = Math.ceil(nextTrain()), k = here + ':' + m; if (B.k === k) return; B.k = k; const g = B.c.getContext('2d'), txt = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'), font = n => `700 ${n}px "Be Vietnam Pro", system-ui, sans-serif`;
  g.fillStyle = '#0c1220'; g.fillRect(0, 0, 768, 192); g.fillStyle = '#ffb53c'; g.font = font(54); g.textBaseline = 'middle'; g.fillText('LÀNG ▸ GA BIỂN ▸ HẦM', 30, 56, 708); g.fillStyle = here ? '#7dff9a' : '#ffe2a0'; g.font = font(62); g.fillText(here ? 'Đang đón khách · chạy sau ' + txt : 'Tàu vào ga sau ' + txt, 30, 136, 708); B.t.needsUpdate = true;
}
function whistle(k) { const A = music.ctx, t = A.currentTime + 0.02; for (const [d, len] of [[0, 0.5], [0.72, 1.3]]) for (const f of [523, 622, 784]) { const o = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.94, t + d); o.frequency.linearRampToValueAtTime(f, t + d + 0.12); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.045 * k, t + d + 0.08); g.gain.setValueAtTime(0.045 * k, t + d + len - 0.15); g.gain.linearRampToValueAtTime(0, t + d + len); o.connect(g); g.connect(music.fx); o.start(t + d); o.stop(t + d + len + 0.05); } }
function puffSound(k) {
  const A = music.ctx, t = A.currentTime; if (!puffSound.b) { const n = puffSound.b = A.createBuffer(1, A.sampleRate * 0.16, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (softRnd() * 2 - 1) * Math.exp(-i / d.length * 4); }
  const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = puffSound.b; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.7; g.gain.value = 0.11 * k; s.connect(f); f.connect(g); g.connect(music.fx); s.start(t);
}
