'use strict';
// =========================================================
// 9b. THINGS: food, drinks and borrowed gear. Whatever is in a hand can be put on a table, dropped in the snow,
//     thrown, or thrown away at any moment, and picked up again later by anybody.
// =========================================================
// s: how many seconds it lasts, left: what is still in the hand once it is finished
const GOODS = {
  cup: { i: '☕', n: 'cacao', s: 52, drink: true, left: 'empty' }, coffee: { i: '☕', n: 'cà phê sữa', s: 46, drink: true, left: 'empty' }, tea: { i: '🍵', n: 'trà gừng', s: 44, drink: true, left: 'empty' }, cider: { i: '🍎', n: 'nước táo nóng', s: 44, drink: true, left: 'empty' }, soup: { i: '🥣', n: 'súp bí nóng', s: 48, drink: true, left: 'empty' },
  nuts: { i: '🌰', n: 'hạt dẻ', s: 36, left: 'wrap' }, ginger: { i: '🍪', n: 'bánh gừng', s: 22, left: 'none' }, bun: { i: '🌭', n: 'xúc xích', s: 30, left: 'wrap' }, pretzel: { i: '🥨', n: 'bánh xoắn', s: 28, left: 'wrap' }, cake: { i: '🍰', n: 'bánh kem dâu', s: 34, left: 'wrap' }, candy: { i: '🍭', n: 'kẹo gậy', s: 60, left: 'none' }
};
const TRASH = { empty: 'ly giấy', wrap: 'giấy gói' }, isDrink = g => !!(GOODS[g] && GOODS[g].drink);
const mug = (hex, inside, f) => k => { const s = new Sculpt().add(cyl(0.115, 0.09, 0.22), hex, 0, 0.03, 0.12).add(cyl(0.1, 0.1, 0.02), inside, 0, 0.136, 0.12); if (f) f(s); return [[k.R.hand, s, null, 'R']]; }, handle = hex => s => s.add(new THREE.TorusGeometry(0.06, 0.018, 6, 12), hex, 0.12, 0.03, 0.09, { ry: 0.6 });
Object.assign(PROPS, {
  coffee: mug(0xf6f2ea, 0xa9714a, s => { handle(0xf6f2ea)(s); s.ball(0.045, 0.008, 0.045, 0xf3e3cf, 0, 0.148, 0.12); }), tea: mug(0x3f8f6b, 0xd9a13a, s => { handle(0x3f8f6b)(s); s.box(0.004, 0.12, 0.004, 0xffffff, 0.1, 0.09, 0.18, 0.001).box(0.05, 0.05, 0.01, 0xffe08a, 0.115, 0.02, 0.2, 0.004); }), cider: mug(0xc98a45, 0xd9822b, s => { handle(0x8a5426)(s); s.box(0.02, 0.18, 0.02, 0x7a4526, -0.03, 0.17, 0.12, 0.004, { rz: 0.3 }); }),
  soup: k => [[k.R.hand, new Sculpt().add(cyl(0.16, 0.1, 0.13, 16), 0xf6f2ea, 0, 0.02, 0.13).add(cyl(0.145, 0.145, 0.02, 16), 0xe08a3a, 0, 0.08, 0.13).ball(0.02, 0.012, 0.02, 0x4f9a45, 0.04, 0.095, 0.12).ball(0.02, 0.012, 0.02, 0xfff3d6, -0.04, 0.095, 0.15), null, 'R']],
  cake: k => [[k.R.hand, new Sculpt().add(cyl(0.17, 0.13, 0.025, 16), 0xfaf6ec, 0, 0, 0.13).box(0.13, 0.05, 0.22, 0xf0d2a8, 0, 0.04, 0.13, 0.01).box(0.132, 0.03, 0.222, 0xd94a5a, 0, 0.078, 0.13, 0.006).box(0.13, 0.05, 0.22, 0xf0d2a8, 0, 0.115, 0.13, 0.01).box(0.137, 0.03, 0.227, 0xffffff, 0, 0.152, 0.13, 0.01).ball(0.036, 0.04, 0.036, 0xd92d2d, 0, 0.19, 0.17), null, 'R']],
  pretzel: k => { const s = new Sculpt(), t = new THREE.TorusGeometry(0.075, 0.026, 7, 14); s.add(t, 0xa8622a, -0.07, 0.14, 0.06).add(t, 0xa8622a, 0.07, 0.14, 0.06).add(t, 0xa8622a, 0, 0.05, 0.06); for (let i = 0; i < 6; i++) s.ball(0.011, 0.011, 0.011, 0xffffff, Math.cos(i * 1.9) * 0.1, 0.12 + Math.sin(i * 2.3) * 0.07, 0.09); return [[k.R.hand, s, null, 'R']]; },
  trayDone: k => { const g = new THREE.Group(); g.position.set(0, 0.5, 0.58); new Sculpt().box(0.72, 0.03, 0.46, 0xb5652f, 0, 0, 0, 0.012).box(0.74, 0.06, 0.03, 0x8a4a22, 0, 0.02, 0.23, 0.01).box(0.74, 0.06, 0.03, 0x8a4a22, 0, 0.02, -0.23, 0.01).add(cyl(0.17, 0.12, 0.05, 18), 0xfaf6ec, -0.1, 0.045, 0).ball(0.03, 0.012, 0.02, 0x9a6a35, -0.15, 0.074, 0.03).ball(0.02, 0.01, 0.03, 0xe08a3a, -0.05, 0.074, -0.03).add(cyl(0.01, 0.012, 0.24, 6), 0xd8dfec, 0.02, 0.078, 0.02, { rx: 1.57, ry: 0.4 }).mesh(g); return [[k.torso, null, g]]; },
  candy: k => { const s = new Sculpt(); for (let i = 0; i < 7; i++) s.add(cyl(0.022, 0.022, 0.052, 8), i % 2 ? 0xffffff : 0xd92d2d, 0, -0.06 + i * 0.05, 0.05); for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI; s.ball(0.024, 0.024, 0.024, i % 2 ? 0xd92d2d : 0xffffff, 0.05 - Math.cos(a) * 0.05, 0.28 + Math.sin(a) * 0.05, 0.05); } return [[k.R.hand, s, null, 'R']]; }
});
for (const g in GOODS) if (!CARRY[g]) CARRY[g] = holdR; CARRY.trayDone = CARRY.tray; TWO_HANDS.trayDone = 1;

// ---- lying around. st carries what belongs to the thing itself: how much is left, what is on the tray...
const ITEMS = [], ITEM_MAX = 60, itemMold = new Map(); let itemSeq = 0, itemT = 0;
const LAY = { rod: [Math.PI / 2, 0, 0], skisCarry: [-Math.PI / 2, 0, 0], book: [Math.PI / 2, 0, 0], candy: [Math.PI / 2, 0, 0], ginger: [-Math.PI / 2, 0, 0], pretzel: [-Math.PI / 2, 0, 0] }, TIPPED = { empty: 1, cup: 1, coffee: 1, tea: 1, cider: 1 };
function itemMesh(gear, tipped) { // the same model as in the hand, laid down so that it rests on its lowest point
  const key = gear + (tipped ? '~' : ''); if (!itemMold.has(key)) {
    const G = () => new THREE.Group(), k = { torso: G(), head: G(), L: { hand: G() }, R: { hand: G() }, l: { foot: G() }, r: { foot: G() } }, inner = G(), out = G();
    for (const [, sculpt, extra] of PROPS[gear](k)) { const g = extra && extra.isGroup ? extra : G(); if (sculpt) sculpt.mesh(g); if (extra && !extra.isGroup) g.add(extra); g.rotation.set(0, 0, 0); inner.add(g); }
    if (k.rod) [k.rod.line, k.rod.bob, k.rod.fish].forEach(o => o.parent.remove(o)); const r = tipped ? [0, 0, 1.45] : LAY[gear]; if (r) inner.rotation.set(...r); out.add(inner); out.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(inner), c = b.getCenter(new THREE.Vector3()); inner.position.set(-c.x, -b.min.y, -c.z); itemMold.set(key, out);
  }
  const m = itemMold.get(key).clone(true); m.traverse(o => { o.userData = { noBake: true, dyn: true }; if (o.isMesh) o.castShadow = true; }); return m;
}
function addItem({ id = 0, gear, x, z, y = null, yaw = 0, st = {}, lie = 0, from = null, own = null, gone = 0 }) {
  const it = { id: id || ++itemSeq, gear, x, z, y: y === null ? groundY(x, z) : y, yaw, st, lie, from, own, gone, by: null, t: simTime, fly: 0, g: itemMesh(gear, lie && TIPPED[gear]) }; if (it.id < 5e8) itemSeq = Math.max(itemSeq, it.id); it.g.position.set(x, it.y, z); it.g.rotation.y = yaw; it.g.updateMatrixWorld(true); scene.add(it.g); clickable(it.g, { item: it }); if (from) it.fly = 0.001; ITEMS.push(it); if (ITEMS.length > ITEM_MAX) takeItem(ITEMS.find(q => !q.by) || ITEMS[0]); return it;
}
function takeItem(it) { drop(ITEMS, it); drop(CLICKABLES, it.g); scene.remove(it.g); return it; }
function updateItems(dt) { // a thrown thing flies in an arc; far away ones are not drawn
  for (const it of ITEMS) if (it.fly) { it.fly = Math.min(1, it.fly + dt / 0.62); const u = it.fly, f = it.from; it.g.position.set(lerp(f[0], it.x, u), lerp(f[1], it.y, u) + 4 * u * (1 - u) * 1.1, lerp(f[2], it.z, u)); it.g.rotation.x = u < 1 ? u * TAU * 1.5 : 0; if (u >= 1) { it.fly = 0; if (it.gone) { takeItem(it); break; } } }
  if ((itemT -= dt) > 0) return; itemT = 0.3; for (const it of ITEMS) it.g.visible = MAXED || camera.position.distanceTo(it.g.position) < 70;
}
// table tops, benches and counters: solids whose tag has a height. Anything else is ground
const TOPS = new Set(['table', 'long-table', 'picnic', 'dining', 'desk', 'log-desk', 'nightstand', 'counter', 'candle-table', 'buffet', 'kitchen', 'back-bar', 'deck-bar', 'bench', 'bed', 'stall', 'coffee-table']);
function measureTops() { // once, before the scene is merged: how high is the flat part of every table
  const R = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), all = []; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.material !== glassMat && shown(o)) all.push([o, new THREE.Box3().setFromObject(o)]); });
  for (const s of SOLIDS) if (TOPS.has(s.tag) && s.hw) { const g = groundY(s.x, s.z), near = all.filter(([, b]) => b.min.x < s.x + s.hw && b.max.x > s.x - s.hw && b.min.z < s.z + s.hd && b.max.z > s.z - s.hd && b.max.y > g + 0.3 && b.min.y < g + 2), n = new Map(); for (const u of [-0.75, -0.4, 0.05, 0.45, 0.75]) for (const v of [-0.7, -0.35, 0.05, 0.4, 0.7]) { const x = s.x + s.hw * u, z = s.z + s.hd * v; let h = 0; for (const [o, b] of near) { if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z) continue; R.set(from.set(x, g + 1.75, z), down); const was = o.raycast; o.raycast = THREE.Mesh.prototype.raycast; const q = R.intersectObject(o, false)[0]; o.raycast = was; if (q) h = Math.max(h, q.point.y); } if (h > g + 0.3) { const k = Math.round(h * 50); n.set(k, (n.get(k) || 0) + 1); } } const best = [...n].sort((a, b) => b[1] - a[1])[0]; if (best) s.top = best[0] / 50; }
}
function topAt(x, z, m = 0.08) { for (const s of solidsNear(x, z)) if (s.top && Math.abs(x - s.x) < s.hw - m && Math.abs(z - s.z) < s.hd - m) return { y: s.top, tag: s.tag }; return null; }
const LOW = new Set([...TOPS, 'chair', 'stool', 'sofa', 'armchair', 'fence', 'picket', 'trail-fence', 'summit-rail', 'cone', 'bucket', 'ice-hole', 'ramp', 'hurdle', 'jump-box', 'park-rail', 'rink', 'logs', 'fire', 'barrier-post', 'gifts', 'snowman', 'dock-post', 'crib', 'skate', 'fish', 'park', 'camp', 'peak', 'hall', 'cafe', '']), gapTo = (s, x, z) => s.seg || !s.hw && !s.r ? 9 : s.r ? Math.hypot(x - s.x, z - s.z) - s.r : Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hw), Math.max(0, Math.abs(z - s.z) - s.hd));
function placeSpot(n, reachTo = 0) { // in front of whoever puts it down: on the table if there is one, else on the ground beside anything solid
  const s = n.seat, a = n.yaw, free = (x, z) => !ITEMS.some(q => Math.hypot(q.x - x, q.z - z) < 0.24), at = (d, o = 0) => ({ x: n.x + Math.sin(a) * d + Math.cos(a) * o, z: n.z + Math.cos(a) * d - Math.sin(a) * o });
  if (!reachTo) for (const o of [0.26, -0.26, 0.5, -0.5, 0]) for (const d of s ? [0.78, 0.95, 0.6] : [0.72, 0.95, 0.55, 1.15]) { const p = at(d, o), t = topAt(p.x, p.z); if (t && free(p.x, p.z)) return { ...p, y: t.y, on: t.tag }; }
  if (reachTo) { // thrown: over chairs and tables, but not through walls and trees
    let far = 0; for (let d = 0.6; d <= reachTo; d += 0.3) { const p = at(d); if (solidsNear(p.x, p.z).some(q => !LOW.has(q.tag) && gapTo(q, p.x, p.z) < 0.12) || p.x < WORLD.x0 + 4 || p.x > WX1 - 4 || p.z < WORLD.z0 + 4 || p.z > WZ1 - 4) break; far = d; }
    for (let d = far; d > 0.5; d -= 0.3) { const p = at(d), t = topAt(p.x, p.z), c = nearestCell(p.x, p.z); if (d > 1 && (c < 0 || Math.hypot(posX(c % GN) - p.x, posZ((c / GN) | 0) - p.z) > 1.6)) continue; // never where nobody can get at it, such as behind the chairs along a wall
      if (t) return { ...p, y: t.y, on: t.tag }; if (clearance(p.x, p.z) > 0.14) return { ...p, y: groundY(p.x, p.z), on: '' }; }
  } else for (const d of [0.68, 0.5]) for (const o of [0.15, -0.3, 0.5]) { const p = at(d, o); if (clearance(p.x, p.z) > 0.14 && segClear(n.x, n.z, p.x, p.z, 0.05) && free(p.x, p.z)) return { ...p, y: groundY(p.x, p.z), on: '' }; }
  const g = snapGoal(n.x, n.z) || n; return { x: g.x, z: g.z, y: groundY(g.x, g.z), on: '' };
}
