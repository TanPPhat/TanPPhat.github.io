'use strict';
// =========================================================
// 6b. SHARED FURNITURE FOR THE NEW HOUSES
// =========================================================
const BEDS = [];
// A bed stands with its head against the back wall of a house; people sit on the foot end, then lie back
// A bed for one, or a double bed (two sleepers, each with half of the quilt). Returns one entry per sleeper
function buildBed(b, lx, lz, hex, tag, two = false, wood = 0x7a4a24) {
  const g = b.g, w = two ? 2.44 : 1.5; addBox(g, w, 0.4, 3.1, wood, lx, 0.38, lz, { tex: 'wood' }); addBox(g, w - 0.1, 0.24, 2.98, 0xf6f1e6, lx, 0.7, lz); addBox(g, w + 0.12, 1.25, 0.14, wood, lx, 0.8, lz - 1.6, { tex: 'wood' }); addBox(g, w + 0.12, 0.7, 0.12, wood, lx, 0.5, lz + 1.6, { tex: 'wood' }); b.solid(lx, lz, w + 0.12, 3.3, 'bed');
  const out = (two ? [-0.6, 0.6] : [0]).map(k => {
    const x = lx + k, hw = two ? 0.6 : 0.75; addBox(g, 1.0, 0.2, 0.62, 0xffffff, x, 0.9, lz - 1.12); const q = new THREE.Group(); q.userData.dyn = true; g.add(q); addBox(q, hw * 2, 0.16, 1.75, hex, x, 0.88, lz + 0.6); addBox(q, hw * 2 + (two ? 0 : 0.02), 0.17, 0.3, 0xf6ead0, x, 0.885, lz - 0.2); for (const s of two ? [Math.sign(k)] : [-1, 1]) addBox(q, 0.06, 0.5, 1.75, hex, x + s * (hw - 0.01), 0.62, lz + 0.6); addBox(q, hw * 2 - 0.02, 0.5, 0.05, hex, x, 0.62, lz + 1.44);
    const p = b.at(x, lz + 1.28), S = b.spotAt || [0, 2.22], s = b.at(x + S[0], lz + S[1]), o = b.spotAt ? b.at(x + S[0] * 4, lz + S[1]) : b.at(x, lz + 6), e = b.at(x, lz + 1.2), B = { x: p.x, z: p.z, ex: e.x, ez: e.z, y: 0.82, base: b.base + 0.17, yaw: Math.atan2(o.x - p.x, o.z - p.z), quilt: q, tag, by: null }; B.spot = spot('bed', s.x, s.z, o.x, o.z); BEDS.push(B); return B;
  }); return two ? out : out[0];
}
function buildArmchair(x, z, fx, fz, tag, hex = 0x8f3d34) {
  const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.rotation.y = Math.atan2(fx - x, fz - z); scene.add(g); addBox(g, 0.86, 0.36, 0.8, hex, 0, 0.34, 0.02); addBox(g, 0.72, 0.12, 0.66, shade(hex, 1.25), 0, 0.55, 0.05); addBox(g, 0.86, 1.05, 0.2, hex, 0, 0.86, -0.38, { rx: -0.1 }); [-0.46, 0.46].forEach(k => addBox(g, 0.18, 0.56, 0.84, hex, k, 0.5, 0.02)); [[-0.42, 0.34], [0.42, 0.34], [-0.42, -0.36], [0.42, -0.36]].forEach(([a, b]) => addBox(g, 0.1, 0.18, 0.1, 0x4a2f1b, a, 0.09, b));
  solidCircle(x, z, 0.5, 'armchair'); const s = addSeat(tag, x, z, fx, fz); clickable(g, { seats: [s] }); return s;
}
function buildSofa(x, z, fx, fz, tag, hex = 0x2f6b5c) {
  const g = new THREE.Group(), yaw = Math.atan2(fx - x, fz - z); g.position.set(x, groundY(x, z), z); g.rotation.y = yaw; scene.add(g); addBox(g, 2.6, 0.36, 0.86, hex, 0, 0.34, 0); addBox(g, 2.6, 0.8, 0.22, hex, 0, 0.8, -0.4, { rx: -0.1 }); [-1.3, 1.3].forEach(k => addBox(g, 0.22, 0.6, 0.9, hex, k, 0.5, 0)); [-0.6, 0.6].forEach(k => addBox(g, 1.12, 0.13, 0.7, shade(hex, 1.2), k, 0.56, 0.05)); addBox(g, 0.5, 0.42, 0.16, 0xffc94d, -0.95, 0.82, -0.2, { rx: -0.3 }); addBox(g, 0.5, 0.42, 0.16, 0xd92d2d, 0.95, 0.82, -0.2, { rx: -0.3 });
  const side = Math.abs(Math.sin(yaw)) > 0.7; solidBox(x, z, side ? 0.95 : 2.85, side ? 2.85 : 0.95, 'sofa'); const out = [-0.6, 0.6].map(k => { const px = x + Math.cos(yaw) * k, pz = z - Math.sin(yaw) * k; return addSeat(tag, px, pz, px + Math.sin(yaw) * 4, pz + Math.cos(yaw) * 4); }); clickable(g, { seats: out }); return out;
}
function buildRock(x, z, r, solid = true) {
  const y = terrainY(x, z), rr = fixedRandom(Math.abs(Math.round(x * 31 + z * 17)) + 3), a = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(0x7c89a1, { flat: true })), P = a.geometry.attributes.position, seen = {};
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); const m = seen[k] = seen[k] || 0.82 + rr() * 0.3; P.setXYZ(i, P.getX(i) * m, P.getY(i) * m * 0.86, P.getZ(i) * m); } a.geometry.computeVertexNormals(); a.position.set(x, y + r * 0.45, z); a.rotation.y = rr() * 6; a.castShadow = a.receiveShadow = true; scene.add(a);
  const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.82, 10, 5, 0, TAU, 0, 1.15), mat(0xf4f8fe, { flat: true })); c.position.set(x, y + r * 0.62, z); c.scale.y = 0.85; c.receiveShadow = true; scene.add(c); if (solid) solidCircle(x, z, r * 1.02, 'rock');
}

// =========================================================
// 6c. THE LOOKOUT MOUNTAIN
// =========================================================
{ // packed-snow and stone path draped over the slope
  const n = TRAIL.length, W = 5, p = [], uv = [], col = [], ix = []; let run = 0; const mid = lin(0xb4bfd1), rim = lin(0xe6edf7), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = TRAIL[Math.max(0, i - 1)], b = TRAIL[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l; if (i) run += dist2D(TRAIL[i], TRAIL[i - 1]);
    for (let k = 0; k < W; k++) { const u = k / (W - 1) * 2 - 1, x = TRAIL[i].x + nx * u * 1.5, z = TRAIL[i].z + nz * u * 1.5; p.push(x, terrainY(x, z) + (Math.abs(u) > 0.9 ? -0.02 : 0.06), z); uv.push((u + 1) * 0.5, run / 3); c.copy(mid).lerp(rim, Math.abs(u) > 0.9 ? 1 : Math.abs(u) * 0.35); col.push(c.r, c.g, c.b); if (i && k) { const q = i * W + k; ix.push(q - W - 1, q - W, q - 1, q - W, q, q - 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(W * 4) < 0) { for (let i = 0; i < ix.length; i += 3) { const s = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = s; } g.setIndex(ix); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 0.92 })); m.receiveShadow = true; m.userData.noBake = true; m.raycast = NO_HIT; scene.add(m);
}
function ropeFence(pts, tag) { // posts with a sagging rope; the wall for feet is a thin line between them
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]; if (!p) continue; const y = terrainY(p.x, p.z); addCyl(scene, 0.07, 0.09, 1.25, 7, 0x6e4526, p.x, y + 0.5, p.z); addCyl(scene, 0.1, 0.09, 0.09, 7, 0xf3f7fd, p.x, y + 1.15, p.z);
    const q = pts[i + 1]; if (!q) continue; const y2 = terrainY(q.x, q.z), L = dist2D(p, q); solidLine(p.x, p.z, q.x, q.z, 0.09, tag);
    [0.95, 0.5].forEach(h => { const g = new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(L, y2 - y), 5), r = new THREE.Mesh(g, mat(0xc9a56a)); r.position.set((p.x + q.x) / 2, (y + y2) / 2 + h - 0.03, (p.z + q.z) / 2); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(q.x - p.x, y2 - y, q.z - p.z).normalize()); scene.add(r); });
  }
}
{
  const n = TRAIL.length, sides = { 1: [], [-1]: [] }, rr = fixedRandom(5);
  for (let i = 0; i < n; i += 4) {
    if (TRAIL[i].y < 0.5 || TRAIL[i].y > PEAK.h - 0.6) { sides[1].push(null); sides[-1].push(null); continue; }
    const a = TRAIL[i - 1], b = TRAIL[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l, half = 1.7 + TRAIL[i].turn * 1.2;
    for (const s of [1, -1]) { const x = TRAIL[i].x + nx * s * (half + 0.12), z = TRAIL[i].z + nz * s * (half + 0.12), near = trailAt(x, z); sides[s].push(near.d > near.half - 0.02 ? { x, z, down: terrainY(TRAIL[i].x + nx * s * 5, TRAIL[i].z + nz * s * 5) < TRAIL[i].y, i } : null); }
  }
  for (const s of [1, -1]) {
    ropeFence(sides[s].map(p => p && p.down ? p : null), 'trail-fence'); let k = 0;
    sides[s].forEach((p, j) => { if (!p) return; const q = sides[s][j + 1];
      if (!p.down) { const r = rr() < 0.4 ? 0.25 + rr() * 0.2 : 0.4 + rr() * 0.55, ox = (p.x - TRAIL[p.i].x), oz = (p.z - TRAIL[p.i].z), l = Math.hypot(ox, oz); buildRock(p.x + ox / l * (r * 0.9), p.z + oz / l * (r * 0.9), r, false); if (q) solidLine(p.x, p.z, q.x, q.z, 0.09, 'trail-bank'); }
      if (p.down && k++ % 5 === 2) { const ox = p.x - TRAIL[p.i].x, oz = p.z - TRAIL[p.i].z, l = Math.hypot(ox, oz), x = p.x + ox / l * 0.35, z = p.z + oz / l * 0.35, y = terrainY(x, z); addCyl(scene, 0.06, 0.09, 2.3, 8, 0x27324a, x, y + 1.05, z); addCyl(scene, 0.17, 0.12, 0.42, 6, 0xffe9b8, x, y + 2.4, z, { emissive: 0xffc765, emissiveIntensity: 1.9, cast: false }); addCyl(scene, 0.04, 0.27, 0.2, 6, 0xf3f7fd, x, y + 2.71, z); addHalo(scene, x, y + 2.4, z, 2.3, warmGlow, 0.55); lightSpot(x, y + 2.6, z, 0xffbd6b, 1.2, 12); }
    });
  }
}
const pk = (dx, dz) => ({ x: PEAK.x + dx, z: PEAK.z + dz }), VILLAGE = { x: 0, z: 4 };
const TURN_REST = [], LOOKOUT = [], PEAK_SEATS = [], CAMP = { ...pk(3.4, 2.6), y: PEAK.h }, CAMP_SEATS = [];
let TELESCOPE, TIN_BED;
{ // railing around the summit, open only where the trail arrives
  let run = []; for (let i = 0; i <= 45; i++) { const [x, z] = polar(13.7, i * 8), t = trailAt(x, z); run.push(t && t.d < t.half + 0.35 ? null : { x, z }); } ropeFence(run, 'summit-rail');
  const [ax, az] = polar(12.9, 34); addSign(scene, ['ĐỈNH NGẮM CẢNH', '▲ 31 m'], 2.3, 0.72, ax + 1.6, PEAK.h + 1.9, az + 0.3, { bg: '#3a2412', fg: '#ffe6b0', ry: 0.6 }); addCyl(scene, 0.08, 0.1, 2.4, 8, 0x6e4526, ax + 1.55, PEAK.h + 1.1, az + 0.2);
  for (const a of [-52, -37, -22, -7, 7]) { const [x, z] = polar(12.75, a); LOOKOUT.push(spot('lookout', x, z, VILLAGE.x + a * 0.6, VILLAGE.z)); }
  { const p = pk(-1.6, 9.2); PEAK_SEATS.push(...buildBench(p.x, p.z, p.x, p.z + 10, 'peak')); }
  { const [x, z] = polar(12.5, -68), g = new THREE.Group(); g.position.set(x, PEAK.h, z); g.rotation.y = Math.atan2(VILLAGE.x - x, VILLAGE.z - z); scene.add(g); addCyl(g, 0.09, 0.2, 2.0, 10, 0x39486c, 0, 1.0, 0); addCyl(g, 0.15, 0.19, 0.95, 14, 0x3f7f96, 0, 2.2, 0.05, { rx: Math.PI / 2 + 0.14, metalness: 0.5, roughness: 0.35 }); addCyl(g, 0.2, 0.2, 0.1, 14, 0xe8c25a, 0, 2.13, 0.52, { rx: Math.PI / 2 + 0.14, metalness: 0.7, roughness: 0.3 }); addCyl(g, 0.07, 0.07, 0.14, 12, 0x1b2438, 0, 2.27, -0.46, { rx: Math.PI / 2 + 0.14 }); solidCircle(x, z, 0.26, 'telescope'); const a = Math.atan2(x - VILLAGE.x, z - VILLAGE.z); TELESCOPE = spot('telescope', x + Math.sin(a) * 0.86, z + Math.cos(a) * 0.86, x, z); clickable(g, { name: 'Ống nhòm đỉnh núi', desc: 'Nhìn thẳng xuống quảng trường, tháp đồng hồ và hồ băng.', channels: ['Đài Ngắm Cảnh'], view: true }); }
  { // camp fire with log stools
    const g = new THREE.Group(); g.position.set(CAMP.x, PEAK.h, CAMP.z); scene.add(g); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; addBox(g, 0.44, 0.32, 0.34, i % 2 ? 0x77839a : 0x67738a, Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95, { ry: -a + Math.PI / 2 }); } addCyl(g, 0.78, 0.8, 0.06, 16, 0x2a2320, 0, 0.03, 0); addCyl(g, 0.5, 0.6, 0.08, 14, 0xff6a1f, 0, 0.09, 0, { emissive: 0xff3a08, emissiveIntensity: 1.1, cast: false }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, l = addCyl(g, 0.07, 0.09, 1.0, 8, i % 2 ? 0x4a2a12 : 0x5b3417, Math.cos(a) * 0.27, 0.38, Math.sin(a) * 0.27); l.rotation.set(-Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7); }
    addFlame(g, 0, 0.12, 0, 1.15, 1.75); animated.push({ type: 'hearth', halo: addHalo(g, 0, 0.9, 0, 3.2, fireGlow, 0.5) }); solidCircle(CAMP.x, CAMP.z, 1.15, 'camp'); lightSpot(CAMP.x, PEAK.h + 1.6, CAMP.z, 0xff8a3c, 2.4, 16, 1);
    [[2.1, 0.3], [-1.9, 1.0], [0.3, 2.15], [0.9, -2.0]].forEach(([dx, dz]) => CAMP_SEATS.push(buildStool(CAMP.x + dx, CAMP.z + dz, CAMP.x, CAMP.z, 'camp')));
  }
}
const HUT = pk(-4.9, -5.0), SEEK_BASE = spot('seek-base', ...Object.values(pk(1.2, -1.5)), ...Object.values(pk(1.2, -3))), HIDES = [];
{ // Tín's hut
  const b = HOUSES.tin = buildHouse({ cx: HUT.x, cz: HUT.z, w: 8.6, sign: 3.4, h: 3.9, d: 6.4, wall: 0xb0743c, floor: 0xc08a54, skin: 'plank', trim: 0x5a3117, doorW: 1.9, doorH: 3.05, roof: 0x5a2f2a, roofs: 'front', rise: 2.1, eave: 1.15, rake: 1.2, f: 'S', winK: 'lattice', winW: 1.3, shutter: 0xc0392b, box: 0x5a3117, balcony: 7.4, eye: 0, barge: 0x5a3117, bulbs: 0, lamp: 0xff9f5a, lamps: [[-1.6, 0.6]], shadeHex: 0x5a3f7a }), g = b.g; buildChimney(b, 2.9, -1.2, 4.7, 1.9); addSign(b.roof, '⛺ CHÒI TÍN · THIẾT KẾ', 2.7, 0.4, 0, 4.62, 3.28, { bg: '#5a1a2e', fg: '#ffe0b0' });
  TIN_BED = buildBed(b, 3.0, -1.2, 0xc22f55, 'tin'); clickable(g, { name: 'Chòi của Tín', desc: 'Phòng ngủ một bên, góc máy tính một bên. Tín ngồi đây làm thiết kế và trông nhà trọ từ xa.', channels: ['Góc Trốn Tìm Của Tín'] });
  const p = pk(1.2, -3.1), s = new THREE.Group(); s.position.set(p.x, PEAK.h, p.z); scene.add(s); addBox(s, 0.2, 1.9, 0.2, 0x7a4a24, 0, 0.95, 0, { tex: 'wood' }); addBox(s, 2.4, 0.74, 0.1, 0x8a5426, 0, 2.2, 0); [1, -1].forEach(k => addSign(s, ['GÓC TRỐN TÌM', 'CỦA TÍN'], 2.3, 0.64, 0, 2.2, k * 0.065, { bg: '#5a1a2e', fg: '#ffe0b0', ry: k > 0 ? 0 : Math.PI })); addBox(s, 2.5, 0.1, 0.2, 0xf3f7fd, 0, 2.62, 0); solidCircle(p.x, p.z, 0.3, 'seek-sign'); clickable(s, ZONES.peak);
  const rock = (dx, dz, r) => { const q = pk(dx, dz); buildRock(q.x, q.z, r); return [q.x, q.z, r]; }, pine = (dx, dz, k) => { const q = pk(dx, dz); buildPine(q.x, q.z, k); return [q.x, q.z, 1.7 * k]; };
  // a low snow fort
  const fort = pk(9.6, -0.6); for (let i = -2; i <= 2; i++) for (let r = 0; r < 3 - (i % 2 ? 1 : 0); r++) addBox(scene, 0.62, 0.42, 0.66, r % 2 ? 0xf6f9ff : 0xe6eefa, fort.x + Math.abs(i) * 0.12, PEAK.h + 0.2 + r * 0.42, fort.z + i * 0.68); solidBox(fort.x + 0.1, fort.z, 0.8, 3.5, 'snow-fort');
  const cover = [[HUT.x, HUT.z, 3.4], rock(6.9, -6.4, 1.25), pine(1.6, -8.6, 0.78), pine(-11.6, 2.4, 0.72), [fort.x, fort.z, 0.75], rock(9.4, 5.2, 1.1)];
  const free = (x, z, a, d0) => { for (let i = 0; i < 25; i++) { const b = a + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.16; for (let d = d0; d < d0 + 2.4; d += 0.15) { const u = x + Math.sin(b) * d, w = z + Math.cos(b) * d; if (Math.hypot(u - PEAK.x, w - PEAK.z) < 12.7 && clearance(u, w) >= 0.6) return [u, w]; } } return [x + Math.sin(a) * d0, z + Math.cos(a) * d0]; }; // first open ground in that direction, or close to it, and never beyond the railing
  const peek = (hx, hz, x, z) => { const a = Math.atan2(hx - x, hz - z) + 1.4; for (let i = 0; i < 30; i++) { const b = a + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.2; for (const d of [2, 2.3, 1.7]) { const u = hx + Math.sin(b) * d, w = hz + Math.cos(b) * d; if (Math.hypot(u - PEAK.x, w - PEAK.z) < 12.7 && clearance(u, w) >= 0.6 && [0.3, 0.55, 0.8].every(k => clearance(lerp(hx, u, k), lerp(hz, w, k)) > 0.3)) return [u, w]; } } return [hx, hz]; }; // where a seeker comes round the corner and sees him
  for (const [x, z, R] of cover) { const a = Math.atan2(x - SEEK_BASE.x, z - SEEK_BASE.z), [hx, hz] = free(x, z, a, R + 0.62), h = spot('hide', hx, hz, hx - Math.sin(a + 0.5) * 6, hz - Math.cos(a + 0.5) * 6); h.look = spot('hide-look', ...peek(hx, hz, x, z), hx, hz); HIDES.push(h); }
}
