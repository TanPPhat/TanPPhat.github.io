'use strict';
// =========================================================
// 19a. WHAT STOPS THE CAMERA: every wall as an exact box, with its doorway left open, so the camera follows you through a door
//      instead of jumping; ceilings, the floor upstairs, the stairs, pillars and towers. Thin things (lamps, trees, posts) never pull it.
//      A box is [x0, x1, y0, y1, z0, z1]
// =========================================================
const LENS = { built: false, homes: [], gates: [], loose: [], lows: [] };
const TALL = { pillar: [6.4, 1], pillar934: [6.4, 1], 'clock-tower': [30, 0.95], lighthouse: [18, 0.9], container: [2.7, 1], 'arcade-wall': [3.4, 1], 'halt-wall': [3.2, 1] };
// Cupboards, shelves, stoves, booths...: anything as tall as you and wider than a post is a wall to the camera too. Measured once, before the scene is merged
const NOT_TALL = new Set(['pine', 'bigtree', 'wall', 'room-wall', 'ice-wall', 'home-tree', 'hall-tree', 'wheel', 'carousel', 'stairs', 'ramp', 'stage', 'gate', 'station-gate', 'park-gate', 'rock', 'hedge', 'fence', 'crane', 'tent', 'trail-fence', 'trail-bank', 'table', 'long-table', 'dining', 'picnic', 'counter', 'plant', 'planter', ...Object.keys(TALL)]);
function measureTall() {
  const all = [], box = new THREE.Box3(); scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.layers.mask === 1 && shown(o)) { box.setFromObject(o); all.push([(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2, box.max.x - box.min.x, box.max.z - box.min.z, box.min.y, box.max.y]); } });
  for (const s of SOLIDS) {
    const hx = s.hw || s.r, hz = s.hd || s.r; if (s.seg || NOT_TALL.has(s.tag) || Math.min(hx, hz) < 0.24 || Math.max(hx, hz) < 0.45) continue; const y = groundY(s.x, s.z); let top = 0, foot = 9;
    for (const [x, z, w, d, lo, hi] of all) if (Math.abs(x - s.x) < hx && Math.abs(z - s.z) < hz && w < hx * 2 + 0.5 && d < hz * 2 + 0.5 && Math.max(w, d) > 0.4 && lo < y + 2) { top = Math.max(top, hi); foot = Math.min(foot, lo - y); }
    if (top > y + 1.75 && foot < 1) s.tall = top;
  }
}
function lensWalls() {
  LENS.built = true; const span = (a, b, y0, y1) => [Math.min(a.x, b.x), Math.max(a.x, b.x), y0, y1, Math.min(a.z, b.z), Math.max(a.z, b.z)];
  for (const r of ROOFS) {
    if (!r.ceil) continue; const H = HOUSE_LIST.find(h => h.lid === r.g), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, h = { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, ceil: r.ceil, top: r.top, floor: r.floor, loft: r.loft, boxes: [] };
    if (!H) { if (r.low) { LENS.lows.push(r); continue; } // the snow house: a dome, and the passage it is entered by
      h.ring = { x: cx, z: cz, r: (r.x1 - r.x0) / 2 - 0.5, a: Math.atan2(IGLOO.door[0] - cx, IGLOO.door[1] - cz) }; h.boxes.push([r.x0, r.x1, r.ceil, r.top, r.z0, r.z1]); LENS.homes.push(h); LENS.gates.push({ x: cx + Math.sin(h.ring.a) * (h.ring.r + 0.3), z: cz + Math.cos(h.ring.a) * (h.ring.r + 0.3), nx: Math.sin(h.ring.a), nz: Math.cos(h.ring.a), half: 0.95, top: r.floor + 2.5, home: h }); continue; }
    const W = H.w / 2, D = H.d / 2, T = H.t + 0.05, a = H.dx - H.doorW / 2, b = H.dx + H.doorW / 2, base = r.floor - 0.17, y0 = base - 2, yc = r.loft ? r.loft.ceil + 0.04 : r.ceil + 0.06, put = (x0, x1, z0, z1, lo, hi) => h.boxes.push(span(toWorld(cx, cz, x0, z0, H.f), toWorld(cx, cz, x1, z1, H.f), lo, hi));
    put(-W, a, D - T, D, y0, yc); put(b, W, D - T, D, y0, yc); put(a, b, D - T, D, base + H.doorH - 0.04, yc); put(-W, W, -D, -D + T, y0, yc); put(-W, W, -D, D, yc, r.top); h.yc = yc;
    if (r.top - r.ceil > 4 && H.o.roofs === 'aframe') for (let i = 0; i < 4; i++) { const t = T + W * ((i + 1) * 1.1) / H.h; put(-W, -W + t, -D, D, base + i * 1.1, base + (i + 1) * 1.1); put(W - t, W, -D, D, base + i * 1.1, base + (i + 1) * 1.1); } // a house that is all roof leans in
    else { put(-W, -W + T, -D, D, y0, yc); put(W - T, W, -D, D, y0, yc); }
    const p = toWorld(cx, cz, H.dx, D, H.f), q = toWorld(cx, cz, H.dx, D + 1, H.f); LENS.gates.push({ x: p.x, z: p.z, nx: q.x - p.x, nz: q.z - p.z, half: H.doorW / 2, top: base + H.doorH, home: h });
    const inn = (x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; for (const s of SOLIDS) if (s.tag === 'room-wall' && inn(s.x, s.z)) h.boxes.push([s.x - s.hw, s.x + s.hw, base, r.loft ? r.ceil : yc, s.z - s.hd, s.z + s.hd]);
    for (const l of LINTELS) if (inn((l[0] + l[1]) / 2, (l[4] + l[5]) / 2)) h.boxes.push(l);
    if (r.loft) { const L = r.loft; for (const s of L.solids) if (s.tag === 'room-wall') h.boxes.push([s.x - s.hw, s.x + s.hw, L.y1, yc, s.z - s.hd, s.z + s.hd]); for (const [x0, x1, z0, z1] of L.slabs) h.boxes.push(span(L.world(x0, z0), L.world(x1, z1), L.y1 - 0.26, L.y1 + 0.03)); for (let i = 0; i < 12; i++) { const z = lerp(L.zf, L.zt, i / 12), y = L.y0 + 0.269 * (i + 1); h.boxes.push(span(L.world(L.x0, z), L.world(L.x1, lerp(L.zf, L.zt, (i + 1) / 12)), y - 0.3, y)); } }
    // awnings and porches are low roofs in the open: under them the camera stays low as well
    const over = (x0, x1, z1, y) => { const s = span(toWorld(cx, cz, x0, D, H.f), toWorld(cx, cz, x1, D + z1, H.f), 0, 0); LENS.lows.push({ x0: s[0], x1: s[1], z0: s[4], z1: s[5], ceil: base + y }); }; if (H.o.awning) { over(-W + 0.3, a - 0.3, 1.2, 2.86); over(b + 0.3, W - 0.3, 1.2, 2.86); } if (H.o.porch) { const P = H.o.porch, w = P.w || H.doorW + 2; over(H.dx - w / 2, H.dx + w / 2, P.d || 2, (P.h || Math.min(3.15, H.h - 0.6)) - 0.06); }
    LENS.homes.push(h);
  }
  for (const s of SOLIDS) { const t = TALL[s.tag]; if (t) { const hx = (s.hw || s.r) * t[1], hz = (s.hd || s.r) * t[1], y = terrainY(s.x, s.z); LENS.loose.push([s.x - hx, s.x + hx, y - 2, y + t[0], s.z - hz, s.z + hz]); } else if (s.tall) { const hx = (s.hw || s.r) * 0.96, hz = (s.hd || s.r) * 0.96; LENS.loose.push([s.x - hx, s.x + hx, s.tall - 9, s.tall, s.z - hz, s.z + hz]); } }
}
// how far along a line until a box, made bigger by m on every side. A line that begins inside the extra rim only counts the box itself
function boxAhead(x, y, z, dx, dy, dz, len, b, m) {
  let a = 0, e = len; for (let i = 0; i < 3; i++) { const p = i ? i === 1 ? y : z : x, v = i ? i === 1 ? dy : dz : dx, lo = b[i * 2] - m, hi = b[i * 2 + 1] + m; if (Math.abs(v) < 1e-7) { if (p < lo || p > hi) return len; continue; } let s = (lo - p) / v, t = (hi - p) / v; if (s > t) { const q = s; s = t; t = q; } if (s > a) a = s; if (t < e) e = t; if (a > e) return len; }
  if (a > 0) return a; if (m <= 0) return len; const t = boxAhead(x, y, z, dx, dy, dz, len, b, 0); return t < len ? Math.max(0, t - m) : len;
}
const lensNear = []; let lensAt = null;
function gather(x, z, R) { if (!LENS.built) lensWalls(); lensNear.length = 0; for (const h of LENS.homes) if (x > h.x0 - R && x < h.x1 + R && z > h.z0 - R && z < h.z1 + R) lensNear.push(h); lensAt = LENS.loose.filter(b => x > b[0] - R && x < b[1] + R && z > b[4] - R && z < b[5] + R); }
function wayFor(x, y, z, dx, dy, dz, len, m, ground = false) { // dx, dy, dz: a unit vector. Call gather first
  let d = len; for (const h of lensNear) {
    for (const b of h.boxes) d = boxAhead(x, y, z, dx, dy, dz, d, b, m);
    if (h.ring) { const q = h.ring, px = x - q.x, pz = z - q.z, A = dx * dx + dz * dz, B = px * dx + pz * dz, C = px * px + pz * pz - (C0 => C0 * C0)(px * px + pz * pz < q.r * q.r ? q.r - m : q.r + 1 + m), S = B * B - A * C; if (A > 1e-6 && S > 0) { const inside = C < 0, t = (inside ? -B + Math.sqrt(S) : -B - Math.sqrt(S)) / A; if (t > 0 && t < d && y + dy * t < h.top) { const a = Math.atan2(px + dx * t, pz + dz * t); if (Math.abs(wrapAngle(a - q.a)) > 0.24 || y + dy * t > h.floor + 2.4) d = t; } } }
  }
  for (const b of lensAt) d = boxAhead(x, y, z, dx, dy, dz, d, b, m);
  if (ground) for (let s = 0.3, was = 0; s <= d + 0.3; was = s, s += 0.35) { const t = Math.min(s, d); if (y + dy * t < terrainY(x + dx * t, z + dz * t) + 0.3) { let a = was, b = t; for (let i = 0; i < 5; i++) { const c = (a + b) / 2; if (y + dy * c < terrainY(x + dx * c, z + dz * c) + 0.3) b = c; else a = c; } return Math.max(0, a); } }
  return d;
}
// the same for the camera high above: the house you are in has its roof lifted off, so its own walls do not count
function gatherOutside(x, y, z, R) { gather(x, z, R); for (let i = lensNear.length; i--;) { const h = lensNear[i]; if (x > h.x0 - 0.05 && x < h.x1 + 0.05 && z > h.z0 - 0.05 && z < h.z1 + 0.05 && y < h.top) lensNear.splice(i, 1); } if (lensNear.length) lensAt = lensAt.filter(b => !(x > b[0] - 4 && x < b[1] + 4 && z > b[4] - 4 && z < b[5] + 4 && b[3] - b[2] === 9)); }
// and the eaves, porches and awnings that stick out over the street: only the camera above ever climbs past them
function eavesFor(x, y, z, dx, dy, dz, len) {
  let d = len; for (const h of lensNear) if (h.yc) d = boxAhead(x, y, z, dx, dy, dz, d, h.eave || (h.eave = [h.x0 - 0.9, h.x1 + 0.9, h.yc - 0.7, h.top, h.z0 - 0.9, h.z1 + 0.9]), 0.35);
  for (const r of LENS.lows) if (x > r.x0 - len && x < r.x1 + len && z > r.z0 - len && z < r.z1 + len && !(x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && r.g && r.g.visible === false)) d = boxAhead(x, y, z, dx, dy, dz, d, r.slab || (r.slab = [r.x0 - 0.1, r.x1 + 0.1, r.ceil - 0.1, r.ceil + 0.6, r.z0 - 0.1, r.z1 + 0.1]), 0.35);
  return d;
}
// is this point inside something, and which building is it in
const lensIn = (x, y, z, m) => { const hit = b => x > b[0] - m && x < b[1] + m && y > b[2] - m && y < b[3] + m && z > b[4] - m && z < b[5] + m; return lensAt.some(hit) || lensNear.some(h => h.boxes.some(hit)); }, homeOf = (x, y, z) => lensNear.find(h => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1 && y < h.top);
// the ceiling over somebody's head, or none
function ceilingAt(x, y, z, hard) { // hard: only what is really shut, no awnings
  let c = 1e9; for (const h of lensNear) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1 && y < h.top) c = Math.min(c, h.loft ? y > h.loft.y1 || h.loft.hole(x, z) ? h.loft.ceil : h.loft.y1 - 0.34 : h.ceil);
  if (!hard) for (const r of LENS.lows) if (y < r.ceil && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) c = Math.min(c, r.ceil); return c - 0.16;
}
// through a door the camera has to duck: how low, for a camera D behind (bx, bz) in the direction (ux, uz)
function duckAt(bx, bz, ux, uz, D, y) {
  let c = 1e9; for (const g of LENS.gates) {
    const dx = bx - g.x, dz = bz - g.z, n = dx * g.nx + dz * g.nz, l = dx * -g.nz + dz * g.nx, e = n + (ux * g.nx + uz * g.nz) * D; if (Math.abs(n) > 7 || Math.abs(l) > 7) continue;
    if (n * e < 0 || Math.abs(n) < 0.4) { const t = Math.abs(n - e) > 0.01 ? n / (n - e) : 0; if (Math.abs(l + (ux * -g.nz + uz * g.nx) * D * clamp(t, 0, 1)) < g.half + 0.1) c = Math.min(c, g.top - 0.42); }
    else if (Math.abs(l) < g.half + 0.2 && Math.abs(n) < 2) { const k = smooth(1 - Math.abs(n) / 2) * clamp(Math.abs(ux * g.nx + uz * g.nz) * 1.7 - 0.5, 0, 1); if (y > g.top - 0.42) c = Math.min(c, lerp(y, g.top - 0.42, k)); }
  } return c;
}
