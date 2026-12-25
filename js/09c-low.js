'use strict';
// =========================================================
// 9c. CROUCHING AND CRAWLING: C and Z (or the two buttons on a phone)
//     a.low    how low somebody is at this moment: 0 on their feet, 1 crouching, 2 on hands and knees. It glides, it never jumps
//     a.lowTo  where it is gliding to. For the visitor that follows n.want (what they asked for) as far as there is room; for a friend it
//              comes with their pose, 'duck' or 'crawl', so nothing new travels between the computers
//     a.flat   0..1: down on the elbows, under a table
//     The poses are worked out from the joints and their lengths (L1, L2, ARM), never from the look of a body, so another body can be put on the same bones.
//     Who crawls is long and flat instead of tall and round: fit() keeps head and feet out of the walls and lets them in under tables (measureGaps()).
// =========================================================
const LOW_SPEED = [8, 2.7, 1.45], CRAWL = { room: 0.7, r: 0.29 }; // room: how high a crawling body is under a table
const LOW_WHY = { trolley: 'Đang đẩy xe hành lý, bấm G để xe lại đã nha', skates: 'Đang mang giày trượt, bấm G cởi ra đã nha', skis: 'Đang mang ván trượt, bấm G tháo ra đã nha', hands: 'Tay đang bận bưng đồ, bấm G đặt xuống rồi hẵng bò nha', stairs: 'Trên cầu thang thì ngồi thấp thôi nha' };
const CRAWL_WITH = new Set(['none', 'empty', 'wrap', 'letter', 'card', 'phone', 'book', 'snowball', ...Object.keys(GOODS)]); // small enough for one hand, the other three limbs do the crawling

// ---- room under the furniture. Once, before the scene is merged: which parts of a table stand on the ground, and how high is the rest
function measureGaps() {
  const all = [], box = new THREE.Box3(); scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.layers.mask === 1 && shown(o)) { box.setFromObject(o); if (box.max.x - box.min.x < 12 && box.max.z - box.min.z < 12) all.push(box.clone()); } });
  for (const s of SOLIDS) {
    if (!s.hw || s.soft || s.low || Math.min(s.hw, s.hd) < 0.3 || Math.max(s.hw, s.hd) > 3 || GAPLESS.has(s.tag)) continue; const g = groundY(s.x, s.z), legs = []; let clear = 9, top = 0;
    for (const b of all) {
      const x0 = Math.max(b.min.x, s.x - s.hw), x1 = Math.min(b.max.x, s.x + s.hw), z0 = Math.max(b.min.z, s.z - s.hd), z1 = Math.min(b.max.z, s.z + s.hd); if (x1 - x0 < 0.01 || z1 - z0 < 0.01 || b.max.y < g + 0.14 || b.min.y > g + 2.4) continue;
      if (b.min.y > g + CRAWL.room) { clear = Math.min(clear, b.min.y - g); top = Math.max(top, Math.min(b.max.y, g + 1.4)); } else legs.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, tag: s.tag });
    }
    if (clear > 1.3) continue; let free = 0; for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) { const x = s.x + s.hw * ((i + 0.5) / 6 - 1), z = s.z + s.hd * ((k + 0.5) / 6 - 1); if (!legs.some(l => Math.abs(x - l.x) < l.hw + CRAWL.r && Math.abs(z - l.z) < l.hd + CRAWL.r)) free++; }
    if (free > 28) s.gap = { legs, clear, top: top - g };
  }
}
const GAPLESS = new Set(['wall', 'room-wall', 'bench', 'chair', 'stool', 'sofa', 'armchair', 'bed', 'crib', 'pine', 'rock', 'fire', 'camp', 'ramp', 'stairs', 'rules-board', 'counter']);
const lowLists = new Map(), lowSolids = (x, z) => { const L = solidsNear(x, z); let q = lowLists.get(L); if (!q) lowLists.set(L, q = L.some(s => s.gap) ? L.flatMap(s => s.gap ? s.gap.legs : [s]) : L); return q; }; // the solids of a place as somebody on the floor meets them
const slabOver = (x, z, m) => { let c = null; for (const s of solidsNear(x, z)) if (s.gap && Math.abs(x - s.x) < s.hw + m && Math.abs(z - s.z) < s.hd + m && (!c || s.gap.clear < c.clear)) c = s.gap; return c; }; // the table top over a point, or none
const tucked = a => a.low > 1 && !a.deck && !!slabOver(a.x, a.z, BODY_R - 0.03), stuckNote = () => { showToast('🪑 Đang ở dưới gầm, bò ra ngoài đã nha'); return true; }; // under something: no getting up here
const atStairs = a => LOFT.inside(a.x, a.z) && (a.deck === 1 || a.deck !== 2 && dist2D(a, LOFT.foot) < 1.5 || a.deck === 2 && dist2D(a, LOFT.top) < 1.2); // on the stairs, or about to be: a crouch at most, and the head may lean over the next step
// Where a body that wants to be at (x, z) ends up. The head in front pushes back as well, so no wall ever comes between the eyes and the feet, and on hands and knees so do the feet
function fit(a, x, z, over = 0, list = null) {
  if (!a.low) return resolveSolids(x, z, BODY_R, over, list); const u = Math.min(1, a.low), k = clamp(a.low - 1, 0, 1), ends = [[lerp(0.3 * u, 0.68, k), lerp(0.36, lerp(0.42, 0.32, a.flat || 0), k)]], s = Math.sin(a.yaw), c = Math.cos(a.yaw), under = !list && (k > 0.6 || tucked(a)), at = (px, pz, r) => resolveSolids(px, pz, r, over, list || (under ? lowSolids(px, pz) : null)), r = under ? CRAWL.r : lerp(BODY_R, CRAWL.r, k); let p = at(x, z, r); if (k) ends.push([-0.75 * k, 0.28]);
  for (let i = 0; i < 3; i++) { let off = 0; for (const [d, q] of ends) { const ex = p.x + s * d, ez = p.z + c * d, e = atStairs(a) ? { x: ex, z: ez } : at(ex, ez, q); off += Math.abs(e.x - ex) + Math.abs(e.z - ez); p = { x: p.x + e.x - ex, z: p.z + e.z - ez }; } p = at(p.x, p.z, r); if (off < 0.004) break; } return p;
}

// ---- the visitor asks: the same key again, Space or Shift gets up
function goLow(v) {
  const n = player, g = n.gear; if (maker.on || n.locked || n.aloft) return; if (v === (n.want || 0)) v = 0; if (!v) { if (n.want && tucked(n)) stuckNote(); n.want = 0; play.t = 0; return; }
  if (hooves()) return; if (n.seat || n.ride) return showToast('Đứng dậy đã nha'); if (n.fly || n.pose === 'floor' || n.task && n.anchored) return; const why = g.startsWith('trolley') ? 'trolley' : g === 'skates' || g === 'skis' ? g : v === 2 && atStairs(n) ? 'stairs' : v === 2 && !CRAWL_WITH.has(g) ? 'hands' : ''; if (why) return showToast(LOW_WHY[why]);
  if (n.task) stopTask(); if (!n.want) blip(180, 0.03, 0.05); n.want = v; play.t = 0;
}
function lowStep(n, dt) { // once a frame: how low is possible right now
  const g = n.gear; if (n.want && (n.seat || n.task || n.ride || n.anchored || n.aloft || n.hoof || n.locked || n.fly || maker.on || g === 'skates' || g === 'skis' || g.startsWith('trolley'))) n.want = 0; if (n.want === 2 && !CRAWL_WITH.has(g)) n.want = 1;
  n.lowTo = !n.anchored && tucked(n) ? 2 : n.want && atStairs(n) ? Math.min(1, n.want || 0) : n.want || 0; sink(n, dt);
}
function sink(a, dt) { // for everybody in the room
  const to = a.lowTo || 0; if (!a.low && !to) return; a.low = a.low || 0; ease(a, 'low', to, 0.17, dt); if (Math.abs(a.low - to) < 0.002 && Math.abs(a.vlow || 0) < 0.02) { a.low = to; a.vlow = 0; } a.low = clamp(a.low, 0, 2);
  const s = Math.sin(a.yaw), c = Math.cos(a.yaw), k = clamp(a.low - 1, 0, 1), roofed = k > 0 && !a.deck && [0, 0.95, -0.5].some(d => slabOver(a.x + s * d, a.z + c * d, 0.12)); a.flat = damp(a.flat || 0, roofed ? 1 : 0, 9, dt);
  const e = 0.6, up = k && !a.deck && !a.ride ? clamp(Math.atan2(groundY(a.x + s * e, a.z + c * e) - groundY(a.x - s * e, a.z - c * e), 2 * e), -0.6, 0.6) : 0; a.slant = damp(a.slant || 0, -up * k, 8, dt); // along the slope of a hill
}
const topOver = a => { if (!(a.low > 1) || a.deck) return 1e9; const at = [0, 0.35, 0.7].map(t => slabOver(a.x + (a.vx || 0) * t, a.z + (a.vz || 0) * t, 0.5)).find(q => q); return at ? (a.y || 0) + at.clear - 0.16 : 1e9; }; // for the camera behind somebody under a table: stay as low as they are
const midOf = a => { const l = a.seat ? 0 : a.low || 0; return l <= 1 ? lerp(1.5, 1.1, l) : lerp(1.1, 0.65, l - 1); }; // the height a camera looks at
const lowCap = n => { const l = n.low || 0; return l <= 1 ? lerp(LOW_SPEED[0], LOW_SPEED[1], Math.sqrt(l)) : lerp(LOW_SPEED[1], LOW_SPEED[2], l - 1); }; // no faster than this

// ---- how it looks. P holds the pose of somebody on their feet when this begins; what comes out lies between that, a crouch and a crawl
const ARM1 = 0.39, ARM2 = 0.41, lowB = {}, lowQ = {}, LOW_KEYS = ['tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'lh', 'lk', 'rh', 'rk', 'la', 'ra', 'sx', 'out', 'sole', 'ls', 'le', 'lo', 'lf', 'rs', 're', 'ro', 'rf'];
POSES.duck = POSES.crawl = (a, t) => POSES[a.sp > 0.25 ? 'walk' : 'idle'](a, t); // the rest is lowPose()
const stepOf = (ph, duty) => { ph -= Math.floor(ph); if (ph < duty) return [lerp(1, -1, ph / duty), 0]; const u = (ph - duty) / (1 - duty); return [lerp(-1, 1, smooth(u)), Math.sin(u * Math.PI)]; }; // [how far in front, how high]
function armDown(sd, y, z, tx, out) { // the hand y above the ground and z in front of the shoulder, elbow behind
  const sy = P.y + 0.76 * Math.cos(tx) - y, d = clamp(Math.hypot(sy, z), 0.12, ARM1 + ARM2 - 0.006), bend = Math.PI - Math.acos(clamp((ARM1 * ARM1 + ARM2 * ARM2 - d * d) / (2 * ARM1 * ARM2), -1, 1)), back = Math.acos(clamp((ARM1 * ARM1 + d * d - ARM2 * ARM2) / (2 * ARM1 * d), -1, 1)); return [-(Math.atan2(z, sy) - back) - tx, -bend, out, 0];
}
function lowPose(a, t) {
  const u = clamp(a.low, 0, 1), w = smooth(clamp(a.low - 1, 0, 1)), f = a.flat || 0, v = a.sp / a.rig.size, k = clamp(v / 0.9, 0, 1), ph = a.phase, g = a.gear, two = TWO_HANDS[g], left = g === 'nuts' || g === 'crumbs' || g === 'skatesCarry', still = 1 - k, wob = Math.sin(t * 1.3 + a.seed); for (const q of LOW_KEYS) lowB[q] = P[q]; const y0 = P.y;
  // crouching: knees bent, heels off the ground when still, a long low step when moving
  const H = 0.6 + wob * 0.004 * still, S = 0.62 * a.stride / 2 * k, foot = (sd, p, z0, tip0) => { const [z, lift] = stepOf(p, 0.62); legTo(sd, H + 0.02, z * S + z0 * still, lift * 0.1 * k, tip0 * still + (z < 0 ? -z * 0.5 : 0) * k); }; foot('l', ph, 0.24, 0); foot('r', ph + 0.5, -0.1, 0.62);
  const c = Math.cos(ph * TAU - 0.25), s = Math.sin(ph * TAU); P.tx = two ? 0.16 : 0.72 + wob * 0.012 * still; P.ty = -c * 0.12 * k; P.tz = s * 0.03 * k; P.hx = two ? -0.06 : -0.5; P.hy = lowB.hy * 0.7 + c * 0.08 * k; P.hz = 0; P.sx = s * 0.03 * k; P.out = 0.14; armL(-0.36 + c * 0.32 * k, -1.0, 0.14, 0.14); armR(-0.22 - c * 0.32 * k, -1.1, 0.14, 0.14);
  if (g !== 'none') { if (two || !left) { P.rs = lowB.rs; P.re = lowB.re; P.ro = lowB.ro; P.rf = lowB.rf; } if (two || left) { P.ls = lowB.ls; P.le = lowB.le; P.lo = lowB.lo; P.lf = lowB.lf; } if (FOOD[g] && !w && k < 0.2) { const q = pulse(t, isDrink(g) ? 7 : 4.6), h = mixH(HAND.chest, isDrink(g) ? HAND.mouth : HAND.nibble, q); if (!left) { handR(h); P.gt = -0.55 * q; } } }
  for (const q of LOW_KEYS) P[q] = lerp(lowB[q], P[q], u); let y = lerp(y0, H, u); P.sz = -0.25 * u; P.lw = P.rw = 0;
  if (w > 0) { // on hands and knees: the right hand goes with the left knee
    for (const q of LOW_KEYS) lowQ[q] = P[q]; const duty = 0.6, R = duty * a.stride / 2 * k, back = 0.34 * f, leg = (sd, p) => { const [z, lift] = stepOf(p, duty), h = -Math.asin(clamp((z * R - back) / L1, -0.85, 0.85)) - lift * 0.3 * k; P[sd + 'h'] = h; P[sd + 'k'] = 1.5 + lift * 0.1 * k - h; P[sd + 'a'] = 1.2; }; leg('l', ph); leg('r', ph + 0.5);
    P.sole = 0; P.out = 0.1 + 0.12 * f; P.tx = lerp(1.24, 1.6, f) + wob * 0.01 * still; P.ty = -c * 0.07 * k; P.tz = s * 0.05 * k; P.hx = lerp(-0.92, -0.5, f); P.hy = lowB.hy * 0.6; P.hz = 0; P.sx = s * 0.035 * k; for (const q of LOW_KEYS) P[q] = lerp(lowQ[q], P[q], w); y = lerp(y, 0.3, w); P.sz = lerp(-0.25, lerp(-0.36, -0.26, f), w);
  }
  P.y = Math.max(y, prop('l', w), prop('r', w));
  if (w > 0) { const arm = (sd, p, busy) => { const [z, lift] = stepOf(p, 0.6), q = busy ? armDown(sd, lerp(0.34, 0.24, f), 0.4, P.tx, 0.02) : armDown(sd, 0.075 + lift * 0.1 * k, 0.04 + 0.1 * f + z * 0.3 * a.stride * k, P.tx, 0.06 + 0.16 * f); [sd + 's', sd + 'e', sd + 'o', sd + 'f'].forEach((n, i) => { P[n] = lerp(P[n], q[i], w); }); if (!busy) P[sd + 'w'] = -(P.tx + P[sd + 's'] + P[sd + 'e'] + 1.5) * w; }; arm('l', ph + 0.5, g !== 'none' && left); arm('r', ph, g !== 'none' && !left); P.lHeld = P.rHeld = 1; if (g !== 'none') P.gt = lerp(P.gt, 0, w); }
}
// how high the hips have to be so that neither the knee nor the foot of this leg sinks into the ground
function prop(sd, w) { const kn = 0.02 - L1 * Math.cos(P[sd + 'h']), an = kn - L2 * Math.cos(P[sd + 'h'] + P[sd + 'k']); return Math.max(0.1 - kn, lerp(SOLE * Math.cos(P[sd + 'a']) + 0.24 * Math.sin(Math.max(0, P[sd + 'a'])), 0.075, w) - an); }
