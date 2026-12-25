'use strict';

// =========================================================
// 7. PATH-FINDING
//    Grid A* with real body clearance. Roads are cheap, snow is slower, ice is a last resort,
//    so people follow the paths. A goal that cannot be stood on moves to the nearest spot that
//    can be reached; there is no "walk straight at it" fallback.
// =========================================================
const STEP = 0.6, GN = Math.floor(WORLD.size / STEP) + 1, GT = GN * GN;
const cost = new Float32Array(GT);     // 0 = blocked
const reach = new Uint8Array(GT);      // 1 = connected to the plaza
const gScore = new Float32Array(GT), from = new Int32Array(GT), seen = new Uint32Array(GT), shut = new Uint32Array(GT), crowd = new Uint32Array(GT);
let gen = 0;
const cellX = x => clamp(Math.round((x - WORLD.x0) / STEP), 0, GN - 1), cellZ = z => clamp(Math.round((z - WORLD.z0) / STEP), 0, GN - 1), posX = i => i * STEP + WORLD.x0, posZ = k => k * STEP + WORLD.z0;
const steep = new Uint8Array(GT), MAX_SLOPE = 0.72; // too steep to walk: people take the trail
const keyAt = (x, z) => cellZ(z) * GN + cellX(x);
const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142]];

function buildNav() {
  for (let k = 0; k < GN; k++) for (let i = 0; i < GN; i++) {
    const x = posX(i), z = posZ(k), rd = Math.abs(railD(x, z)); if (rd < 3.1 && !overTunnel(x, z) && !atCrossing(x, z) || seaD(x, z) > 0.2) { if (!((rd > 2 && railD(x, z) < 0) && PLATFORMS.some(p => Math.abs(x - p.cx) < p.hw - 0.1 && Math.abs(z - p.cz) < p.hd - 0.1))) { steep[k * GN + i] = 1; continue; } } // no walking on the sea or across the railway, only on what is built there and at the level crossings
    const c = clearance(x, z), t = z < -48 ? trailAt(x, z) : null, onTrail = t && t.d < t.half - 0.2; let v = 0;
    if (!onTrail && slopeAt(x, z) > MAX_SLOPE) steep[k * GN + i] = 1;
    else if (c >= NAV_R) {
      v = onRoad(x, z) || onPlaza(x, z) || onTrail ? 1 : 1.75;
      if (v > 1) for (const p of PLATFORMS) if (Math.abs(x - p.cx) < p.hw && Math.abs(z - p.cz) < p.hd) { v = 1.05; break; }
      if (isOnLake(x, z) && v > 1.1) v = 5;
      if (c < 0.85) v += 0.5; // keep off walls when there is room
    }
    cost[k * GN + i] = v;
  }
  const q = [keyAt(PLAZA.x + 4, PLAZA.z + 10)]; reach[q[0]] = 1; // flood fill from the plaza
  while (q.length) { const c = q.pop(), i = c % GN, k = (c / GN) | 0; for (let n = 0; n < 4; n++) { const a = i + NB[n][0], b = k + NB[n][1]; if (a < 0 || b < 0 || a >= GN || b >= GN) continue; const m = b * GN + a; if (cost[m] && !reach[m]) { reach[m] = 1; q.push(m); } } }
}
buildNav();

// Nearest walkable, reachable cell to a point, preferring one with a free line to it
function nearestCell(x, z) {
  const i = cellX(x), k = cellZ(z); let best = -1, bd = 1e9;
  for (let r = 0; r <= 24; r++) {
    for (let dk = -r; dk <= r; dk++) for (let di = -r; di <= r; di += (Math.abs(dk) === r ? 1 : 2 * r || 1)) {
      const a = i + di, b = k + dk; if (a < 0 || b < 0 || a >= GN || b >= GN) continue; const m = b * GN + a; if (!reach[m]) continue;
      let d = Math.hypot(posX(a) - x, posZ(b) - z); if (!segClear(posX(a), posZ(b), x, z, 0.12)) d += 5; if (d < bd) { bd = d; best = m; }
    }
    if (best >= 0 && bd < r * STEP) break;
  }
  return best;
}
function snapGoal(x, z) {
  x = clamp(x, WORLD.x0 + 1, WX1 - 1); z = clamp(z, WORLD.z0 + 1, WZ1 - 1);
  const c = nearestCell(x, z); if (c < 0) return null; const cx = posX(c % GN), cz = posZ((c / GN) | 0);
  return clearance(x, z) >= BODY_R + 0.03 && segClear(cx, cz, x, z, BODY_R + 0.02) ? { x, z, c } : { x: cx, z: cz, c };
}

const hf = [], hk = []; // binary heap
function hPush(f, k) { let i = hf.length; hf.push(f); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hk[i] = hk[p]; i = p; } hf[i] = f; hk[i] = k; }
function hPop() {
  const top = hk[0], f = hf.pop(), k = hk.pop(), n = hf.length;
  if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hf[i] = hf[c]; hk[i] = hk[c]; i = c; } hf[i] = f; hk[i] = k; }
  return top;
}
const cellCost = m => cost[m] + (crowd[m] === gen ? 7 : 0);
function lineCost(ax, az, bx, bz) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.45)); let s = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, c = cellCost(keyAt(ax + (bx - ax) * t, az + (bz - az) * t)); s += c || 9; } return s / n * l; }

// Someone squeezed (by keyboard or a shove) into a nook the coarse grid calls closed: feel the way out on a fine local grid
const flat = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2); for (let i = 1; i <= n; i++) if (steep[keyAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n)]) return false; return true; }; // no cliff between the two points
const linked = (x, z) => { const c = nearestCell(x, z); if (c < 0) return -1; const a = posX(c % GN), b = posZ((c / GN) | 0); return segClear(a, b, x, z, BODY_R - 0.08) && (steep[keyAt(x, z)] || flat(x, z, a, b)) ? c : -1; };
function escape(sx, sz) {
  const F = 0.08, W = 261, H = 130, prev = new Int32Array(W * W).fill(-2), q = [H * W + H], X = c => sx + (c % W - H) * F, Z = c => sz + (((c / W) | 0) - H) * F, cliff = steep[keyAt(sx, sz)]; prev[q[0]] = -1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (h && h % 12 === 0 && linked(X(c), Z(c)) >= 0) {
      const pts = []; for (let k = c; k !== -1; k = prev[k]) pts.push({ x: X(k), z: Z(k) }); pts.reverse(); const way = []; let i = 0;
      while (i < pts.length - 1) { let j = i + 1; while (j + 1 < pts.length && segClear(pts[i].x, pts[i].z, pts[j + 1].x, pts[j + 1].z, BODY_R - 0.08) && (cliff || flat(pts[i].x, pts[i].z, pts[j + 1].x, pts[j + 1].z))) j++; way.push(pts[j]); i = j; }
      return way;
    }
    const i = c % W, k = (c / W) | 0;
    for (let n = 0; n < 4; n++) { const a = i + NB[n][0], b = k + NB[n][1], m = b * W + a; if (a < 0 || b < 0 || a >= W || b >= W || prev[m] !== -2) continue; prev[m] = clearance(X(m), Z(m)) >= BODY_R - 0.08 && (cliff || !steep[keyAt(X(m), Z(m))]) ? c : -3; if (prev[m] === c) q.push(m); }
  }
  return null;
}

// people: actors standing still right now; the route bends around them
function findPath(sx, sz, goal, people = EMPTY) {
  let lead = EMPTY; if (linked(sx, sz) < 0) { lead = escape(sx, sz); if (!lead) return null; const e = lead[lead.length - 1]; sx = e.x; sz = e.z; }
  gen++; const s = nearestCell(sx, sz), t = goal.c; if (s < 0) return null;
  for (const p of people) { const i = cellX(p.x), k = cellZ(p.z); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= 5 && i + a >= 0 && i + a < GN && k + b >= 0 && k + b < GN) crowd[(k + b) * GN + i + a] = gen; }
  const ti = t % GN, tk = (t / GN) | 0;
  const hw = Math.hypot(ti - s % GN, tk - ((s / GN) | 0)) > 90 ? 1.2 : 1.02; // long trips aim harder at the goal
  hf.length = hk.length = 0; gScore[s] = 0; seen[s] = gen; from[s] = -1; hPush(0, s); let ok = false;
  while (hf.length) {
    const c = hPop(); if (shut[c] === gen) continue; if (c === t) { ok = true; break; } shut[c] = gen; const i = c % GN, k = (c / GN) | 0;
    for (let n = 0; n < 8; n++) {
      const a = i + NB[n][0], b = k + NB[n][1]; if (a < 0 || b < 0 || a >= GN || b >= GN) continue; const m = b * GN + a; if (!cost[m] || shut[m] === gen) continue;
      if (n > 3 && (!cost[k * GN + a] || !cost[b * GN + i])) continue; // never squeeze through a corner
      const g = gScore[c] + NB[n][2] * STEP * (cellCost(m) + cellCost(c)) / 2; if (seen[m] === gen && g >= gScore[m]) continue;
      gScore[m] = g; seen[m] = gen; from[m] = c; hPush(g + Math.hypot(a - ti, b - tk) * STEP * hw, m);
    }
  }
  if (!ok) return null;
  const pts = [{ x: goal.x, z: goal.z }]; for (let c = t; c !== -1; c = from[c]) pts.push({ x: posX(c % GN), z: posZ((c / GN) | 0) }); pts.reverse();
  pts[0] = { x: sx, z: sz };
  // string-pulling: drop waypoints while the straight line is walkable and not dearer than the route
  const out = []; let i = 0; while (i < pts.length - 1) {
    let j = i + 1, run = lineCost(pts[i].x, pts[i].z, pts[j].x, pts[j].z);
    while (j + 1 < pts.length) { run += lineCost(pts[j].x, pts[j].z, pts[j + 1].x, pts[j + 1].z); if (!segClear(pts[i].x, pts[i].z, pts[j + 1].x, pts[j + 1].z, NAV_R - 0.03) || lineCost(pts[i].x, pts[i].z, pts[j + 1].x, pts[j + 1].z) > run * 1.02 + 0.05) break; j++; }
    out.push(pts[j]); i = j;
  }
  return lead.length ? lead.concat(out) : out;
}

// Give every seat a reachable approach point, and settle every spot onto walkable ground
const badPlaces = [];
for (const s of SPOTS) { const g = snapGoal(s.x, s.z); if (!g || Math.hypot(g.x - s.x, g.z - s.z) > 0.35) badPlaces.push(s.tag + ' ' + s.x + ',' + s.z); if (g) { s.x = g.x; s.z = g.z; } }
for (const s of SEATS) {
  let best = null, bs = 1e9;
  for (let i = 0; i < 24; i++) for (const r of [0.95, 1.1, 1.3]) {
    const a = i / 24 * TAU, x = s.x + Math.sin(s.yaw + a) * r, z = s.z + Math.cos(s.yaw + a) * r; if (clearance(x, z) < NAV_R - 0.03) continue; const g = snapGoal(x, z); if (!g || Math.hypot(g.x - x, g.z - z) > 0.05) continue;
    const back = Math.abs(wrapAngle(a)) > 2.2 ? 2 : 0, sc = r + back + (cost[g.c] > 2 ? 0.5 : 0); if (sc < bs) { bs = sc; best = g; }
  }
  if (best) s.ap = { x: best.x, z: best.z }; else badPlaces.push('seat ' + s.tag + ' ' + s.x + ',' + s.z);
}

// =========================================================
// 8. WALKING: follow the path, steer around people, never enter a solid
// =========================================================
const actors = []; // player + villagers
const simStats = { repath: 0, sidestep: 0, navFail: 0, short: [], done: {}, failed: {} };
const moving = o => (o.nav && !o.chat) || o.drive || o.isFriend && o.sp > 0.3;
const still = me => actors.filter(o => o !== me && !moving(o) && !o.anchored && o.sp < 0.3 && dist2D(o, me) < 30);

function goTo(a, x, z, speed) {
  const g = snapGoal(x, z), path = g && findPath(a.x, a.z, g, still(a)); if (!path) { a.nav = null; return false; }
  a.nav = { goal: g, path, i: 0, speed, best: 1e9, idle: 0, tries: 0, look: 0, failed: false }; return true;
}
const stopNav = a => { a.nav = null; };

const girth = o => 0.18 + 0.22 * (o.rig ? o.rig.size : 1);    // how much room somebody takes: a toddler needs far less than a grown-up
const pushy = o => !!(o.nav && !o.chat && o.nav.idle > 0.45); // stuck behind someone who just stands there: "excuse me", and they shuffle aside
const FAN = [0, -0.35, 0.35, -0.75, 0.75, -1.15, 1.15, -1.6, 1.6];
// Pick the heading that stays closest to the wanted one without hitting a person or a solid
function steer(a, dir, v) {
  const near = []; for (const o of actors) { if (o === a) continue; const dx = o.x - a.x, dz = o.z - a.z; if (dx * dx + dz * dz < 16) near.push(o); }
  if (!near.length) return { dir, v };
  let best = null, bc = 1e9; const ga = girth(a), hurry = pushy(a);
  for (const k of [1, 0.4]) for (const off of FAN) {
    const d = dir + off, vx = Math.sin(d) * v * k, vz = Math.cos(d) * v * k; let c = Math.abs(off) * 0.9 + (off > 0 ? 0.12 : 0) + (1 - k) * 1.1; // small bias: everyone passes on the same side
    for (const o of near) {
      const px = o.x - a.x, pz = o.z - a.z, rx = vx - o.vx, rz = vz - o.vz, rr = rx * rx + rz * rz, R = (o.anchored ? 0.9 : hurry && !moving(o) ? 0.72 : 1.22) * (ga + girth(o)), d0 = Math.hypot(px, pz); if (d0 < 0.01) continue;
      const t = rr > 0.01 ? clamp((px * rx + pz * rz) / rr, 0, 1.7) : 0, m = Math.hypot(px - rx * t, pz - rz * t); if (m < R) c += (R - m) / R * (2.1 - t) * 3.2; if (d0 < R && px * vx + pz * vz > 0) c += 1.5;
    }
    if (c < bc && off !== 0 && !segClear(a.x, a.z, a.x + vx * 0.4, a.z + vz * 0.4, BODY_R - 0.02)) c += 6;
    if (c < bc) { bc = c; best = { dir: d, v: v * k }; }
  }
  return bc > 3.4 ? { dir, v: 0 } : best; // boxed in: wait a moment
}

// ---- the one house with stairs. deck: 0 on the ground, 1 on the stairs, 2 upstairs
const deckY = a => a.deck === 2 ? LOFT.y1 : lerp(LOFT.y1, LOFT.y0, clamp((LOFT.local(a.x, a.z)[1] - LOFT.zt) / (LOFT.zf - LOFT.zt), 0, 1));
function climb(a, x, z, high) {
  const [u0, v0] = LOFT.local(a.x, a.z), [u, v] = LOFT.local(x, z), m = BODY_R, on = u0 > LOFT.x0 + 0.05 && u0 < LOFT.x1 - 0.05;
  if (!a.deck) { if (on && v0 >= LOFT.zf - 0.1 && v < v0 - 1e-4 && v < LOFT.zf + m + 0.06) a.deck = 1; else return resolveSolids(x, z, m, high); }
  if (a.deck === 2) { if (on && v > LOFT.zt && v > v0) a.deck = 1; else { const p = resolveSolids(x, z, m, 0, LOFT.solids), q = LOFT.local(p.x, p.z); if (q[1] > LOFT.zt && q[0] < LOFT.x1 + 0.1) return LOFT.world(q[0], LOFT.zt); return p; } }
  if (v > LOFT.zf + m + 0.08) { a.deck = 0; a.floor = null; } else if (v < LOFT.zt - 0.02) a.deck = 2; return LOFT.world(clamp(u, LOFT.x0 + m, LOFT.x1 - m), v);
}
function loftPath(ax, az, g) { // upstairs: from doorway to doorway, whatever can be seen from where
  const N = [{ x: ax, z: az }, ...LOFT.nodes, g], see = (a, b) => { const n = Math.ceil(dist2D(a, b) / 0.2); for (let i = 1; i < n; i++) { const x = lerp(a.x, b.x, i / n), z = lerp(a.z, b.z, i / n), p = resolveSolids(x, z, BODY_R - 0.05, 0, LOFT.solids); if (Math.hypot(p.x - x, p.z - z) > 0.01) return false; } return true; }, D = N.map(() => 1e9), P = [], done = new Set(); D[0] = 0;
  for (;;) { let c = -1; N.forEach((_, i) => { if (!done.has(i) && D[i] < 1e9 && (c < 0 || D[i] < D[c])) c = i; }); if (c < 0) return null; if (c === N.length - 1) break; done.add(c); N.forEach((q, i) => { const d = D[c] + dist2D(N[c], q); if (!done.has(i) && d < D[i] && see(N[c], q)) { D[i] = d; P[i] = c; } }); }
  const out = []; for (let i = N.length - 1; i > 0; i = P[i]) out.unshift(N[i]); return out;
}
function goLoft(a, x, z, speed) { // to a place upstairs, from upstairs or from the foot of the stairs
  const p = resolveSolids(x, z, BODY_R + 0.02, 0, LOFT.solids), way = a.deck === 2 ? loftPath(a.x, a.z, p) : loftPath(LOFT.top.x, LOFT.top.z, p); if (!way) return false; a.nav = { goal: p, path: [p], i: 0, speed, best: 1e9, idle: 0, tries: 0, look: 9, failed: false, up: true, way: a.deck === 2 ? way : [LOFT.top, ...way] }; return true;
}
function loftStep(a, nav, dt) { // one step along such a way; anything downstairs begins with the stairs
  if (!nav.way) { const top = LOFT.nodes[0], w = a.deck === 2 ? loftPath(a.x, a.z, { x: top.x, z: top.z }) || [top] : []; nav.way = [...w, LOFT.foot]; }
  while (nav.way.length && dist2D(a, nav.way[0]) < (nav.way.length > 1 ? 0.3 : 0.14)) nav.way.shift(); if (!nav.way.length) { if (nav.up) a.nav = null; return null; }
  nav.idle = a.sp < 0.2 ? nav.idle + dt : 0; if (nav.idle > 2) { a.nav = null; return null; } const w = nav.way[0], d = dist2D(a, w), v = Math.min(nav.speed, 4, d / Math.max(dt, 0.001), nav.way.length > 1 ? 9 : 0.8 + d * 3); return [(w.x - a.x) / d * v, (w.z - a.z) / d * v];
}
function walkActor(a, dt) {
  if (a.deck) { if (!LOFT.inside(a.x, a.z) || a.ride || a.fly) { a.deck = 0; if (!a.ride) a.floor = null; } else a.floor = deckY(a); }
  if (a.anchored) { a.wy = a.tilt = 0; const m = Math.hypot(a.x - (a.px || a.x), a.z - (a.pz || a.z)); a.walked = m; a.sp = damp(a.sp, dt > 0 ? m / dt : 0, 14, dt); a.px = a.x; a.pz = a.z; a.vx = a.vz = 0; return; }
  a.px = a.pz = 0; const nav = a.chat ? null : a.nav; let tvx = 0, tvz = 0;
  if (nav && (a.deck || nav.up)) { const s = loftStep(a, nav, dt); if (s) [tvx, tvz] = s; }
  else if (nav) {
    if (nav.way) { nav.way = null; replan(a); } let w = nav.path[nav.i]; while (nav.i < nav.path.length - 1 && dist2D(a, w) < 0.3) w = nav.path[++nav.i];
    const last = nav.i === nav.path.length - 1, d = dist2D(a, w);
    if (last && d < 0.12) { a.nav = null; }
    else {
      let rest = d; for (let i = nav.i; i < nav.path.length - 1; i++) rest += dist2D(nav.path[i], nav.path[i + 1]);
      if (rest < nav.best - 0.12) { nav.best = rest; nav.idle = 0; } else nav.idle += dt;
      nav.look -= dt; if (nav.look <= 0) { nav.look = 0.4; if (!segClear(a.x, a.z, w.x, w.z, BODY_R - 0.08)) replan(a); }
      if (a.nav && rest < 1.1 && nav.idle > 0.5) { if (DEBUG) simStats.short.push([a.name, +rest.toFixed(2), a.status]); a.nav = null; } // someone is standing on the exact spot, close enough
      else if (a.nav && nav.idle > 1.3) {
        nav.idle = 0; nav.tries++;
        if (nav.tries > 6) { nav.failed = true; simStats.navFail++; }
        else if (nav.tries % 3 === 0) { // step aside, then carry on
          const b = a.yaw + (rnd() < 0.5 ? 1.5 : -1.5), g = snapGoal(a.x + Math.sin(b) * 1.2, a.z + Math.cos(b) * 1.2); if (g) { nav.path.splice(nav.i, 0, { x: g.x, z: g.z }); nav.best = 1e9; simStats.sidestep++; }
        } else { replan(a); simStats.repath++; }
      }
      if (a.nav && !nav.failed) {
        const wp = nav.path[nav.i], dir = Math.atan2(wp.x - a.x, wp.z - a.z), turn = Math.abs(wrapAngle(dir - a.yaw)), dd = dist2D(a, wp);
        let v = nav.speed * clamp(1.15 - turn / 2.4, 0.2, 1) * (a.isPlayer ? climbing(a, Math.sin(dir), Math.cos(dir)) : 1 + 0.07 * Math.sin(simTime * 0.5 + a.seed * 5)); if (nav.i === nav.path.length - 1) v = Math.min(v, 0.7 + dd * 3); const s = steer(a, dir, v); const sv = Math.min(s.v, dd / Math.max(dt, 0.001)); tvx = Math.sin(s.dir) * sv; tvz = Math.cos(s.dir) * sv;
      }
    }
  }
  if (a.drive) { tvx = a.drive.x; tvz = a.drive.z; } // keyboard
  // your own body gathers speed over a step or so and stops a little quicker
  const grip = a.grip || 11, slip = a.slip; a.slip = false; if (!slip) { const own = a.isPlayer && grip === 11, k = !own ? grip : tvx || tvz ? Math.hypot(tvx, tvz) > Math.hypot(a.vx, a.vz) + 0.4 ? 7.5 : 10 : 12; a.vx = damp(a.vx, tvx, k, dt); a.vz = damp(a.vz, tvz, k, dt); } if (Math.abs(a.vx) + Math.abs(a.vz) < 0.02) a.vx = a.vz = 0;
  const high = a.fly ? a.h - groundY(a.x, a.z) : 0, p = a.isPlayer && !a.fly && LOFT.inside(a.x, a.z) ? climb(a, a.x + a.vx * dt, a.z + a.vz * dt, high) : resolveSolids(a.x + a.vx * dt, a.z + a.vz * dt, BODY_R, high); if (RAMPS.length && a.x > 60 && Math.max(0, rampAt(p.x + Math.sign(a.vx) * 0.34, p.z + Math.sign(a.vz) * 0.34)) - Math.max(0, rampAt(a.x, a.z)) - high > 0.46) { p.x = a.x; p.z = a.z; } // the back and the sides of a ramp are a wall
  if (KICKS.length && a.z < -20 && a.x > 40 && kickAt(p.x + Math.sign(a.vx) * 0.3, p.z + Math.sign(a.vz) * 0.3) - kickAt(a.x, a.z) - high > 0.5) { p.x = a.x; p.z = a.z; }
   if (!a.fly || a.h < 6) keepOffLine(a, p, dt); if (!a.deck && steep[keyAt(p.x, p.z)] && !steep[keyAt(a.x, a.z)]) { if (!steep[keyAt(p.x, a.z)]) p.z = a.z; else { p.x = a.x; if (steep[keyAt(a.x, p.z)]) p.z = a.z; } } // nobody walks up a cliff
  const mx = p.x - a.x, mz = p.z - a.z, moved = Math.hypot(mx, mz); a.x = p.x; a.z = p.z;
  a.sp = damp(a.sp, dt > 0 ? moved / dt : 0, 14, dt); a.walked = a.aim !== undefined && mx * Math.sin(a.yaw) + mz * Math.cos(a.yaw) < -moved * 0.3 ? -moved : moved; // stepping backwards
  if (slip) { // on skates speed carries on, except into something solid
    if (dt > 0) { const bx = mx / dt, bz = mz / dt, hit = Math.hypot(a.vx - bx, a.vz - bz); if (hit > 0.4) { a.vx = bx; a.vz = bz; if (hit > 4.6 && a.isPlayer) tumble('Ối, tông cái rầm! 🤕'); } } const v = Math.hypot(a.vx, a.vz); if (v > 0.5 && !(a.twirl > 0)) a.yaw += wrapAngle(Math.atan2(a.vx, a.vz) - a.yaw) * (1 - Math.exp(-8 * dt));
  } else if (a.aim !== undefined) a.yaw += wrapAngle(a.aim - a.yaw) * (1 - Math.exp(-16 * dt)); // first person: the body faces where the eyes look
  else if (a.isPlayer) { // a body has weight: the turn starts softly, never overshoots, and leans into the curve
    const on = Math.hypot(tvx, tvz) > 0.3, w = 14, x = on ? -wrapAngle(Math.atan2(tvx, tvz) - a.yaw) : 0, v = a.wy || 0, e = Math.exp(-w * dt), q = (v + w * x) * dt; if (on) { a.yaw += (x + q) * e - x; a.wy = (v - w * q) * e; } else { a.wy = v * e; a.yaw += a.wy * dt; }
  } else if (Math.hypot(tvx, tvz) > 0.3) a.yaw += wrapAngle(Math.atan2(tvx, tvz) - a.yaw) * (1 - Math.exp(-9 * dt));
  if (a.isPlayer) a.tilt = damp(a.tilt || 0, a.aim !== undefined || slip ? 0 : clamp(-(a.wy || 0) * a.sp * 0.0042, -0.13, 0.13), 9, dt);
}
function replan(a) { const p = findPath(a.x, a.z, a.nav.goal, still(a)); if (p) { a.nav.path = p; a.nav.i = 0; a.nav.best = 1e9; } }

function separate() {
  for (let i = 0; i < actors.length; i++) for (let k = i + 1; k < actors.length; k++) {
    const a = actors[i], b = actors[k]; if ((a.anchored && b.anchored) || (a.deck || 0) !== (b.deck || 0) || Math.abs(a.x - b.x) > 0.8 || Math.abs(a.z - b.z) > 0.8) continue;
    const room = girth(a) + girth(b); let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= room) continue; if (d < 0.01) { dx = 1; dz = 0; d = 1; }
    const wt = (o, by) => o.anchored ? 0 : (moving(o) ? 1 : pushy(by) ? 1.2 : 0.12), wa = wt(a, b), wb = wt(b, a), push = (room - Math.min(d, room)) / (wa + wb || 1);
    if (wa) { const p = resolveSolids(a.x - dx / d * push * wa, a.z - dz / d * push * wa, BODY_R); a.x = p.x; a.z = p.z; }
    if (wb) { const p = resolveSolids(b.x + dx / d * push * wb, b.z + dz / d * push * wb, BODY_R); b.x = p.x; b.z = p.z; }
  }
}
function face(a, x, z, dt, rate = 7) { const d = wrapAngle(Math.atan2(x - a.x, z - a.z) - a.yaw); a.yaw += d * (1 - Math.exp(-rate * dt)); return Math.abs(d); }
