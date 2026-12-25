// chất liệu vải của game, chép nguyên từ js/09a-body.js
/* hàm nhìn xuyên vật che của game, trang mẫu không cần */ var seePast = () => {}, SEE = {};
window.VAI_CU = sh => {
  sh.vertexShader = 'attribute vec3 aFab;\nvarying vec3 vFab;\nvarying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFab = aFab; vRest = position;');
  sh.fragmentShader = `varying vec3 vFab;
varying vec3 vRest;
float fH = 0.0, fTint = 1.0, fRough = 0.82, fSheen = 0.0, fSkin = 0.0;
float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wob(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }
void fabric() {
  float m = floor(vFab.x + 0.5); if (m < 0.5) return;
  float px = length(fwidth(vRest)), turn = atan(vRest.x - vFab.z, vRest.z) * 0.15915494, on = step(0.5, vFab.y);
  vec2 p = vec2(mix(vRest.x + vRest.z * 0.8, turn * vFab.y * 0.022, on) + 7.0, vRest.y + 3.0), st = vec2(mix(p.x / 0.022, turn * vFab.y, on), vRest.y / 0.02);
  #define NEAR(d) (1.0 - smoothstep(0.22, 0.6, px / (d)))
  if (m < 1.5) { fRough = 0.62; fSkin = 1.0; fTint = 0.985 + 0.03 * wob(p * 40.0); }
  else if (m < 2.5) { float g = wob(p * 13.0) * 0.6 + wob(p * 41.0) * 0.4, f = NEAR(0.009); fTint = 0.9 + 0.2 * g + (wob(p * 230.0) - 0.5) * 0.2 * f; fH = wob(p * 170.0) * 0.0016 * f; fRough = 0.96; fSheen = 0.45; }
  else if (m < 3.5) { float f = NEAR(0.022), x = fract(st.x) * 2.0 - 1.0, ax = abs(x), r = fract(st.y + ax * 0.62), leg = 1.0 - pow(abs(ax * 2.0 - 1.0), 2.4), h = leg * (0.35 + 0.65 * sin(r * 3.14159)); fTint = mix(0.95, 0.7 + 0.42 * h, f) * (0.95 + 0.1 * wob(p * 11.0)); fH = h * 0.0045 * f; fRough = 0.97; fSheen = 0.35; }
  else if (m < 4.5) { float f = NEAR(0.03), g = wob(p * vec2(15.0, 30.0)); fTint = 0.94 + 0.11 * g; fH = g * 0.0034 * f; fRough = 0.6; fSheen = 0.12; }
  else if (m < 5.5) { float f = NEAR(0.011); fTint = 0.93 + 0.12 * wob(p * 18.0) + 0.13 * f * sin((st.x * 0.022 + p.y) * 560.0); fRough = 0.92; fSheen = 0.15; }
  else if (m < 6.5) { float f = NEAR(0.016), g = wob(p * 19.0); fTint = 0.88 + 0.22 * g; fH = (wob(p * 80.0) + wob(p * vec2(34.0, 60.0))) * 0.0011 * f; fRough = 0.42 + 0.2 * g; }
  else if (m < 7.5) { float f = NEAR(0.018), g = wob(p * vec2(90.0, 46.0)) * 0.55 + wob(p * vec2(37.0, 24.0)) * 0.45; fTint = 0.84 + 0.28 * mix(0.5, g, f); fH = g * 0.009 * f; fRough = 1.0; fSheen = 0.5; }
  else if (m < 8.5) { float f = NEAR(0.007); fTint = 0.955 + 0.075 * wob(p * vec2(22.0, 12.0)) + 0.05 * f * (sin(st.x * 6.28 * 2.0) * sin(p.y * 900.0)); fH = wob(p * vec2(30.0, 13.0)) * 0.002; fRough = 0.9; fSheen = 0.15; }
  else if (m < 9.5) { float f = NEAR(0.012), a = turn * 170.0, g = wob(vec2(a + wob(vec2(a * 0.2, p.y * 9.0)) * 2.4, p.y * 7.0)), g2 = wob(vec2(a * 0.31, p.y * 4.0)); fTint = 0.8 + 0.2 * g2 + 0.3 * mix(0.5, g, f); fH = g * 0.0024 * f; fRough = 0.58; fSheen = 0.25; }
  else if (m < 10.5) { fRough = 0.26; }
  else if (m < 11.5) { float f = NEAR(0.015), c = 0.5 + 0.5 * cos(p.x * 420.0); fTint = mix(0.94, 0.78 + 0.3 * c, f) * (0.95 + 0.1 * wob(p * 15.0)); fH = c * 0.0026 * f; fRough = 0.95; fSheen = 0.4; }
  else if (m < 12.5) { fRough = 0.34; fTint = 0.97 + 0.05 * wob(p * 20.0); }
  else if (m < 13.5) { fRough = 0.1; }
  else if (m < 14.5) { float f = NEAR(0.012), z = abs(fract(p.x * 17.0) - 0.5) * 2.0, h = step(0.5, fract((p.y + z * 0.028) * 46.0)); fTint = 0.92 + f * (h - 0.5) * 0.2 + (wob(p * 95.0) - 0.5) * 0.34 * f + (wob(p * 15.0) - 0.5) * 0.12; fRough = 0.97; fSheen = 0.35; }
  else if (m < 15.5) { float g = wob(p * vec2(9.0, 6.0)); fTint = 0.86 + 0.2 * g; fRough = 0.86; fSheen = 1.15; }
  else if (m < 16.5) { float f = NEAR(0.03), c = 0.5 + 0.5 * cos(st.x * 3.14159); fTint = mix(0.92, 0.66 + 0.42 * c, f); fH = c * 0.0055 * f; fRough = 0.97; fSheen = 0.3; }
  else { vec2 q = abs(fract(vec2(p.x, p.y) * 11.0) - 0.5) * 2.0; float a = smoothstep(0.42, 0.5, q.x), b = smoothstep(0.42, 0.5, q.y), c = step(0.9, q.x) + step(0.9, q.y); fTint = mix(1.0, 0.56, (a + b) * 0.5) + 0.12 * c * (1.0 - a * b) + (wob(p * 14.0) - 0.5) * 0.1; fRough = 0.94; fSheen = 0.25; }
}
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfabric(); diffuseColor.rgb *= fTint;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vFab.x > 0.5) roughnessFactor = fRough;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (vFab.x > 0.5) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), q1 = cross(sy, normal), q2 = cross(normal, sx); float det = dot(sx, q1); vec3 g = sign(det) * (dFdx(fH) * q1 + dFdy(fH) * q2); normal = normalize(abs(det) * normal + g); }`)
    // nap of the cloth and blood under the skin: both only pass on light that is really there, so nobody glows at night
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
if (vFab.x > 0.5) { float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6), k = 1.0 + rim * fSheen * 1.3; reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k;
if (fSkin > 0.5) { float l = dot(reflectedLight.directDiffuse, vec3(0.3, 0.6, 0.1)) / max(0.02, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))); reflectedLight.directDiffuse *= mix(vec3(1.35, 0.94, 0.84), vec3(1.0), smoothstep(0.0, 0.45, l)); reflectedLight.indirectDiffuse *= vec3(1.1, 0.985, 0.94); reflectedLight.directSpecular *= 0.6; } }`);
  seePast(sh, SEE.folk);
};
// Dựng lại mô hình đang dùng trong game (xuất bằng xuatcu.js) để so sánh, giữ nguyên chất liệu của game.
(function (root, f) { if (typeof module !== 'undefined') module.exports = f; else root.hinhCu = f; })(this, function (THREE) {
  const TY = { Uint16Array, Uint8Array, Int8Array, Uint32Array, Float32Array };
  const doc = buf => { const rd = r => new TY[r[0]](buf, r[2], r[1]); return { rd, pos(q) { const a = rd(q.r), P = new Float32Array(a.length); for (let i = 0; i < a.length; i++) P[i] = q.lo[i % 3] + a[i] / 65535 * q.span; return new THREE.BufferAttribute(P, 3); }, mau(r) { return new THREE.Float32BufferAttribute(Float32Array.from(rd(r), v => v * v / 65025), 3); } }; };
  function nguoi(head, buf) { const d = doc(buf), J = head.J, geo = {}; for (const n in head.nguoi) { const h = head.nguoi[n], g = new THREE.BufferGeometry(); g.setAttribute('position', d.pos(h.P)); g.setAttribute('normal', new THREE.BufferAttribute(d.rd(h.N), 3, true)); g.setAttribute('color', d.mau(h.C)); g.setAttribute('aFab', new THREE.BufferAttribute(d.rd(h.F), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(d.rd(h.SI), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(d.rd(h.SW), 4, true)); g.setIndex(new THREE.BufferAttribute(d.rd(h.I), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.25, 0), 1.7); geo[n] = g; }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, skinning: true }); mat.userData.cu = true; mat.extensions = { derivatives: true }; mat.onBeforeCompile = window.VAI_CU; mat.customProgramCacheKey = () => 'nguoi-cu';
    return { geo, mat, dung(n) { const h = head.nguoi[n], root = new THREE.Group(), B = []; h.bones.forEach(([p, at], i) => { const b = new THREE.Bone(); b.position.set(...at); (p < 0 ? root : B[p]).add(b); B[i] = b; }); root.updateMatrixWorld(true); const sk = new THREE.Skeleton(B), m = new THREE.SkinnedMesh(geo[n], mat); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m); const b = k => B[J.indexOf(k)], rig = { root, pelvis: b('pelvis'), torso: b('torso'), head: b('head'), eyes: b('eyes'), L: { sh: b('Lsh'), el: b('Lel'), hand: b('Lha') }, R: { sh: b('Rsh'), el: b('Rel'), hand: b('Rha') }, l: { hip: b('lhip'), kn: b('lkn'), an: b('lan'), foot: b('lft') }, r: { hip: b('rhip'), kn: b('rkn'), an: b('ran'), foot: b('rft') }, tris: h.tris, draws: 1, blink: 2, setLevel() {}, phu(dt) { rig.blink -= dt; if (rig.blink < 0) rig.blink = 2 + Math.random() * 4; rig.eyes.scale.y = rig.blink < 0.12 ? 0.12 : 1; } }; return rig; } }; }
  function nha(head, buf, tex) { const d = doc(buf), g = new THREE.Group(), kinh = []; let tris = 0, draws = 0; for (const h of head.nha) { const G = new THREE.BufferGeometry(); G.setAttribute('position', d.pos(h.P)); G.setAttribute('normal', new THREE.BufferAttribute(d.rd(h.N), 3, true)); const map = h.anh ? tex[h.anh].clone() : null; if (map) { map.wrapS = h.wrap[0]; map.wrapT = h.wrap[1]; map.repeat.set(h.wrap[2], h.wrap[3]); map.needsUpdate = true; G.setAttribute('uv', new THREE.BufferAttribute(d.rd(h.U), 2)); } G.setIndex(new THREE.BufferAttribute(d.rd(h.I), 1)); let m;
      if (h.k === 'glass') { m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xcfeaff).convertSRGBToLinear(), roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, emissive: new THREE.Color(0xffa84a).convertSRGBToLinear(), emissiveIntensity: 0 }); kinh.push(m); } else if (h.basic) m = new THREE.MeshBasicMaterial({ map, transparent: h.tr }); else { G.setAttribute('color', d.mau(h.C)); G.setAttribute('emi', d.mau(h.E)); m = new THREE.MeshStandardMaterial({ vertexColors: true, map, flatShading: h.flat, roughness: h.shiny ? 0.32 : 0.82, metalness: h.shiny ? 0.45 : 0.02 }); m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec3 emi;\nvarying vec3 vEmi;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmi = emi;'); sh.fragmentShader = 'varying vec3 vEmi;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEmi;'); }; m.customProgramCacheKey = () => 'nha-cu'; }
      m.userData.cu = true; const M = new THREE.Mesh(G, m); M.castShadow = h.k !== 'glass' && !h.basic; M.receiveShadow = true; g.add(M); tris += h.I[1] / 3; draws++; } return { g, tris, draws, kinh, setLevel() {} }; }
  return { nguoi, nha };
});
