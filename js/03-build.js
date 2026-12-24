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

// ---- streets are centre lines with a width. The order below is the order of rank: a lane ends where a street begins
//      main: the high street, pavement and carriageway. street: paved, with kerbs. lane: trodden gravel. path: slabs from a road to a front door
const HAMLET = -50, AVENUE = -28, FOREST_Z = -31.5;
const ROADS = [
  ['main', 4.6, [[0, 19], [0, 88]]],                                                       // the high street: plaza -> gate -> promenade
  ['street', 2.8, [[-103, 90], [87, 90]]],                                                  // the promenade: harbour - station - ice park
  ['street', 2.8, [[0, 88], [0, 96]]],                                                      // the station forecourt
  ['street', 2.3, [[-24, -12], [-24, 17], [AVENUE, 26], [AVENUE, 90]]],                     // west avenue: north street - café - hamlet - promenade
  ['street', 2.6, [[-11, 9], [-24, 9]]],                                                    // plaza -> café
  ['street', 2.3, [[-47.5, -12], [-1, -12]]],                                               // north street: library - vinyl - arcade - plaza
  ['street', 2.0, [[-3, -12], [-3, -39]]],                                                // up to the workshop
  ['street', 2.6, [[14, -9], [60, -9]]],                                                    // market street
  ['street', 2.2, [[60, -9], [138, -9]]],                                                   // to the east crossing
  ['street', 2.2, [[60, -9], [60, 12]]],
  ['street', 2.3, [[17, 12], [87, 12]]],                                                    // east avenue: plaza -> ice park
  ['street', 2.3, [[87, 12], [87, 16]]],
  ['street', 2.0, [[24, 12], [24, 90]]],                                                    // lake shore
  ['street', 2.0, [[87, 62], [87, 90]]],
  ['street', 2.3, [[-103, 42], [-103, 90]]],                                                // harbour front
  ['lane', 1.8, [[-25, 21.4], [HAMLET + 3, 21.4], [HAMLET, 24.4], [HAMLET, 90]]],            // the hamlet: a loop off the avenue
  ['lane', 1.8, [[HAMLET, 90], [-45, 99], [-45, 111]]],                                     // to the south crossing
  ['lane', 1.7, [[AVENUE, 51], [HAMLET, 51]]],
  ['lane', 1.8, [[-54, FOREST_Z], [9, FOREST_Z]]],                                          // the forest road
  ['lane', 1.8, [[-54, FOREST_Z], [-54, -42.6]]],                                           // shrine
  ['lane', 1.9, [[9, FOREST_Z], [9, -52]]],                                                 // the mountain
  ['lane', 2.0, [[24, 75], [51, 75]]],                                                      // the winter fair
  ['path', 1.5, [[54.4, -9], [54.4, -13.6]]],                                               // ski hut
  ['path', 1.2, [[-4, 43.1], [-26, 43.1]]],                                                 // the alley between the tailor and the inn
  ['path', 1.5, [[-14.5, -12], [-14.5, -16]]],                                              // arcade
].map(([k, h, pts]) => ({ k, h, pts }));
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const lineD = (x, z, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segD(x, z, pts[i - 1], pts[i])); return d; };
function roadIn(R) { // marks the ground it covers, see onRoad
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of R.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  R.box = [x0 - R.h, z0 - R.h, x1 + R.h, z1 + R.h]; for (let x = Math.floor((x0 - R.h) * 2) / 2 + 0.25; x < x1 + R.h; x += 0.5) for (let z = Math.floor((z0 - R.h) * 2) / 2 + 0.25; z < z1 + R.h; z += 0.5) if (lineD(x, z, R.pts) < R.h) paveAt(x, z);
}
ROADS.forEach(roadIn);
// from a door to the road in front of it
function pathTo(x, z, fx, fz, h = 1.05) {
  for (let d = 0.4; d < 24; d += 0.25) if (onRoad(x + fx * d, z + fz * d) || onPlaza(x + fx * d, z + fz * d)) { if (d < 0.9) return; const R = { k: 'path', h, pts: [[x, z], [x + fx * (d + 0.6), z + fz * (d + 0.6)]] }; ROADS.push(R); roadIn(R); return; }
  let best = null, bd = 30; for (const R of ROADS) if (R.k !== 'path') for (let i = 1; i < R.pts.length; i++) { const [ax, az] = R.pts[i - 1], [bx, bz] = R.pts[i], L = Math.hypot(bx - ax, bz - az), t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L), 0, 1), qx = ax + (bx - ax) * t, qz = az + (bz - az) * t, d = Math.hypot(x - qx, z - qz); if (d < bd) { bd = d; best = [qx, qz]; } }
  if (best) { const R = { k: 'path', h, pts: [[x, z], [x + fx * 2.5, z + fz * 2.5], best] }; ROADS.push(R); roadIn(R); }
}
// paving, drawn last of all, when every path is known: each rank is cut out along the exact outline of the ranks above it, so nothing lies double
function buildRoads() {
  const S = 0.75, of = k => ROADS.filter(r => r.k === k), D = (L, h) => (x, z) => { let d = 9; for (const r of L) { const b = r.box; if (x < b[0] - 9 || x > b[2] + 9 || z < b[1] - 9 || z > b[3] + 9) continue; d = Math.min(d, lineD(x, z, r.pts) - (h || r.h)); } return d; };
  const plaza = (x, z) => (plazaK(x, z) - 1) * PLAZA.rz, M = of('main'), ranks = [
    { d: D(M, 2.7), L: M, y: 0.09, hex: 0x7f8ca4, tex: 'brick' }, { d: D(M, 2.95), L: M, y: 0.082, hex: 0x566178, tex: 'stone' }, { d: D(M), L: M, y: 0.075, hex: 0xaab5c6, tex: 'stone', kerb: 1 },
    { d: D(of('street')), L: of('street'), y: 0.068, hex: 0x8996ae, tex: 'brick', kerb: 1 }, { d: D(of('lane')), L: of('lane'), y: 0.058, hex: 0xb3aaa0, tex: 'stone', bank: 1 }, { d: D(of('path')), L: of('path'), y: 0.048, hex: 0xbfb6a8, tex: 'stone' }];
  const paved = (x, z) => PLATFORMS.some(p => Math.abs(x - p.cx) < p.hw + 0.1 && Math.abs(z - p.cz) < p.hd + 0.1), kerbP = [], bankP = [];
  const over = [plaza]; for (const R of ranks) {
    const P = [], U = [], seen = new Set(), up = over.slice(), top = (x, z) => up.reduce((m, f) => Math.min(m, f(x, z)), 9), y = (x, z) => terrainY(x, z) + R.y;
    const clip = (poly, key, sg) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = a[key] * sg, fb = b[key] * sg; if (fa <= 0) out.push(a); if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb), m = {}; for (const k in a) m[k] = a[k] + (b[k] - a[k]) * t; out.push(m); } } return out; };
    for (const r of R.L) for (let i = Math.floor(r.box[0] / S); i <= r.box[2] / S; i++) for (let j = Math.floor(r.box[1] / S); j <= r.box[3] / S; j++) {
      const key = i * 10000 + j; if (seen.has(key)) continue; seen.add(key); let q = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => { const x = (i + a) * S, z = (j + b) * S; return { x, z, f: R.d(x, z), g: top(x, z) + 0.1 }; }); if (q.every(v => v.f > 0) || q.every(v => v.g < 0)) continue;
      const edge = q.some(v => v.f > 0); q = clip(clip(q, 'f', 1), 'g', -1); if (q.length < 3) continue; for (let n = 1; n < q.length - 1; n++) for (const v of [q[0], q[n], q[n + 1]]) { P.push(v.x, y(v.x, v.z), v.z); U.push(v.x / 3, v.z / 3); }
      if (edge && (R.kerb || R.bank)) for (let n = 0; n < q.length; n++) { const a = q[n], b = q[(n + 1) % q.length]; if (Math.abs(a.f) < 1e-6 && Math.abs(b.f) < 1e-6 && Math.hypot(a.x - b.x, a.z - b.z) > 0.01) (R.kerb ? kerbP : bankP).push([a, b, R]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(R.hex, { tex: R.tex })); m.receiveShadow = true; m.userData.noBake = true; m.raycast = NO_HIT; scene.add(m); over.push(R.d);
  }
  // a kerb along the streets, a low bank of shovelled snow behind it; open wherever something else carries on from the edge
  const all = over.slice(), K = { P: [], C: [] }, stone = lin(0xc3cfe0), snow = lin(0xf1f6fd), grad = (f, x, z) => { const e = 0.05, gx = f(x + e, z) - f(x - e, z), gz = f(x, z + e) - f(x, z - e), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; };
  const quad = (a, b, c, d, col) => { for (const v of [a, b, c, a, c, d]) { K.P.push(...v); K.C.push(col.r, col.g, col.b); } };
  for (const [list, prof] of [[kerbP, [[0, 0.02], [0, 0.17], [0.2, 0.17], [0.24, 0.12], [0.5, 0.2], [0.85, 0.15], [1.25, -0.03]]], [bankP, [[-0.05, 0.02], [0.25, 0.14], [0.6, 0.12], [1.0, -0.03]]]]) for (const [a, b, R] of list) {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, [nx, nz] = grad(R.d, mx, mz); let open = false; for (const o of [0.15, 0.6, 1.2]) for (const s of [-0.45, 0, 0.45]) { const x = mx + nx * o - nz * s, z = mz + nz * o + nx * s; if (all.some(f => f !== R.d && f(x, z) < 0) || paved(x, z)) open = true; } if (open) continue;
    const na = grad(R.d, a.x, a.z), nb = grad(R.d, b.x, b.z), at = (v, n, [o, h]) => { const x = v.x + n[0] * o, z = v.z + n[1] * o; return [x, terrainY(x, z) + h, z]; }, fl = (b.x - a.x) * nz - (b.z - a.z) * nx > 0;
    for (let i = 1; i < prof.length; i++) { const A = at(a, na, prof[i - 1]), B = at(b, nb, prof[i - 1]), C = at(b, nb, prof[i]), E = at(a, na, prof[i]), col = list === kerbP && i < 4 ? stone : snow; fl ? quad(A, B, C, E, col) : quad(B, A, E, C, col); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.noBake = true; m.raycast = NO_HIT; scene.add(m);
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
// What stands between the camera and you is seen through: every point of a tree knows how far it is from that line. sightOn: 0 when the camera is free
const sightA = { value: new THREE.Vector3() }, sightB = { value: new THREE.Vector3() }, sightOn = { value: 0 };
pineMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, { sightA, sightB, sightOn }); sh.vertexShader = 'varying vec3 vSee;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvSee = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\n#else\nvSee = (modelMatrix * vec4(position, 1.0)).xyz;\n#endif');
  sh.fragmentShader = 'uniform vec3 sightA; uniform vec3 sightB; uniform float sightOn; varying vec3 vSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (sightOn > 0.01) { vec3 ab = sightB - sightA, ap = vSee - sightA; float u = dot(ap, ab) / max(0.01, dot(ab, ab)); if (u < 0.93) { float w = length(ap - ab * clamp(u, 0.0, 1.0)), hide = sightOn * (1.0 - smoothstep(0.55, 1.5, w)) * 0.93; vec2 g = floor(mod(gl_FragCoord.xy, 4.0)), h = floor(g * 0.5), l = mod(g, 2.0); float b = 4.0 * mod(2.0 * l.x + 3.0 * l.y, 4.0) + mod(2.0 * h.x + 3.0 * h.y, 4.0); if ((b + 0.5) / 16.0 < hide) discard; } }`);
};
function buildPine(x, z, s = 1, solid = true) { PINES.push({ x, z, s, y: terrainY(x, z), v: Math.abs(Math.round(x * 7.3 + z * 3.1)) % 3 }); if (solid) solidCircle(x, z, 1.7 * s, 'pine'); } // the lowest branches, not just the trunk
function plantForest() {
  const SEG = COARSE ? 10 : 14, kinds = [0, 1, 2].map(v => {
    const S = new Sculpt(), rr = fixedRandom(70 + v * 13), greens = [[0x1b5535, 0x205f3c, 0x276d46, 0x2e7a50, 0x36885b], [0x1a4f3a, 0x1f5a43, 0x26694e, 0x2d775a, 0x348566], [0x24583a, 0x2a6540, 0x317449, 0x398352, 0x42915c]][v]; S.add(new THREE.CylinderGeometry(0.2, 0.34, 1.5, 7), 0x5b3b25, 0, 0.7, 0);
    [[1.75, 1.75, 1.75], [1.48, 1.65, 2.6], [1.18, 1.5, 3.4], [0.88, 1.35, 4.15], [0.56, 1.2, 4.85]].forEach(([rad, h, y], i) => { // each tier has drooping, uneven branches with snow lying on top
      const tier = (R, H, dip, hex, yy) => { const g = new THREE.ConeGeometry(R, H, SEG, 1, true), P = g.attributes.position; for (let c = SEG + 1; c < P.count; c++) { const k = c === 2 * SEG + 1 ? SEG + 1 : c, o = k % 2 ? 1.06 : 0.84, j = 1 + (((k * 7 + i * 5 + v) % 5) - 2) * 0.03; P.setXYZ(c, P.getX(c) * o * j, P.getY(c) - (k % 2 ? dip : 0), P.getZ(c) * o * j); } /* the ring's last point is its first one again: bent apart, every tree had a slit down its side */ S.add(g, hex, 0, yy, 0, { ry: i * 0.7 + v }); };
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
