'use strict';

// =========================================================
// 6. THE TEN DISTRICTS
// =========================================================

// --- 1. PLAZA: tree, bonfire, stage ---
const TREE = { x: -10.5, z: -1.5 }, FIRE = { x: 3.5, z: 5.5 };
const treeGifts = [];
{
  const g = new THREE.Group(); g.position.set(TREE.x, 0.07, TREE.z); scene.add(g);
  addCyl(g, 0.6, 0.85, 1.6, 12, 0x5b3b25, 0, 0.8, 0); const cols = [0xe5383b, 0xffc94d, 0x3fa9f5, 0xf472b6];
  for (let i = 0; i < 6; i++) {
    const r = 4.2 - i * 0.6, y = 2.3 + i * 1.45, c = new THREE.Mesh(new THREE.ConeGeometry(r, 2.25, 18), mat(i % 2 ? 0x1f6b3f : 0x267a49, { flat: true })); c.position.y = y; c.rotation.y = i * 0.3; c.castShadow = true; g.add(c);
    const s = new THREE.Mesh(new THREE.ConeGeometry(r * 0.52, 1.05, 18), mat(0xf2f7fd, { flat: true })); s.position.y = y + 0.61; s.rotation.y = i * 0.3; g.add(s);
    const n = 13 - i * 2; for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.4, hex = cols[(i + k) % 4]; addBall(g, 0.17, hex, Math.cos(a) * r * 0.93, y - 0.95, Math.sin(a) * r * 0.93, { emissive: hex, emissiveIntensity: 0.55, roughness: 0.3 }); }
    const m = 26 - i * 4; for (let k = 0; k < m; k++) { const u = k / m, a = u * TAU + i, rr = r * (0.42 + 0.42 * u); addBall(g, 0.06, 0xfff0c0, Math.cos(a) * rr, y + 1.12 - 2.25 * (rr / r), Math.sin(a) * rr, { emissive: 0xffd98a, emissiveIntensity: 2.4, seg: 6, cast: false }); }
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), mat(0xffe9a8, { emissive: 0xffbe3d, emissiveIntensity: 1.6 })); star.userData.dyn = true; star.position.y = 11.1; g.add(star); animated.push({ type: 'spin', o: star, speed: 1.2 }); addHalo(g, 0, 11.1, 0, 4.2, warmGlow, 0.7);
  clickable(g, ZONES.plaza); solidCircle(TREE.x, TREE.z, 4.5, 'bigtree'); lightSpot(TREE.x + 4, 3.4, TREE.z + 3, 0xffc98a, 1.2, 16);
  const giftCols = [[0xd92d2d, 0xffe08a], [0x2f6fde, 0xffffff], [0x1f8a4c, 0xffd1d1], [0xe39a1c, 0x7a1f1f]];
  for (let i = 0; i < 9; i++) { // three from the start, the rest arrive as the postman delivers them
    const a = 0.5 + (i % 5 - 2) * 0.27, r = i < 5 ? 4.0 : 3.3, s = 0.62 + (i % 3) * 0.12, b = new THREE.Group(); b.userData.dyn = true; b.position.set(TREE.x + Math.cos(a) * r, 0.07 + s / 2, TREE.z + Math.sin(a) * r); b.rotation.y = i;
    const [c1, c2] = giftCols[i % 4]; addBox(b, s, s, s, c1, 0, 0, 0); addBox(b, s + 0.02, s + 0.02, 0.13, c2, 0, 0, 0); addBox(b, 0.13, s + 0.02, s + 0.02, c2, 0, 0, 0); b.visible = i < 3; scene.add(b); treeGifts.push(b);
  }
}
const TREE_DROP = spot('tree-gift', TREE.x + 5.1, TREE.z + 3.1, TREE.x + 3.5, TREE.z + 2);
const PHOTO_SPOTS = [[-0.4, 9.6], [4.4, 7.4], [-3, 8.6]].map(([x, z]) => spot('photo', TREE.x + x, TREE.z + z, TREE.x, TREE.z));

const FIRE_SEATS = [];
{
  const g = new THREE.Group(); g.position.set(FIRE.x, 0.07, FIRE.z); scene.add(g);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; addBox(g, 0.62, 0.42, 0.46, i % 2 ? 0x77839a : 0x67738a, Math.cos(a) * 1.45, 0.2, Math.sin(a) * 1.45, { ry: -a + Math.PI / 2 }); }
  addCyl(g, 1.25, 1.25, 0.1, 20, 0x2a2320, 0, 0.05, 0); addCyl(g, 0.8, 0.95, 0.1, 16, 0xff6a1f, 0, 0.12, 0, { emissive: 0xff3a08, emissiveIntensity: 1.1, cast: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; const l = addCyl(g, 0.1, 0.14, 1.5, 9, i % 2 ? 0x4a2a12 : 0x5b3417, Math.cos(a) * 0.42, 0.55, Math.sin(a) * 0.42); l.rotation.set(-Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72); } // logs leaning together over the embers
  const fl = new THREE.Group(); fl.userData.dyn = fl.userData.loose = true; g.add(fl);
  addFlame(g, 0, 0.2, 0, 1.75, 2.7);
  const halo = addHalo(g, 0, 1.3, 0, 5, fireGlow, 0.7), embers = [];
  for (let i = 0; i < 12; i++) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), mat(0xffe9a8, { emissive: 0xff8a2a, emissiveIntensity: 2.4 })); fl.add(e); embers.push({ e, ph: i * 0.37, rx: (Math.random() - 0.5) * 1.1, rz: (Math.random() - 0.5) * 1.1 }); }
  animated.push({ type: 'fire', halo, embers }); solidCircle(FIRE.x, FIRE.z, 1.75, 'fire'); lightSpot(FIRE.x, 2.2, FIRE.z, 0xff8a3c, 3.4, 24, 1);
  [[4.3, 0], [0, 4.3], [-4.3, 0], [0, -4.3]].forEach(([dx, dz]) => FIRE_SEATS.push(...buildBench(FIRE.x + dx, FIRE.z + dz, FIRE.x, FIRE.z, 'fire')));
}
const FIRE_STAND = [[-2.9, 2.9], [2.9, 2.9], [-2.9, -2.9], [2.9, -2.9]].map(([x, z]) => spot('fire-stand', FIRE.x + x, FIRE.z + z, FIRE.x, FIRE.z));

const STAGE = { x: 22.5, z: 3, y: 1.2 }, stageAt = (lx, lz) => toWorld(STAGE.x, STAGE.z, lx, lz, 'W');
const DJ_SPOT = { ...stageAt(1.7, -0.75), yaw: -Math.PI / 2 }, LOFI_SEAT = { ...stageAt(-1.9, -0.55), yaw: -Math.PI / 2 };
{
  const g = new THREE.Group(); g.position.set(STAGE.x, 0, STAGE.z); g.rotation.y = -Math.PI / 2; scene.add(g);
  addBox(g, 9.4, 1.1, 6, 0x4a5876, 0, 0.55, 0, { tex: 'stone', uv: 3 }); addBox(g, 9.6, 0.14, 6.2, 0xb02a30, 0, 1.13, 0, { tex: 'wood' });
  addBox(g, 8.8, 4.7, 0.4, 0x141c33, 0, 3.5, -2.6); addSign(g, 'SÂN KHẤU GIÁNG SINH', 6.4, 0.8, 0, 5.2, -2.38, { fg: '#ffe2a0', glow: '#ff9d2e' });
  const bars = []; for (let i = 0; i < 13; i++) { const hex = i % 2 ? 0x9f6bff : 0x37b6ff, b = addBox(g, 0.42, 2, 0.14, hex, -3.6 + i * 0.6, 3.2, -2.32, { emissive: hex, emissiveIntensity: 0.8 }); b.userData.dyn = true; bars.push(b); } animated.push({ type: 'eq', bars });
  addBox(g, 2.7, 1.0, 0.95, 0x232e4a, 1.7, 1.7, 0.35); addBox(g, 2.8, 0.08, 1.05, 0x39486c, 1.7, 2.22, 0.35);
  [0.95, 2.45].forEach(px => { const d = addCyl(g, 0.38, 0.38, 0.06, 24, 0x0c0f18, px, 2.29, 0.35, { roughness: 0.3 }); d.userData.dyn = true; addBox(d, 0.5, 0.02, 0.04, 0xd8dfec, 0, 0.04, 0); animated.push({ type: 'spin', o: d, speed: 2.4 }); });
  addBox(g, 0.5, 0.06, 0.7, 0x0f1526, 1.7, 2.29, 0.35); for (let i = 0; i < 4; i++) addBox(g, 0.06, 0.05, 0.1, [0xff5a4f, 0xffc94d, 0x4fc3ff, 0x6fe08a][i], 1.55 + i * 0.1, 2.34, 0.3, { emissive: 0x888888, emissiveIntensity: 0.6 });
  addBox(g, 2.1, 0.1, 0.95, 0xa4672f, -1.9, 2.12, 0.35, { tex: 'wood' }); [-0.95, 0.95].forEach(k => addBox(g, 0.1, 0.9, 0.8, 0x6b3f1c, -1.9 + k, 1.66, 0.35)); // Lofi Girl's study desk
  addBox(g, 0.7, 0.05, 0.45, 0xfaf3e2, -1.9, 2.2, 0.3); addCyl(g, 0.05, 0.05, 0.5, 8, 0x333f5c, -2.7, 2.42, 0.3); addCyl(g, 0.1, 0.22, 0.24, 12, 0xffd98a, -2.7, 2.72, 0.3, { emissive: 0xffb84a, emissiveIntensity: 1.6 });
  addBox(g, 0.7, 0.1, 0.68, 0xb77a3c, -1.9, 1.74, -0.55); addBox(g, 0.6, 0.5, 0.5, 0x6b3f1c, -1.9, 1.45, -0.55);
  [-3.95, 3.95].forEach(px => { addBox(g, 1.2, 2.6, 1.1, 0x10182c, px, 2.5, 0.9); [1.9, 3.0].forEach(py => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 22), mat(0x3a4663)); c.rotation.x = Math.PI / 2; c.position.set(px, py, 1.47); g.add(c); }); });
  [-1, 1].forEach(s => addCyl(g, 0.09, 0.09, 5.6, 8, 0x39486c, s * 4.6, 3.4, -2.2)); clickable(g, ZONES.plaza); solidBox(STAGE.x, STAGE.z, 6.3, 9.7, 'stage'); lightSpot(STAGE.x - 3.5, 5, 3, 0x9a8bff, 1.5, 16);
}
const DANCE_SPOTS = [[7.7, -0.6], [7.9, 1.7], [7.7, 4.2], [6, 0.5], [6.1, 2.9], [6, 5.2], [4.3, 1.6], [4.3, 3.9]].map(([x, z]) => spot('dance', x + STAGE.x - 13, z, STAGE.x, STAGE.z));

// --- 2. GATE: arch, reception, AutoMod post, rules board, fence ---
let barrier; const BARRIER_Z = 78.85;
const RECEPTION_POS = { x: -6.8, z: 77.85, yaw: 0 };
const RECEPTION_LINE = [spot('reception', -6.8, 80.45, -6.8, 78), spot('reception', -6.8, 82, -6.8, 78), spot('reception', -6.8, 83.5, -6.8, 78)];
const RULES = { x: -12.6, z: 80.4 }, RULE_SPOTS = [-1.4, 0, 1.4].map(k => spot('rules', RULES.x + k, RULES.z + 1.75, RULES.x + k * 0.4, RULES.z)); // the board stands where newcomers queue, facing them
const GUARD_DESK = spot('guard-desk', 6.8, 81.5, 6.8, 80.2), GUARD_GATE = spot('guard-gate', 4.1, 80.4, -0.5, 81.2);
{
  const g = new THREE.Group(); g.position.set(0, 0, 78); scene.add(g);
  [-3.1, 3.1].forEach(x => { addBox(g, 1.1, 1.5, 1.1, 0x8794ab, x, 0.75, 0, { tex: 'stone', uv: 3 }); addBox(g, 0.7, 4.2, 0.7, 0x8a5426, x, 3.5, 0, { tex: 'wood' }); addBox(g, 1.24, 0.14, 1.24, 0xf3f7fd, x, 1.56, 0); solidBox(x, 78, 1.15, 1.15, 'gate'); });
  addBox(g, 7.8, 0.6, 1, 0x8a5426, 0, 5.6, 0, { tex: 'wood' }); addBox(g, 8.4, 0.3, 1.5, 0xf3f7fd, 0, 6.05, 0);
  addSign(g, 'LÀNG GIÁNG SINH · TANPPHAT', 5.2, 0.62, 0, 5.6, 0.52, { glow: '#ff9d2e' }); addSign(g, 'TẠM BIỆT, HẸN GẶP LẠI', 5.2, 0.62, 0, 5.6, -0.52, { ry: Math.PI });
  for (let i = -5; i <= 5; i++) { const hex = [0xff5a4f, 0xffc94d, 0x4fc3ff, 0x6fe08a][(i + 8) % 4]; addBall(g, 0.11, hex, i * 0.52, 5.12 - Math.cos(i * 0.62) * 0.09, 0.45, { emissive: hex, emissiveIntensity: 1.6, seg: 8, cast: false }); }
  const pv = new THREE.Group(); pv.userData.dyn = true; pv.position.set(2.5, 1.2, 0.85); for (let i = 0; i < 6; i++) addBox(pv, 0.82, 0.13, 0.1, i % 2 ? 0xf3f7fd : 0xd92d2d, -0.4 - i * 0.82, 0, 0); g.add(pv); barrier = { o: pv, k: 0 };
  addBox(g, 0.4, 1.3, 0.4, 0xe2a52b, 2.5, 0.65, 0.85); solidBox(2.55, 78.85, 0.5, 0.5, 'barrier-post'); clickable(g, ZONES.checkin); lightSpot(0, 4.6, 79.5, 0xffc98a, 1.6, 18);
  [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) addCyl(scene, 0.09, 0.09, 0.42, 10, i % 2 ? 0xf3f7fd : 0xd92d2d, s * 2.2, 0.3 + i * 0.42, 84.6); const t = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 8, 14, Math.PI), mat(0xd92d2d)); t.position.set(s * 2.2 - s * 0.26, 1.74, 84.6); scene.add(t); solidCircle(s * 2.2, 84.6, 0.22, 'candycane'); });

  // Reception kiosk: the clerk stands inside, guests queue on the entrance side
  const c = new THREE.Group(); c.position.set(-6.8, 0, 78); scene.add(c);
  addBox(c, 4.8, 0.14, 3.6, 0x9aa7bc, 0, 0.07, 0, { cast: false }); addPlatform(-6.8, 78, 4.8, 3.6, 0.14);
  addBox(c, 4.4, 1.1, 0.7, 0x27509b, 0, 0.62, 1.2, { tex: 'wood' }); addBox(c, 4.7, 0.1, 0.95, 0xe9dcc4, 0, 1.2, 1.2);
  [-1, 1].forEach(s => { addBox(c, 0.16, 1.15, 2.9, 0x27509b, s * 2.2, 0.6, -0.1, { tex: 'wood' }); [-1.55, 1.55].forEach(z => addBox(c, 0.16, 3.3, 0.16, 0xe9dcc4, s * 2.2, 1.65, z)); });
  addBox(c, 4.4, 2.2, 0.45, 0x35466b, 0, 1.2, -1.45); for (let i = 0; i < 12; i++) addBox(c, 0.6, 0.5, 0.04, i % 5 === 2 ? 0xffd98a : 0x506796, -1.65 + (i % 6) * 0.66, 0.9 + Math.floor(i / 6) * 0.75, -1.2);
  addBox(c, 0.8, 0.52, 0.06, 0x18223c, -1.05, 1.62, 1.1); addBox(c, 0.7, 0.42, 0.02, 0x7fd0ff, -1.05, 1.62, 1.06, { emissive: 0x3fa9f5, emissiveIntensity: 1 }); addBox(c, 0.42, 0.08, 0.3, 0xfaf3e2, 0.9, 1.3, 1.25);
  addCyl(c, 0.1, 0.14, 0.12, 12, 0xe8c25a, 1.6, 1.31, 1.3, { metalness: 0.8, roughness: 0.3 });
  addSign(c, 'QUẦY NHẬN PHÒNG', 3.6, 0.5, 0, 3.05, 1.68, { bg: '#1d3f80', fg: '#ffffff', border: '#9cc7ff' });
  const cr = new THREE.Group(); cr.userData.dyn = true; c.add(cr); addBox(cr, 5.2, 0.22, 4, 0x2f6fb8, 0, 3.42, 0); addBox(cr, 5, 0.22, 3.8, 0xf3f7fd, 0, 3.62, 0); ROOFS.push({ g: cr, x0: -9.2, x1: -4.4, z0: 76.2, z1: 79.8, k: 1 });
  clickable(c, ZONES.checkin); solidBox(-6.8, 79.2, 4.7, 0.95, 'reception'); solidBox(-9, 77.95, 0.3, 3.3, 'reception'); solidBox(-4.6, 77.95, 0.3, 3.3, 'reception'); solidBox(-6.8, 76.5, 4.7, 0.6, 'reception');
  lightSpot(-6.8, 2.8, 78.6, 0xffe0b0, 1.4, 10);

  // AutoMod post + night log desk
  const a = new THREE.Group(); a.position.set(6.8, 0, 78); scene.add(a);
  addBox(a, 3.8, 3, 3.2, 0x2a3654, 0, 1.5, 0, { tex: 'wood' }); addBox(a, 2.7, 1.2, 0.06, 0x9fd8ff, 0, 1.95, 1.6, { emissive: 0x2f7fb8, emissiveIntensity: 0.5, roughness: 0.2 }); addBox(a, 0.08, 1.2, 0.1, 0xe9dcc4, 0, 1.95, 1.62);
  addBox(a, 4.2, 0.24, 3.6, 0x3d4d72, 0, 3.12, 0); addBox(a, 4, 0.22, 3.4, 0xf3f7fd, 0, 3.34, 0); addSign(a, 'AUTOMOD', 2, 0.4, 0, 2.82, 1.63, { bg: '#10203c', fg: '#8fd6ff' });
  const bc = addCyl(a, 0.2, 0.24, 0.36, 14, 0x3fa9f5, 0, 3.62, 0, { emissive: 0x3fa9f5, emissiveIntensity: 2 }); bc.material = bc.material.clone(); bc.userData.dyn = true; animated.push({ type: 'beacon', o: bc }); addHalo(a, 0, 3.64, 0, 2.2, blueGlow, 0.6);
  addBox(a, 1.7, 0.09, 0.85, 0xa4672f, 0, 0.98, 2.2, { tex: 'wood' }); [-0.75, 0.75].forEach(k => addBox(a, 0.1, 0.94, 0.7, 0x6b3f1c, k, 0.47, 2.2)); addBox(a, 0.62, 0.06, 0.44, 0xfaf3e2, 0, 1.06, 2.25); addBox(a, 0.03, 0.07, 0.44, 0x7a1f1f, 0, 1.07, 2.25);
  clickable(a, ZONES.checkin); solidBox(6.8, 78, 4, 3.4, 'automod'); solidBox(6.8, 80.2, 1.75, 0.9, 'log-desk');

  const b = new THREE.Group(); b.position.set(RULES.x, 0, RULES.z); scene.add(b);
  [-1.75, 1.75].forEach(x => addBox(b, 0.18, 3, 0.18, 0x8a5426, x, 1.5, 0, { tex: 'wood' })); addBox(b, 3.7, 1.9, 0.14, 0x8a5426, 0, 2.05, 0, { tex: 'wood' }); addBox(b, 4.2, 0.2, 0.8, 0x6b3f1c, 0, 3.12, 0); addBox(b, 4, 0.14, 0.7, 0xf3f7fd, 0, 3.28, 0);
  addSign(b, ['NỘI QUY MÙA ĐÔNG', '', ''], 3.3, 1.55, 0, 2.05, 0.085, { bg: '#f6ead0', fg: '#7a1f1f', border: '#b98b4e', scale: 0.56, scribble: 5 }); clickable(b, ZONES.checkin); solidBox(RULES.x, RULES.z, 3.9, 0.6, 'rules-board'); lightSpot(RULES.x, 3, RULES.z + 1.6, 0xffd9a0, 1.1, 8);

  [[-9.6, -21.4], [9.1, 21.4]].forEach(([x0, x1]) => { // fence, so the gate is the way in
    const n = Math.round(Math.abs(x1 - x0) / 1.7), st = (x1 - x0) / n; for (let i = 0; i <= n; i++) { addBox(scene, 0.18, 1.2, 0.18, 0x7a4a24, x0 + st * i, 0.6, 78); addBox(scene, 0.26, 0.09, 0.26, 0xf3f7fd, x0 + st * i, 1.24, 78); }
    [0.45, 0.92].forEach(y => addBox(scene, Math.abs(x1 - x0), 0.12, 0.09, 0x8f5a2e, (x0 + x1) / 2, y, 78)); solidBox((x0 + x1) / 2, 78, Math.abs(x1 - x0) + 0.2, 0.3, 'fence');
  });
}
const GUEST_EXIT = spot('village-entrance', 0, 92, 0, 104);

// --- 3. CAFÉ ---
const CAFE = { x: -38.5, z: 9 }, TABLES = [], CAFE_SEATS = [], CAFE_PLAN = { d: 13.4, back: 3, grow: { x: [[-3.3, 1.5], [3.3, 1.5]], z: [[2.25, 2], [-7.4, 1.2]] } }, CM = shifted([-37.5, 9, 'E'], CAFE, CAFE_PLAN);
const CAFE_LINE = [0, 1.5, 3, 4.5].map(k => { const [x, z] = CM(-39.35, 9.4); return spot('cafe-line', x + k, z, x - 1.65, z); });
const PICKUPS = [spotIn(CM, 'cafe-pickup', -39.35, 7.35, -41, 7.35), spotIn(CM, 'cafe-pickup', -39.35, 6.0, -41, 6.0)];
const BARISTA = { till: spotIn(CM, 'barista', -42.4, 9.4, -39, 9.4), brew: [spotIn(CM, 'barista', -42.4, 11.4, -44, 11.4), spotIn(CM, 'barista', -42.4, 6.4, -44, 6.4)], wipe: spotIn(CM, 'barista', -42.4, 8.2, -40, 8.2) };
const BIN = spotIn(CM, 'bin', -26.8, 15.35, -26.8, 16.7), BINS = [BIN], MAILBOX = spotIn(CM, 'mailbox', -26.8, 2.55, -26.8, 1.2);
const GLASS_SPOTS = [spotIn(CM, 'glass', -29.9, 11.3, -31, 11.3), spotIn(CM, 'glass', -29.9, 6.7, -31, 6.7)];
const SWEEP_CAFE = [[-29.2, 9, -27, 9], [-26.6, 9, -26.6, 7], [-26.6, 7.4, -28, 7], [-26.6, 10.8, -28, 11], [-35.2, 7.6, -36, 7], [-33, 11, -34, 11]].map(q => spotIn(CM, 'sweep', ...q));
{
  const b = HOUSES.cafe = buildHouse({ cx: CAFE.x, cz: CAFE.z, ...CAFE_PLAN, w: 12.6, sign: 5.4, h: 5, wall: 0xa8482f, floor: 0xd2a873, skin: 'brick', quoin: 0xf0dfc0, inside: 0xf3e0be, trim: 0xf6ead0, doorW: 3, doorH: 3.15, roof: 0x5a2a20, roofs: 'parapet', cap: 0xf0dfc0, f: 'E', door: 0x2f6b50, winK: 'shop', winW: 3.4, winH: 2.1, sill: 0.8, awning: 0xc62f2f, bulbs: 'line', lamps: [[-4.15, 0.3, 'pend'], [4.15, 0.3, 'pend'], [-4.15, 4.2, 'pend'], [4.15, 4.2, 'pend'], [-2, -3.4, 'pend'], [2, -3.4, 'pend'], [0, 2]], shadeHex: 0xc62f2f }), g = b.g;
  addBox(g, 8.4, 1.1, 1.2, 0x6e3d1b, 0, 0.72, -3.4, { tex: 'wood' }); addBox(g, 8.7, 0.1, 1.4, 0xe0b071, 0, 1.3, -3.4, { tex: 'wood' }); b.solid(0, -3.4, 8.6, 1.4, 'counter');
  addBox(g, 9.0, 1.0, 0.55, 0x5a3117, -0.95, 0.67, -6.1, { tex: 'wood' }); addBox(g, 9.0, 0.08, 0.6, 0xe0b071, -0.95, 1.2, -6.1); b.solid(-0.95, -6.1, 9.2, 0.6, 'back-bar');
  [-2.4, 2.6].forEach(x => { addBox(g, 1.15, 0.8, 0.5, 0xc3ccd9, x, 1.65, -6.1, { metalness: 0.7, roughness: 0.3 }); addBox(g, 0.9, 0.12, 0.2, 0x39404e, x, 1.45, -5.8); addBall(g, 0.05, 0xff5a4f, x + 0.4, 1.9, -5.84, { emissive: 0xff3a2f, emissiveIntensity: 2, seg: 8 }); });
  [2.5, 3.1].forEach(y => { addBox(g, 6.6, 0.07, 0.34, 0xe0b071, 0, y, -6.3); for (let i = 0; i < 13; i++) addCyl(g, 0.12, 0.1, 0.22, 12, [0xd92d2d, 0xf6ead0, 0x2f8a56][i % 3], -3 + i * 0.5, y + 0.15, -6.3); });
  addSign(g, ['MENU', 'Cacao nóng · Marshmallow', 'Espresso · Bánh gừng'], 3.6, 1.1, 0, 4.15, -6.35, { bg: '#22302a', fg: '#f7efe0', border: '#a4672f', scale: 0.66 });
  addGlass(g, 1.9, 0.6, 0.8, 0.9, 1.65, -3.4); addBox(g, 1.7, 0.05, 0.6, 0xf6ead0, 0.9, 1.42, -3.4); for (let i = 0; i < 8; i++) addCyl(g, 0.1, 0.12, 0.14, 10, [0xd99a4a, 0x7a4320, 0xf0c9d2][i % 3], 0.3 + (i % 4) * 0.4, 1.52, -3.55 + Math.floor(i / 4) * 0.3);
  addBox(g, 0.55, 0.36, 0.4, 0x2a3654, -0.4, 1.53, -3.5); addBox(g, 0.4, 0.26, 0.03, 0x7fd0ff, -0.4, 1.58, -3.72, { emissive: 0x3fa9f5, emissiveIntensity: 0.9 });
  addSign(g, '☕ SẢNH CACAO ẤM', 5.4, 0.8, 0, 4.35, 6.76, { bg: '#3a1a0e', fg: '#ffe0a3', glow: '#ff9d2e' });
  const m = new THREE.Group(); m.position.set(0, 5.6, 0); b.roof.add(m); // rooftop mug
  addCyl(m, 1.75, 1.5, 2.6, 28, 0xc62f2f, 0, 1.3, 0); addCyl(m, 1.82, 1.82, 0.2, 28, 0xf6ead0, 0, 2.62, 0); addCyl(m, 1.6, 1.6, 0.1, 28, 0x4a2412, 0, 2.7, 0, { roughness: 0.3 });
  [[-0.5, 0.3], [0.5, -0.2], [0.05, 0.7]].forEach(([x, z], i) => addCyl(m, 0.3, 0.3, 0.3, 12, 0xffffff, x, 2.82, z, { rx: 0.2 * i })); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.2, 12, 24, Math.PI), mat(0xf6ead0)); hd.position.set(1.7, 1.35, 0); hd.rotation.z = -Math.PI / 2; m.add(hd);
  const puffs = []; for (let i = 0; i < 5; i++) { const p = addHalo(m, 0, 3, 0, 1.6, dotTex, 0.2); p.material.blending = THREE.NormalBlending; puffs.push({ p, ph: i * 0.66 }); } animated.push({ type: 'steam', puffs, y: 3.1 });
  clickable(g, ZONES.cocoa);

  addBox(scene, 5.1, 0.1, 18, 0xa5b1c5, -29.05, 0.05, 9, { tex: 'stone', uv: 3, cast: false }); addPlatform(-29.05, 9, 5.1, 18, 0.1); // patio
  const table = (x, z, indoor) => {
    const t = new THREE.Group(); t.position.set(x, groundY(x, z), z); scene.add(t); addBox(t, 1.35, 0.09, 1.35, 0xb77a3c, 0, 0.98, 0, { tex: 'wood' }); addCyl(t, 0.09, 0.09, 0.92, 10, 0x3a4663, 0, 0.5, 0); addCyl(t, 0.42, 0.46, 0.07, 16, 0x3a4663, 0, 0.05, 0);
    addCyl(t, 0.07, 0.08, 0.12, 10, 0xf6ead0, 0, 1.08, 0); addBall(t, 0.05, 0xffd98a, 0, 1.18, 0, { emissive: 0xffb84a, emissiveIntensity: 2, seg: 8, cast: false });
    solidBox(x, z, 1.4, 1.4, 'table'); const T = { x, z, indoor, seats: [], clean: spot('table-side', x, z + (indoor ? (z < 9 ? 1.4 : -1.4) : (z < 9 ? 1.5 : -1.5)), x, z) };
    T.seats = [buildChair(x - 1.22, z, x, z, 'cafe', T), buildChair(x + 1.22, z, x, z, 'cafe', T)]; TABLES.push(T); CAFE_SEATS.push(...T.seats);
  };
  for (const [x, z, i] of [[-37.2, 4.85, 1], [-33.3, 4.85, 1], [-37.2, 13.15, 1], [-33.3, 13.15, 1], [-28.1, 4.9, 0], [-28.1, 13.1, 0]]) table(...CM(x, z), !!i);

  const mb = new THREE.Group(); mb.position.set(MAILBOX.fx, 0, MAILBOX.fz); scene.add(mb); addCyl(mb, 0.13, 0.17, 1.2, 10, 0x5b3417, 0, 0.6, 0); addBox(mb, 0.85, 0.7, 0.7, 0xc62f2f, 0, 1.5, 0); addCyl(mb, 0.35, 0.35, 0.85, 20, 0xc62f2f, 0, 1.85, 0, { rz: Math.PI / 2 }); addBox(mb, 0.9, 0.08, 0.72, 0xf3f7fd, 0, 2.2, 0); addBox(mb, 0.46, 0.07, 0.03, 0x2a1210, 0, 1.75, 0.36);
  addSign(mb, 'HÒM THƯ NOEL', 0.78, 0.2, 0, 1.45, 0.355, { bg: '#7a1616', fg: '#ffe6b0' }); solidCircle(MAILBOX.fx, MAILBOX.fz, 0.55, 'mailbox'); clickable(mb, { name: 'Hòm Thư Noel', desc: 'Cư dân bỏ thiệp vào đây. Người Gửi Thư gom rồi mang đi phát khắp làng.', channels: ['#hòm-thư-noel'], count: 'mail' });
  const tb = new THREE.Group(); tb.position.set(BIN.fx, 0.1, BIN.fz); scene.add(tb); addCyl(tb, 0.42, 0.36, 1, 16, 0x2f8a56, 0, 0.5, 0); addCyl(tb, 0.46, 0.46, 0.12, 16, 0x24683f, 0, 1.05, 0); addCyl(tb, 0.2, 0.2, 0.02, 14, 0x10201a, 0, 1.12, 0); solidCircle(BIN.fx, BIN.fz, 0.48, 'bin');
  clickable(tb, { name: 'Thùng rác Sảnh Cacao', desc: 'Khách uống xong bỏ ly vào đây. Ly để quên trên bàn thì Nhân Viên Dọn sẽ gom.', channels: ['#sảnh-cacao-ấm'] });
}

// --- 4. VINYL LOFT + ARCADE ---
const VINYL = { x: -26, z: -19.5 }, VINYL_PLAN = { d: 7, back: 3.2, grow: { x: [[-2.55, 1.5], [2.35, 1.5]], z: [[2.7, 1.3], [-4.3, 1.3]] } }, VM = shifted([-24, -18.4, 'S'], VINYL, VINYL_PLAN);
const CRATE_SPOTS = [spotIn(VM, 'crates', -26.9, -16.8, -28.2, -16.8), spotIn(VM, 'crates', -26.9, -18.5, -28.2, -18.5)], DECKS = [spotIn(VM, 'deck', -25.1, -18.95, -25.1, -20.4), spotIn(VM, 'deck', -22.9, -18.95, -22.9, -20.4)];
const ARCADE_SPOTS = [-16.1, -14.5, -12.9].map(x => spot('arcade', x, -17.1, x, -19));
{
  const b = HOUSES.vinyl = buildHouse({ cx: VINYL.x, cz: VINYL.z, ...VINYL_PLAN, w: 10, sign: 4.4, h: 4.3, wall: 0x4b4592, floor: 0x5c4a7c, skin: 'board', trim: 0xd8c8ff, inside: 0x5a529e, doorW: 2.6, doorH: 3.1, roof: 0x3a3478, roofs: 'gambrel', f: 'S', winK: 'round', sill: 1.15, winH: 1.5, barge: 0xd8c8ff, eave: 0.16, lamp: 0xc9a6ff, lamps: [[-1.1, -1.9, 'pend'], [1.1, -1.9, 'pend'], [0, 1.2], [3.4, 1.2], [-3.2, 1.2]], shadeHex: 0x1c1440, bulbHex: [0xff5ad0, 0x5ab4ff, 0xb46bff], wreath: 0x4a2a8a }), g = b.g;
  addSign(g, '💿 GÁC ĐĨA THAN', 4.4, 0.72, 0, 3.72, 3.56, { bg: '#1c1440', fg: '#e6d4ff', glow: '#a855f7' });
  addBox(g, 5, 1.0, 1, 0x3a2a63, 0, 0.67, -1.9, { tex: 'wood' }); addBox(g, 5.2, 0.1, 1.15, 0xd8b98a, 0, 1.2, -1.9, { tex: 'wood' }); b.solid(0, -1.9, 5.2, 1.15, 'deck-bar');
  [-1.1, 1.1].forEach(x => { addBox(g, 1.05, 0.1, 0.85, 0x22283a, x, 1.3, -1.9); const d = addCyl(g, 0.36, 0.36, 0.05, 28, 0x0a0c12, x, 1.38, -1.9, { roughness: 0.25 }); d.userData.dyn = true; addCyl(d, 0.12, 0.12, 0.02, 16, x < 0 ? 0xd92d2d : 0xe2a52b, 0, 0.035, 0); addBox(d, 0.04, 0.012, 0.3, 0x4a5168, 0.2, 0.03, 0); animated.push({ type: 'spin', o: d, speed: 2.4 }); addBox(g, 0.05, 0.05, 0.6, 0xc3ccd9, x + 0.46, 1.4, -1.9, { ry: 0.35 }); });
  addBox(g, 0.95, 0.75, 3.6, 0x8a5426, -4.18, 0.55, 0.7, { tex: 'wood' }); for (let i = 0; i < 22; i++) addBox(g, 0.68, 0.5, 0.05, [0xd92d2d, 0x2f6fde, 0xe2a52b, 0x2f8a56, 0xc05bd0, 0xf6ead0][i % 6], -4.18, 1.08, -0.95 + i * 0.156, { rx: -0.12 }); b.solid(-4.18, 0.7, 1, 3.7, 'crates');
  for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 26), mat(0x10131c, { roughness: 0.3 })); d.rotation.x = Math.PI / 2; d.position.set(-3.2 + i * 1.2, 2.75, -3.14); g.add(d); addCyl(g, 0.14, 0.14, 0.05, 16, [0xd92d2d, 0xe2a52b, 0x3fa9f5, 0x2f8a56, 0xc05bd0][i], -3.2 + i * 1.2, 2.75, -3.12, { rx: Math.PI / 2 }); }
  clickable(g, ZONES.vinyl);

  const a = new THREE.Group(); a.position.set(-14.5, 0, -18.2); scene.add(a);
  addBox(a, 6.2, 0.12, 4.6, 0x8794ab, 0, 0.06, 0, { tex: 'stone', uv: 3, cast: false }); addPlatform(-14.5, -18.2, 6.2, 4.6, 0.12); addBox(a, 6, 3.2, 0.2, 0x2c2750, 0, 1.6, -1.9, { tex: 'wood' }); solidBox(-14.5, -20.1, 6.1, 0.4, 'arcade-wall');
  [-2.9, 2.9].forEach(x => { addBox(a, 0.18, 3.3, 0.18, 0xe9dcc4, x, 1.65, 2); solidBox(-14.5 + x, -16.2, 0.24, 0.24, 'arcade-post'); });
  const r = new THREE.Group(); r.userData.dyn = true; a.add(r); addBox(r, 6.7, 0.2, 5, 0x3a3478, 0, 3.4, 0); addBox(r, 6.5, 0.2, 4.8, 0xf3f7fd, 0, 3.58, 0); ROOFS.push({ g: r, x0: -17.6, x1: -11.4, z0: -20.5, z1: -15.9, k: 1 });
  addSign(a, '🎮 KỆ LINK TRÒ CHƠI', 4.6, 0.6, 0, 3.05, 2.12, { bg: '#1c1440', fg: '#9fe6ff', glow: '#38bdf8' });
  [[-1.6, 0xd92d2d, '#ff7a6e', 'ĐUA XE'], [0, 0x2f6fde, '#8fd0ff', 'BẮN GÀ'], [1.6, 0x2f8a56, '#9cf0b4', 'XẾP HÌNH']].forEach(([x, hex, fg, nm]) => {
    addBox(a, 1, 1.0, 0.95, hex, x, 0.62, -1.1); addBox(a, 1, 1.2, 0.6, hex, x, 1.7, -1.28); addBox(a, 1.04, 0.3, 0.8, 0x14192a, x, 2.4, -1.18); addSign(a, nm, 0.92, 0.24, x, 2.4, -0.77, { fg, glow: fg });
    const s = addSign(a, ['▲ ▲', '● ─ ●'], 0.76, 0.66, x, 1.72, -0.965, { bg: '#0a1322', fg, glow: fg }); animated.push({ type: 'screen', o: s, ph: x }); addBox(a, 0.94, 0.08, 0.42, 0x20273c, x, 1.16, -0.68, { rx: 0.22 }); addCyl(a, 0.025, 0.025, 0.2, 8, 0xd8dfec, x - 0.2, 1.28, -0.66); addBall(a, 0.06, 0xffc94d, x - 0.2, 1.4, -0.66, { seg: 10 });
  });
  solidBox(-14.5, -19.25, 4.4, 1.25, 'arcade'); clickable(a, { name: 'Kệ Link Trò Chơi', desc: 'Ba máy arcade dưới mái che, mỗi máy một người chơi.', channels: ['#kệ-link-trò-chơi'] }); lightSpot(-14.5, 2.9, -16.8, 0x8fc8ff, 1.4, 10);
}

// --- 5. LIBRARY ---
const LIB = { x: -54, z: -12 }, STUDY_SEATS = [], SHELF_SPOTS = [];
{
  const b = HOUSES.library = buildHouse({ cx: LIB.x, cz: LIB.z, w: 10.6, sign: 4.6, h: 4.9, d: 9.6, back: 3.4, grow: { x: [[-4.2, 0.5], [0, 2.2], [4.2, 0.5]], z: [[3, 1.2], [-1.6, 0.8], [-5.6, 1.2]] }, wall: 0xe6dcc4, floor: 0x8a5a38, skin: 'stone', trim: 0xfaf4e4, quoin: 0xd2c4a2, inside: 0xdfe6d6, doorW: 2.8, doorH: 3.15, roof: 0x2b7a72, roofs: 'hip', cupola: true, eave: 0.5, f: 'E', door: 0x1c4f4a, winK: 'arch', winW: 1.35, winH: 2.6, sill: 0.95, bulbs: 0, lamps: [[-2.6, 0.5, 'pend'], [2.6, 0.5, 'pend'], [0, 3], [0, -2.4]], shadeHex: 0x2f9a5c }), g = b.g, L = b.at;
  [-2.1, 2.1].forEach(x => { addCyl(g, 0.22, 0.25, 4.3, 16, 0xf1e6cf, x, 2.2, 5.35); addBox(g, 0.62, 0.18, 0.62, 0xf1e6cf, x, 0.1, 5.35); addBox(g, 0.6, 0.18, 0.6, 0xf1e6cf, x, 4.35, 5.35); const p = L(x, 5.35); solidCircle(p.x, p.z, 0.32, 'column'); });
  addBox(g, 7.6, 0.4, 1.4, 0x1c4f4a, 0, 4.62, 5.3); addBox(g, 7.4, 0.14, 1.2, 0xf3f7fd, 0, 4.88, 5.3); addSign(g, '📚 THƯ VIỆN · LIBRARY', 4.6, 0.42, 0, 4.62, 6.02, { bg: '#123d39', fg: '#ffe6b0' });
  addCyl(g, 0.05, 0.07, 6.2, 8, 0xc3ccd9, -4.7, 3.1, 6.3); addBall(g, 0.09, 0xe8c25a, -4.7, 6.24, 6.3, { seg: 8 }); addCyl(g, 0.24, 0.3, 0.3, 10, 0x9aa7bc, -4.7, 0.15, 6.3); [0x15171c, 0xc92a2a, 0xf2c230].forEach((c, i) => addBox(g, 1.3, 0.27, 0.04, c, -4.0, 6.0 - i * 0.27, 6.3)); { const p = L(-4.7, 6.3); solidCircle(p.x, p.z, 0.3, 'flagpole'); }
  const rB = fixedRandom(61); for (const x of [-3.45, -1.15, 0, 1.15]) { const s = new THREE.Group(); s.position.set(x, 0, -4.05); g.add(s); b.solid(x, -4.05, 2.24, 0.75, 'shelf'); addBox(s, 2.2, 3.5, 0.12, 0x5a3117, 0, 1.9, -0.25); [-1.08, 1.08].forEach(k => addBox(s, 0.08, 3.5, 0.6, 0x6e3d1b, k, 1.9, 0)); for (let r = 0; r < 5; r++) { addBox(s, 2.2, 0.07, 0.6, 0x8a5426, 0, 0.3 + r * 0.8, 0); if (r < 4) { let u = -0.98; while (u < 0.9) { const w = 0.07 + rB() * 0.09, h = 0.42 + rB() * 0.2; addBox(s, w, h, 0.36, [0xb33a3a, 0x2f5fa8, 0xd29a2e, 0x2f7a4c, 0x6b4a8f, 0xe8dcc0][Math.floor(rB() * 6)], u + w / 2, 0.34 + r * 0.8 + h / 2, 0.03, { cast: false }); u += w + 0.012 + (rB() < 0.08 ? 0.2 : 0); } } } }
  [-3.4, -1.1, 0, 1.2].forEach(x => { const p = L(x, -2.95), q = L(x, -4.4); SHELF_SPOTS.push(spot('shelf', p.x, p.z, q.x, q.z)); });
  [-2.6, 2.6].forEach(x => { // two reading tables, chairs face each other, clear aisle down the middle
    addBox(g, 1.3, 0.1, 3.2, 0x9a5f2b, x, 1.12, 0.5, { tex: 'wood' }); [-1.4, 1.4].forEach(z => addBox(g, 1.1, 0.9, 0.12, 0x6e3d1b, x, 0.64, 0.5 + z)); b.solid(x, 0.5, 1.35, 3.25, 'desk');
    [-0.7, 0.9].forEach(z => { addCyl(g, 0.03, 0.09, 0.34, 10, 0xe8c25a, x, 1.34, 0.5 + z); addBox(g, 0.4, 0.13, 0.2, 0x2f9a5c, x, 1.55, 0.5 + z, { emissive: 0x1f8a4c, emissiveIntensity: 0.9 }); }); addBox(g, 0.34, 0.04, 0.26, 0xfaf3e2, x + 0.3, 1.2, 0.55);
    [-1.24, 1.24].forEach(s => { const p = L(x + s, 0.5), q = L(x, 0.5); STUDY_SEATS.push(buildChair(p.x, p.z, q.x, q.z, 'study', { id: x })); });
  });
  addBox(g, 2.4, 0.03, 4.4, 0x9c3340, 0, 0.19, 1.6, { cast: false }); clickable(g, ZONES.library);
}

// --- 6. WORKSHOP ---
const WORKSHOP = { x: -3, z: -44 }, WORK_PLAN = { d: 8.2, back: 3.6, grow: { x: [[-3.2, 1.5], [3.1, 1.5]], z: [[3.2, 1.4], [-4.55, 1.2]] } }, WM = shifted([-3, -42, 'S'], WORKSHOP, WORK_PLAN);
const LOGS = spot('logs', -12.4, -42, -14.4, -42), SAW = spotIn(WM, 'saw', -4.3, -42.4, -4.3, -44), PACK = spotIn(WM, 'pack', -1.7, -42.4, -1.7, -44);
const SLED = { spot: spot('sled', -0.35, -36.8, 1.2, -36.8), pick: spot('sled', -0.35, -35.4, 1.2, -35.8), boxes: [], count: 0 };
const BOARD_SPOTS = [spot('board', 3.9, -34.9, 4.2, -36.4), spot('board', 5.5, -34.9, 5.2, -36.4)];
let sawBlade, sawPlank;
{
  const b = HOUSES.workshop = buildHouse({ cx: WORKSHOP.x, cz: WORKSHOP.z, ...WORK_PLAN, w: 10.6, sign: 4.8, h: 5, wall: 0x9a6236, floor: 0xc9a06a, skin: 'log', trim: 0xf0dfc0, gableHex: 0xc08a4e, gableSkin: 'board', doorW: 2.8, doorH: 3.15, roof: 0x23614a, roofs: 'front', f: 'S', door: 0x2f6b50, plankDoor: true, winK: 'grid', winW: 1.9, winH: 1.7, box: 0x2f6b50, barge: 0xc62f2f, lamps: [[-1.3, -1.9, 'pend'], [1.4, -1.9, 'pend'], [0, 1.6], [3.4, 1.2]], shadeHex: 0x3a4663 }), g = b.g;
  addSign(g, '🐢 XƯỞNG RÙA NOEL', 4.8, 0.7, 0, 4.25, 4.42, { bg: '#12382a', fg: '#d6ffe4', glow: '#22c55e' }); addBox(b.roof, 1.1, 2.2, 1.1, 0xa65a45, 3.6, 6.1, -2.2, { tex: 'stone' }); addBox(b.roof, 1.3, 0.2, 1.3, 0xf3f7fd, 3.6, 7.25, -2.2);
  const puffs = []; for (let i = 0; i < 5; i++) { const p = addHalo(b.roof, 3.6, 7.5, -2.2, 1.6, dotTex, 0.2); p.material.blending = THREE.NormalBlending; puffs.push({ p, ph: i * 0.66, x: 3.6, z: -2.2 }); } animated.push({ type: 'steam', puffs, y: 7.4 });
  addBox(g, 5, 0.95, 1.2, 0x5b677f, 0, 0.62, -1.9, { tex: 'wood' }); addBox(g, 5.2, 0.12, 1.35, 0xc08a4e, 0, 1.16, -1.9, { tex: 'wood' }); b.solid(0, -1.9, 5.2, 1.35, 'bench');
  sawBlade = new THREE.Group(); sawBlade.userData.dyn = true; sawBlade.position.set(-1.3, 1.24, -2.1); addCyl(sawBlade, 0.42, 0.42, 0.04, 24, 0xc3ccd9, 0, 0, 0, { rz: Math.PI / 2, metalness: 0.8, roughness: 0.25 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; addBox(sawBlade, 0.04, 0.09, 0.09, 0xaab4c4, 0, Math.sin(a) * 0.43, Math.cos(a) * 0.43, { rx: a }); } g.add(sawBlade); sawPlank = new THREE.Group(); sawPlank.userData.dyn = true; sawPlank.visible = false; sawPlank.position.set(-1.3, 1.31, -2.1); g.add(sawPlank); addBox(sawPlank, 0.36, 0.07, 1.25, 0xe0b071, -0.22, 0, 0, { tex: 'wood' }); addBox(sawPlank, 0.3, 0.07, 1.25, 0xe0b071, 0.19, 0, 0, { tex: 'wood' });
  addBox(g, 0.5, 0.35, 0.4, 0xd99a4a, 1.0, 1.4, -2.2); addBox(g, 0.42, 0.42, 0.42, 0xd92d2d, 2.0, 1.43, -2); addBox(g, 0.44, 0.44, 0.08, 0xffe08a, 2.0, 1.43, -2);
  addBox(g, 1.1, 0.7, 4.6, 0x4b566d, 4.3, 0.52, 0.6); addBox(g, 0.9, 0.06, 4.4, 0x1a2032, 4.3, 0.9, 0.6); b.solid(4.3, 0.6, 1.15, 4.7, 'conveyor'); [0, 1, 2].forEach(i => { const p = new THREE.Group(); p.userData.dyn = true; addBox(p, 0.5, 0.5, 0.5, [0xd92d2d, 0x2f6fde, 0x2f8a56][i], 0, 0.25, 0); addBox(p, 0.52, 0.52, 0.1, 0xffe08a, 0, 0.25, 0); g.add(p); animated.push({ type: 'belt', o: p, x: 4.3, y: 0.93, z0: 2.5, z1: -1.3, ph: i / 3 }); });
  addBox(g, 0.16, 1.7, 3.4, 0x6e3d1b, -4.9, 1.9, 0.4); for (let i = 0; i < 6; i++) addBox(g, 0.08, 0.7, 0.12, i % 2 ? 0xc3ccd9 : 0xd99a4a, -4.78, 1.9 + (i % 2) * 0.35, -0.9 + i * 0.5); clickable(g, ZONES.factory);
  const lg = new THREE.Group(); lg.position.set(-14.6, 0, -42); scene.add(lg); for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) { const x = -0.87 + c * 0.58 + r * 0.29, y = 0.29 + r * 0.5; addCyl(lg, 0.28, 0.28, 2.8, 12, 0x7a4a24, x, y, 0, { rx: Math.PI / 2 }); addCyl(lg, 0.22, 0.22, 2.84, 12, 0xe0b071, x, y, 0, { rx: Math.PI / 2 }); } solidBox(-14.6, -42, 2.5, 2.95, 'logs');
  const sl = new THREE.Group(); sl.position.set(1.2, 0, -36.2); scene.add(sl); addBox(sl, 1.3, 0.12, 2.6, 0xb02a30, 0, 0.55, 0, { tex: 'wood' }); [-0.6, 0.6].forEach(x => { addBox(sl, 0.09, 0.4, 2.6, 0xb02a30, x, 0.75, 0); addBox(sl, 0.08, 0.08, 3.1, 0xe8c25a, x * 0.85, 0.12, 0, { metalness: 0.7, roughness: 0.35 }); [-0.9, 0.9].forEach(z => addBox(sl, 0.07, 0.4, 0.07, 0xe8c25a, x * 0.85, 0.32, z)); }); addBox(sl, 1.3, 0.7, 0.1, 0xb02a30, 0, 0.9, -1.3);
  for (let i = 0; i < 6; i++) { const p = new THREE.Group(); p.userData.dyn = true; p.visible = false; p.position.set(i % 2 ? 0.3 : -0.3, 0.61, -0.8 + Math.floor(i / 2) * 0.75); const [c1, c2] = [[0xd92d2d, 0xffe08a], [0x2f6fde, 0xffffff], [0x2f8a56, 0xffd1d1]][i % 3]; addBox(p, 0.5, 0.5, 0.5, c1, 0, 0.25, 0); addBox(p, 0.52, 0.52, 0.1, c2, 0, 0.25, 0); addBox(p, 0.1, 0.52, 0.52, c2, 0, 0.25, 0); sl.add(p); SLED.boxes.push(p); }
  solidBox(1.2, -36.2, 1.4, 3, 'sled'); clickable(sl, { name: 'Xe trượt chở quà', desc: 'Rùa-Bot đóng xong hộp nào thì chất lên đây. Người Gửi Thư chở ra cây thông lớn.', channels: ['#xưởng-rùa-noel'], count: 'gifts' });
  const bd = new THREE.Group(); bd.position.set(4.7, 0, -36.4); scene.add(bd); [-1.25, 1.25].forEach(x => addBox(bd, 0.15, 2.7, 0.15, 0x8a5426, x, 1.35, 0)); addBox(bd, 2.7, 1.5, 0.12, 0xa4672f, 0, 1.85, 0, { tex: 'wood' }); addBox(bd, 3, 0.16, 0.6, 0xf3f7fd, 0, 2.75, 0); addSign(bd, 'BẢN TIN QUẢN GIA', 2.3, 0.34, 0, 2.38, 0.075, { bg: '#4a2412', fg: '#ffe6b0' });
  [[-0.8, 0xfaf3e2, 0.05], [0, 0xd3ebff, -0.04], [0.8, 0xffe3e3, 0.03]].forEach(([x, c, rz]) => { addBox(bd, 0.6, 0.78, 0.02, c, x, 1.72, 0.08, { rz, cast: false }); for (let i = 0; i < 4; i++) addBox(bd, 0.42 - (i % 2) * 0.1, 0.03, 0.01, 0x6b7280, x, 1.92 - i * 0.13, 0.095, { rz, cast: false }); }); solidBox(4.7, -36.4, 2.8, 0.5, 'board'); clickable(bd, { name: 'Bảng Bản Tin Quản Gia', desc: 'Quản Gia dán thông báo mới của làng ở đây.', channels: ['#bản-tin-quản-gia'] });
}

// --- 7. SHRINE ---
const SHRINE = { x: -54, z: -48, y: 0.35 }, lanterns = [];
const CANDLE_SPOTS = [spot('candles', -49.7, -44.55, -49.9, -46), spot('candles', -51.1, -44.55, -50.7, -46)], PRAY_SPOTS = [-55.6, -54, -52.4].map(x => spot('pray', x, -46.5, -54 + (x + 54) * 0.4, -49.5));
const SHRINE_SWEEP = [spot('shrine-sweep', -57.6, -46.2, -57, -47.5), spot('shrine-sweep', -57.9, -50.2, -57, -51), spot('shrine-sweep', -50.1, -50.4, -51, -51), spot('shrine-sweep', -54, -44.4, -54, -46)];
{
  const g = new THREE.Group(); g.position.set(SHRINE.x, 0, SHRINE.z); scene.add(g);
  addBox(g, 11.6, 0.35, 10.6, 0x8f9bb0, 0, 0.17, 0, { tex: 'stone', uv: 3, cast: false }).raycast = NO_HIT; addPlatform(SHRINE.x, SHRINE.z, 11.6, 10.6, 0.35);
  const w = (sx, sz, x, z) => { addBox(g, sx, 1.0, sz, 0x76839b, x, 0.8, z, { tex: 'stone', uv: 3 }); addBox(g, sx + 0.12, 0.12, sz + 0.12, 0xf3f7fd, x, 1.36, z); solidBox(SHRINE.x + x, SHRINE.z + z, sx + 0.1, sz + 0.1, 'shrine-wall'); };
  w(11.6, 0.5, 0, -5.05); w(0.5, 9.6, -5.55, 0); w(0.5, 9.6, 5.55, 0); w(3.4, 0.5, -4.1, 5.05); w(3.4, 0.5, 4.1, 5.05);
  [-2.2, 2.2].forEach(x => { addCyl(g, 0.24, 0.3, 5, 14, 0xb3282d, x, 2.75, 5.05); addCyl(g, 0.36, 0.4, 0.4, 14, 0x2a2f3d, x, 0.5, 5.05); solidCircle(SHRINE.x + x, SHRINE.z + 5.05, 0.4, 'torii'); });
  addBox(g, 6.6, 0.34, 0.5, 0xb3282d, 0, 5.35, 5.05); addBox(g, 7, 0.18, 0.62, 0x2a2f3d, 0, 5.6, 5.05); addBox(g, 6.8, 0.12, 0.56, 0xf3f7fd, 0, 5.74, 5.05); addBox(g, 5.2, 0.24, 0.32, 0xb3282d, 0, 4.5, 5.05); addSign(g, 'ĐỀN NẾN CỔ', 1.7, 0.5, 0, 4.92, 5.24, { bg: '#2a1210', fg: '#ffdf9a' });
  addBox(g, 4.8, 0.5, 3.4, 0x9aa7bc, 0, 0.6, -2, { tex: 'stone', uv: 3 }); addBox(g, 3.7, 2.4, 2.4, 0x8a4f28, 0, 2.05, -2.3, { tex: 'wood' }); addBox(g, 1.5, 1.7, 0.08, 0x2a1210, 0, 1.75, -1.08); addBall(g, 0.34, 0xffe2a0, 0, 1.75, -1.0, { emissive: 0xffb84a, emissiveIntensity: 1.6 });
  [[3.5, 1.7, 4.1], [2.4, 1.1, 5.0]].forEach(([r, h, y], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), mat(i ? 0xf3f7fd : 0x37415a, { flat: true })); c.position.set(0, y, -2.3); c.rotation.y = Math.PI / 4; c.castShadow = true; g.add(c); }); solidBox(SHRINE.x, SHRINE.z - 2, 5, 3.6, 'altar');
  const fl = []; for (let i = -3; i <= 3; i++) { addCyl(g, 0.09, 0.1, 0.36 + (i % 2 ? 0.12 : 0), 10, 0xf6ead0, i * 0.62, 1.04, -0.55); const f = addBall(g, 0.08, 0xffe2a0, i * 0.62, 1.34 + (i % 2 ? 0.06 : 0), -0.55, { emissive: 0xffa93d, emissiveIntensity: 2.4, seg: 8, cast: false }); f.userData.dyn = true; fl.push(f); } animated.push({ type: 'candles', fl }); addHalo(g, 0, 1.6, -0.3, 3.6, warmGlow, 0.5); lightSpot(SHRINE.x, 2.4, SHRINE.z + 1.2, 0xffb055, 2.4, 17, 0.4);
  addBox(g, 2.2, 0.09, 0.75, 0xa4672f, 3.6, 1.2, 2.2, { tex: 'wood' }); [-0.95, 0.95].forEach(k => addBox(g, 0.1, 0.84, 0.6, 0x6e3d1b, 3.6 + k, 0.77, 2.2)); for (let i = 0; i < 7; i++) addCyl(g, 0.06, 0.07, 0.3, 8, 0xf6ead0, 2.85 + i * 0.25, 1.39, 2.2 + (i % 2) * 0.16 - 0.08); solidBox(SHRINE.x + 3.6, SHRINE.z + 2.2, 2.3, 0.85, 'candle-table');
  [-3.6].forEach(x => { addBox(g, 0.6, 0.3, 0.6, 0x8794ab, x, 0.5, 3); addBox(g, 0.26, 0.9, 0.26, 0x8794ab, x, 1.05, 3); addBox(g, 0.6, 0.46, 0.6, 0xffd98a, x, 1.7, 3, { emissive: 0xffa93d, emissiveIntensity: 0.9 }); const c = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.4, 4), mat(0x6b778e)); c.rotation.y = Math.PI / 4; c.position.set(x, 2.1, 3); g.add(c); solidBox(SHRINE.x + x, SHRINE.z + 3, 0.7, 0.7, 'stone-lantern'); }); clickable(g, ZONES.shrine);
  [[-66, -54], [-65, -40], [-62, -61], [-48, -61], [-40, -56], [-66, -31], [-41, -35], [-44, -44], [-61, -36], [-36, -47]].forEach(([x, z], i) => buildPine(x, z, 1.05 + (i % 3) * 0.2));
}
function releaseLantern(x, z) {
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.46, 10), new THREE.MeshStandardMaterial({ color: lin(0xffd98a), emissive: lin(0xff9d2e), emissiveIntensity: 1.5, transparent: true, opacity: 0.95 }));
  l.position.set(x, groundY(x, z) + 2.4, z); l.add(addHalo(l, 0, 0, 0, 1.8, warmGlow, 0.5)); scene.add(l); lanterns.push({ l, age: 0, dx: (Math.random() - 0.5) * 0.5, dz: (Math.random() - 0.5) * 0.5 });
}

// --- 8. SKI HILL ---
const SKI_HUT = 54.4, SKI_SPOTS = [-1.2, 0, 1.2].map(x => spot('ski-rack', SKI_HUT + x, -13.6, SKI_HUT + x, -15.5)), TOW_A = { x: 53, z: -21 }, TOW_B = { x: 78, z: -76 };
const TOW_ENTRY = spot('tow', 54.2, -19.8, 58, -30), SKI_STOP = spot('ski-stop', 62, -17.4, 62, -10);
// the piste runs from the top down to the hut; pisteAt: metres down the slope, metres to the right of its middle -> world
const PISTE = { x: 86, z: -78, dx: -0.3823, dz: 0.924, len: 62.8 }, pisteAt = (s, o) => [PISTE.x + PISTE.dx * s + PISTE.dz * o, PISTE.z + PISTE.dz * s - PISTE.dx * o], onPiste = (x, z, m = 0) => { const s = (x - PISTE.x) * PISTE.dx + (z - PISTE.z) * PISTE.dz, o = (x - PISTE.x) * PISTE.dz - (z - PISTE.z) * PISTE.dx; return s > -14 - m && s < PISTE.len + 6 + m && o > -13 - m && o < 19 + m; };
const SKI_LINE = new THREE.CatmullRomCurve3([[0, 0], [5, 0], [10, 2.6], [17, -3.2], [24, 4], [31, -3.2], [38, 4], [45, -2.6], [52, 1.8], [57, 0.2], [60.6, 0]].map(([s, o]) => { const [x, z] = pisteAt(s, o); return new THREE.Vector3(x, 0, z); }));
const tow = { u: 0, n: 16, bars: [], len: dist2D(TOW_A, TOW_B) };
{
  const g = new THREE.Group(); g.position.set(SKI_HUT, 0, -15.6); scene.add(g); addBox(g, 4, 0.14, 1.3, 0x8a5426, 0, 0.07, 0, { tex: 'wood' }); [-1.85, 1.85].forEach(x => addBox(g, 0.16, 2.6, 0.16, 0x6e3d1b, x, 1.3, -0.4)); addBox(g, 4.4, 0.14, 1.7, 0xb02a30, 0, 2.65, -0.05, { rx: 0.14 }); addBox(g, 4.3, 0.12, 1.6, 0xf3f7fd, 0, 2.77, -0.07, { rx: 0.14 }); addBox(g, 3.6, 0.1, 0.14, 0x6e3d1b, 0, 1.5, -0.3);
  [0xd92d2d, 0x3fa9f5, 0xffc94d, 0x2f8a56, 0x9f6bff, 0xff8a3c].forEach((c, i) => [0, 0.17].forEach(o => addBox(g, 0.13, 2, 0.05, c, -1.5 + i * 0.55 + o, 1.08, -0.05, { rx: -0.16 }))); addSign(g, '🎿 TRẠM VÁN', 2.4, 0.4, 0, 2.3, 0.62, { bg: '#5a1414', fg: '#fff3d6' }); clickable(g, ZONES.ski); solidBox(SKI_HUT, -15.6, 4.1, 1.5, 'ski-rack');
  [[10, 5], [17, -5.4], [24, 6.3], [31, -5.4], [38, 6.3], [45, -4.9], [52, 4]].forEach(([s, o], i) => { const [x, z] = pisteAt(s, o), c = i % 2 ? 0x2f6fde : 0xd92d2d; const f = new THREE.Group(); f.position.set(x, terrainY(x, z), z); scene.add(f); addCyl(f, 0.045, 0.045, 2.2, 8, 0xf3f7fd, 0, 1.1, 0); addBox(f, 0.75, 0.5, 0.04, c, 0.4, 1.9, 0); solidCircle(x, z, 0.12, 'flag'); });
  for (let i = 0; i <= 6; i++) { const u = i / 6, x = lerp(TOW_A.x, TOW_B.x, u) - 1.1, z = lerp(TOW_A.z, TOW_B.z, u), p = new THREE.Group(); p.position.set(x, terrainY(x, z), z); scene.add(p); addCyl(p, 0.1, 0.13, 3.4, 10, 0x39486c, 0, 1.7, 0); addBox(p, 1.9, 0.12, 0.12, 0x39486c, 0.5, 3.35, 0); solidCircle(x, z, 0.2, 'tow-post'); }
  [0, -1.4].forEach(ox => { const pts = []; for (let i = 0; i <= 36; i++) { const u = i / 36, x = lerp(TOW_A.x, TOW_B.x, u) + ox, z = lerp(TOW_A.z, TOW_B.z, u); pts.push(new THREE.Vector3(x, terrainY(x, z) + 3.3 - Math.abs(Math.sin(u * Math.PI * 6)) * 0.12, z)); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a2238 }))); });
  for (let i = 0; i < tow.n; i++) { const b = new THREE.Group(); b.userData.dyn = true; addCyl(b, 0.02, 0.02, 2.1, 6, 0x2a3654, 0, -1.05, 0, { cast: false }); addCyl(b, 0.04, 0.04, 0.7, 8, 0xe2a52b, 0, -2.1, 0, { rz: Math.PI / 2, cast: false }); scene.add(b); tow.bars.push({ b, by: null, u: 0 }); }
  [[56.5, -28], [49.5, -37], [55, -48], [62, -60], [66, -72], [84, -26], [90, -36], [97, -48], [102, -60], [68, -14.6]].forEach(([x, z], i) => buildPine(x, z, 1.05 + (i % 3) * 0.18)); lightSpot(SKI_HUT, 3.4, -13.5, 0xffc98a, 1.3, 12);
  // floodlit in the evening
  [[2, 13], [14, 17], [27, 17], [40, 17], [53, 14], [8, -10.4], [33, -10.8], [47, -11.2]].forEach(([s, o]) => buildLamp(...pisteAt(s, o)));
  // two snow ramps beside the slalom, blue edges and an orange lip
  for (const [s, o] of [[22, 11.4], [40, 11.4]]) {
    const [x, z] = pisteAt(s, o), k = { x, z, dx: PISTE.dx, dz: PISTE.dz, len: 5.6, w: 4.6, h: 1.3 }, S = 8, P = [], C = [], I = [], at = (u, v) => { const px = x + k.dx * u + k.dz * v, pz = z + k.dz * u - k.dx * v; return [px, pz, terrainY(px, pz)]; }; KICKS.push(k);
    const quad = (a, b, c, d, hex) => { const n = P.length / 3, q = lin(hex); for (const e of [a, b, c, d]) { P.push(...e); C.push(q.r, q.g, q.b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }, up = (u, v, on) => { const [px, pz, y] = at(u, v); return [px, y + (on ? 0.03 + k.h * Math.pow(u / k.len, 1.7) : -0.5), pz]; }, H = k.w / 2;
    for (let i = 0; i < S; i++) { const a = k.len * i / S, b = k.len * (i + 1) / S, lip = i === S - 1; [[-H, -H + 0.34, 0x3f8fe0], [-H + 0.34, H - 0.34, 0xf4f8fe], [H - 0.34, H, 0x3f8fe0]].forEach(([p, q, hex]) => quad(up(a, p, 1), up(b, p, 1), up(b, q, 1), up(a, q, 1), lip ? 0xff8a3c : hex)); quad(up(a, -H), up(b, -H), up(b, -H, 1), up(a, -H, 1), 0xd5e4f5); quad(up(b, H), up(a, H), up(a, H, 1), up(b, H, 1), 0xd5e4f5); }
    quad(up(k.len, -H), up(k.len, H), up(k.len, H, 1), up(k.len, -H, 1), 0xb9cfe8); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); b.computeVertexNormals(); const m = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.noBake = true; m.raycast = NO_HIT; scene.add(m);
  }
}

// --- 9. LAKE ---
const SKATE_SHELF = [spot('skate-shelf', 26.6, 29.1, 26.6, 27.6), spot('skate-shelf', 27.8, 29.1, 27.8, 27.6)], ICE_GATE = spot('ice-gate', 31.6, 33.4, 40, 35);
const RINK = { x: 45.3, z: 35.2, lanes: [[8.4, 6.0], [6.9, 4.8], [5.3, 3.6]].map(([rx, rz], i) => ({ rx, rz, by: null, tag: 'lane' + i })) };
const RODS = spot('rod-rack', 28.1, 45, 28.1, 43.6), FISHING = [];
let SKATE_SEATS;
{
  SKATE_SEATS = buildBench(27.2, 32.6, 40, 32.6, 'skate'); const g = new THREE.Group(); g.position.set(27.2, 0, 27.7); scene.add(g);
  addBox(g, 2.7, 1.5, 0.6, 0x8a5426, 0, 0.75, 0, { tex: 'wood' }); addBox(g, 2.9, 0.12, 0.75, 0xf3f7fd, 0, 1.56, 0); for (let i = 0; i < 8; i++) { const x = -0.95 + (i % 4) * 0.63, y = 0.5 + Math.floor(i / 4) * 0.62; addBox(g, 0.5, 0.5, 0.03, 0x3a2412, x, y, 0.3); addBox(g, 0.18, 0.24, 0.2, i % 2 ? 0xf3f7fd : 0xbfe3f7, x - 0.1, y - 0.05, 0.36); addBox(g, 0.18, 0.24, 0.2, i % 2 ? 0xf3f7fd : 0xbfe3f7, x + 0.12, y - 0.05, 0.36); }
  addSign(g, '⛸️ GIÀY TRƯỢT', 2, 0.36, 0, 1.86, 0.1, { bg: '#123a5c', fg: '#e3f4ff' }); solidBox(27.2, 27.7, 2.8, 0.75, 'skate-shelf'); clickable(g, ZONES.lake); lightSpot(29, 4, 32, 0xcfe4ff, 1.3, 17);
  const d = new THREE.Group(); d.position.set(30.2, 0.25, 45); scene.add(d); addBox(d, 8.4, 0.2, 3.5, 0xa4672f, 0, 0, 0, { tex: 'wood' }).raycast = NO_HIT; addPlatform(30.2, 45, 8.4, 3.5, 0.35); [-3.9, 0, 3.9].forEach(x => [-1.65, 1.65].forEach(z => { addCyl(d, 0.13, 0.13, 1.1, 10, 0x6e3d1b, x, 0, z); solidCircle(30.2 + x, 45 + z, 0.16, 'dock-post'); }));
  addBox(d, 1.6, 0.1, 0.4, 0x6e3d1b, -2.1, 1.3, -1.5); [-0.7, 0.7].forEach(x => addBox(d, 0.09, 1.3, 0.09, 0x6e3d1b, -2.1 + x, 0.7, -1.5)); for (let i = 0; i < 4; i++) addCyl(d, 0.018, 0.035, 2.5, 7, 0xd9a05a, -2.6 + i * 0.32, 1.35, -1.45, { rx: -0.1 }); solidBox(28.1, 43.5, 1.75, 0.5, 'rod-rack'); addSign(d, '🎣 CÂU CÁ', 1.5, 0.34, -2.1, 1.02, -1.27, { bg: '#123a5c', fg: '#e3f4ff' }); clickable(d, ZONES.lake);
  [[33.5, 44.1, 36.2, 44.1], [33.5, 45.9, 36.2, 45.9], [41.2, 47.4, 43.9, 47.4]].forEach(([x, z, hx, hz]) => {
    const seat = buildStool(x, z, hx, hz, 'fish'), bk = new THREE.Group(); bk.position.set(x - 0.2, groundY(x, z), z + (z === 44.1 ? -0.75 : 0.75)); scene.add(bk); addCyl(bk, 0.24, 0.19, 0.38, 14, 0x3f7fc4, 0, 0.2, 0); const f = []; for (let i = 0; i < 3; i++) { const b = addBall(bk, 0.13, 0x9fc4dc, -0.08 + i * 0.08, 0.38, (i % 2) * 0.1, { metalness: 0.3, roughness: 0.4, seg: 8 }); b.userData.dyn = true; b.scale.set(0.6, 0.6, 1.6); b.visible = false; f.push(b); } solidCircle(bk.position.x, bk.position.z, 0.24, 'bucket');
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshStandardMaterial({ color: lin(0x123f5c), roughness: 0.1 })); hole.rotation.x = -Math.PI / 2; hole.position.set(hx, LAKE.y + 0.02, hz); hole.userData.noBake = true; scene.add(hole); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.09, 8, 26), mat(0xeaf4fc)); rim.rotation.x = Math.PI / 2; rim.position.set(hx, LAKE.y + 0.03, hz); scene.add(rim); solidCircle(hx, hz, 0.7, 'ice-hole'); FISHING.push({ seat, fish: f, caught: 0 });
  });
  for (let i = 0; i < 7; i++) { const x = lerp(34.6, 51.5, i / 6), z = 42.3 + Math.sin(i / 6 * Math.PI) * 1.6; const c = new THREE.Group(); c.position.set(x, LAKE.y, z); scene.add(c); addCyl(c, 0.05, 0.22, 0.66, 14, 0xff7a1f, 0, 0.36, 0); addCyl(c, 0.115, 0.15, 0.13, 14, 0xffffff, 0, 0.42, 0); addBox(c, 0.52, 0.05, 0.52, 0xff7a1f, 0, 0.03, 0); solidCircle(x, z, 0.26, 'cone'); }
}

// --- Snowman corner + outer forest ---
const SNOWMAN = { x: -12.6, z: 19.4 }, SNOW_SPOTS = [spot('snowman', -11.0, 19.9, SNOWMAN.x, SNOWMAN.z), spot('snowman', -13.1, 21.0, SNOWMAN.x, SNOWMAN.z)];
{
  const g = new THREE.Group(); SNOWMAN.g = g; g.userData.dyn = true; g.position.set(SNOWMAN.x, 0, SNOWMAN.z); g.rotation.y = 0.7; scene.add(g); addBall(g, 0.85, 0xf5f9ff, 0, 0.7, 0, { seg: 22 }); addBall(g, 0.62, 0xf5f9ff, 0, 1.75, 0, { seg: 20 }); addBall(g, 0.44, 0xf5f9ff, 0, 2.56, 0, { seg: 18 }); addCyl(g, 0.02, 0.07, 0.42, 8, 0xff8a2a, 0, 2.55, 0.58, { rx: Math.PI / 2 }); [-0.15, 0.15].forEach(x => addBall(g, 0.05, 0x151a26, x, 2.68, 0.39, { seg: 8 })); [1.5, 1.75, 2.0].forEach(y => addBall(g, 0.05, 0x151a26, 0, y, 0.6, { seg: 8 }));
  { const H = SNOWMAN.hat = new THREE.Group(); H.position.set(0.03, 0, -0.03); H.rotation.z = -0.06; H.visible = false; g.add(H); addCyl(H, 0.5, 0.5, 0.05, 20, 0x1b1d29, 0, 2.93, 0); addCyl(H, 0.32, 0.34, 0.5, 20, 0x1b1d29, 0, 3.18, 0); addCyl(H, 0.35, 0.35, 0.1, 20, 0xc62f2f, 0, 3.0, 0); } // see 17f-eggs.js addCyl(g, 0.42, 0.46, 0.16, 18, 0xc62f2f, 0, 2.2, 0); [-1, 1].forEach(s => addCyl(g, 0.03, 0.045, 1.2, 6, 0x5b3b25, s * 0.95, 1.95, 0, { rz: -s * 1.0 })); solidCircle(SNOWMAN.x, SNOWMAN.z, 0.9, 'snowman'); clickable(g, { name: 'Người tuyết', desc: 'Ai rảnh thì ghé đắp thêm cho đẹp. Đầu trọc lóc, trời gió chắc lạnh lắm. Phải chi có cái mũ…', channels: [] });
}
