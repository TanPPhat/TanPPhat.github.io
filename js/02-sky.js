'use strict';
// =========================================================
// 4. VILLAGE CLOCK, LIGHT, SKY, WEATHER, TERRAIN, LAKE
// =========================================================

// ---- the village clock follows the visitor's own clock; the sky buttons only shift it
const vclock = { offset: 0, live: true, forced: null };
{ const p = new URLSearchParams(location.search).get('luc'); if (p && !isNaN(new Date(p))) { vclock.offset = new Date(p) - Date.now(); vclock.live = false; } } // ?luc=2026-12-24T23:59:30 opens the village at that moment
const villageNow = () => new Date(Date.now() + vclock.offset);
function setVillageTime(h, m = 0, s = 0, day = null) { const d = villageNow(); if (day) d.setMonth(day[1] - 1, day[0]); d.setHours(h, m, s, 0); vclock.offset = d - Date.now(); vclock.live = false; }
function useRealTime() { vclock.offset = 0; vclock.live = true; }
const hourOf = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3.6e6;

// ---- lights (their number never changes while running, so shaders are compiled once)
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1), MOON_DIR = new THREE.Vector3(48, 66, 44).normalize(), SUN_DIR = MOON_DIR.clone(), trueSun = new THREE.Vector3(0, -1, 0);
sun.castShadow = true; sun.shadow.mapSize.set(COARSE ? 2048 : 4096, COARSE ? 2048 : 4096);
sun.shadow.camera.near = 20; sun.shadow.camera.far = 260; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035;
scene.add(sun, sun.target);

// Lamps register here; only the few nearest the camera get a real light, so cost stays flat
const LIGHT_SPOTS = [];
function lightSpot(x, y, z, hex, power, range, flicker = 0) { const s = { x, y, z, color: lin(hex), power, range, flicker, used: false }; LIGHT_SPOTS.push(s); return s; }
const lightPool = []; function lampCount(n) { while (lightPool.length < n) { const l = new THREE.PointLight(0xffffff, 0, 20, 1.6); scene.add(l); lightPool.push({ l, spot: null, k: 0 }); } while (lightPool.length > n) { const p = lightPool.pop(); if (p.spot) p.spot.used = false; scene.remove(p.l); } } lampCount(LAMP_STEPS[OPT.lamps]);

// ---- palettes, blended by the hour
const SKY = {
  night: { top: 0x050a1f, mid: 0x132453, low: 0x2a4279, fog: 0x233b70, hs: 0x6f90dc, hg: 0x46568a, hi: 0.42, sc: 0x9db8f5, si: 0.45, lamp: 1, glow: 1, ex: 1.1, star: 0.95 },
  dawn: { top: 0x33568f, mid: 0xb08fb0, low: 0xffc59a, fog: 0xc7a6b2, hs: 0xc3b6dc, hg: 0xa391a6, hi: 0.72, sc: 0xffc79a, si: 1.1, lamp: 0.6, glow: 0.6, ex: 1.0, star: 0.1 },
  day: { top: 0x3f86d6, mid: 0x8ec5f4, low: 0xdcedfb, fog: 0xc9e0f5, hs: 0xcfe4ff, hg: 0xb9c6da, hi: 0.7, sc: 0xfff0d4, si: 1.7, lamp: 0.1, glow: 0.1, ex: 0.84, star: 0 },
  sunset: { top: 0x3b2a66, mid: 0xb7577a, low: 0xffab7a, fog: 0xd08a88, hs: 0xd7a7c4, hg: 0xa9849a, hi: 0.72, sc: 0xffb27a, si: 1.6, lamp: 0.75, glow: 0.8, ex: 1.0, star: 0.15 },
  dusk: { top: 0x101a44, mid: 0x4a3d7c, low: 0xa8688c, fog: 0x5d5486, hs: 0x9c93cf, hg: 0x73688f, hi: 0.66, sc: 0xb7a4dc, si: 0.12, lamp: 1, glow: 1, ex: 1.08, star: 0.55 }
};
const SKY_KEYS = [[0, 'night'], [5.2, 'night'], [6.0, 'dusk'], [6.9, 'dawn'], [8.4, 'day'], [15.6, 'day'], [17.1, 'sunset'], [18.0, 'dusk'], [18.9, 'night'], [24, 'night']];
const mode = { ...SKY.night, top: new THREE.Color(), mid: new THREE.Color(), low: new THREE.Color(), night: 1 }; // the blended state everything else reads
const cA = new THREE.Color(), cB = new THREE.Color();

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: mode.top }, mid: { value: mode.mid }, low: { value: mode.low }, sd: { value: trueSun }, sc: { value: new THREE.Color(0xffe0b0) }, sk: { value: 0 } },
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top, mid, low, sd, sc; uniform float sk; varying vec3 p;
    void main(){ vec3 n = normalize(p); float h = n.y; vec3 c = mix(low, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.18, 0.75, h));
      float s = max(dot(n, sd), 0.0); c += sc * sk * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.3 + smoothstep(0.9992, 0.9996, s) * 1.2); gl_FragColor = vec4(c, 1.0); }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(640, 32, 20), skyMat); sky.userData.noBake = true; sky.renderOrder = -10; scene.add(sky);
const heavens = new THREE.Group(); heavens.userData.dyn = true; scene.add(heavens); // stars, moon and aurora stay at the same distance wherever the camera goes

const dotTex = glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.75)');
const uT = { value: 0 };
const starMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: uT, a: { value: 1 }, r: { value: 1 } },
  vertexShader: 'attribute vec2 k; uniform float t, r; varying float v; void main(){ v = 0.55 + 0.45 * sin(t * (0.6 + k.y * 2.2) + k.y * 60.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = k.x * r; }',
  fragmentShader: 'uniform float a; varying float v; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), smoothstep(0.5, 0.05, d) * v * a); }'
});
{
  const r = fixedRandom(8), a = [], k = []; for (let i = 0; i < 1500; i++) { const th = r() * TAU, y = 0.03 + r() * 0.97, q = Math.sqrt(1 - y * y); a.push(590 * q * Math.cos(th), 590 * y, 590 * q * Math.sin(th)); k.push(r() < 0.07 ? 4.6 : 1.5 + r() * 1.7, r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 2)); const m = new THREE.Points(g, starMat); m.frustumCulled = false; m.raycast = NO_HIT; heavens.add(m);
}
const moon = new THREE.Group(); moon.position.copy(MOON_DIR).multiplyScalar(560); heavens.add(moon);
const moonMat = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, map: canvasTex(256, 128, (c, w, h) => { const r = fixedRandom(44); c.fillStyle = '#fff7e2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(150,140,120,${0.08 + r() * 0.16})`; c.beginPath(); c.arc(r() * w, h * (0.15 + r() * 0.7), 3 + r() * 15, 0, TAU); c.fill(); } }) });
{ const m = new THREE.Mesh(new THREE.SphereGeometry(17, 32, 24), moonMat); m.userData.noBake = true; m.raycast = NO_HIT; moon.add(m); }
const moonHalo = addHalo(moon, 0, 0, 0, 120, warmGlow, 0.36); moonHalo.userData.own = true;

// ---- aurora: hanging curtains with fine vertical rays, green at the hem and violet above
const auroraMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: uT, a: { value: 0 } },
  vertexShader: `attribute vec4 band; uniform float t; varying vec2 q; varying float s;
    void main(){ float u = uv.x, v = uv.y; s = band.w; q = uv; float w = t * 0.05 + band.w * 7.0;
      float ang = band.x + (u - 0.5) * band.y; float rad = 420.0 + 42.0 * sin(u * 9.0 + w) + 22.0 * sin(u * 23.0 - w * 1.7) + 9.0 * sin(u * 57.0 + w * 2.6);
      float base = band.z + 16.0 * sin(u * 6.0 + w * 0.8) + 7.0 * sin(u * 17.0 - w); float tall = 120.0 + 36.0 * sin(u * 8.0 + band.w * 3.0 + w);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(ang) * rad, base + v * tall, -cos(ang) * rad, 1.0); }`,
  fragmentShader: `uniform float t, a; varying vec2 q; varying float s;
    float h(float n){ return fract(sin(n * 127.1) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
    void main(){ float u = q.x, v = q.y, k = s * 31.0; float warp = n1(u * 14.0 + t * 0.10 + k) * 0.05;
      float rays = 0.5 * n1((u + warp) * 210.0 + t * 0.35 + k) + 0.5 * n1((u + warp) * 74.0 - t * 0.22 + k); rays = 0.28 + 1.05 * rays * rays;
      float patchy = smoothstep(0.24, 0.78, n1(u * 7.0 - t * 0.045 + k)); float hem = smoothstep(0.0, 0.05, v), fall = exp(-v * (2.6 + 2.2 * n1(u * 40.0 + k)));
      vec3 c = mix(vec3(0.10, 0.95, 0.50), vec3(0.08, 0.72, 0.72), smoothstep(0.08, 0.36, v)); c = mix(c, vec3(0.50, 0.22, 0.86), smoothstep(0.28, 0.8, v)); c += vec3(0.75, 0.12, 0.42) * smoothstep(0.075, 0.0, v) * 0.55;
      float side = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u); gl_FragColor = vec4(c * hem * fall * rays * patchy * side * a, 1.0); }`
});
const aurora = new THREE.Group(); heavens.add(aurora);
[[-0.35, 2.3, 118, 0.1], [0.35, 1.9, 150, 0.45], [-0.1, 1.5, 200, 0.8], [2.7, 1.7, 175, 0.62]].forEach(b => { const g = new THREE.PlaneGeometry(1, 1, 180, 6), n = g.attributes.position.count, d = []; for (let i = 0; i < n; i++) d.push(...b); g.setAttribute('band', new THREE.Float32BufferAttribute(d, 4)); const m = new THREE.Mesh(g, auroraMat); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; aurora.add(m); });

// ---- snowfall: flakes live in a box around the camera and are moved entirely by the graphics card
const SNOW_N = COARSE ? 4500 : 15000, snowU = { t: uT, fall: { value: 0 }, wind: { value: new THREE.Vector2() }, c: { value: new THREE.Vector3() }, amount: { value: 0.4 }, px: { value: 900 }, a: { value: 1 }, inside: { value: new THREE.Vector4(1, 0, 1, 0) }, top: { value: 0 } };
const snowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: snowU,
  vertexShader: `attribute vec4 k; uniform float t, fall, amount, px, top; uniform vec2 wind; uniform vec3 c; uniform vec4 inside; varying float o;
    void main(){ vec3 B = vec3(66.0, 36.0, 66.0); float sp = 0.7 + k.x * 0.6; vec3 q = position * B; q.y -= fall * sp; q.xz += wind * (0.6 + k.x * 0.8);
      q.x += sin(t * (0.7 + k.y) + k.z * 40.0) * (0.35 + k.y * 0.5); q.z += cos(t * (0.6 + k.z) + k.y * 40.0) * (0.35 + k.z * 0.5);
      q = mod(q - c + B * 0.5, B) - B * 0.5 + c; vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z;
      float on = step(k.w, amount) * step(1.2, d); if (q.x > inside.x && q.x < inside.y && q.z > inside.z && q.z < inside.w && q.y < top) on = 0.0;
      float s = (0.055 + k.x * k.x * 0.10) * px / max(d, 0.5); o = on * smoothstep(1.2, 4.0, d) * smoothstep(38.0, 24.0, d) * min(1.0, s / 1.6); gl_PointSize = on * clamp(s, 1.6, 26.0); }`,
  fragmentShader: 'uniform float a; varying float o; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0), (1.0 - smoothstep(0.25, 1.0, d)) * o * a); }'
});
function snowField() { const p = new Float32Array(SNOW_N * 3), k = new Float32Array(SNOW_N * 4); for (let i = 0; i < p.length; i++) p[i] = Math.random(); for (let i = 0; i < k.length; i++) k[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4)); const m = new THREE.Points(g, snowMat); m.frustumCulled = false; m.raycast = NO_HIT; m.userData.noBake = true; scene.add(m); return m; }
const snowPts = snowField(); let moreSnow = null;

// ---- weather drifts between clear spells and thicker snow; the aurora only shows through a clear sky
const weather = { snow: 0.45, wind: 0.4, wx: 0, wz: 0, fall: 0, flash: 0, flashCol: new THREE.Color() };
const glows = []; let skyT = 0, sunStep = -1;
function updateSky(dt, t, camPos) {
  uT.value = t; const now = villageNow(), h = hourOf(now), xmas = now.getMonth() === 11 && (now.getDate() === 24 || now.getDate() === 25);
  const w = 0.5 + 0.5 * Math.sin(t * 0.011 + 0.6) * Math.cos(t * 0.0043 + 0.2), target = xmas ? 0.4 + w * 0.25 : 0.08 + smooth(clamp(w * 1.25 - 0.12, 0, 1)) * 0.92; const st = weather.storm > 0 ? Math.min(1, (weather.storm -= dt) / 5) : 0; weather.gust = damp(weather.gust || 0, st, 1.2, dt); weather.snow = damp(weather.snow, Math.max(target, weather.gust), weather.gust > 0.05 ? 1.6 : 0.25, dt); weather.wind = 0.35 + weather.gust * 1.7 + weather.snow * 0.9 + 0.35 * Math.sin(t * 0.21) * Math.sin(t * 0.083);
  weather.fall += dt * 1.9; weather.wx += dt * weather.wind * 1.1; weather.wz += dt * weather.wind * 0.45; snowU.fall.value = weather.fall; snowU.wind.value.set(weather.wx, weather.wz); snowU.amount.value = (0.06 + weather.snow * 0.94 + weather.gust * 0.5) * SNOWING[OPT.snow]; snowU.c.value.set(camPos.x * 0.5 + cam.at.x * 0.5, Math.max(camPos.y, cam.at.y) * 0.5 + cam.at.y * 0.5 + 4, camPos.z * 0.5 + cam.at.z * 0.5); snowU.px.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  scene.fog.density = (play.scope ? 0.0016 : (mode.fog || 0.0046) * FOG_FAR[OPT.far]) + (play.scope ? 0.004 : 0.017) * (weather.gust || 0); // the one and only place that sets it: two hands on it made the binoculars flash
  if (weather.gust > 0.08 && !COARSE) { if (!moreSnow) moreSnow = snowField(); moreSnow.visible = true; } else if (moreSnow) moreSnow.visible = OPT.snow === 3; snowPts.visible = OPT.snow > 0; // a blizzard needs twice the snow
  weather.flash = Math.max(0, weather.flash - dt * 2.6);
  skyT -= dt; if (skyT <= 0) { skyT = 0.2; blendSky(h, xmas); }
  hemi.intensity = mode.hi * (1 + weather.flash * 0.9); if (weather.flash > 0.01) hemi.color.copy(mode.hsLin).lerp(weather.flashCol, Math.min(0.7, weather.flash * 0.6)); else hemi.color.copy(mode.hsLin);
  // indoors after dark the lamps' light comes back off walls and floor: without it every side the lamp misses is black, and seen edge-on such a side is a dotted line that crawls
  cosy = damp(cosy, cam.indoor && upClose() ? mode.lamp : 0, 6, dt); hemi.groundColor.copy(mode.hgLin); if (cosy > 0.01) { hemi.color.lerp(COSY[0], cosy); hemi.groundColor.lerp(COSY[1], cosy); hemi.intensity = lerp(hemi.intensity, 0.62, cosy); }
  const act = 0.72 + 0.28 * Math.sin(t * 0.09) + 0.2 * Math.sin(t * 0.31); auroraMat.uniforms.a.value = mode.aur * act * 1.15; aurora.visible = mode.aur > 0.01; heavens.position.set(camPos.x, 0, camPos.z); sky.position.copy(heavens.position); starMat.uniforms.a.value = mode.star * (1 - weather.snow * 0.55); starMat.uniforms.r.value = renderer.getPixelRatio();
}
let cosy = 0; const COSY = [new THREE.Color(0.44, 0.35, 0.29), new THREE.Color(0.36, 0.26, 0.19)];
function blendSky(h, xmas) {
  let i = 0; while (i < SKY_KEYS.length - 2 && h >= SKY_KEYS[i + 1][0]) i++; const [h0, a] = SKY_KEYS[i], [h1, b] = SKY_KEYS[i + 1], k = smooth(clamp((h - h0) / (h1 - h0), 0, 1)), A = SKY[a], B = SKY[b], mx = (p, q) => cA.setHex(p).lerp(cB.setHex(q), k), num = f => lerp(A[f], B[f], k);
  mode.top.copy(mx(A.top, B.top)); mode.mid.copy(mx(A.mid, B.mid)); mode.low.copy(mx(A.low, B.low)); scene.fog.color.copy(mx(A.fog, B.fog)); for (const f of ['hi', 'si', 'lamp', 'glow', 'ex', 'star']) mode[f] = num(f);
  mode.hsLin = (mode.hsLin || new THREE.Color()).copy(mx(A.hs, B.hs)).convertSRGBToLinear(); mode.hgLin = (mode.hgLin || new THREE.Color()).copy(mx(A.hg, B.hg)).convertSRGBToLinear(); sun.color.copy(mx(A.sc, B.sc)).convertSRGBToLinear(); sun.intensity = mode.si * (1 - weather.snow * 0.18); renderer.toneMappingExposure = mode.ex * (1 - 0.52 * gloom) * OPT.bright / 100; const oc = mode.cloud = smooth(clamp((weather.snow - 0.5) / 0.45, 0, 1)); mode.fog = 0.0036 + weather.snow * 0.0022 + oc * 0.0075; // a real snowfall comes with a low grey sky: no stars, no aurora, soft light, short sight
  if (oc > 0) { cA.copy(scene.fog.color); const g = cA.r * 0.3 + cA.g * 0.59 + cA.b * 0.11; cB.setRGB(g * 0.96, g, g * 1.05); scene.fog.color.lerp(cB, oc * 0.7); mode.top.lerp(scene.fog.color, oc * 0.72); mode.mid.lerp(scene.fog.color, oc * 0.85); mode.low.lerp(scene.fog.color, oc * 0.92); sun.intensity *= 1 - oc * 0.5; mode.star *= 1 - oc; }
  // the sun crosses from east to west; after dusk the moon takes over, while the light is almost off
  const day = clamp((h - 6.0) / 12.0, 0, 1), an = day * Math.PI, up = h > 6.0 && h < 18.0; trueSun.set(Math.cos(an), 0.1 + 0.66 * Math.sin(an), 0.25 + 0.6 * Math.sin(an)).normalize(); skyMat.uniforms.sk.value = up ? Math.min(1, Math.sin(an) * 5) * (1 - oc * 0.92) : 0; skyMat.uniforms.sc.value.setHex(h < 9 || h > 15.5 ? 0xffb877 : 0xfff0cc);
  const st = up ? Math.round(an / 0.02) : -2; if (st !== sunStep) { sunStep = st; if (up) { SUN_DIR.copy(trueSun); SUN_DIR.y = Math.max(SUN_DIR.y, 0.3); SUN_DIR.normalize(); } else SUN_DIR.copy(MOON_DIR); } // small steps keep shadow edges from crawling
  mode.night = up ? 0 : 1; const late = h > 20 ? clamp((h - 20) / 1.5, 0, 1) : h < 4 ? 1 : h < 5.5 ? (5.5 - h) / 1.5 : 0; mode.aur = clamp((mode.star - 0.5) * 2.3, 0, 1) * (0.55 + 0.45 * late) * (1 - weather.snow * 0.6);
  moonMat.opacity = clamp(mode.star * 1.2, 0, 1); moonHalo.material.opacity = 0.36 * mode.star; moon.visible = mode.star > 0.12; glassMat.emissiveIntensity = mode.lamp * 0.95; glassMat.color.copy(GLASS_DAY).lerp(GLASS_NIGHT, mode.lamp); glassMat.opacity = 0.16 + mode.lamp * 0.3; haloU.glow.value = mode.glow; if (poolMat) poolMat.opacity = 0.5 * mode.lamp; for (const g of glows) g.m.opacity = g.o * mode.glow; snowU.a.value = 0.72 + 0.2 * mode.lamp;
}

// ---- ground
const terrain = new THREE.Group(), terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.snow, bumpMap: TEX.snow, bumpScale: 0.05, roughness: 0.94 }); scene.add(terrain);
{ // cut into tiles so whatever is behind the camera costs nothing
  const N = 80, sand = lin(0xb9b3a4), wet = lin(0x4d5a68), snow = lin(0xeef4fc), shade = lin(0xc9d9ef), wood = lin(0xd5e2f2), rock = lin(0x66738c), rock2 = lin(0x8492ac), path = lin(0xb9c4d6), c = new THREE.Color();
  for (let tz = 0; tz < HF.n - 1; tz += N) for (let tx = 0; tx < HF.n - 1; tx += N) {
    const w = Math.min(N, HF.n - 1 - tx), d = Math.min(N, HF.n - 1 - tz), p = [], nn = [], uv = [], col = [], ix = [], n = new THREE.Vector3();
    for (let k = 0; k <= d; k++) for (let i = 0; i <= w; i++) {
      const x = HF.x0 + tx + i, z = HF.z0 + tz + k, y = terrainY(x, z); p.push(x, y, z); n.set(terrainY(x - 1, z) - terrainY(x + 1, z), 2, terrainY(x, z - 1) - terrainY(x, z + 1)).normalize(); nn.push(n.x, n.y, n.z); uv.push(x / 7, z / 7);
      c.copy(x < -36 && z < -24 ? wood : snow).lerp(shade, clamp(0.35 + 0.35 * (Math.sin(x * 0.16 + z * 0.05) + Math.cos(z * 0.19 - x * 0.07)), 0, 0.8) * 0.6);
      const steep = 1 - n.y, cliff = smooth(clamp((steep - 0.2 + 0.09 * Math.sin(x * 1.7 + z * 2.3 + y)) / 0.14, 0, 1)); if (cliff > 0) c.lerp(Math.sin(y * 1.9 + x * 0.3) > 0 ? rock : rock2, cliff * 0.85);
      const tr = z < -48 ? trailAt(x, z) : null; if (tr && tr.d < tr.half) c.lerp(path, 0.6); if (x < -80 && y < -0.2) c.lerp(sand, clamp((-0.2 - y) / 0.35, 0, 0.75)).lerp(wet, clamp((-0.6 - y) / 0.8, 0, 1)); col.push(c.r, c.g, c.b);
    }
    for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) { const a = k * (w + 1) + i, b = a + w + 1, Y = [a, b, a + 1, b + 1].map(q => p[q * 3 + 1]), lo = Math.min(...Y); if (lo < 2.6 && Math.max(...Y) - lo > 3.4 && Math.abs(railD(HF.x0 + tx + i + 0.5, HF.z0 + tz + k + 0.5)) < 3.4) continue; ix.push(a, b, a + 1, b, b + 1, a + 1); } // the tunnel mouths stay open
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = true; m.userData.noBake = true; m.matrixAutoUpdate = false; terrain.add(m);
  }
}
// the snow goes on to the horizon everywhere except out at sea
const farSnow = new THREE.Mesh((() => { const s = new THREE.Shape(), P = []; for (let z = 610; z > -44; z -= 14) P.push([coastX(z) + 14, z]); P.push([coastX(-44) + 14, -44], [-618, -44]); for (let i = 0; i <= 60; i++) { const a = lerp(Math.PI + 0.071, TAU + Math.PI / 2 + 0.135, i / 60); P.push([Math.cos(a) * 620, Math.sin(a) * 620]); } P.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; })(), new THREE.MeshStandardMaterial({ color: lin(0xdfe9f6), roughness: 1, side: THREE.DoubleSide }));
farSnow.position.y = -0.55; farSnow.userData.noBake = true; scene.add(farSnow);

// lake, channel and ice park are one sheet: an outline around both ovals, open where the channel joins them
const lakeGeo = (() => {
  const s = new THREE.Shape(), P = [], a0 = Math.asin(3.5 / 13.6), I = ICEPARK, rx = I.rx + 0.7, rz = I.rz + 0.7, b0 = Math.asin(3.5 / rz), N = 72; for (let i = 0; i <= N; i++) { const a = lerp(a0, TAU - a0, i / N); P.push([Math.cos(a) * 16, Math.sin(a) * 13.6]); } for (let i = 0; i <= N; i++) { const a = lerp(-Math.PI + b0, Math.PI - b0, i / N); P.push([I.x - LAKE.x + Math.cos(a) * rx, I.z - LAKE.z + Math.sin(a) * rz]); }
  P.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 32 + 0.5, uv.getY(i) / 27.2 + 0.5); g.rotateX(-Math.PI / 2); TEX.ice.wrapS = TEX.ice.wrapT = THREE.MirroredRepeatWrapping; TEX.ice.needsUpdate = true; return g;
})();
const lake = new THREE.Mesh(lakeGeo, new THREE.MeshStandardMaterial({ map: TEX.ice, roughness: 0.42, metalness: 0.05 }));
lake.position.set(LAKE.x, LAKE.y, LAKE.z); lake.receiveShadow = true; lake.userData.noBake = true; scene.add(lake);

const plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 128).scale(PLAZA.rx, PLAZA.rz, 1), new THREE.MeshStandardMaterial({ map: TEX.plaza, roughness: 0.86 }));
plaza.rotation.x = -Math.PI / 2; plaza.position.set(PLAZA.x, 0.07, PLAZA.z); plaza.receiveShadow = true; plaza.userData.noBake = true; scene.add(plaza);

// Mountains close the horizon instead of letting the snow end in a straight edge
{
  const r = fixedRandom(404), pos = [], nor = [], tint = [], ix = [], turn = new THREE.Matrix4(); // one mesh for the whole range
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * TAU + r() * 0.1, R = 250 + r() * 90, h = 34 + r() * 58, w = 30 + r() * 30, cx = 4, cz = -20, sides = 7 + Math.floor(r() * 3), rock = new THREE.ConeGeometry(w, h, sides, 5), P = rock.attributes.position, sd = r() * 9;
    if (seaD(cx + Math.cos(a) * R, cz + Math.sin(a) * R) > -w) continue; const cap = []; for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), q = 1 + 0.16 * Math.sin(Math.atan2(z, x) * 3 + sd + y * 0.2) * (y < h / 2 - 1 ? 1 : 0); P.setX(k, x * q); P.setZ(k, z * q); const s = smooth(clamp((y / h + 0.18 + 0.12 * Math.sin(Math.atan2(z, x) * 5 + sd)) * 4, 0, 1)); const c = lin(0x7086ae).lerp(lin(0xf2f7fe), s); cap.push(c.r, c.g, c.b); }
    rock.applyMatrix4(turn.makeRotationY(r() * 3).setPosition(cx + Math.cos(a) * R, h / 2 - 4, cz + Math.sin(a) * R)); const b = pos.length / 3; for (const v of P.array) pos.push(v); for (const v of rock.attributes.normal.array) nor.push(v); tint.push(...cap); for (const v of rock.index.array) ix.push(v + b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, farRockMat()); m.userData.noBake = true; m.matrixAutoUpdate = false; m.raycast = NO_HIT; scene.add(m);
}
function farRockMat() { return farRockMat.m || (farRockMat.m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })); }
