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
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); c.r = Math.min(1, c.r); c.g = Math.min(1, c.g); c.b = Math.min(1, c.b); return c.getHex(); };


// =========================================================
// 5. ROADS, LAMPS, TREES, SEATS, BUILDINGS
// =========================================================
const animated = [], DOORS = [], ROOFS = [], PERCHES = []; // perches: where birds may land

function road(x1, z1, x2, z2) {
  const a = Math.round(x1 / 3), b = Math.round(z1 / 3), c = Math.round(x2 / 3), d = Math.round(z2 / 3);
  for (let x = Math.min(a, c); x <= Math.max(a, c); x++) for (let z = Math.min(b, d); z <= Math.max(b, d); z++) if (![-1.4, 1.4].every(i => [-1.4, 1.4].every(k => onPlaza(x * 3 + i, z * 3 + k)))) roadSet.add(x + ',' + z);
}
road(-3, 24, 3, 72);        // the high street: plaza -> gate
road(0, 21, 0, 93);         // through the gate -> station square
road(-18, 9, -24, 9);       // plaza -> café avenue
road(-24, -12, -24, 90);    // west avenue
road(-48, -12, -3, -12);    // library - vinyl - arcade - plaza north
road(-24, -15, -24, -15);   // vinyl doorstep
road(-15, -15, -15, -15);   // arcade doorstep
road(24, 75, 51, 75);       // the winter fair
road(-24, 51, -57, 51);     // the hamlet: lane to the grandparents' gate
road(-45, 33, -45, 111);    // the hamlet lane, on to the south crossing
road(-3, -12, -3, -36);     // factory
road(15, -12, 15, -12);     // village hall doorstep
road(-3, -27, 9, -27);      // to the mountain
road(9, -27, 9, -51);
road(-54, -27, -3, -27);    // forest road
road(-54, -27, -54, -42);   // shrine gate
road(18, -9, 60, -9);       // market street -> ski mountain
road(54, -9, 54, -12);      // ski hut
road(60, -9, 60, 12);       // east lane
road(60, -9, 138, -9);      // to the east crossing
road(27, 12, 87, 12);       // east avenue: plaza -> ice park
road(87, 12, 87, 15);
road(24, 12, 24, 90);       // lake shore
road(-104, 90, 87, 90);     // south promenade: harbour - station - ice park
road(87, 63, 87, 90);
road(-105, 42, -105, 90);   // harbour front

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

const HOUSES = {}; // filled by the builder in 03c-house.js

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
