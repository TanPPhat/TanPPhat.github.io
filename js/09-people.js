'use strict';

// =========================================================
// 9. PEOPLE: jointed bodies. Every joint is a bone of ONE skinned mesh, so a person costs one draw call
// =========================================================
const boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, skinning: true }), pickGeo = new THREE.CylinderGeometry(0.55, 0.55, 2.5, 8);
// parts: [sculpt, joint]. Joints must still be unrotated (bind pose) when this runs
function weld(root, parts, radius = 1.9, cy = 1.05) {
  const joints = [], P = [], N = [], C = [], I = [], SI = [], SW = []; for (const [s, j] of parts) {
    let b = joints.indexOf(j); if (b < 0) b = joints.push(j) - 1; let x = 0, y = 0, z = 0; for (let o = j; o !== root; o = o.parent) { x += o.position.x; y += o.position.y; z += o.position.z; }
    const v0 = P.length / 3; for (let i = 0; i < s.p.length; i += 3) { P.push(s.p[i] + x, s.p[i + 1] + y, s.p[i + 2] + z); SI.push(b, 0, 0, 0); SW.push(1, 0, 0, 0); } for (const v of s.n) N.push(v); for (const v of s.c) C.push(v); for (const v of s.i) I.push(v + v0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cy, 0), radius);
  const m = new THREE.SkinnedMesh(g, boneMat); m.castShadow = m.receiveShadow = true; m.raycast = NO_HIT; m.userData.noBake = true; root.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(joints), m.matrixWorld); return m;
}
function buildPerson(c) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.userData.dyn = true; const parts = [], size = c.size || 1, big = 1 + (1 - size) * 0.62; // children have bigger heads for their height
  const joint = (p, x, y, z) => { const g = new THREE.Bone(); g.position.set(x, y, z); p.add(g); return g; }, put = (s, j) => parts.push([s, j]);
  const pelvis = joint(root, 0, 1.05, 0), torso = joint(pelvis, 0, 0, 0), head = joint(torso, 0, 0.95, 0), skin = c.skin || 0xf4cda8, coat = c.coat, dark = shade(coat, 0.72), scarf = c.scarf || 0xd92d2d, hair = c.hair || 0x3a2618;
  const T = new Sculpt(); T.box(0.72, 0.84, 0.44, coat, 0, 0.43, 0, 0.14).box(0.76, 0.2, 0.48, coat, 0, 0.06, 0, 0.08).box(0.735, 0.08, 0.455, dark, 0, 0.2, 0, 0.03).box(0.05, 0.6, 0.02, dark, 0, 0.42, 0.22, 0.01);
  [0.34, 0.52, 0.7].forEach(y => T.ball(0.03, 0.03, 0.02, 0xf0d48a, 0.07, y, 0.225)); T.box(0.58, 0.18, 0.52, scarf, 0, 0.87, 0, 0.08).box(0.17, 0.4, 0.07, shade(scarf, 0.9), 0.16, 0.66, 0.245, 0.03);
  if (c.apron) T.box(0.56, 0.7, 0.05, 0xf6ead0, 0, 0.32, 0.23, 0.02).box(0.3, 0.17, 0.03, 0xe2d2b0, 0, 0.26, 0.262, 0.01).box(0.77, 0.06, 0.49, 0xf6ead0, 0, 0.3, 0, 0.02);
  if (c.vest) T.box(0.75, 0.52, 0.47, 0xf2d43c, 0, 0.5, 0, 0.1).box(0.765, 0.06, 0.485, 0xf3f7fd, 0, 0.42, 0, 0.02).box(0.765, 0.06, 0.485, 0xf3f7fd, 0, 0.6, 0, 0.02);
  if (c.badge) T.ball(0.07, 0.08, 0.02, 0xf2c84b, -0.18, 0.62, 0.245); if (c.pack) T.box(0.52, 0.6, 0.26, c.pack, 0, 0.5, -0.33, 0.1).box(0.36, 0.24, 0.1, shade(c.pack, 0.8), 0, 0.36, -0.46, 0.04);
  if (c.bag) T.box(0.42, 0.34, 0.18, 0x8a5426, -0.42, 0.0, 0.06, 0.05).box(0.07, 1.02, 0.47, 0x6e3d1b, 0.02, 0.45, 0, 0.02, { rz: -0.75 }); if (c.shell) T.ball(0.46, 0.5, 0.24, 0x2f8a4c, 0, 0.46, -0.26).ball(0.4, 0.44, 0.24, 0x3fae63, 0, 0.46, -0.3).box(0.16, 0.16, 0.05, 0x246b3b, 0, 0.6, -0.53, 0.02, { rz: 0.78 }).box(0.13, 0.13, 0.05, 0x246b3b, 0.17, 0.4, -0.5, 0.02, { rz: 0.78 }).box(0.13, 0.13, 0.05, 0x246b3b, -0.17, 0.4, -0.5, 0.02, { rz: 0.78 });
  if (c.robe) T.box(0.78, 0.46, 0.5, coat, 0, -0.2, 0, 0.08).box(0.8, 0.06, 0.52, scarf, 0, -0.38, 0, 0.02); if (c.shawl) T.box(0.84, 0.3, 0.56, c.shawl, 0, 0.72, 0, 0.12).box(0.3, 0.4, 0.06, c.shawl, 0, 0.5, 0.25, 0.03, { rz: 0.78 }).box(0.86, 0.05, 0.58, shade(c.shawl, 1.35), 0, 0.59, 0, 0.02); put(T, torso);

  const H = new Sculpt(); H.box(0.6, 0.58, 0.56, skin, 0, 0.3, 0, 0.17).ball(0.045, 0.05, 0.05, shade(skin, 0.9), 0, 0.25, 0.285); [-1, 1].forEach(s => H.ball(0.06, 0.08, 0.05, shade(skin, 0.93), s * 0.3, 0.29, 0).ball(0.065, 0.04, 0.02, 0xf0a08c, s * 0.19, 0.2, 0.268).box(0.13, 0.03, 0.03, hair, s * 0.14, 0.445, 0.28, 0.01, { rz: s * -0.08 }));
  if (c.beard) H.ball(0.27, 0.26, 0.16, 0xf1f1ee, 0, 0.08, 0.18).box(0.26, 0.05, 0.05, 0xf1f1ee, 0, 0.185, 0.29, 0.02); else H.box(0.14, 0.026, 0.02, 0x9c4a3c, 0, 0.135, 0.278, 0.01); if (c.glasses) [-1, 1].forEach(s => H.add(new THREE.TorusGeometry(0.085, 0.014, 6, 18), 0x1c2438, s * 0.14, 0.33, 0.305));
  H.box(0.65, 0.2, 0.61, hair, 0, 0.54, -0.02, 0.09).box(0.63, c.longHair ? 0.8 : 0.52, 0.2, hair, 0, c.longHair ? 0.2 : 0.33, -0.23, 0.08); if (c.longHair) [-1, 1].forEach(s => H.box(0.1, 0.5, 0.3, hair, s * 0.31, 0.24, -0.08, 0.04)); if (c.bun) H.ball(0.17, 0.16, 0.15, hair, 0, 0.62, -0.3).ball(0.05, 0.05, 0.05, scarf, 0.1, 0.7, -0.24); if (c.tails) [-1, 1].forEach(s => H.ball(0.1, 0.2, 0.1, hair, s * 0.38, 0.12, -0.08).ball(0.05, 0.05, 0.06, scarf, s * 0.35, 0.3, -0.08));
  if (c.hat === 'santa') { H.box(0.7, 0.16, 0.66, 0xf6f8fc, 0, 0.55, 0, 0.07); H.add(cone(0.33, 0.62, 16), 0xd92d2d, 0, 0.9, -0.05, { rx: -0.25 }).ball(0.1, 0.1, 0.1, 0xffffff, 0, 1.18, -0.13); }
  else if (c.hat === 'headphones') { H.box(0.67, 0.12, 0.62, hair, 0, 0.63, -0.02, 0.05).add(new THREE.TorusGeometry(0.36, 0.035, 8, 20, Math.PI), 0x232c44, 0, 0.36, 0); [-1, 1].forEach(s => H.ball(0.07, 0.13, 0.13, c.scarf || 0xd92d2d, s * 0.36, 0.33, 0)); }
  else if (c.hat === 'cap') { H.box(0.66, 0.2, 0.64, c.hatColor || 0x1b2540, 0, 0.6, -0.01, 0.09).box(0.52, 0.05, 0.26, c.hatColor || 0x1b2540, 0, 0.54, 0.4, 0.02).box(0.2, 0.11, 0.03, 0xf2d68a, 0, 0.63, 0.315, 0.01); }
  else if (c.hat === 'chef') { H.box(0.64, 0.16, 0.62, 0xfafbff, 0, 0.6, -0.01, 0.06).ball(0.38, 0.22, 0.36, 0xfafbff, 0, 0.8, -0.02).ball(0.2, 0.15, 0.2, 0xf0f3fa, 0.14, 0.92, 0.04).ball(0.2, 0.15, 0.2, 0xf0f3fa, -0.14, 0.92, -0.04); }
  else if (c.hat === 'hood') { H.box(0.76, 0.3, 0.72, c.hatColor, 0, 0.58, -0.04, 0.14).box(0.74, 0.7, 0.3, c.hatColor, 0, 0.3, -0.26, 0.12); [-1, 1].forEach(s => H.box(0.12, 0.6, 0.5, c.hatColor, s * 0.34, 0.28, -0.04, 0.05).ball(0.11, 0.11, 0.07, c.hatColor, s * 0.24, 0.8, 0).ball(0.06, 0.06, 0.04, 0xf6c9d4, s * 0.24, 0.8, 0.05)); }
  else if (c.hat !== 'bare') { H.box(0.66, 0.26, 0.63, c.hatColor || 0x3fa9f5, 0, 0.62, -0.01, 0.11).box(0.69, 0.11, 0.66, shade(c.hatColor || 0x3fa9f5, 0.8), 0, 0.51, -0.01, 0.05).ball(0.1, 0.1, 0.1, 0xf6f8fc, 0, 0.8, 0); } put(H, head);
  const eyes = joint(head, 0, 0.33, 0.275), E = new Sculpt(); [-1, 1].forEach(s => E.ball(0.045, 0.062, 0.022, 0x18202f, s * 0.14, 0, 0.004).ball(0.015, 0.018, 0.01, 0xffffff, s * 0.14 + 0.014, 0.022, 0.024)); put(E, eyes);

  const arm = s => { const sh = joint(torso, s * 0.45, 0.76, 0), A = new Sculpt(); put(A.box(0.23, 0.46, 0.25, coat, 0, -0.18, 0, 0.1), sh); const el = joint(sh, 0, -0.39, 0), B = new Sculpt(); put(B.box(0.2, 0.38, 0.21, coat, 0, -0.14, 0, 0.09).box(0.22, 0.09, 0.23, scarf, 0, -0.29, 0, 0.03).ball(0.1, 0.11, 0.11, c.gloves || skin, 0, -0.39, 0.01).ball(0.035, 0.06, 0.04, c.gloves || skin, -s * 0.09, -0.36, 0.05), el); return { sh, el, hand: joint(el, 0, -0.41, 0.02) }; };
  const leg = s => { const hip = joint(pelvis, s * 0.18, 0.02, 0), A = new Sculpt(), pants = c.pants || 0x26324e; A.box(0.27, 0.54, 0.3, pants, 0, -0.23, 0, 0.1); if (c.skirt) A.box(0.38, 0.5, 0.46, c.skirt, s * 0.02, -0.2, 0, 0.09).box(0.39, 0.05, 0.47, shade(c.skirt, 1.4), s * 0.02, -0.41, 0, 0.02); put(A, hip); const kn = joint(hip, 0, -0.48, 0), B = new Sculpt(); put(B.box(0.24, 0.48, 0.27, pants, 0, -0.2, 0, 0.09).box(0.27, 0.12, 0.3, shade(0x5a3a22, 1.25), 0, -0.37, 0.01, 0.04), kn); const an = joint(kn, 0, -0.42, 0); put(new Sculpt().box(0.275, 0.2, 0.42, 0x4a2f1b, 0, -0.07, 0.06, 0.07).box(0.285, 0.05, 0.44, 0x20160e, 0, -0.147, 0.06, 0.02), an); return { hip, kn, an, foot: joint(an, 0, -0.17, 0.05) }; };
  const L = arm(-1), R = arm(1), l = leg(-1), rr = leg(1), body = weld(root, parts); root.scale.setScalar(size); head.scale.setScalar(big);
  const hit = new THREE.Mesh(pickGeo, skinMat); hit.position.y = 1.25; hit.layers.set(5); hit.userData.noBake = true; root.add(hit); // clicks test this simple cylinder, not every triangle
  return { root, pelvis, torso, head, eyes, L, R, l, r: rr, gear: {}, blink: Math.random() * 4, tilt: 0, size, body };
}

// Props are made the first time someone needs them: [slot, sculpt, extra, grip].
// A prop with a grip is modelled upright (y up, z away from the body) and is turned back upright every frame,
// whatever the arm is doing, so cups never pour and candles never burn downwards.
const flame = (x, y, z, s = 1) => { const f = new THREE.Mesh(unitBall, mat(0xffe2a0, { emissive: 0xffa93d, emissiveIntensity: 2.4 })); f.scale.set(0.045 * s, 0.09 * s, 0.045 * s); f.position.set(x, y, z); return f; };
const lineGeo = new THREE.BoxGeometry(0.23, 0.003, 0.012);
const PROPS = {
  cup: k => { const s = new Sculpt().add(cyl(0.115, 0.09, 0.22), 0xd92d2d, 0, 0.03, 0.12).add(cyl(0.1, 0.1, 0.02), 0x4a2412, 0, 0.136, 0.12).ball(0.035, 0.025, 0.035, 0xffffff, 0.03, 0.15, 0.13).ball(0.03, 0.022, 0.03, 0xffffff, -0.035, 0.15, 0.1).add(new THREE.TorusGeometry(0.06, 0.018, 6, 12), 0xd92d2d, 0.12, 0.03, 0.09, { ry: 0.6 }); return [[k.R.hand, s, null, 'R']]; },
  empty: k => [[k.R.hand, new Sculpt().add(cyl(0.115, 0.09, 0.22), 0xf6ead0, 0, 0.03, 0.12).add(cyl(0.09, 0.09, 0.02), 0xcbb890, 0, 0.134, 0.12), null, 'R']],
  wrap: k => [[k.R.hand, new Sculpt().ball(0.08, 0.07, 0.08, 0xf1ead8, 0, 0.03, 0.08).box(0.12, 0.05, 0.1, 0xe2d6bb, 0.02, 0.06, 0.07, 0.02, { rz: 0.5, rx: 0.4 }).box(0.05, 0.03, 0.09, 0xc62f2f, -0.02, 0.09, 0.09, 0.01, { rz: -0.4 }), null, 'R']],
  letter: k => [[k.R.hand, new Sculpt().box(0.36, 0.24, 0.03, 0xfaf3e2, -0.02, 0.08, 0.1, 0.01, { rx: -0.35 }).ball(0.035, 0.035, 0.02, 0xc62f2f, -0.02, 0.09, 0.118), null, 'R']],
  card: k => [[k.R.hand, new Sculpt().box(0.3, 0.19, 0.02, 0x7fd0ff, -0.02, 0.08, 0.1, 0.01, { rx: -0.35 }).box(0.08, 0.1, 0.022, 0xfaf3e2, -0.1, 0.085, 0.108, 0.01, { rx: -0.35 }), null, 'R']],
  cloth: k => [[k.R.hand, new Sculpt().box(0.3, 0.05, 0.24, 0x5fc0ee, 0, -0.08, 0.04, 0.02), null, 'R']],
  record: k => [[k.R.hand, new Sculpt().add(cyl(0.34, 0.34, 0.03, 26), 0x12151e, -0.1, 0.06, 0.26, { rx: 0.5 }).add(cyl(0.11, 0.11, 0.036, 18), 0xe2a52b, -0.1, 0.06, 0.26, { rx: 0.5 }), null, 'R']],
  phone: k => [[k.R.hand, new Sculpt().box(0.17, 0.3, 0.03, 0x141a2a, 0, 0.1, 0.06, 0.02).box(0.14, 0.25, 0.012, 0x9fd4ff, 0, 0.1, 0.042, 0.005), null, 'R']],
  hammer: k => [[k.R.hand, new Sculpt().add(cyl(0.03, 0.03, 0.5, 8), 0xa4672f, 0, 0, 0.2, { rx: Math.PI / 2 }).box(0.12, 0.26, 0.12, 0x8d99ad, 0, 0, 0.44, 0.02)]],
  candle: k => [[k.R.hand, new Sculpt().add(cyl(0.055, 0.06, 0.34, 10), 0xf6ead0, 0, 0.14, 0.09).add(cyl(0.1, 0.07, 0.04, 14), 0xe8c25a, 0, 0.0, 0.09).add(cyl(0.008, 0.008, 0.05, 5), 0x2a2018, 0, 0.325, 0.09), flame(0, 0.41, 0.09), 'R']],
  book: k => [[k.R.hand, new Sculpt().box(0.09, 0.46, 0.34, 0x2f5fa8, 0.03, 0.1, 0.04, 0.02).box(0.07, 0.43, 0.33, 0xfaf3e2, 0.03, 0.1, 0.052, 0.01), null, 'R']],
  fork: k => [[k.R.hand, new Sculpt().add(cyl(0.012, 0.014, 0.24, 6), 0xd8dfec, 0, 0.08, 0).box(0.05, 0.08, 0.014, 0xd8dfec, 0, 0.22, 0, 0.005).ball(0.035, 0.035, 0.03, 0xb8743a, 0, 0.26, 0), null, 'R']],
  knife: k => [[k.R.hand, new Sculpt().add(cyl(0.022, 0.024, 0.16, 8), 0x4a2f1b, 0, 0.02, 0).box(0.012, 0.34, 0.055, 0xdfe6f0, 0, 0.27, 0.008, 0.004), null, 'R'], [k.L.hand, new Sculpt().add(cyl(0.016, 0.018, 0.2, 6), 0x4a2f1b, 0, 0.02, 0).box(0.05, 0.14, 0.012, 0xdfe6f0, 0, 0.18, 0, 0.004), null, 'L']],
  nuts: k => [[k.L.hand, new Sculpt().add(cone(0.12, 0.3, 12), 0xe9d5a8, 0, 0.04, 0.08, { rx: Math.PI }).ball(0.05, 0.05, 0.05, 0x6b3a1c, 0.03, 0.2, 0.08).ball(0.05, 0.05, 0.05, 0x7a4526, -0.04, 0.2, 0.1).ball(0.05, 0.05, 0.05, 0x5f3318, 0, 0.21, 0.04), null, 'L']],
  ginger: k => [[k.R.hand, new Sculpt().ball(0.08, 0.08, 0.03, 0xb8743a, 0, 0.27, 0.05).box(0.12, 0.17, 0.05, 0xb8743a, 0, 0.13, 0.05, 0.02).box(0.26, 0.06, 0.05, 0xb8743a, 0, 0.17, 0.05, 0.02).box(0.06, 0.14, 0.05, 0xb8743a, -0.05, 0.02, 0.05, 0.02, { rz: -0.25 }).box(0.06, 0.14, 0.05, 0xb8743a, 0.05, 0.02, 0.05, 0.02, { rz: 0.25 }).ball(0.014, 0.014, 0.01, 0xffffff, 0, 0.17, 0.078).ball(0.014, 0.014, 0.01, 0xffffff, 0, 0.12, 0.078).ball(0.014, 0.014, 0.01, 0xffffff, 0, 0.17, 0.022), null, 'R']],
  bun: k => [[k.R.hand, new Sculpt().box(0.14, 0.11, 0.34, 0xe0b071, 0, 0.05, 0.04, 0.05).ball(0.045, 0.045, 0.21, 0xa8432a, 0, 0.11, 0.04), null, 'R']],
  hay: k => [[k.R.hand, new Sculpt().box(0.5, 0.07, 0.08, 0xd8b45a, -0.26, 0.05, 0.06, 0.02, { ry: 0.3 }).box(0.5, 0.07, 0.08, 0xc79f45, -0.26, 0.09, 0.08, 0.02, { ry: -0.25 }).box(0.46, 0.06, 0.07, 0xe2c46e, -0.26, 0.12, 0.06, 0.02, { ry: 0.05 }), null, 'R']],
  crumbs: k => [[k.L.hand, new Sculpt().box(0.16, 0.22, 0.1, 0xe9d5a8, 0, 0.06, 0.06, 0.02).box(0.13, 0.03, 0.07, 0xc79f45, 0, 0.165, 0.06, 0.01), null, 'L']],
  snowball: k => [[k.R.hand, new Sculpt().ball(0.11, 0.11, 0.11, 0xf6faff, 0, 0.03, 0.07), null, 'R']],
  ladle: k => [[k.R.hand, new Sculpt().add(cyl(0.014, 0.014, 0.5, 6), 0xc3ccd9, 0, -0.12, 0.08).ball(0.06, 0.045, 0.06, 0xc3ccd9, 0, -0.38, 0.1), null, 'R']],
  lantern: k => { const h = addHalo(new THREE.Group(), 0, -0.24, 0.05, 1.3, warmGlow, 0.5); h.userData.own = true; const g = new THREE.Group(); new Sculpt().add(new THREE.TorusGeometry(0.07, 0.012, 6, 14), 0x27324a, 0, -0.04, 0.05).box(0.2, 0.03, 0.2, 0x27324a, 0, -0.12, 0.05, 0.01).box(0.2, 0.03, 0.2, 0x27324a, 0, -0.38, 0.05, 0.01).add(cyl(0.02, 0.1, 0.08, 6), 0x27324a, 0, -0.08, 0.05).mesh(g); g.add(new THREE.Mesh(cyl(0.07, 0.07, 0.22, 8), mat(0xffe9b8, { emissive: 0xffc765, emissiveIntensity: 1.9 })), h); g.children[1].position.set(0, -0.25, 0.05); return [[k.R.hand, null, g, 'R']]; },
  openbook: k => { const g = new THREE.Group(); g.position.set(0, 0.5, 0.58); g.rotation.x = -0.72; new Sculpt().box(0.34, 0.03, 0.44, 0x2f5fa8, -0.17, 0, 0, 0.01, { rz: -0.16 }).box(0.34, 0.03, 0.44, 0x2f5fa8, 0.17, 0, 0, 0.01, { rz: 0.16 }).box(0.31, 0.034, 0.41, 0xfaf3e2, -0.16, 0.024, 0, 0.01, { rz: -0.13 }).box(0.31, 0.034, 0.41, 0xfaf3e2, 0.16, 0.024, 0, 0.01, { rz: 0.13 }).mesh(g); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(lineGeo, mat(0x8a93a8)); l.position.set(s * 0.165, 0.047, -0.15 + i * 0.055); l.rotation.z = s * 0.13; g.add(l); } return [[k.torso, null, g]]; },
  news: k => { const g = new THREE.Group(); g.position.set(0, 0.6, 0.56); g.rotation.x = -0.3; new Sculpt().box(0.36, 0.52, 0.012, 0xf1ece0, -0.18, 0, 0, 0.004, { ry: 0.16 }).box(0.36, 0.52, 0.012, 0xf1ece0, 0.18, 0, 0, 0.004, { ry: -0.16 }).box(0.6, 0.06, 0.02, 0x2a3040, 0, 0.19, 0.03, 0.004).mesh(g); return [[k.torso, null, g]]; },
  clip: k => { const g = new THREE.Group(); g.position.set(-0.12, 0.5, 0.52); g.rotation.x = -0.75; new Sculpt().box(0.36, 0.03, 0.46, 0x8a5426, 0, 0, 0, 0.01).box(0.31, 0.03, 0.39, 0xfaf3e2, 0, 0.014, -0.02, 0.01).box(0.14, 0.05, 0.05, 0xc3ccd9, 0, 0.025, 0.2, 0.01).mesh(g); return [[k.torso, null, g]]; },
  tray: k => { const g = new THREE.Group(); g.position.set(0, 0.5, 0.58); new Sculpt().box(0.72, 0.03, 0.46, 0xb5652f, 0, 0, 0, 0.012).box(0.74, 0.06, 0.03, 0x8a4a22, 0, 0.02, 0.23, 0.01).box(0.74, 0.06, 0.03, 0x8a4a22, 0, 0.02, -0.23, 0.01).add(cyl(0.17, 0.12, 0.05, 18), 0xfaf6ec, -0.1, 0.045, 0).ball(0.1, 0.06, 0.08, 0xb8743a, -0.13, 0.09, 0).ball(0.05, 0.05, 0.05, 0x4f9a45, -0.02, 0.085, 0.05).add(cyl(0.07, 0.055, 0.15, 12), 0xd92d2d, 0.24, 0.09, 0.02).mesh(g); return [[k.torso, null, g]]; },
  yarn: k => { const g = new THREE.Group(); g.position.set(0, 0.42, 0.46); new Sculpt().add(cyl(0.01, 0.01, 0.42, 5), 0xe2c46e, 0.06, 0.05, 0, { rz: 0.9 }).add(cyl(0.01, 0.01, 0.42, 5), 0xe2c46e, -0.06, 0.05, 0.02, { rz: -0.9 }).box(0.26, 0.3, 0.03, 0xd92d2d, 0, -0.1, 0.01, 0.01).box(0.265, 0.05, 0.034, 0xf6f8fc, 0, -0.06, 0.01, 0.01).box(0.265, 0.05, 0.034, 0xf6f8fc, 0, -0.17, 0.01, 0.01).mesh(g); return [[k.torso, null, g]]; },
  box: k => { const g = new THREE.Group(); g.position.set(0, 0.24, 0.46); new Sculpt().box(0.34, 0.26, 0.3, 0x2f6fde, 0, 0, 0, 0.02).box(0.35, 0.27, 0.07, 0xffe08a, 0, 0, 0, 0.01).box(0.07, 0.27, 0.31, 0xffe08a, 0, 0, 0, 0.01).ball(0.07, 0.04, 0.04, 0xffe08a, -0.06, 0.16, 0).ball(0.07, 0.04, 0.04, 0xffe08a, 0.06, 0.16, 0).mesh(g); return [[k.torso, null, g]]; },
  plank: k => { const g = new THREE.Group(); g.position.set(0.42, 1.0, 0.1); g.rotation.x = 0.1; new Sculpt().box(0.24, 0.12, 2.3, 0xc08a4e, 0, 0, 0, 0.02).box(0.2, 0.1, 2.1, 0xd9a868, 0.02, 0.1, 0.05, 0.02).mesh(g); return [[k.torso, null, g]]; },
  gift: k => { const g = new THREE.Group(); g.position.set(0, 0.32, 0.56); new Sculpt().box(0.56, 0.5, 0.5, 0xd92d2d, 0, 0, 0, 0.03).box(0.58, 0.52, 0.1, 0xffe08a, 0, 0, 0, 0.02).box(0.1, 0.52, 0.52, 0xffe08a, 0, 0, 0, 0.02).ball(0.1, 0.06, 0.05, 0xffe08a, -0.09, 0.29, 0).ball(0.1, 0.06, 0.05, 0xffe08a, 0.09, 0.29, 0).mesh(g); return [[k.torso, null, g]]; },
  broom: k => { const g = new THREE.Group(); new Sculpt().add(cyl(0.028, 0.028, 1.5, 8), 0xa4672f, 0, -0.6, 0).box(0.5, 0.12, 0.12, 0x8a5426, 0, -1.32, 0, 0.03).box(0.54, 0.26, 0.13, 0xe2b84b, 0, -1.47, 0, 0.03).mesh(g); k.tool = { g, len: 1.6, mid: 0.6 }; return [[k.torso, null, g]]; },
  shovel: k => { const g = new THREE.Group(); new Sculpt().add(cyl(0.03, 0.03, 1.24, 8), 0xa4672f, 0, -0.52, 0).box(0.22, 0.05, 0.05, 0x232c44, 0, 0.11, 0, 0.02).box(0.1, 0.14, 0.05, 0x8d99ad, 0, -1.12, 0, 0.02).box(0.52, 0.4, 0.035, 0x3f7fc4, 0, -1.34, 0, 0.015).box(0.03, 0.4, 0.09, 0x3f7fc4, -0.25, -1.34, 0.03, 0.01).box(0.03, 0.4, 0.09, 0x3f7fc4, 0.25, -1.34, 0.03, 0.01).box(0.52, 0.04, 0.05, 0xc3ccd9, 0, -1.54, 0, 0.01).mesh(g); k.tool = { g, len: 1.56, mid: 0.55 }; return [[k.torso, null, g]]; },
  skisCarry: k => { const g = new THREE.Group(); g.position.set(0.4, 0.7, 0.05); g.rotation.set(0.5, 0, -0.1); [-0.07, 0.07].forEach(x => new Sculpt().box(0.15, 2.3, 0.05, 0xd92d2d, x, 0.25, 0, 0.02).box(0.15, 0.26, 0.05, 0xffe08a, x, 1.44, 0.05, 0.02, { rx: 0.5 }).mesh(g)); return [[k.torso, null, g]]; },
  skis: k => { const ski = () => new Sculpt().box(0.2, 0.05, 2.1, 0xd92d2d, 0, 0, 0.1, 0.02).box(0.2, 0.05, 0.32, 0xffe08a, 0, 0.07, 1.24, 0.02, { rx: -0.5 }).box(0.16, 0.08, 0.36, 0x232c44, 0, 0.05, 0, 0.02), pole = () => new Sculpt().add(cyl(0.018, 0.014, 1.3, 8), 0xd8dfec, 0, -0.5, 0.05).add(cyl(0.06, 0.06, 0.02, 12), 0x232c44, 0, -1.04, 0.05); return [[k.l.foot, ski()], [k.r.foot, ski()], [k.L.hand, pole(), null, 'L'], [k.R.hand, pole(), null, 'R']]; },
  skates: k => { const s = () => new Sculpt().box(0.28, 0.22, 0.42, 0xf6f8fc, 0, 0.1, 0.01, 0.06).box(0.04, 0.09, 0.5, 0xc3ccd9, 0, -0.02, 0.02, 0.01).box(0.05, 0.1, 0.06, 0xc3ccd9, 0, 0.03, -0.14, 0.01).box(0.05, 0.1, 0.06, 0xc3ccd9, 0, 0.03, 0.17, 0.01); return [[k.l.foot, s()], [k.r.foot, s()]]; },
  skatesCarry: k => { const s = new Sculpt(); [-0.09, 0.09].forEach((x, i) => s.box(0.13, 0.26, 0.3, 0xf6f8fc, x, -0.2 - i * 0.05, 0.03, 0.05).box(0.03, 0.05, 0.36, 0xc3ccd9, x, -0.36 - i * 0.05, 0.03, 0.01).add(cyl(0.01, 0.01, 0.14, 5), 0xd92d2d, x * 0.5, -0.05, 0.03, { rz: x > 0 ? 0.5 : -0.5 })); return [[k.L.hand, s, null, 'L']]; },
  rod: k => {
    const g = new THREE.Group(); const stick = new THREE.Group(); g.add(stick); new Sculpt().add(cyl(0.012, 0.035, 2.6, 8), 0xc98a45, 0, 1.2, 0).add(cyl(0.045, 0.045, 0.34, 10), 0x232c44, 0, 0.02, 0).add(cyl(0.07, 0.07, 0.07, 14), 0xc3ccd9, 0.06, 0.22, 0, { rz: Math.PI / 2 }).mesh(stick);
    const tip = new THREE.Group(); tip.position.y = 2.5; stick.add(tip); const line = new THREE.Mesh(cyl(0.007, 0.007, 1, 5), mat(0xeef3fa)); line.geometry.translate(0, -0.5, 0); const bob = new THREE.Mesh(unitBall, mat(0xe5383b)); bob.scale.setScalar(0.08); const fish = new THREE.Group(); new Sculpt().ball(0.1, 0.26, 0.05, 0x9fc4dc, 0, -0.2, 0).add(cone(0.12, 0.18, 4), 0x7fa9c6, 0, -0.5, 0, { sz: 0.35 }).mesh(fish); fish.visible = false; tip.add(line, bob, fish); k.rod = { g, stick, tip, line, bob, fish }; return [[k.torso, null, g]];
  }
};
function setGear(a, name) {
  a.gear = name; const rig = a.rig;
  if (name !== 'none' && !rig.gear[name]) rig.gear[name] = PROPS[name](rig).map(([slot, sculpt, extra, grip]) => { const g = extra && extra.isGroup ? extra : new THREE.Group(); if (sculpt) sculpt.mesh(g); if (extra && !extra.isGroup) g.add(extra); g.userData.grip = grip; g.traverse(o => { o.raycast = NO_HIT; }); slot.add(g); return g; });
  for (const k in rig.gear) rig.gear[k].forEach(g => { g.visible = k === name; });
}

// ---- Animation. P is this frame's target pose; joints ease towards it.
const L1 = 0.48, L2 = 0.42, SOLE = 0.17, P = {};
// Two-bone leg: puts the sole on the ground (lift = height above it) fz in front of the hip. tip > 0: heel up, standing on the toes; tip < 0: on the heel
function legTo(side, h, fz, lift = 0, tip = 0) {
  const sn = Math.sin(tip), cs = Math.cos(tip), y = Math.max(0.12, h - lift - SOLE * cs - (tip > 0 ? 0.24 : -0.13) * sn), z = fz + (tip > 0 ? 0.24 : -0.13) * (1 - cs) + SOLE * sn;
  const d = clamp(Math.hypot(y, z), 0.2, L1 + L2 - 0.004), kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), up = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  P[side + 'h'] = -(Math.atan2(z, y) + up); P[side + 'k'] = kn; P[side + 'a'] = tip;
}
function stand(h = 1.05, lz = 0.03, rz = -0.03) { P.y = h; legTo('l', h + 0.02, lz); legTo('r', h + 0.02, rz); }
function sitLegs() { P.y = 0.7; P.lh = P.rh = -1.5; P.lk = P.rk = 1.42; }
// shoulder, elbow, outward, forearm folded inward. The odd-looking numbers in HAND were solved so that the hand lands on that point
const armR = (s, e, o = 0.08, f = 0) => { P.rs = s; P.re = e; P.ro = o; P.rf = f; }, armL = (s, e, o = 0.08, f = 0) => { P.ls = s; P.le = e; P.lo = o; P.lf = f; };
const HAND = { view: [-1.29, -0.97, -0.17, 0.12], viewTray: [-1.78, -0.05, -0.08, -0.08], chest: [-0.2, -1.78, 0, 0.38], mouth: [-1.45, -1.29, -0.35, 0.72], nibble: [-1.38, -1.28, -0.35, 0.68], candle: [-0.5, -1.33, -0.29, 0.7], plate: [-0.52, -0.95, -0.04, 0.7], fork: [-1.45, -1.08, -0.35, 0.5], table: [-0.21, -1.4, -0.04, 0.39], phone: [-1.11, -1.26, -0.35, 0.5], scope: [-1.76, -0.97, -0.35, 0.34], bag: [-0.44, -1.77, -0.05, 0.7], pick: [-0.63, -1.42, -0.35, 0.74], knit: [-0.34, -1.08, -0.19, 0.71], tray: [-0.28, -1.53, -0.03, 0.45], page: [-0.66, -1.39, -0.03, 0.71], toast: [-1.58, -1.12, -0.08, 0.37], carve: [-0.57, -1.27, -0.07, 0.69], pray: [-0.85, -1.71, -0.29, 0.89], lantern: [0.05, -1.14, 0, -0.13], feed: [-0.73, -1.13, 0, 0.37], point: [-1.75, -0.93, 0, -0.13], clap: [-0.69, -1.32, -0.34, 0.7], lap: [-0.53, -0.05, -0.04, 0.7],
  fishR: [-0.19, -0.42, -0.55, 0.31], fishL: [-0.54, -0.55, -0.42, 0.3], biteR: [-0.13, -0.58, -0.51, 0.46], biteL: [-0.52, -0.67, -0.4, 0.37], pole: [0.16, -1.61, 0.23, 0.17], sweepR: [-0.15, -1.67, -0.17, 0.81], sweepL: [-0.63, -0.05, -0.53, 0.01], digR: [0.01, -1.88, -0.09, 0.81], digL: [-0.61, -0.05, -0.51, 0.01], liftR: [0.06, -1.69, -0.04, 0.81], liftL: [-0.51, -0.77, -0.31, 0.4], mouse: [-0.39, -1.39, -0.03, 0.35], keys: [-0.46, -1.2, -0.18, 0.46] };
const mixH = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), handR = h => armR(...h), handL = h => armL(...h), pulse = (t, every, sharp = 2.2) => smooth(clamp(Math.sin(t / every * TAU) * sharp - sharp * 0.45, 0, 1));

const POSES = {
  idle(a, t) { const w = Math.sin(t * 0.5 + a.seed); stand(1.045 + Math.sin(t * 1.7) * 0.008, 0.05, -0.05); P.tz = w * 0.025; P.ty = w * 0.05; armL(0.05, -0.2, 0.09); armR(0.05, -0.2, 0.09); if (!a.lookAt) { P.hy = Math.sin(t * 0.43 + a.seed * 3) * 0.55 * (Math.sin(t * 0.17 + a.seed) > -0.2 ? 1 : 0.2); P.hx = Math.sin(t * 0.31) * 0.06; } },
  walk(a) {
    const v = a.sp / a.rig.size, run = clamp((v - 3.6) / 2, 0, 1), k = clamp(v / 1.4, 0, 1), duty = lerp(0.6, 0.4, run), S = duty * a.stride / 2 * k, h = lerp(1.0, 0.96, run) + 0.02;
    const foot = (sd, ph) => { ph -= Math.floor(ph); const up = 0.62 * k, down = -0.26 * k * (1 - run); if (ph < duty) { const u = ph / duty; legTo(sd, h, lerp(S, -S, u), 0, u < 0.18 ? down * (1 - u / 0.18) : u > 0.55 ? up * Math.pow((u - 0.55) / 0.45, 1.4) : 0); } else { const u = (ph - duty) / (1 - duty); legTo(sd, h, lerp(-S, S, smooth(u)), Math.sin(u * Math.PI) * lerp(0.07, 0.24, run) * k, lerp(up, down, smooth(u))); } }; // heel strikes first, toes push off last
    foot('l', a.phase); foot('r', a.phase + 0.5); const c = Math.cos(a.phase * TAU - 0.25), b = Math.cos(a.phase * TAU * 2); P.y = h - 0.02 + b * lerp(0.018, 0.05, run) * k; P.tx = lerp(0.05, 0.24, run); P.ty = -c * 0.13 * k; P.hy = c * 0.1 * k; P.tz = Math.sin(a.phase * TAU) * 0.03 * k;
    const sw = lerp(0.5, 0.85, run) * k; armL(c * sw * -1, lerp(-0.3, -1.45, run) - Math.max(0, -c) * 0.25, 0.1); armR(c * sw, lerp(-0.3, -1.45, run) - Math.max(0, c) * 0.25, 0.1); P.ls = c * sw; P.rs = -c * sw;
  },
  talk(a, t) { stand(1.045); const e = Math.sin(t * 2.3 + a.seed), f = Math.sin(t * 3.1); armR(-0.55 - e * 0.22, -1.15 + f * 0.25, 0.18); armL(-0.2 + f * 0.12, -0.7, 0.12); P.hx = Math.sin(t * 2.6) * 0.07; P.tz = e * 0.03; },
  listen(a, t) { stand(1.045); armL(-0.1, -0.35, 0.1); armR(-0.1, -0.35, 0.1); P.hx = 0.05 + Math.max(0, Math.sin(t * 2.2)) * 0.12; P.hz = Math.sin(t * 0.8) * 0.07; },
  look(a, t) { stand(1.045); P.hy = Math.sin(t * 2.1) * 0.95; armR(-1.9, -1.75, 0.25); armL(0, -0.25); },
  read(a, t) { stand(1.045); P.hx = -0.1 + Math.sin(t * 0.7) * 0.07; P.hy = Math.sin(t * 0.9) * 0.16; armL(-0.35, -1.75, 0.02); armR(-0.55, -1.95, 0.0); },
  reach(a, t) { stand(1.05); P.tx = 0.14; armR(-1.45 + Math.sin(t * 3) * 0.1, -0.25); armL(-0.2, -0.4); },
  give(a) { stand(1.045); P.tx = 0.1; armR(-1.05, -0.45, 0, 0.15); armL(-0.1, -0.3); },
  type(a, t) { stand(1.045); P.hx = 0.2; armL(-0.75 + Math.sin(t * 13) * 0.05, -0.95); armR(-0.75 + Math.sin(t * 13 + 2) * 0.05, -0.95); },
  write(a, t) { stand(1.03); P.tx = 0.24; P.hx = 0.28; armR(-0.95 + Math.sin(t * 7) * 0.05, -0.75, Math.sin(t * 1.3) * 0.12); armL(-0.8, -0.8, 0.05); },
  brew(a, t) { stand(1.04); P.tx = 0.08; P.hx = 0.12; armR(-1.15 + Math.sin(t * 4) * 0.12, -0.55); armL(-1.1, -0.6); },
  saw(a, t) { const s = Math.sin(t * 6.5); stand(1.0, 0.24, -0.24); P.tx = 0.32; P.hx = 0.18; armR(-0.95 - s * 0.38, -0.5 + s * 0.38); armL(-1.0, -0.45); },
  hammer(a, t) { const s = Math.max(0, Math.sin(t * 7)); stand(1.02, 0.12, -0.12); P.tx = 0.2; P.hx = 0.24; armR(-1.7 + (1 - s) * 0.95, -0.85 + (1 - s) * 0.35); armL(-0.95, -0.55); },
  wipe(a, t) { stand(1.02, 0.12, -0.1); P.tx = 0.34; P.hx = 0.12; armR(-0.98 + Math.cos(t * 4.4) * 0.16, -0.4, Math.sin(t * 4.4) * 0.35); armL(-0.55, -0.7); P.ty = Math.sin(t * 4.4) * 0.08; },
  glass(a, t) { stand(1.05); armR(-2.0 + Math.cos(t * 3.8) * 0.3, -0.35, Math.sin(t * 3.8) * 0.4); armL(-0.1, -0.3); P.hx = -0.18; P.ty = Math.sin(t * 3.8) * 0.06; },
  sweep(a, t) { const s = Math.sin(t * 3.3); stand(1.0, 0.16, -0.16); P.tx = 0.16; P.ty = s * 0.32; P.hx = 0.24; handR(HAND.sweepR); handL(HAND.sweepL); },
  shovel(a, t) { const c = (t / 2.6) % 1, u = smooth(clamp(c < 0.6 ? (c - 0.3) / 0.25 : (1 - c) / 0.25, 0, 1)), dig = c < 0.3 ? Math.sin(c / 0.3 * Math.PI) : 0; stand(1.0 - dig * 0.06, 0.2, -0.2); P.tx = lerp(0.32 + dig * 0.14, 0.02, u); P.ty = u * 0.55; P.hx = 0.2 - u * 0.1; handR(mixH(HAND.digR, HAND.liftR, u)); handL(mixH(HAND.digL, HAND.liftL, u)); },
  pray(a, t) { stand(1.04); P.tx = 0.12; P.hx = 0.3; handL(HAND.pray); handR(HAND.pray); },
  bow() { stand(1.03, 0.02, -0.02); P.tx = 0.85; P.hx = 0.25; armL(-0.75, -0.2, 0); armR(-0.75, -0.2, 0); },
  arcade(a, t) { stand(1.02, 0.1, -0.08); P.tx = 0.16; P.hx = 0.1; P.tz = Math.sin(t * 2.9) * 0.05; armL(-0.92 + Math.sin(t * 7) * 0.07, -0.62, Math.sin(t * 5) * 0.1); armR(-0.92 + Math.abs(Math.sin(t * 11)) * 0.08, -0.62); },
  groove(a, t) { const b = Math.sin(t * 4.2); stand(1.03 - Math.abs(b) * 0.02); P.hx = 0.1 + b * 0.14; armR(-0.95, -2.2, 0.62); armL(-0.1, -0.3); P.tz = b * 0.04; },
  dance(a, t) {
    const w = t * 5.6 + a.seed, s = Math.sin(w), h = 0.97 - Math.abs(Math.cos(w)) * 0.06; P.y = h; legTo('l', h + 0.02, 0.06, Math.max(0, s) * 0.16); legTo('r', h + 0.02, 0.06, Math.max(0, -s) * 0.16); P.tz = Math.sin(w * 0.5) * 0.12; P.ty = Math.sin(w * 0.5) * 0.25; P.hz = -Math.sin(w * 0.5) * 0.12;
    if (a.id % 3 === 0) { armL(-2.5 + s * 0.3, -0.5, 0.35); armR(-2.5 - s * 0.3, -0.5, 0.35); } else if (a.id % 3 === 1) { armL(-0.9 + s * 0.5, -1.4, 0.3); armR(-0.9 - s * 0.5, -1.4, 0.3); } else { armL(-0.3 + s * 0.3, -1.5, 0.7); armR(-2.6 + s * 0.35, -0.3, 0.3); }
  },
  dj(a, t) { const b = Math.sin(t * 5.2); stand(1.03 - Math.abs(b) * 0.03); P.hx = 0.16 + b * 0.12; P.tz = Math.sin(t * 2.6) * 0.06; armL(-0.95 + Math.sin(t * 2.1) * 0.15, -0.55, 0.1); if (Math.sin(t * 0.55) > 0.25) armR(-2.65 + b * 0.18, -0.35, 0.3); else armR(-0.95 + Math.sin(t * 9) * 0.1, -0.55, 0.06); },
  cheer(a, t) { const j = Math.abs(Math.sin(t * 7)); stand(1.05); P.y = 1.0 + j * 0.12; armL(-2.8, -0.25, 0.4 + j * 0.15); armR(-2.8, -0.25, 0.4 + j * 0.15); P.hx = -0.15; },
  crouch(a, t) { P.y = 0.56; legTo('l', 0.58, 0.2); legTo('r', 0.58, -0.08); P.tx = 0.4; P.hx = -0.25; const p = Math.max(0, Math.sin(t * 0.8)); P.tz = p * 0.28; P.hy = p * 0.4 - 0.1; armL(-0.9, -1.0); armR(-0.9, -1.0); },
  cover(a, t) { stand(1.03); P.tx = 0.14; P.hx = 0.22; armL(-1.75, -1.75, -0.22); armR(-1.75, -1.75, -0.22); P.tz = Math.sin(t * 2) * 0.03; },
  pat(a, t) { P.y = 0.8; legTo('l', 0.82, 0.18); legTo('r', 0.82, -0.12); P.tx = 0.38; armL(-1.15 + Math.sin(t * 5) * 0.2, -0.35, 0.12); armR(-1.15 - Math.sin(t * 5) * 0.2, -0.35, 0.12); },
  sing(a, t) { const s = Math.sin(t * 1.9 + a.seed); stand(1.045); P.tz = s * 0.06; P.hz = -s * 0.07; P.hx = -0.1 + Math.sin(t * 3.8) * 0.05; armL(-0.62, -1.5, -0.02, 0.62); armR(-0.62, -1.5, -0.02, 0.62); },
  clap(a, t) { stand(1.045 + Math.abs(Math.sin(t * 6)) * 0.012); handR(HAND.clap); handL(HAND.clap); const c = Math.max(0, Math.sin(t * 12)) * 0.22; P.rf -= c; P.lf -= c; P.hx = -0.06; P.tz = Math.sin(t * 3) * 0.03; },
  rub(a, t) { stand(1.04); const s = Math.sin(t * 7) * 0.08; handR(HAND.clap); handL(HAND.clap); P.re += s; P.le -= s; P.hx = 0.14; P.hz = Math.sin(t * 0.9) * 0.05; P.tx = 0.06; },
  photo(a, t) { stand(1.03, 0.1, -0.08); P.tx = -0.06; P.hx = -0.1; handR(HAND.phone); handL(mixH(HAND.phone, HAND.pick, 0.25)); P.gt = -0.12 + Math.sin(t * 1.3) * 0.04; },
  sit(a, t) { sitLegs(); armL(-0.45, -0.6, 0.02); armR(-0.45, -0.6, 0.02); P.hy = Math.sin(t * 0.4 + a.seed) * 0.35; },
  sip(a, t) { sitLegs(); const u = pulse(t, 7.5); handR(mixH(HAND.chest, HAND.mouth, u)); P.gt = -0.62 * u; armL(-0.55, -0.7, 0.02); P.hx = -u * 0.12; P.hy = Math.sin(t * 0.37 + a.seed) * 0.35 * (1 - u); P.tx = 0.03; },
  drink(a, t) { stand(1.045, 0.05, -0.04); const u = pulse(t, 7); handR(mixH(HAND.chest, HAND.mouth, u)); P.gt = -0.62 * u; armL(0.05, -0.25, 0.09); P.hx = -u * 0.12; P.hy = Math.sin(t * 0.4 + a.seed) * 0.4 * (1 - u); },
  eat(a, t) { sitLegs(); const u = pulse(t, 3.6), c = Math.sin(t * 9) * 0.03 * (1 - u); P.tx = 0.14 - u * 0.05; P.hx = 0.16 - u * 0.2 + Math.max(0, Math.sin(t * 7)) * 0.03; P.hy = Math.sin(t * 0.33 + a.seed) * 0.3 * (1 - u); handR(mixH(HAND.plate, HAND.fork, u)); P.rs += c; P.gt = lerp(2.35, -1.25, u); handL(HAND.table); },
  nibble(a, t) { const u = pulse(t, 4.6); if (a.seat) { sitLegs(); P.tx = 0.05; } else stand(1.045, 0.04, -0.04); P.hx = 0.05 - u * 0.1 + Math.max(0, Math.sin(t * 6.5)) * 0.03; P.hy = Math.sin(t * 0.36 + a.seed) * 0.4 * (1 - u); if (a.gear === 'nuts') { handL(HAND.bag); handR(mixH(HAND.pick, HAND.nibble, u)); } else { handR(mixH(HAND.chest, HAND.nibble, u)); P.gt = -0.5 * u; armL(a.seat ? -0.5 : 0, a.seat ? -0.6 : -0.2, 0.03); } },
  toast(a, t) { sitLegs(); handR(HAND.toast); P.rs += Math.sin(t * 3) * 0.05; handL(HAND.table); P.hx = -0.12; P.tx = 0.06; },
  carve(a, t) { const w = Math.sin(t * 5); if (a.seat) sitLegs(); else stand(1.04, 0.08, -0.06); P.tx = 0.22; P.hx = 0.2; handR(HAND.carve); P.rs += w * 0.09; P.re -= w * 0.12; P.gt = 1.35; handL(HAND.carve); P.gl = 1.9; },
  stir(a, t) { stand(1.045); P.tx = 0.1; P.hx = 0.26; handR(HAND.feed); P.rs += Math.sin(t * 3.4) * 0.1; P.ro += Math.cos(t * 3.4) * 0.14; armL(-0.35, -0.9, 0.05, 0.3); },
  chop(a, t) { stand(1.045); P.tx = 0.14; P.hx = 0.28; handR(HAND.carve); P.re -= Math.max(0, Math.sin(t * 9)) * 0.22; P.gt = 1.5; handL(HAND.carve); P.gl = 1.6; },
  knit(a, t) { sitLegs(); P.hx = 0.24; P.tx = 0.04; const w = Math.sin(t * 6) * 0.05; handR(HAND.knit); handL(HAND.knit); P.re += w; P.le -= w; P.hy = Math.sin(t * 0.3 + a.seed) * 0.25 * (Math.sin(t * 0.11) > 0 ? 1 : 0); },
  paper(a, t) { sitLegs(); handR(HAND.page); handL(HAND.page); P.hx = 0.1; P.hy = Math.sin(t * 0.8) * 0.16; },
  scope(a, t) { stand(1.04, 0.12, -0.06); P.tx = 0.1; P.hx = -0.06; P.ty = Math.sin(t * 0.35) * 0.06; handR(HAND.scope); handL(HAND.scope); },
  gaze(a, t) { stand(1.04, 0.1, -0.08); P.tx = 0.12; armL(-0.62, -0.1, -0.05); armR(-0.62, -0.1, -0.05); P.hx = -0.02 + Math.sin(t * 0.23 + a.seed) * 0.1; P.hy = Math.sin(t * 0.29 + a.seed) * 0.6; if (Math.sin(t * 0.21 + a.seed * 2) > 0.86) handR(HAND.point); },
  watch(a, t) { stand(1.045 + Math.sin(t * 1.7) * 0.006, 0.05, -0.05); P.tx = -0.07; P.hx = -0.42 + Math.sin(t * 0.7 + a.seed) * 0.06; P.hy = Math.sin(t * 0.5 + a.seed) * 0.3; const m = Math.sin(t * 0.45 + a.seed * 2); if (m > 0.55) { handR(HAND.clap); handL(HAND.clap); const c = Math.max(0, Math.sin(t * 13)) * 0.2; P.rf -= c; P.lf -= c; } else if (m < -0.75) handR(HAND.point); else { armL(0.05, -0.25, 0.08); armR(0.05, -0.25, 0.08); } },
  feed(a, t) { stand(1.03, 0.1, -0.08); P.tx = 0.16; P.hx = 0.14; handR(HAND.feed); P.re += Math.sin(t * 1.4) * 0.06; armL(-0.1, -0.4); },
  scatter(a, t) { sitLegs(); const u = pulse(t, 4.2); P.tx = 0.08 + u * 0.1; P.hx = 0.2; handL(HAND.bag); handR(mixH(HAND.pick, [-1.15, -0.25, 0.1, 0], u)); },
  throwing(a, t) { stand(1.03, 0.2, -0.2); const u = clamp(a.throwK || 0, 0, 1); P.ty = lerp(0.5, -0.45, u); P.tx = lerp(-0.08, 0.26, u); armR(lerp(-2.7, -0.9, u), lerp(-1.3, -0.2, u), 0.12); armL(lerp(-1.1, 0.2, u), -0.4, 0.1); },
  floor(a, t) { P.y = 0.3; P.sole = 0; P.lh = P.rh = -1.42; P.lk = 0.55; P.rk = 0.4; P.tx = 0.16; P.hx = 0.24; P.hy = Math.sin(t * 0.6 + a.seed) * 0.3; armL(-0.7 + Math.sin(t * 2.6) * 0.14, -0.5, 0.02, 0.35); armR(-0.7 + Math.cos(t * 3.1) * 0.16, -0.5, 0.02, 0.35); },
  open(a, t) { P.y = 0.3; P.sole = 0; P.lh = P.rh = -1.42; P.lk = 0.55; P.rk = 0.4; P.tx = 0.2; P.hx = 0.26; const w = Math.sin(t * 8) * 0.12; armL(-0.62 + w, -0.7, -0.05, 0.5); armR(-0.62 - w, -0.7, -0.05, 0.5); },
  warm(a, t) { sitLegs(); P.tx = 0.16; armL(-1.08 + Math.sin(t * 2.2) * 0.05, -0.32, -0.04); armR(-1.08 - Math.sin(t * 2.2) * 0.05, -0.32, -0.04); P.hy = Math.sin(t * 0.4 + a.seed) * 0.4; },
  study(a, t) { sitLegs(); P.tx = 0.16; P.hx = 0.3; P.hy = Math.sin(t * 0.7) * 0.14; armL(-0.78, -0.75, -0.1); armR(-0.78 + (Math.sin(t * 0.45) > 0.8 ? Math.sin(t * 6) * 0.12 : 0), -0.75, -0.1); },
  laces(a, t) { sitLegs(); P.tx = 0.78; P.hx = 0.2; armL(-0.95 + Math.sin(t * 6) * 0.09, -0.12, -0.04); armR(-0.95 - Math.sin(t * 6) * 0.09, -0.12, -0.04); },
  fish(a, t) { sitLegs(); const b = a.bite ? Math.sin(t * 16) * 0.05 : 0; P.tx = a.bite ? -0.12 : 0.06; handR(a.bite ? HAND.biteR : HAND.fishR); handL(a.bite ? HAND.biteL : HAND.fishL); P.rs += b; P.ls += b; P.hx = 0.12; },
  desk(a, t) { sitLegs(); P.tx = 0.08; P.hx = 0.1; const w = Math.sin(t * 0.31) > 0.1; handR(HAND.mouse); P.rs += Math.sin(t * 1.7) * 0.03; P.ro += Math.sin(t * 1.1) * 0.04; if (w) { P.rs += Math.sin(t * 14) * 0.03; P.ro -= 0.12; } handL(HAND.keys); P.ls += Math.sin(t * 12 + 1) * (w ? 0.04 : 0.012); P.hy = Math.sin(t * 0.5) * 0.1; },
  skate(a) { const s = Math.sin(a.phase * TAU), h = 0.92; P.y = h - 0.02; legTo('l', h, 0.02 - Math.max(0, s) * 0.4, Math.max(0, s) * 0.16); legTo('r', h, 0.02 - Math.max(0, -s) * 0.4, Math.max(0, -s) * 0.16); P.tx = 0.34; P.tz = -s * 0.12; P.hx = -0.2; armL(s * 0.6, -0.4, 0.32); armR(-s * 0.6, -0.4, 0.32); },
  leap(a, t) { const s = Math.sin(t * 3 + a.seed) * 0.05; P.y = 1.06; P.lh = -0.95; P.lk = 1.25; P.rh = -0.25; P.rk = 0.75; P.sole = 0.6; P.tx = 0.24; P.hx = -0.14; if (a.twirl > 0) { P.lh = -0.3; P.lk = 0.5; armL(-1.5, -1.3, -0.35); armR(-1.5, -1.3, -0.35); } else { armL(-0.5 + s, -0.25, 1.15); armR(-0.5 - s, -0.25, 1.15); } },
  spin(a) { stand(1.04, 0.05, 0); legTo('r', 1.05, 0.16, 0.34); armL(-1.5, -1.3, -0.35); armR(-1.5, -1.3, -0.35); },
  ski(a, t) { P.y = 0.8; legTo('l', 0.82, 0.02); legTo('r', 0.82, 0.02); P.tx = 0.5; P.hx = -0.32; armL(-0.55, -1.05, 0.28); armR(-0.55, -1.05, 0.28); P.tz = -(a.lean || 0); },
  glide(a, t) { const s = Math.sin(a.phase * TAU); P.y = 1.0; legTo('l', 1.02, s * 0.2); legTo('r', 1.02, -s * 0.2); P.tx = 0.16; armL(-0.4 - s * 0.45, -0.6, 0.12); armR(-0.4 + s * 0.45, -0.6, 0.12); },
  tow() { stand(1.03, 0.04, -0.02); P.tx = -0.07; armR(-1.25, -0.5, -0.1); armL(-0.2, -0.5, 0.1); },
  doze(a, t) { sitLegs(); const b = Math.sin(t * 1.2 + a.seed); P.hx = 0.5 + b * 0.03; P.hz = 0.14; P.tx = 0.1 + b * 0.012; armL(...HAND.lap); armR(...HAND.lap); },
  lie(a, t) { P.y = 1.05; P.sole = 0; P.lh = P.rh = -0.03; P.lk = P.rk = 0.05; armL(-0.03, -0.12, 0.03); armR(-0.03, -0.12, 0.03); P.tx = Math.sin(t * 1.1) * 0.012; P.hz = 0.16; }
};
POSES.play = POSES.floor;
// What the hands do while carrying something and walking or standing
const holdR = () => handR(HAND.chest), CARRY = {
  cup: holdR, empty: holdR, letter: holdR, card: holdR, ginger: holdR, bun: holdR, snowball: holdR, hay: holdR, record: () => handR(HAND.tray), phone: holdR, book: () => armR(-0.05, -1.35, 0.02, 0.12), fork: holdR, lantern: () => handR(HAND.lantern), nuts: () => handL(HAND.bag), crumbs: () => handL(HAND.bag),
  candle: () => { handR(HAND.candle); handL(mixH(HAND.candle, HAND.pick, 0.3)); }, tray: () => { handR(HAND.tray); handL(HAND.tray); }, box: () => { handR(HAND.tray); handL(HAND.tray); },
  clip: () => armL(-0.35, -1.4, 0.0, 0.2), gift: () => { armL(-0.72, -0.72, -0.12, 0.1); armR(-0.72, -0.72, -0.12, 0.1); }, plank: () => armR(-0.6, -2.35, 0.2), skisCarry: () => armR(-0.7, -2.1, 0.15), broom: () => handR(HAND.pole), shovel: () => handR(HAND.pole), rod: () => handR(HAND.pole), skatesCarry: () => { P.ls *= 0.3; P.le = -0.25; P.lf = 0; }, openbook: () => { handR(HAND.page); handL(HAND.page); }, news: () => { handR(HAND.page); handL(HAND.page); }
}, FREE_HANDS = { leap: 1, idle: 1, walk: 1, talk: 1, listen: 1, look: 1, sit: 1, glide: 0 };
const TWO_HANDS = { tray: 1, gift: 1, box: 1, candle: 1, openbook: 1, news: 1 };
const gQ = new THREE.Quaternion(), gT = new THREE.Quaternion(), gE = new THREE.Euler();

// Long tools are laid through the hands themselves, so the grip is right in every pose, for every body size
const hA = new THREE.Vector3(), hB = new THREE.Vector3(), hD = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
const handIn = (A, out) => out.copy(A.hand.position).applyQuaternion(A.el.quaternion).add(A.el.position).applyQuaternion(A.sh.quaternion).add(A.sh.position); // where a hand is, seen from the torso
function holdTool(r, work) {
  const { g, len, mid } = r.tool; handIn(r.R, hA); if (!work) { g.quaternion.setFromEuler(gE.set(2.95, 0, 0.1)); g.position.copy(hD.set(0, mid, 0).applyQuaternion(g.quaternion)).add(hA); return; } // carried head up
  handIn(r.L, hB); hD.copy(hA).sub(hB).normalize(); g.quaternion.setFromUnitVectors(UPY, hD); const down = -hD.clone().applyQuaternion(r.torso.quaternion).y, top = r.pelvis.position.y + hB.copy(hA).applyQuaternion(r.torso.quaternion).y, reach = down < -0.2 ? Math.min(top / -down, len) : len; g.position.copy(hA).addScaledVector(hD, len - reach); // the head rests on the ground, the shaft slides through the hands
}
function holdRod(a, r, pose, t) {
  const R = r.rod, f = pose === 'fish'; handIn(r.R, hA); R.g.position.copy(hA); if (f) { handIn(r.L, hB); R.g.quaternion.setFromUnitVectors(UPY, hB.sub(hA).normalize()); } else if (a.isPlayer && eyes.value > 0) R.g.quaternion.setFromEuler(gE.set(0.75, 0, 0.2)); else R.g.quaternion.setFromEuler(gE.set(-0.34, 0, -0.12)); // both hands on the grip, or over the shoulder; ahead of you in your own eyes
  gQ.copy(r.torso.quaternion).multiply(R.g.quaternion); R.tip.quaternion.copy(gQ).invert(); hD.set(0, 2.5, 0).applyQuaternion(gQ).add(hB.copy(hA).applyQuaternion(r.torso.quaternion)); // the line always hangs straight down
  const len = !f ? 0.3 : a.catch ? 0.9 : clamp((a.y + (a.perch || 0) - LAKE.y - 0.04) / r.size + r.pelvis.position.y + hD.y, 0.4, 3.4); R.line.scale.y = len; R.bob.position.y = -len + (f && !a.catch ? Math.sin(t * (a.bite ? 20 : 2.4)) * (a.bite ? 0.09 : 0.03) : 0); R.fish.visible = !!a.catch; R.fish.position.y = -len; R.fish.rotation.z = Math.sin(t * 13) * 0.35;
}
function placeBody(a, dt) { // where the body stands; people nobody can see get only this, their joints wait
  const r = a.rig, size = r.size;
  const gy = a.floor !== undefined && a.floor !== null ? a.floor : groundY(a.x, a.z); a.y = a.y === undefined ? gy : a.fly || (a.gear === 'skates' || a.gear === 'skis') && !a.seat && (a.floor === undefined || a.floor === null) && a.h !== undefined ? a.h : damp(a.y, gy, a.anchored ? 22 : 13, dt); a.perch = damp(a.perch || 0, a.seat && a.anchored ? 0.7 * (1 - size) : 0, 9, dt); // short legs dangle from a normal chair
  r.root.position.set(a.x, a.y + (a.lift || 0) + a.perch, a.z); r.root.rotation.set(a.pitch || 0, a.yaw, 0); if (a.isPlayer || a.isFriend) dressDeer(a, dt);
}
function animate(a, dt, t) {
  const r = a.rig, k = 1 - Math.exp(-(a.pose === 'walk' ? 24 : 9) * dt), T = t + a.seed * 10;
  const size = r.size; a.stride = 1.05 + 0.34 * Math.max(a.sp / size, 1); a.phase += (a.walked || 0) / (a.stride * size); if (a.pose === 'skate') a.phase += dt * 0.12;
  P.y = 1.05; P.tx = P.ty = P.tz = P.hx = P.hy = P.hz = 0; armL(0, -0.15); armR(0, -0.15); P.lh = P.lk = P.rh = P.rk = P.gt = P.gl = 0; P.sole = 1; P.la = P.ra = 0;
  let pose = a.fly && a.pose !== 'floor' && (a.air > 0.09 || a.up > 1.6) ? 'leap' : a.pose; if ((pose === 'idle' || pose === 'walk') && !a.anchored) pose = a.sp > 0.25 ? 'walk' : 'idle';
  const own = a.isPlayer && eyes.value > 0, chest = HAND.chest, tray = HAND.tray, candle = HAND.candle, bag = HAND.bag, pole = HAND.pole; if (own) { HAND.chest = HAND.candle = HAND.bag = HAND.pole = HAND.view; HAND.tray = HAND.viewTray; } // through your own eyes, what you hold is lifted into sight
  POSES[pose](a, T); if (a.gear !== 'none' && FREE_HANDS[pose] && CARRY[a.gear]) CARRY[a.gear](); if (own) { HAND.chest = chest; HAND.tray = tray; HAND.candle = candle; HAND.bag = bag; HAND.pole = pole; } if (a.stoop && pose !== 'lie') { P.tx += a.stoop; P.hx -= a.stoop * 0.8; }
  if (a.lookAt && pose !== 'lie') P.hy = clamp(wrapAngle(Math.atan2(a.lookAt.x - a.x, a.lookAt.z - a.z) - a.yaw), -1.15, 1.15);
  if (a.wave > 0) { a.wave -= dt; if (!TWO_HANDS[a.gear]) { const o = 0.35 + Math.sin(t * 11) * 0.28; if (a.gear === 'none' || a.gear === 'clip' || a.gear === 'skatesCarry') armR(-2.75, -0.3, o); else armL(-2.75, -0.3, o); } }
  r.pelvis.position.y += (P.y - r.pelvis.position.y) * k; const e = (o, x, y, z) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
  e(r.torso, P.tx, P.ty, P.tz); e(r.head, P.hx, P.hy, P.hz); e(r.L.sh, P.ls, 0, -P.lo); e(r.L.el, P.le, 0, P.lf); e(r.R.sh, P.rs, 0, P.ro); e(r.R.el, P.re, 0, -P.rf); e(r.l.hip, P.lh, 0, 0); e(r.l.kn, P.lk, 0, 0); e(r.r.hip, P.rh, 0, 0); e(r.r.kn, P.rk, 0, 0); r.l.an.rotation.x = P.la - (r.l.hip.rotation.x + r.l.kn.rotation.x) * P.sole; r.r.an.rotation.x = P.ra - (r.r.hip.rotation.x + r.r.kn.rotation.x) * P.sole; // soles stay flat on the ground
  if (a.isPlayer && (a.gear === 'tray' || a.gear === 'trayDone')) r.gear[a.gear][0].position.set(0, own ? 0.98 : 0.5, own ? 0.9 : 0.58);
  if (a.gear !== 'none') { // keep hand-held things upright: undo the rotation of torso, shoulder and elbow
    r.tilt += (P.gt - r.tilt) * k; r.tiltL = (r.tiltL || 0) + (P.gl - (r.tiltL || 0)) * k; let polar = 0; if (a.gear === 'skis') polar = pose === 'ski' ? 1.15 : 0.35;
    for (const g of r.gear[a.gear]) { const h = g.userData.grip; if (!h) continue; const A = r[h]; gQ.copy(r.torso.quaternion).multiply(A.sh.quaternion).multiply(A.el.quaternion).invert(); g.quaternion.copy(gQ).multiply(gT.setFromEuler(gE.set(polar || (h === 'L' ? r.tiltL : r.tilt), 0, 0))); }
  }
  r.blink -= dt; if (r.blink < 0) r.blink = 2 + Math.random() * 4; r.eyes.scale.y = pose === 'lie' || pose === 'doze' || pose === 'pray' || pose === 'cover' ? 0.12 : r.blink < 0.12 ? 0.12 : 1;
  if (a.gear === 'broom' || a.gear === 'shovel') holdTool(r, pose === 'sweep' || pose === 'shovel');
  placeBody(a, dt);
  if (a.gear === 'rod') holdRod(a, r, pose, t);
}
