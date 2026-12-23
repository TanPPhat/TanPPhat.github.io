'use strict';
// =========================================================
// 12. CHRISTMAS NIGHT: countdown, fireworks, Santa's sleigh
//     Runs on the village clock: gathering from 23:56 on 24 December, the show at 00:00:00 sharp,
//     small shows on the hour from 18:00 to 22:00 on 24 and 25 December, and New Year at 00:00 on 1 January.
//     Every spark is computed on the graphics card from its birth time, so a full sky costs one draw call.
// =========================================================
const FW_N = COARSE ? 11000 : 26000, fwU = { t: { value: 0 }, px: { value: 600 } };
const fwGeo = new THREE.BufferGeometry(), fwA = {}; let fwHead = 0, fwDirty = [1e9, -1];
for (const [k, n] of [['position', 3], ['vel', 3], ['col', 3], ['d1', 4], ['d2', 4]]) { const a = new THREE.BufferAttribute(new Float32Array(FW_N * n), n); a.setUsage(THREE.DynamicDrawUsage); fwGeo.setAttribute(k, a); fwA[k] = a; } // d1: birth, life, size, drag; d2: gravity, lag, twinkle, end tint
fwA.d1.array.fill(-999);
const fwPts = new THREE.Points(fwGeo, new THREE.ShaderMaterial({ uniforms: fwU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `uniform float t, px; attribute vec3 vel, col; attribute vec4 d1, d2; varying vec3 vC; varying float vA;
    void main() { float age = t - d1.x - d2.y, u = (t - d1.x) / d1.y; if (age < 0.0 || u > 1.0 || t < d1.x) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
      float k = d1.w, e = (1.0 - exp(-k * age)) / k; vec3 p = position + vel * e; p.y -= d2.x * (age - e) / k; // drag and gravity, solved exactly
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float fade = pow(1.0 - u, 1.3), tw = d2.z > 0.0 ? mix(1.0, step(0.45, fract(sin(floor(t * 17.0 + d2.z * 91.0) * 12.9898 + d2.z * 78.233) * 43758.5453)), smoothstep(0.35, 0.6, u)) : 1.0;
      vC = mix(col, vec3(1.0, 0.86, 0.62), smoothstep(0.25, 1.0, u) * d2.w) + vec3(0.9) * exp(-u * 26.0); vA = fade * tw; gl_PointSize = clamp(d1.z * px / -mv.z, 1.6, 42.0); }`,
  fragmentShader: `varying vec3 vC; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float c = exp(-r * r * 9.0), g = exp(-r * r * 2.6) * 0.32 * (1.0 - r); gl_FragColor = vec4(vC * (c * 1.5 + g) * vA + vec3(c * c * 0.5 * vA), 1.0); }` }));
fwPts.frustumCulled = false; fwPts.raycast = NO_HIT; fwPts.visible = false; fwPts.renderOrder = 5; scene.add(fwPts);
let fwUntil = 0; const fwC = new THREE.Color(), FWC = { red: 0xff3222, green: 0x2dff5a, gold: 0xffb22e, white: 0xf4f6ff, ice: 0x55c8ff, pink: 0xff5aa8, violet: 0xa45aff };
function spark(x, y, z, vx, vy, vz, c, birth, life, size, drag, grav, lag = 0, tw = 0, tint = 0.6) {
  const i = fwHead; fwHead = (fwHead + 1) % FW_N; fwA.position.array.set([x, y, z], i * 3); fwA.vel.array.set([vx, vy, vz], i * 3); fwA.col.array.set([c.r, c.g, c.b], i * 3); fwA.d1.array.set([birth, life, size, drag], i * 4); fwA.d2.array.set([grav, lag, tw, tint], i * 4);
  fwDirty[0] = Math.min(fwDirty[0], i); fwDirty[1] = Math.max(fwDirty[1], i); fwUntil = Math.max(fwUntil, birth + life);
}
const dust = (n, k = 1) => COARSE ? Math.round(n * 0.55 * k) : Math.round(n * k);
const BURST = {
  ball(x, y, z, T, c, c2, k) { const n = dust(170), v = 15 * k; for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - h * h), a = i * 2.39996, w = v * between(0.92, 1.06); const life = between(1.9, 2.5); for (let l = 0; l < 6; l++) spark(x, y, z, Math.cos(a) * r * w, h * w, Math.sin(a) * r * w, c, T, life, 0.95 - l * 0.12, 1.5, 3.6, l * 0.03, i % 3 === 0 ? rnd() : 0); } for (let i = 0, m = dust(60); i < m; i++) { const h = rnd() * 2 - 1, r = Math.sqrt(1 - h * h), a = rnd() * TAU, w = v * 0.45; spark(x, y, z, Math.cos(a) * r * w, h * w, Math.sin(a) * r * w, c2, T, between(1.4, 2.1), 0.85, 1.6, 3.2, 0, rnd()); } },
  ring(x, y, z, T, c, c2, k) { const tx = between(-0.9, 0.9), tz = between(-0.5, 0.5), n = dust(84); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = 17 * k, px = Math.cos(a) * w, pz = Math.sin(a) * w; for (let l = 0; l < 6; l++) spark(x, y, z, px, px * tx * 0.5 + pz * (0.6 + tz), pz * 0.8, c, T, 2.3, 1.0 - l * 0.12, 1.4, 3.2, l * 0.03); } BURST.ball(x, y, z, T, c2, FW.white, k * 0.5); },
  willow(x, y, z, T, c, c2, k) { const n = dust(96); for (let i = 0; i < n; i++) { const h = 1 - 1.7 * (i + 0.5) / n, r = Math.sqrt(Math.max(0, 1 - h * h)), a = i * 2.39996, w = 13.5 * k * between(0.8, 1.1), life = between(3.3, 4.3); for (let l = 0; l < 13; l++) spark(x, y, z, Math.cos(a) * r * w, h * w + 2, Math.sin(a) * r * w, FW.gold, T, life, 0.85 - l * 0.05, 1.05, 5.2, l * 0.055, l > 6 ? rnd() : 0, 0.9); } },
  crackle(x, y, z, T, c, c2, k) { BURST.ball(x, y, z, T, c, c2, k * 0.85); for (let i = 0, n = dust(150); i < n; i++) { const h = rnd() * 2 - 1, r = Math.sqrt(1 - h * h), a = rnd() * TAU, d = between(5, 11) * k, b = T + between(0.9, 1.8); spark(x + Math.cos(a) * r * d, y + h * d - 2.2, z + Math.sin(a) * r * d, between(-2, 2), between(-2, 1), between(-2, 2), FW.white, b, between(0.25, 0.7), 0.85, 2, 2, 0, rnd(), 0); } },
  shape(x, y, z, T, pts, k) { for (const [px, py, c, s = 1] of pts) for (let l = 0; l < 2; l++) spark(x, y, z, px * k * 2.6, py * k * 2.6, between(-0.4, 0.4), c, T, between(2.8, 3.3), (1.15 - l * 0.35) * s, 2.6, 1.1, l * 0.05, 0, 0.15); },
  heart(x, y, z, T, c, c2, k) { const p = []; for (let i = 0, n = dust(90, 1.2); i < n; i++) { const a = i / n * TAU, X = 16 * Math.pow(Math.sin(a), 3), Y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); p.push([X * 0.56, Y * 0.56 + 1, FW.red], [X * 0.36, Y * 0.36 + 0.6, FW.pink, 0.8]); } BURST.shape(x, y, z, T, p, k); },
  star(x, y, z, T, c, c2, k) { const p = [], n = 5; for (let i = 0; i < n * 2; i++) { const R = j => j % 2 ? 4 : 10, A = j => j / (n * 2) * TAU + Math.PI / 2; for (let q = 0; q < 10; q++) { const u = q / 10; p.push([lerp(Math.cos(A(i)) * R(i), Math.cos(A(i + 1)) * R(i + 1), u), lerp(Math.sin(A(i)) * R(i), Math.sin(A(i + 1)) * R(i + 1), u), FW.gold]); } } BURST.shape(x, y, z, T, p, k); },
  tree(x, y, z, T, c, c2, k) { const p = [], line = (x0, y0, x1, y1, col, n) => { for (let i = 0; i <= n; i++) p.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n), col]); }; [[10, 4.5, 3], [4.5, 6.8, -2.6], [-1, 9, -8.6]].forEach(([top, w, bot], i) => { line(i ? -w * 0.32 : 0, i ? top - 2.6 : top, -w, bot, FW.green, 11); line(i ? w * 0.32 : 0, i ? top - 2.6 : top, w, bot, FW.green, 11); line(-w, bot, w, bot, FW.green, 12); }); line(-1, -8.6, -1, -11, FW.gold, 4); line(1, -8.6, 1, -11, FW.gold, 4); for (let i = 0; i < 18; i++) { const Y = between(-7.6, 6.5), w = (8 - Y) * 0.4; p.push([between(-w, w), Y, [FW.red, FW.gold, FW.ice][i % 3], 1.3]); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, R = i % 2 ? 0.7 : 1.9; p.push([Math.cos(a) * R, 11.6 + Math.sin(a) * R, FW.gold, 1.4]); } BURST.shape(x, y, z, T, p, k); }
};
const FW = {}; for (const k in FWC) FW[k] = lin(FWC[k]);
const fwQueue = []; // things that happen later: flashes and bangs
function launch(x, z, h, type, c, c2, k = 1, at = time, dx = between(-3, 3)) {
  const y0 = terrainY(x, z) + 0.5, T = 1.25 + h * 0.011, n = dust(46); for (let i = 0; i < n; i++) { const u = i / n, e = 1 - (1 - u) * (1 - u); spark(x + dx * u, y0 + (h - y0) * e, z, between(-0.35, 0.35), -1.2, between(-0.35, 0.35), FW.gold, at + u * T, between(0.35, 0.75), 0.7 * (1 - u * 0.4), 1.5, 1, 0, 0, 0.8); }
  BURST[type](x + dx, h, z, at + T, c, c2, k); fwQueue.push({ t: at + T, c: type === 'willow' ? FW.gold : c, k, d: Math.hypot(x + dx - cam.at.x, h, z - cam.at.z) }); fwPts.visible = true;
}
function bang(k, delay) { // a soft, distant boom, only when the visitor has turned sound on
  if (!soundReady()) return; const audio = music.ctx, s = audio.currentTime + delay, len = 1.3, b = bang.buf || (bang.buf = (() => { const q = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = q.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7); return q; })()), n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(900, s); f.frequency.exponentialRampToValueAtTime(90, s + 0.6); g.gain.value = 0.2 * k; n.connect(f); f.connect(g); g.connect(music.fx); n.start(s);
}
// ---- Santa's sleigh
const SLEIGH = (() => {
  const g = new THREE.Group(); g.userData.dyn = true; g.visible = false; g.scale.setScalar(1.7); g.rotation.order = 'YXZ'; scene.add(g); const S = new Sculpt(), R = 0xb3202a, G = 0xf0c04a;
  S.box(1.3, 0.16, 2.3, R, 0, 0.55, 0, 0.06).box(1.3, 0.75, 0.16, R, 0, 0.95, -1.1, 0.07, { rx: -0.2 }).box(0.12, 0.55, 2.0, shade(R, 0.8), 0.62, 0.85, -0.1, 0.05).box(0.12, 0.55, 2.0, shade(R, 0.8), -0.62, 0.85, -0.1, 0.05).box(1.3, 0.6, 0.14, R, 0, 0.85, 1.1, 0.06, { rx: 0.35 }).box(1.44, 0.07, 0.2, G, 0, 1.33, -1.18, 0.03).box(0.16, 0.06, 2.1, G, 0.62, 1.15, -0.1, 0.03).box(0.16, 0.06, 2.1, G, -0.62, 1.15, -0.1, 0.03);
  [-0.55, 0.55].forEach(x => { S.box(0.09, 0.09, 2.9, G, x, 0.12, 0.1, 0.04).add(new THREE.TorusGeometry(0.3, 0.045, 8, 12, 2.4), G, x, 0.42, 1.52, { ry: Math.PI / 2, rz: 0, rx: Math.PI }); [-0.7, 0.7].forEach(z => S.box(0.07, 0.42, 0.07, G, x, 0.33, z, 0.02)); });
  S.ball(0.52, 0.62, 0.5, 0x8a5a30, 0, 1.25, -0.75).ball(0.16, 0.2, 0.16, 0x7a4c26, 0, 1.92, -0.75).box(0.4, 0.36, 0.4, 0x2f8a56, 0.3, 1.6, -0.35, 0.03).box(0.42, 0.38, 0.09, 0xffe08a, 0.3, 1.6, -0.35, 0.02).box(0.34, 0.3, 0.34, 0x2f6fde, -0.34, 1.5, -0.3, 0.03).box(0.36, 0.32, 0.08, 0xffffff, -0.34, 1.5, -0.3, 0.02);
  S.box(0.62, 0.75, 0.46, 0xd3242e, 0, 1.12, 0.32, 0.16).box(0.66, 0.12, 0.5, 0x1b1410, 0, 0.98, 0.32, 0.04).ball(0.23, 0.24, 0.23, 0xf4cda8, 0, 1.68, 0.36).ball(0.22, 0.24, 0.14, 0xf8f8f6, 0, 1.55, 0.47).ball(0.05, 0.05, 0.05, 0xeaa088, 0, 1.7, 0.6).ball(0.024, 0.03, 0.02, 0x15110f, 0.09, 1.76, 0.56).ball(0.024, 0.03, 0.02, 0x15110f, -0.09, 1.76, 0.56).box(0.5, 0.12, 0.5, 0xf8f8f6, 0, 1.84, 0.34, 0.05).add(cone(0.23, 0.5, 12), 0xd3242e, 0, 2.1, 0.3, { rx: -0.3 }).ball(0.08, 0.08, 0.08, 0xf8f8f6, 0, 2.32, 0.2).box(0.15, 0.15, 0.55, 0xd3242e, 0.34, 1.3, 0.55, 0.06, { rx: 0.2 }).box(0.15, 0.15, 0.55, 0xd3242e, -0.34, 1.3, 0.55, 0.06, { rx: 0.2 });
  const m = S.mesh(g); m.castShadow = false; m.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x3a2a1c, fog: false }); m.raycast = NO_HIT; const reins = new Sculpt(); [-0.42, 0.42].forEach(x => reins.box(0.025, 0.025, 6.6, 0x6b4423, x, 1.12, 4.0, 0.01)); reins.mesh(g).raycast = NO_HIT;
  const deer = []; for (let i = 0; i < 6; i++) { const r = quad({ leg: 0.78, bw: 0.42, bh: 0.48, bl: 1.12, neck: 0.55, head: 0.3, snout: 0.6, fur: 0x8a6f55, belly: 0xb9a58c, mane: 0xe9e0d0, sock: 0x4d3c2e, antler: 1.1, collar: 0xf0c04a, nose: i === 4 ? 0xff2a1a : 0x17120f, s: 1 }); scene.remove(r.root); g.add(r.root); deer.push({ rig: r, x: i % 2 ? 0.55 : -0.55, z: 2.9 + Math.floor(i / 2) * 1.9, y: 0, yaw: 0, v: 5.4, ph: i * 0.17, seed: i, state: 'move' }); }
  { const nose = addHalo(g, -0.55, 1.75, 7.8, 1.3, warmGlow, 0.9); nose.material.color.setHex(0xff5038); } addHalo(g, 0, 1.4, 0, 4.4, warmGlow, 0.3); return { g, deer, t: -1 };
})();
function flySleigh(from = 0) { SLEIGH.real = show12.on; SLEIGH.t = from; SLEIGH.g.visible = true; fest.sleigh = true; }
const SLEIGH_LEN = 24, sleighAt = u => { const a = lerp(-1.25, 1.25, u); return new THREE.Vector3(Math.sin(a) * 74, 33 + Math.sin(u * Math.PI) * 9 + Math.sin(u * 14) * 1.2, -4 - Math.cos(a) * 34); };
function updateSleigh(dt, t) {
  const S = SLEIGH; if (S.t < 0) return; S.t += dt; const u = S.t / SLEIGH_LEN; if (u >= 1) { S.t = -1; S.g.visible = false; fest.sleigh = false; return; } const p = sleighAt(u), q = sleighAt(Math.min(1, u + 0.01)); S.g.position.copy(p); S.g.rotation.set(-Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) * 0.8, Math.atan2(q.x - p.x, q.z - p.z), 0); S.g.scale.setScalar(1.7 * smooth(clamp(Math.min(u, 1 - u) * 12, 0, 1)) + 0.001);
  for (const d of S.deer) { poseQuad(d, dt, t); d.rig.root.position.y = Math.sin(t * 7 + d.seed) * 0.09; } S.e = (S.e || 0) + dt * (COARSE ? 30 : 70); while (S.e > 1) { S.e--; spark(p.x + between(-1, 1), p.y + between(-0.4, 0.9), p.z + between(-1, 1), between(-1, 1), between(-1.4, 0.2), between(-1, 1), rnd() < 0.7 ? FW.gold : FW.white, t, between(1.2, 2.8), between(0.3, 0.6), 0.8, 0.6, 0, rnd(), 0.4); } fwPts.visible = true;
}

// ---- the running order
const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, hash = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
const show12 = { on: false, t: 0, list: [], end: 0, played: '', rang: false, key: '' }, TYPES = ['ball', 'ball', 'ring', 'willow', 'crackle'], PAIRS = [['red', 'gold'], ['green', 'white'], ['gold', 'red'], ['ice', 'white'], ['pink', 'gold'], ['violet', 'ice'], ['white', 'red']];
// key: everybody watching the same show gets the same rockets in the same order. from: seconds already gone, for somebody who joins late
function startShow(big, key = String(villageNow().getFullYear()), from = 0) {
  const R = seeded(hash((big ? 'big' : 'small') + key)), between = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], L = show12.list = [], add = (t, x, z, h, type, p, k) => L.push({ t, x, z, h, type, p, k, dx: between(-3, 3) }), any = (t, k = 1) => add(t, between(-46, 44), between(-66, -46), between(40, 62), pick(TYPES), pick(PAIRS), between(0.85, 1.15) * k); let t = 0;
  if (big) {
    [-30, -10, 12, 32].forEach((x, i) => add(0.05 + i * 0.12, x, -50, 46 + (i % 2) * 8, 'ball', PAIRS[i % 3], 1.15)); add(2.2, 0, -56, 58, 'willow', PAIRS[2], 1.35); add(5.6, -24, -52, 50, 'tree', PAIRS[1], 1.25); add(6.0, 26, -52, 50, 'star', PAIRS[2], 1.05); for (t = 9; t < 20; t += between(0.6, 1.1)) any(t); add(21, 2, -52, 54, 'heart', PAIRS[0], 1.45); for (t = 24; t < 40; t += between(0.55, 1.0)) any(t); add(41, -26, -52, 52, 'heart', PAIRS[0], 1.05); add(41.3, 28, -52, 52, 'tree', PAIRS[1], 1.15); for (t = 45; t < 60; t += between(0.45, 0.85)) any(t); for (t = 61; t < 69; t += 0.24) any(t, 1.1); for (let i = 0; i < 7; i++) add(70 + i * 0.1, -42 + i * 14, -54, 58, 'willow', PAIRS[2], 1.3);
    show12.end = 77; show12.fly = 9;
  } else { for (t = 0; t < 34; t += between(0.9, 1.9)) any(t); add(12, 0, -54, 52, pick(['heart', 'tree', 'star']), PAIRS[0], 1.2); for (t = 35; t < 40; t += 0.4) any(t); show12.end = 46; show12.fly = 15; }
  L.sort((a, b) => a.t - b.t); while (L.length && L[0].t < from) L.shift(); if (from > show12.fly) show12.fly = 0; show12.on = true; show12.t = from; show12.big = big; show12.key = key; fest.show = true; fest.cheer = big ? 9 : 3; lookUp(3.4); if (big && from < 20) playSong(new Date(villageNow()).getMonth() === 11 ? 'wish' : 'auld');
}
// tilt the camera to the sky, unless the visitor is steering; put it back afterwards
function lookUp(t) { if (time - (cam.touched === undefined ? -99 : cam.touched) < 6 || cam.indoor) return; if (!show12.back) show12.back = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.wantDist }; if (!upClose()) cam.wantDist = clamp(cam.wantDist, 16, 34); cam.tween = { yaw: 0.02, pitch: camera.aspect < 0.8 ? -0.42 : -0.3, t }; }
function lookDown() { const b = show12.back; show12.back = null; if (b && cam.pitch < 0.08 && !cam.tween) { cam.tween = { yaw: b.yaw, pitch: b.pitch, t: 3 }; if (!upClose()) cam.wantDist = Math.max(7, b.dist); } }
const countEl = document.getElementById('count'); let countTxt = '', countT = 0;
function banner(html, secs = 1.2, small = false) { countT = secs; if (html !== countTxt) { countTxt = html; countEl.innerHTML = html; countEl.classList.toggle('small', small); } countEl.classList.add('show'); }
function updateFest(dt, t) {
  const d = villageNow(), y = d.getFullYear(), noel = (new Date(d.getMonth() === 11 && d.getDate() > 25 ? y + 1 : y, 11, 25) - d) / 1000, ny = (new Date(d.getMonth() === 0 && d.getDate() === 1 ? y : y + 1, 0, 1) - d) / 1000, left = Math.abs(noel) < Math.abs(ny) ? noel : ny, xmas = left === noel, key = (xmas ? 'noel' : 'ny') + y + d.getMonth() + d.getDate() + d.getHours();
  fest.left = left; fest.gather = left < 210 && left > -3 || show12.on && show12.big; fest.cheer = Math.max(0, fest.cheer - dt); const cine = show12.on || left > 0 && left < 12; if (cine !== show12.cine) { show12.cine = cine; document.body.classList.toggle('cinema', cine); }
  if (left > 0 && left <= 10.05) { const n = Math.ceil(left - 0.05); if (n > 0) banner(String(n), 1.3); if (n !== show12.n) { show12.n = n; chime(n > 3 ? 330 : 392, 0.05); if (n === 4) lookUp(5); } } else show12.n = 0;
  if (left > 0) { show12.rang = false; if (show12.on && show12.big) { show12.on = false; show12.list.length = 0; fest.show = false; } } // the clock was moved to before midnight: drop the old show so the next midnight gets its own
  if (left <= 0 && left > -300 && !show12.rang && (!show12.on || !show12.big)) { show12.rang = true; const late = net.guest ? -left : 0; if (late < 76) startShow(true, key.slice(0, xmas ? 8 : 6), late); if (late < 6) banner(xmas ? 'GIÁNG SINH AN LÀNH!<small>TanPPhat chúc bạn một mùa Noel ấm áp 🎄</small>' : 'CHÚC MỪNG NĂM MỚI ' + (d.getFullYear()) + '!<small>Năm mới bình an nha 🎆</small>', 5.6, true); }
  if (!show12.on && d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25) && d.getHours() >= 18 && d.getHours() <= 22 && d.getMinutes() === 0 && show12.played !== key) { show12.played = key; startShow(false, key); }
  { const m = d.getMinutes(), s = d.getSeconds(), k = key + ':' + m; if (!show12.on && SLEIGH.t < 0 && s < 20 && (left > 240 || left < -120) && show12.flown !== k && (herd().length ? m % 5 === 0 : m === 30)) { show12.flown = k; flySleigh(s > 2 ? s : 0); } } // Santa practises: every hour at half past, and every five minutes while there is somebody new in his team
  if (show12.back && !show12.on && !(left > 0 && left < 12) && !cam.tween) lookDown();
  if (countT > 0 && (countT -= dt) <= 0) { countEl.classList.remove('show'); countTxt = ''; }
  const S = show12; if (S.on) {
    S.t += dt; while (S.list.length && S.list[0].t <= S.t) { const e = S.list.shift(); launch(e.x, e.z, e.h, e.type, FW[e.p[0]], FW[e.p[1]], e.k, time, e.dx); } if (S.fly && S.t > S.fly) { S.fly = 0; flySleigh(); }
    if (S.big && S.t > 20 && S.t < 60 && fest.cheer <= 0 && rnd() < dt * 0.06) fest.cheer = 3; if (S.t > S.end) { S.on = false; fest.show = false; lookDown(); }
  }
  for (let i = fwQueue.length - 1; i >= 0; i--) if (fwQueue[i].t <= time) { const e = fwQueue[i]; fwQueue.splice(i, 1); weather.flashCol.copy(e.c); weather.flash = Math.min(1.5, weather.flash + 0.8 * e.k); bang(e.k, clamp(e.d / 340, 0.05, 0.5)); }
  fwU.t.value = time; fwU.px.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); if (fwPts.visible && time > fwUntil + 0.5 && SLEIGH.t < 0) fwPts.visible = false;
  if (fwDirty[1] >= 0) { for (const k in fwA) { const a = fwA[k]; a.updateRange.offset = fwDirty[0] * a.itemSize; a.updateRange.count = (fwDirty[1] - fwDirty[0] + 1) * a.itemSize; a.needsUpdate = true; } fwDirty = [1e9, -1]; }
}
