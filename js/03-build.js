'use strict';
// =========================================================
// 4b. SCULPTING TOOLS: rounded shapes merged into one coloured mesh (people, animals, props, trees)
// =========================================================
const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
const roundCache = {};
function roundBox(w, h, d, r) {
  const key = [w, h, d, r].join(); if (roundCache[key]) return roundCache[key]; r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, half = [w / 2, h / 2, d / 2];
  const map = (u, H) => { const i = Math.round((u + 0.5) * 3), t = [-H, -H + r, H - r, H]; return t[i]; };
  for (let i = 0; i < p.count; i++) {
    const v = [map(p.getX(i), half[0]), map(p.getY(i), half[1]), map(p.getZ(i), half[2])], c = v.map((q, k) => clamp(q, -half[k] + r, half[k] - r)); let e = v.map((q, k) => q - c[k]); const l = Math.hypot(...e) || 1; e = e.map(q => q / l);
    p.setXYZ(i, c[0] + e[0] * r, c[1] + e[1] * r, c[2] + e[2] * r); n.setXYZ(i, e[0], e[1], e[2]);
  }
  return (roundCache[key] = g);
}
const unitBall = new THREE.SphereGeometry(1, 14, 10), midBall = new THREE.SphereGeometry(1, 10, 7), tinyBall = new THREE.SphereGeometry(1, 8, 5), cyl = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s), cone = (r, h, s = 14) => new THREE.ConeGeometry(r, h, s);
const tM = new THREE.Matrix4(), tN = new THREE.Matrix3(), tQ = new THREE.Quaternion(), tE = new THREE.Euler(), tV = new THREE.Vector3(), tS = new THREE.Vector3();
class Sculpt { // collects coloured shapes, returns one mesh
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.b = []; }
  add(g, hex, x, y, z, o = {}) {
    tM.compose(tV.set(x, y, z), tQ.setFromEuler(tE.set(o.rx || 0, o.ry || 0, o.rz || 0)), tS.set(o.sx || 1, o.sy || 1, o.sz || 1)); tN.getNormalMatrix(tM); const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, c = lin(hex);
    for (let i = 0; i < P.count; i++) { tV.fromBufferAttribute(P, i).applyMatrix4(tM); this.p.push(tV.x, tV.y, tV.z); tV.fromBufferAttribute(N, i).applyMatrix3(tN).normalize(); this.n.push(tV.x, tV.y, tV.z); this.c.push(c.r, c.g, c.b); }
    const I = g.index.array; for (let i = 0; i < I.length; i++) this.i.push(I[i] + b); return this;
  }
  box(w, h, d, hex, x, y, z, r = 0.05, o) {
    if (!o) { // same flicker guard as for buildings: a part that would share a plane with an earlier part grows by a few millimetres
      const D = [w, h, d], C = [x, y, z], g = [0, 0, 0]; for (const b of this.b) for (let a = 0; a < 3; a++) { if (g[a] || b.hex === hex) continue; const u = (a + 1) % 3, v = (a + 2) % 3; if (Math.abs(b.C[u] - C[u]) >= (b.D[u] + D[u]) / 2 || Math.abs(b.C[v] - C[v]) >= (b.D[v] + D[v]) / 2) continue; for (const s of [1, -1]) if (Math.abs(b.C[a] + s * b.D[a] / 2 - C[a] - s * D[a] / 2) < 0.004) g[a] = 0.012; }
      w += g[0]; h += g[1]; d += g[2]; this.b.push({ D: [w, h, d], C, hex });
    }
    return this.add(roundBox(w, h, d, r), hex, x, y, z, o);
  }
  ball(rx, ry, rz, hex, x, y, z, o) { const r = Math.max(rx, ry, rz); return this.add(r < 0.055 ? tinyBall : r < 0.13 ? midBall : unitBall, hex, x, y, z, { ...o, sx: rx, sy: ry, sz: rz }); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(parent) { const m = new THREE.Mesh(this.geo(), skinMat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c.getHex(); };


// =========================================================
// 5. ROADS, LAMPS, TREES, SEATS, BUILDINGS
// =========================================================
const animated = [], DOORS = [], ROOFS = [], PERCHES = []; // perches: where birds may land

function road(x1, z1, x2, z2) {
  const a = Math.round(x1 / 3), b = Math.round(z1 / 3), c = Math.round(x2 / 3), d = Math.round(z2 / 3);
  for (let x = Math.min(a, c); x <= Math.max(a, c); x++) for (let z = Math.min(b, d); z <= Math.max(b, d); z++) if (![-1.4, 1.4].every(i => [-1.4, 1.4].every(k => onPlaza(x * 3 + i, z * 3 + k)))) roadSet.add(x + ',' + z);
}
road(0, 21, 0, 69);         // plaza -> gate -> station square
road(-18, 9, -24, 9);       // plaza -> café avenue
road(-24, -12, -24, 66);    // west avenue
road(-48, -12, -3, -12);    // library - vinyl - arcade - plaza north
road(-24, -15, -24, -15);   // vinyl doorstep
road(-15, -15, -15, -15);   // arcade doorstep
road(-24, 48, -42, 48);     // AFK cabin
road(-3, -12, -3, -36);     // factory
road(15, -12, 15, -12);     // village hall doorstep
road(-3, -27, 9, -27);      // to the mountain
road(9, -27, 9, -51);
road(-3, 45, -3, 45);       // grandparents' house
road(-54, -27, -3, -27);    // forest road
road(-54, -27, -54, -42);   // shrine gate
road(18, -9, 60, -9);       // market street -> ski mountain
road(54, -9, 54, -12);      // ski hut
road(60, -9, 60, 12);       // east lane
road(27, 12, 87, 12);       // east avenue: plaza -> ice park
road(87, 12, 87, 15);
road(24, 12, 24, 66);       // lake shore
road(-84, 66, 87, 66);      // south promenade: harbour - station - ice park
road(87, 63, 87, 66);
road(-84, 42, -84, 78);     // harbour front

const lampSites = [], curbs = [];
{
  const g = new THREE.Group(); scene.add(g); const at = (x, z) => roadSet.has(x + ',' + z);
  for (const key of roadSet) {
    const [gx, gz] = key.split(',').map(Number), x = gx * 3, z = gz * 3;
    const has = (i, k) => at(gx + i, gz + k) || onPlaza(x + i * 2.2, z + k * 2.2);
    const n = has(0, -1), s = has(0, 1), e = has(1, 0), w = has(-1, 0);
    addBox(g, 3, 0.1, 3, ((gx + gz) & 1) ? 0x8593ab : 0x8d9bb3, x, 0.04, z, { tex: 'brick', uv: 3, cast: false });
    if (!n) curbs.push([x, z, 0, -1]); if (!s) curbs.push([x, z, 0, 1]); if (!w) curbs.push([x, z, -1, 0]); if (!e) curbs.push([x, z, 1, 0]);
  }
  // street lamps: every straight stretch between two corners gets them at even distances, taking turns left and right
  const done = new Set(), cross = (gx, gz) => (at(gx + 1, gz) || at(gx - 1, gz)) && (at(gx, gz + 1) || at(gx, gz - 1));
  for (const [i, k] of [[1, 0], [0, 1]]) for (const key of roadSet) {
    const [gx, gz] = key.split(',').map(Number); if (done.has(key + i) || !at(gx + i, gz + k) && !at(gx - i, gz - k)) continue; let a = 0, b = 0; while (at(gx - i * (a + 1), gz - k * (a + 1)) && !cross(gx - i * a, gz - k * a)) a++; while (at(gx + i * (b + 1), gz + k * (b + 1)) && !cross(gx + i * b, gz + k * b)) b++;
    for (let u = -a; u <= b; u++) done.add((gx + i * u) + ',' + (gz + k * u) + i); const L = (a + b) * 3; if (L < 9) continue; const n = Math.max(1, Math.round(L / 13)), x0 = (gx - i * a) * 3, z0 = (gz - k * a) * 3; for (let j = 0; j < n; j++) { const d = L * (j + 0.5) / n, side = j % 2 ? 1 : -1; lampSites.push([x0 + i * d, z0 + k * d, i, k, side]); }
  }
}

// called once every patio, doorstep and floor exists: no kerb where the paving simply carries on, and the village entrance stays open
function buildCurbs() {
  const g = new THREE.Group(); scene.add(g); const paved = (x, z) => PLATFORMS.some(p => Math.abs(x - p.cx) < p.hw && Math.abs(z - p.cz) < p.hd);
  for (const [x, z, i, k] of curbs) { if ([1.7, 2.5, 3.2].some(r => paved(x + i * r, z + k * r))) continue; addBox(g, i ? 0.22 : 3, 0.17, i ? 3 : 0.22, 0xc3cfe0, x + i * 1.405, 0.08, z + k * 1.405, { cast: false }); }
}

function buildLamp(x, z) {
  const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); scene.add(g);
  addCyl(g, 0.2, 0.26, 0.3, 10, 0x27324a, 0, 0.15, 0); addCyl(g, 0.075, 0.11, 3.7, 10, 0x27324a, 0, 2, 0);
  addCyl(g, 0.24, 0.17, 0.6, 6, 0xffe9b8, 0, 4.1, 0, { emissive: 0xffc765, emissiveIntensity: 1.9, cast: false });
  addCyl(g, 0.05, 0.36, 0.26, 6, 0x1c2538, 0, 4.52, 0); addCyl(g, 0.03, 0.27, 0.1, 6, 0xf3f7fd, 0, 4.66, 0);
  addCyl(g, 0.21, 0.24, 0.06, 6, 0x1c2538, 0, 3.78, 0);
  addHalo(g, 0, 4.1, 0, 2.5, warmGlow, 0.55);
  solidCircle(x, z, 0.26, 'lamp'); PERCHES.push([x, g.position.y + 4.74, z]); lightSpot(x, g.position.y + 3.9, z, 0xffbd6b, 1.5, 15).street = true;
}

// Forest trees are only listed here; plantForest() draws them in batches, one draw call per kind and area
const PINES = [], pineMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
function buildPine(x, z, s = 1, solid = true) { PINES.push({ x, z, s, y: terrainY(x, z), v: Math.abs(Math.round(x * 7.3 + z * 3.1)) % 3 }); if (solid) solidCircle(x, z, 1.7 * s, 'pine'); } // the lowest branches, not just the trunk
function plantForest() {
  const SEG = COARSE ? 10 : 14, kinds = [0, 1, 2].map(v => {
    const S = new Sculpt(), rr = fixedRandom(70 + v * 13), greens = [[0x1b5535, 0x205f3c, 0x276d46, 0x2e7a50, 0x36885b], [0x1a4f3a, 0x1f5a43, 0x26694e, 0x2d775a, 0x348566], [0x24583a, 0x2a6540, 0x317449, 0x398352, 0x42915c]][v]; S.add(new THREE.CylinderGeometry(0.2, 0.34, 1.5, 7), 0x5b3b25, 0, 0.7, 0);
    [[1.75, 1.75, 1.75], [1.48, 1.65, 2.6], [1.18, 1.5, 3.4], [0.88, 1.35, 4.15], [0.56, 1.2, 4.85]].forEach(([rad, h, y], i) => { // each tier has drooping, uneven branches with snow lying on top
      const tier = (R, H, dip, hex, yy) => { const g = new THREE.ConeGeometry(R, H, SEG, 1, true), P = g.attributes.position; for (let k = 0; k < P.count; k++) if (P.getY(k) < 0) { const o = k % 2 ? 1.06 : 0.84, j = 1 + (((k * 7 + i * 5 + v) % 5) - 2) * 0.03; P.setX(k, P.getX(k) * o * j); P.setZ(k, P.getZ(k) * o * j); P.setY(k, P.getY(k) - (k % 2 ? dip : 0)); } S.add(g, hex, 0, yy, 0, { ry: i * 0.7 + v }); };
      tier(rad, h, 0.16, greens[i], y); tier(rad * 0.7, h * 0.62, 0.1, 0xf2f7fd, y + h * 0.235);
    }); return S.geo();
  });
  const groups = new Map(); for (const p of PINES) { const k = Math.floor(p.x / 130) + ',' + Math.floor(p.z / 130) + ',' + p.v; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (const list of groups.values()) {
    const base = kinds[list[0].v], g = new THREE.BufferGeometry(); for (const n in base.attributes) g.setAttribute(n, base.attributes[n]); g.setIndex(base.index); // shared buffers, own bounds
    const m = new THREE.InstancedMesh(g, pineMat, list.length), box = new THREE.Box3(); list.forEach((p, i) => { M.compose(new THREE.Vector3(p.x, p.y - 0.05, p.z), Q.setFromAxisAngle(U, p.x * 1.7 + p.z), new THREE.Vector3(p.s, p.s * (0.94 + (i % 4) * 0.05), p.s)); m.setMatrixAt(i, M); m.setColorAt(i, col.setScalar(0.88 + ((i * 37) % 10) * 0.02)); box.expandByPoint(new THREE.Vector3(p.x - 2.4 * p.s, p.y, p.z - 2.4 * p.s)); box.expandByPoint(new THREE.Vector3(p.x + 2.4 * p.s, p.y + 6.2 * p.s, p.z + 2.4 * p.s)); });
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.noBake = true; m.raycast = NO_HIT; scene.add(m);
  }
}

// Seats: the actor walks to an approach point beside the seat, then lowers onto it.
function addSeat(tag, x, z, fx, fz, o = {}) {
  const seat = { tag, x, z, fx, fz, yaw: Math.atan2(fx - x, fz - z), by: null, table: o.table || null, h: o.h || 0, ap: null }; SEATS.push(seat); return seat;
}
function buildBench(x, z, fx, fz, tag) {
  const g = new THREE.Group(), yaw = Math.atan2(fx - x, fz - z); g.position.set(x, groundY(x, z), z); g.rotation.y = yaw; scene.add(g);
  addBox(g, 2.6, 0.1, 0.3, 0xa4672f, 0, 0.56, 0.17, { tex: 'wood' }); addBox(g, 2.6, 0.1, 0.3, 0x9a5f2b, 0, 0.56, -0.17, { tex: 'wood' });
  addBox(g, 2.6, 0.2, 0.08, 0xa4672f, 0, 0.88, -0.4, { rx: -0.12, tex: 'wood' }); addBox(g, 2.6, 0.2, 0.08, 0x9a5f2b, 0, 1.14, -0.43, { rx: -0.12, tex: 'wood' });
  [-1.08, 1.08].forEach(px => { addBox(g, 0.12, 0.54, 0.6, 0x2c3650, px, 0.27, 0); addBox(g, 0.1, 0.72, 0.08, 0x2c3650, px, 0.9, -0.38, { rx: -0.12 }); });
  const side = Math.abs(Math.sin(yaw)) > 0.7; solidBox(x, z, side ? 0.86 : 2.6, side ? 2.6 : 0.86, 'bench');
  const sx = Math.cos(yaw), sz = -Math.sin(yaw), dx = Math.sin(yaw), dz = Math.cos(yaw), out = [];
  [-0.62, 0.62].forEach(k => { const px = x + sx * k, pz = z + sz * k; out.push(addSeat(tag, px + dx * 0.04, pz + dz * 0.04, px + dx * 4, pz + dz * 4)); });
  clickable(g, { seats: out }); return out;
}
function buildChair(x, z, fx, fz, tag, table) {
  const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.rotation.y = Math.atan2(fx - x, fz - z); scene.add(g);
  addBox(g, 0.7, 0.09, 0.68, 0xb77a3c, 0, 0.54, 0, { tex: 'wood' }); addBox(g, 0.7, 0.2, 0.07, 0xa86b30, 0, 1.12, -0.33); addBox(g, 0.7, 0.14, 0.07, 0xa86b30, 0, 0.84, -0.33);
  [-0.3, 0.3].forEach(k => { addBox(g, 0.08, 0.54, 0.08, 0x6b3f1c, k, 0.27, 0.28); addBox(g, 0.08, 1.2, 0.08, 0x6b3f1c, k, 0.6, -0.32); });
  solidCircle(x, z, 0.4, 'chair'); const s = addSeat(tag, x, z, fx, fz, { table }); clickable(g, { seats: [s] }); return s;
}
function buildStool(x, z, fx, fz, tag) {
  const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); scene.add(g);
  addCyl(g, 0.34, 0.3, 0.5, 14, 0xb77a3c, 0, 0.28, 0); addCyl(g, 0.35, 0.35, 0.06, 14, 0xd9b27a, 0, 0.55, 0);
  solidCircle(x, z, 0.36, 'stool'); const s = addSeat(tag, x, z, fx, fz); clickable(g, { seats: [s] }); return s;
}

// local (lx,lz) -> world for a building whose front faces S/E/N/W
const FACING = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
function toWorld(cx, cz, lx, lz, f) {
  return f === 'E' ? { x: cx + lz, z: cz - lx } : f === 'W' ? { x: cx - lz, z: cz + lx } : f === 'N' ? { x: cx - lx, z: cz - lz } : { x: cx + lx, z: cz + lz };
}

// back: extra metres of rooms behind the front part. The front keeps its place and its coordinates, the house grows away from the street.
const HOUSES = {};
function buildHouse(o) {
  const back = o.back || 0, { w, h, wall, doorW, doorH, roof, f, tex = 'wood' } = o, d = o.d + back, { x: cx, z: cz } = toWorld(o.cx, o.cz, 0, -back / 2, f), t = 0.32, g = new THREE.Group(), base = terrainY(cx, cz);
  g.position.set(cx, base, cz); g.rotation.y = FACING[f]; scene.add(g);
  const at = (lx, lz) => toWorld(cx, cz, lx, lz, f), side = f === 'E' || f === 'W';
  const solid = (lx, lz, sw, sd, tag) => { const p = at(lx, lz); solidBox(p.x, p.z, side ? sd : sw, side ? sw : sd, tag); };
  const floor = addBox(g, w, 0.16, d, 0xa9682f, 0, 0.09, 0, { tex: 'wood', cast: false }); floor.raycast = NO_HIT;
  addPlatform(cx, cz, side ? d : w, side ? w : d, base + 0.17);
  const trim = o.trim || 0xe9dcc4, sill = 0.95, win = Math.min(2.3, h - 1.55), top = h - sill - win, W = (sw, sh, sd, x, y, z) => addBox(g, sw, sh, sd, wall, x, y, z, { tex, uv: tex === 'stone' ? 3 : 2 });
  W(w, h, t, 0, h / 2, -d / 2 + t / 2); solid(0, -d / 2 + t / 2, w, t + 0.1, 'wall');
  [-1, 1].forEach(s => {
    const x = s * (w / 2 - t / 2); W(t, sill, d, x, sill / 2, 0); W(t, top, d, x, h - top / 2, 0); W(t, win, 0.9, x, sill + win / 2, -d / 2 + 0.45); W(t, win, 0.9, x, sill + win / 2, d / 2 - 0.45);
    addGlass(g, 0.06, win, d - 1.8, x, sill + win / 2, 0);
    const n = Math.max(1, Math.round((d - 1.8) / 2)); for (let i = 1; i < n; i++) addBox(g, 0.12, win, 0.09, trim, x, sill + win / 2, -d / 2 + 0.9 + (d - 1.8) * i / n);
    addBox(g, 0.12, 0.09, d - 1.8, trim, x, sill + win * 0.62, 0); addBox(g, t + 0.16, 0.1, d - 1.6, trim, x, sill, 0);
    solid(x, 0, t + 0.1, d, 'wall');
  });
  const fz = d / 2 - t / 2, seg = (w - doorW) / 2;
  [-1, 1].forEach(s => {
    const x = s * (doorW / 2 + seg / 2); W(seg, sill, t, x, sill / 2, fz); W(seg, top, t, x, h - top / 2, fz);
    W(0.4, win, t, s * (doorW / 2 + 0.2), sill + win / 2, fz); W(0.4, win, t, s * (w / 2 - 0.2), sill + win / 2, fz);
    addGlass(g, seg - 0.8, win, 0.06, x, sill + win / 2, fz);
    const n = Math.max(1, Math.round((seg - 0.8) / 1.6)); for (let i = 1; i < n; i++) addBox(g, 0.09, win, 0.12, trim, x - (seg - 0.8) / 2 + (seg - 0.8) * i / n, sill + win / 2, fz);
    addBox(g, seg - 0.8, 0.09, 0.12, trim, x, sill + win * 0.62, fz); addBox(g, seg - 0.6, 0.1, t + 0.16, trim, x, sill, fz);
    addBox(g, 0.14, doorH, t + 0.1, trim, s * (doorW / 2 + 0.02), doorH / 2, fz); solid(x, fz, seg, t + 0.1, 'wall');
  });
  W(doorW, h - doorH, t, 0, doorH + (h - doorH) / 2, fz); addBox(g, doorW + 0.3, 0.14, t + 0.1, trim, 0, doorH, fz);
  addBox(g, doorW + 0.8, 0.12, 1.3, 0x9aa7bc, 0, 0.06, d / 2 + 0.65, { tex: 'stone', uv: 3, cast: false });

  const roofG = new THREE.Group(); roofG.userData.dyn = true; g.add(roofG); // lifts away when the camera follows someone inside
  const rise = o.gable ? d * 0.3 : 0.6;
  if (o.gable) { // two slopes under a thick quilt of snow, with timber gables
    const run = d / 2 + 0.75, L = Math.hypot(run, rise + 0.75 * rise / (d / 2)), a = Math.atan2(rise, d / 2);
    [1, -1].forEach(s => { addBox(roofG, w + 1.2, 0.2, L, roof, 0, h + rise / 2 - 0.02, s * run / 2, { rx: s * a, tex: 'wood' }); addBox(roofG, w + 1.32, 0.26, L + 0.12, 0xf3f7fd, 0, h + rise / 2 + 0.21, s * (run / 2 + 0.03), { rx: s * a }); });
    addBox(roofG, w + 1.34, 0.24, 0.6, 0xf3f7fd, 0, h + rise + 0.27, 0);
    const sh = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]); [1, -1].forEach(s => { const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), mat(wall)); e.rotation.y = Math.PI / 2; e.position.set(s * (w / 2 - 0.14) - 0.1, h, 0); e.castShadow = e.receiveShadow = true; roofG.add(e); addCyl(roofG, 0.42, 0.42, 0.06, 18, o.trim || 0xe9dcc4, s * (w / 2 + 0.02), h + rise * 0.42, 0, { rz: Math.PI / 2 }); addCyl(roofG, 0.32, 0.32, 0.08, 18, 0xffd98a, s * (w / 2 + 0.03), h + rise * 0.42, 0, { rz: Math.PI / 2, emissive: 0xffa84a, emissiveIntensity: 0.9 }); });
  } else { addBox(roofG, w + 0.9, 0.34, d + 0.9, roof, 0, h + 0.17, 0); addBox(roofG, w + 0.7, 0.26, d + 0.7, 0xf3f7fd, 0, h + 0.46, 0); }
  addCyl(roofG, 0.02, 0.02, 0.8, 6, 0x333333, 0, h - 0.4, 0, { cast: false }); addBall(roofG, 0.26, 0xfff0c8, 0, h - 0.85, 0, { emissive: 0xffd27a, emissiveIntensity: 2.2, cast: false });
  const bulbs = [0xff5a4f, 0xffc94d, 0x4fc3ff, 0x6fe08a], nb = Math.round(w / 0.75);
  for (let i = 0; i <= nb; i++) { // the string of lights never crosses the shop sign: over the sign it climbs onto the edge of a flat roof
    const x = -w / 2 + w * i / nb, over = Math.abs(x) < (o.sign || 0) / 2 + 0.2; if (over && o.gable) continue;
    addBall(over ? roofG : g, 0.09, bulbs[i % 4], x, over ? h + 0.24 : h - (o.gable ? 0.42 : 0.08) - Math.abs(Math.sin(i / nb * Math.PI * 4)) * 0.14, d / 2 + (o.gable ? 0.76 : over ? 0.5 : 0.47), { emissive: bulbs[i % 4], emissiveIntensity: 1.5, seg: 8, cast: false });
  }
  lightSpot(cx, base + h - 1, cz, o.lamp || 0xffc27a, 2.4, Math.max(w, d) * 1.6);

  const doorG = new THREE.Group(); doorG.userData.dyn = true; g.add(doorG); const leaf = []; addBox(g, doorW + 0.12, 0.17, t + 0.24, 0x5b4634, 0, 0.082, fz + 0.03, { cast: false }); // door sill
  [-1, 1].forEach(s => {
    const pv = new THREE.Group(); pv.position.set(s * doorW / 2, 0.165, fz); const lw = doorW / 2 - 0.006, x = -s * lw / 2, dh = doorH - 0.165 - 0.035, col = o.door || 0x6b3d1d; // the leaf reaches the floor, the lintel and the other leaf
    addBox(pv, lw, 0.96, 0.09, col, x, 0.48, 0, { tex: 'wood' }); addBox(pv, lw, 0.2, 0.09, col, x, dh - 0.1, 0, { tex: 'wood' });
    addBox(pv, 0.14, dh, 0.092, col, -s * 0.07, dh / 2, 0); addBox(pv, 0.14, dh, 0.092, col, -s * (lw - 0.07), dh / 2, 0); addBox(pv, lw - 0.2, 0.07, 0.07, col, x, (dh + 0.86) / 2, 0);
    addGlass(pv, lw - 0.22, dh - 1.1, 0.05, x, 0.92 + (dh - 1.1) / 2, 0); if (s > 0) for (const z of [-0.055, 0.055]) addBox(pv, 0.09, dh, 0.03, shade(col, 0.8), -lw, dh / 2, z); // a cover strip over the joint, inside and out
    addBall(pv, 0.055, 0xe8c25a, -s * (lw - 0.13), 1.05, 0.09, { metalness: 0.8, roughness: 0.3 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 7, 18), mat(0x1f6b3f)), wy = Math.min(1.72, doorH - 0.75); ring.position.set(x, wy, 0.09); pv.add(ring); // a wreath on each door leaf, well below the sign
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; addBall(pv, 0.028, i % 2 ? 0xd92d2d : 0xf2c84b, x + Math.cos(a) * 0.2, wy + Math.sin(a) * 0.2, 0.15, { seg: 6, cast: false }); } [-1, 1].forEach(q => addBox(pv, 0.13, 0.08, 0.04, 0xd92d2d, x + q * 0.06, wy - 0.21, 0.15, { rz: q * 0.5, cast: false }));
    doorG.add(pv); leaf.push(pv);
  });
  const th = at(0, d / 2 - 0.2); DOORS.push({ L: leaf[0], R: leaf[1], x: th.x, z: th.z, open: 0 });
  ROOFS.push({ g: roofG, x0: cx - (side ? d : w) / 2, x1: cx + (side ? d : w) / 2, z0: cz - (side ? w : d) / 2, z1: cz + (side ? w : d) / 2, k: 1, mats: null, top: base + h + rise, floor: base + 0.17, ceil: base + h - 0.12 });
  // what makes it look built rather than cut out: a stone foot, corner posts, windows at the back, flower boxes, dormers
  const foot = (sw, sd, x, z) => addBox(g, sw, 0.36, sd, 0x7f8ba2, x, 0.18, z, { tex: 'stone', uv: 3 }); foot(w + 0.14, 0.14, 0, -d / 2 - 0.01); [-1, 1].forEach(s => { foot(0.14, d + 0.16, s * (w / 2 + 0.01), 0); foot(seg - 0.1, 0.14, s * (doorW / 2 + seg / 2 + 0.05), d / 2 + 0.01); for (const z of [-1, 1]) addBox(g, 0.26, h - 0.3, 0.26, trim, s * (w / 2 - 0.05), h / 2 + 0.14, z * (d / 2 - 0.05)); });
  const nw = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i < nw; i++) { const x = -w / 2 + w * (i + 0.5) / nw, y = Math.min(2.1, h - 1.3), z = -d / 2; addBox(g, 1.24, 1.3, 0.08, trim, x, y, z - 0.03); addBox(g, 1.02, 1.08, 0.06, 0xffd08a, x, y, z - 0.06, { emissive: 0xffa03c, emissiveIntensity: 0.55, cast: false }); addBox(g, 0.07, 1.08, 0.05, trim, x, y, z - 0.09, { cast: false }); addBox(g, 1.02, 0.07, 0.05, trim, x, y + 0.1, z - 0.09, { cast: false }); addBox(g, 1.4, 0.1, 0.24, 0xf3f7fd, x, y - 0.7, z - 0.12, { cast: false }); }
  if (!o.bare) [-1, 1].forEach(s => { const bw = Math.min(seg - 0.9, 2.6), x = s * (doorW / 2 + seg / 2); if (bw < 0.8) return; addBox(g, bw, 0.22, 0.26, 0x7a4a24, x, sill - 0.12, d / 2 + 0.15, { tex: 'wood' }); const n = Math.round(bw / 0.24); for (let i = 0; i < n; i++) { const u = x - bw / 2 + bw * (i + 0.5) / n; addBall(g, 0.13, i % 2 ? 0x2a6540 : 0x357a4d, u, sill + 0.05, d / 2 + 0.16, { seg: 6 }); if (i % 2) addBall(g, 0.05, 0xd92d2d, u, sill + 0.13, d / 2 + 0.26, { seg: 6, cast: false }); } addBox(g, bw + 0.04, 0.05, 0.12, 0xf6f9ff, x, sill + 0.01, d / 2 + 0.24, { cast: false }); });
  if (o.gable && w > 7.5) { const n = w > 13 ? 2 : 1; for (const s of n > 1 ? [-1, 1] : [1]) for (const e of [1, -1]) { const x = s * w * 0.27, z = e * d * 0.27, y = h + rise * 0.46 + 0.5; addBox(roofG, 1.5, 1.35, 1.5, wall, x, y, z, { tex }); addBox(roofG, 0.92, 0.8, 0.06, 0xffd08a, x, y + 0.06, z + e * 0.76, { emissive: 0xffa03c, emissiveIntensity: 0.9, cast: false }); addBox(roofG, 1.12, 0.1, 0.1, trim, x, y - 0.4, z + e * 0.78); addBox(roofG, 0.07, 0.8, 0.05, trim, x, y + 0.06, z + e * 0.8, { cast: false }); [-1, 1].forEach(k => { addBox(roofG, 1.12, 0.12, 1.9, roof, x + k * 0.44, y + 0.86, z, { rz: -k * 0.62 }); addBox(roofG, 1.16, 0.16, 1.96, 0xf3f7fd, x + k * 0.45, y + 0.98, z, { rz: -k * 0.62 }); }); } }
  if (!back) return { g, roof: roofG, at, solid, base, rise };
  const inner = new THREE.Group(), top2 = new THREE.Group(); inner.position.z = top2.position.z = back / 2; inner.userData.shell = g; g.add(inner); roofG.add(top2);
  return { g: inner, roof: top2, at: (lx, lz) => at(lx, lz + back / 2), solid: (lx, lz, sw, sd, tag) => solid(lx, lz + back / 2, sw, sd, tag), base, rise };
}

// Chimney with drifting smoke
function buildChimney(house, x, z, h0, tall = 2.4) {
  addBox(house.roof, 0.95, tall, 0.95, 0x9a5140, x, h0 + tall / 2, z, { tex: 'brick', uv: 1.6 }); addBox(house.roof, 1.15, 0.18, 1.15, 0xf3f7fd, x, h0 + tall + 0.06, z);
  const puffs = []; for (let i = 0; i < 5; i++) { const p = addHalo(house.roof, x, h0 + tall, z, 1.4, dotTex, 0.2); p.material.blending = THREE.NormalBlending; puffs.push({ p, ph: i * 0.66, x, z }); } animated.push({ type: 'steam', puffs, y: h0 + tall + 0.1 });
}
// Decorated fir for indoors
function buildXmasTree(parent, x, y, z, s) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); addCyl(g, 0.12 * s, 0.16 * s, 0.5 * s, 8, 0x5b3b25, 0, 0.25 * s, 0); const cols = [0xe5383b, 0xffc94d, 0x3fa9f5, 0xf472b6];
  [[0.95, 1.0, 0.85], [0.74, 0.9, 1.4], [0.5, 0.8, 1.9]].forEach(([r, h, yy], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r * s, h * s, 14), mat(i % 2 ? 0x23774a : 0x1f6b3f, { flat: true })); c.position.y = yy * s; c.castShadow = true; g.add(c); for (let k = 0; k < 7 - i; k++) { const a = k / (7 - i) * TAU + i, hex = cols[(k + i) % 4]; addBall(g, 0.075 * s, hex, Math.cos(a) * r * 0.86 * s, (yy - h * 0.4) * s, Math.sin(a) * r * 0.86 * s, { emissive: hex, emissiveIntensity: 0.7, seg: 8, cast: false }); } });
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.17 * s, 0), mat(0xffe9a8, { emissive: 0xffbe3d, emissiveIntensity: 1.8 })); st.position.y = 2.42 * s; g.add(st); addHalo(g, 0, 1.5 * s, 0, 3 * s, warmGlow, 0.35); return g;
}
// Stone hearth with a live fire; faces local +z of its own group
// Flames: a few soft tongues per fire, shaped by noise on the graphics card. addFlame only notes where; lightFlames() draws them all at once
const FLAMES = [];
function addFlame(parent, x, y, z, w, h) { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); for (let i = 0; i < 3; i++) FLAMES.push({ o, w: w * [1, 0.78, 0.62][i], h: h * [0.82, 1, 0.66][i], s: FLAMES.length * 1.73 + i * 0.4, k: i }); return o; }
let flameMat = null;
function lightFlames() {
  scene.updateMatrixWorld(true); const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), n = FLAMES.length, at = new Float32Array(n * 3), sz = new Float32Array(n * 4); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  FLAMES.forEach((f, i) => { const p = f.o.getWorldPosition(new THREE.Vector3()), a = f.k * 2.1; at.set([p.x + Math.sin(a) * f.w * 0.2 * (f.k ? 1 : 0), p.y, p.z + Math.cos(a) * f.w * 0.2 * (f.k ? 1 : 0)], i * 3); sz.set([f.w, f.h, f.s, f.k], i * 4); });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('sz', new THREE.InstancedBufferAttribute(sz, 4)); g.instanceCount = n;
  flameMat = new THREE.ShaderMaterial({ uniforms: { t: uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false,
    vertexShader: `attribute vec3 at; attribute vec4 sz; varying vec2 vU; varying vec2 vS; void main() { vU = uv; vS = sz.zw; vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.4));
      gl_Position = projectionMatrix * viewMatrix * vec4(at + r * position.x * sz.x * 1.5 + u * (position.y + 0.44) * sz.y, 1.0); }`,
    fragmentShader: `uniform float t; varying vec2 vU; varying vec2 vS;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fb(vec2 p) { return n(p) * 0.55 + n(p * 2.1 + 3.7) * 0.29 + n(p * 4.3 + 9.1) * 0.16; }
      void main() { float T = mod(t, 900.0), y = vU.y, x = (vU.x - 0.5) * 2.0, s = vS.x; x += (fb(vec2(vU.x * 1.8 + s, y * 1.7 - T * 1.35)) - 0.5) * 1.15 * y + sin(T * 2.3 + s * 5.0) * 0.1 * y * y;
        float w = 0.62 * pow(max(0.0, 1.0 - y), 0.62) * smoothstep(-0.08, 0.2, y) + 0.015, d = 1.0 - abs(x) / w, lick = fb(vec2(vU.x * 3.2 - s, y * 2.6 - T * 2.1));
        float f = smoothstep(0.0, 0.62, d) * smoothstep(0.0, 0.34, lick + 0.5 - y * 0.95) * smoothstep(0.0, 0.07, y); if (f < 0.012) discard; float heat = clamp(f * (1.18 - y * 0.95) + (lick - 0.5) * 0.35, 0.0, 1.0);
        vec3 c = mix(vec3(0.75, 0.08, 0.01), vec3(1.0, 0.36, 0.04), smoothstep(0.05, 0.42, heat)); c = mix(c, vec3(1.0, 0.72, 0.2), smoothstep(0.38, 0.72, heat)); c = mix(c, vec3(1.0, 0.95, 0.72), smoothstep(0.74, 1.0, heat));
        gl_FragColor = vec4(c * f * 1.25, f * 0.5); }` });
  const m = new THREE.Mesh(g, flameMat); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; m.renderOrder = 4; scene.add(m);
}
function buildHearth(parent, x, y, z, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); addBox(g, 2.5, 1.5, 0.7, 0x8794ab, 0, 0.75, 0, { tex: 'stone', uv: 2 }); addBox(g, 1.3, 0.95, 0.12, 0x1a1412, 0, 0.55, 0.31); addBox(g, 2.8, 0.14, 0.9, 0xa4672f, 0, 1.57, 0.05, { tex: 'wood' }); addBox(g, 1.7, 1.7, 0.6, 0x8794ab, 0, 2.45, -0.04, { tex: 'stone', uv: 2 });
  [0.35, -0.3].forEach((r, i) => addCyl(g, 0.09, 0.1, 1.0, 8, 0x5b3417, 0, 0.18 + i * 0.12, 0.42, { rz: Math.PI / 2, ry: r })); addFlame(g, 0, 0.16, 0.45, 0.72, 0.86); addBox(g, 0.8, 0.05, 0.16, 0xff7a2a, 0, 0.2, 0.44, { emissive: 0xff4a10, emissiveIntensity: 1.6, cast: false });
  const halo = addHalo(g, 0, 0.6, 0.6, 2.2, fireGlow, 0.6); animated.push({ type: 'hearth', halo }); [-0.8, 0, 0.8].forEach((k, i) => { addBox(g, 0.2, 0.42, 0.1, [0xd92d2d, 0x2f8a56, 0xd92d2d][i], k, 1.28, 0.44); addBox(g, 0.24, 0.1, 0.12, 0xf6f8fc, k, 1.47, 0.44); addBox(g, 0.28, 0.12, 0.12, [0xd92d2d, 0x2f8a56, 0xd92d2d][i], k + 0.06, 1.08, 0.45); }); return g;
}
