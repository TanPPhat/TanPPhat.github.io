// Danh sách các phần của nhân vật: hình (f), chi tiết nhỏ (h), màu (c), xương (w), mức lưới
const K = require('./khac'), { clamp, lerp, sst, len3, sph, ell, cone, box, smin, smax, noise, fbm, tube, curve } = K; const { abs, max, min, sqrt, exp, sin, cos, PI, hypot, atan2, pow } = Math;
const D = require('./dau'), H = require('./toc'), T = require('./than'), D1 = require('./aodua'); const { g, arm, wool, SH, HIP } = T, { EY, ER, HW, lidTop, lidBot, openEye, mouthY } = D;
const BONES = ['pelvis', 'torso', 'head', 'Lsh', 'Lel', 'Rsh', 'Rel', 'lhip', 'lkn', 'lan', 'rhip', 'rkn', 'ran', 'eyeL', 'eyeR', 'lidL', 'lidR', 'bag', 'tail']; const B = Object.fromEntries(BONES.map((n, i) => [n, i])); // L: bên x < 0, như trong game
// ---- trọng số xương
const wHead = () => [[B.head, 1]], wTorso = () => [[B.torso, 1]];
const wCoat = (x, y, z) => { const ax = abs(x), [u, v] = arm(ax, y), S = x < 0 ? [B.Lsh, B.Lel] : [B.Rsh, B.Rel], q = y > 1.02 ? sst(0.0, 0.15, -v) * sst(T.mid(v) - lerp(0.034, 0.008, sst(0.10, 0.26, -v)), T.mid(v) + lerp(0.034, 0.012, sst(0.10, 0.26, -v)), u) : 0, e = sst(0.31, 0.47, -v), t = sst(0.98, 1.28, y), r = 1 - q; if (y >= 1.07) return [[S[0], q * (1 - e)], [S[1], q * e], [B.torso, r * t], [B.pelvis, r * (1 - t)]]; const k = min(0.78, (1.07 - y) / 0.40), s = sst(-0.12, 0.12, x); return [[B.lhip, k * (1 - s)], [B.rhip, k * s], [B.pelvis, (1 - k) * (1 - t)], [B.torso, (1 - k) * t]]; };
const wPants = (x, y) => { const Q = x < 0 ? [B.lhip, B.lkn] : [B.rhip, B.rkn], t = sst(0.67, 0.51, y), h = sst(0.98, 1.10, y); return [[Q[0], (1 - t) * (1 - h)], [Q[1], t], [B.pelvis, (1 - t) * h]]; };
const wBoot = (x, y) => { const Q = x < 0 ? [B.lkn, B.lan] : [B.rkn, B.ran], t = sst(0.24, 0.12, y); return [[Q[0], 1 - t], [Q[1], t]]; };
const wHand = x => [[x < 0 ? B.Lel : B.Rel, 1]];
const wNeck = (x, y) => { const t = sst(1.90, 2.0, y); return [[B.torso, 1 - t], [B.head, t]]; };
const wScarf = (x, y, z) => { const t = z > 0.05 ? sst(1.86, 1.72, y) : 0, h = 0.35 * sst(1.90, 2.0, y); return [[B.tail, t], [B.torso, (1 - t) * (1 - h)], [B.head, (1 - t) * h]]; };
const wStrap = (x, y, z) => { const q = sst(1.24, 1.12, y); const c = wCoat(x, max(y, 1.08), z); return q > 0.01 ? [[B.bag, q], [B.pelvis, 1 - q]] : c; };
// ---- mặt: lông mày, màu da
const SKIN = [0.925, 0.735, 0.615];
const browD = (ax, y) => { const u = (ax - 0.026) / 0.078, c = 0.2300 + 0.0125 * sin(PI * clamp(u * 0.85 + 0.08, 0, 1)) - 0.010 * max(0, u - 0.55), t = 0.0080 * pow(max(0, sin(PI * clamp(0.10 + 0.86 * u, 0, 1))), 0.55) * (1 - 0.35 * u); return u < -0.12 || u > 1.05 ? 0.01 : (abs(y - c) - t * sst(-0.12, 0.08, u) * sst(1.05, 0.8, u)); };
const HX = hd => (x, y, z) => { const p = y - 2, ax = abs(x); let h = 0.00016 * (noise(x * 320, p * 320, z * 320) - 0.5) + 0.0002 * (noise(x * 50, p * 50, z * 50) - 0.5); if (z > 0.05) { const b = browD(ax, p); h += 0.0034 * sst(0.0016, -0.0045, b) * (0.65 + 0.55 * noise(ax * 620 - p * 900, p * 60, 3)); if (abs(p - 0.071) < 0.03 && ax < 0.05) h += 0.0004 * (noise(x * 420, p * 80, 1) - 0.5); } return h; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const FK = Array.from({ length: 26 }, (_, i) => { const a = K.hash3(i, 3, 7), b = K.hash3(i, 9, 2), s = i % 2 ? 1 : -1; return [s * (0.016 + 0.070 * pow(a, 0.8)), 0.126 + 0.030 * b + 0.10 * 0.05 * a, 0.0016 + 0.0013 * K.hash3(i, 1, 1)]; });
function skinC(x, yy, z) { const y = yy - 2, ax = abs(x); let c = SKIN, n = 0.97 + 0.06 * fbm(x * 24, y * 24, z * 24, 3); if (z > 0.02) { c = mix(c, [0.92, 0.54, 0.45], 0.36 * g(ax, 0.082, 0.034) * g(y, 0.126, 0.022)); c = mix(c, [0.88, 0.47, 0.40], 0.42 * g(ax, 0, 0.018) * g(y, 0.130, 0.014)); c = mix(c, [0.80, 0.52, 0.42], 0.38 * g(len3((ax - EY[0]) / 1.25, y - EY[1], 0), 0.030, 0.011)); c = mix(c, [0.90, 0.55, 0.45], 0.25 * g(ax, 0, 0.02) * g(y, -0.006, 0.02));
    for (const f of FK) { const d = hypot(x - f[0], y - f[1]); if (d < f[2] * 1.6) c = mix(c, [0.70, 0.42, 0.29], 0.30 * sst(f[2] * 1.5, f[2] * 0.5, d)); }
    const u = ax / 0.0385, my = mouthY(ax), v = y - my, bow = 0.0102 + 0.0016 * g(ax, 0.0095, 0.006) - 0.0016 * g(ax, 0, 0.0045), e = pow(max(0, 1 - u * u), 0.5), li = v > 0 ? sst(bow * e + 0.0008, bow * e - 0.0016, v) : sst(-0.0132 * e - 0.0010, -0.0132 * e + 0.0020, v); if (u < 1) { c = mix(c, [0.80, 0.45, 0.39], 0.62 * li * sst(1, 0.86, u)); } c = mix(c, [0.42, 0.19, 0.16], 0.80 * g(v, 0, 0.0013) * sst(0.0420, 0.036, ax));
    const o = openEye(ax, y); if (z > EY[2] + 0.01 && abs(y - EY[1]) < 0.05) { const top = y > EY[1] ? 1 : 0; c = mix(c, [0.23, 0.115, 0.085], (top ? 0.93 : 0.50) * sst(top ? 0.0042 : 0.0020, 0.0004, o)); }
    const b = browD(ax, y); if (b < 0.004) c = mix(c, mix([0.20, 0.105, 0.062], [0.33, 0.19, 0.12], noise(ax * 620 - y * 900, y * 60, 3)), sst(0.0014, -0.0012, b + 0.0016 * (noise(ax * 500 - y * 760, y * 40, 5) - 0.5))); }
  if (ax > 0.150) c = mix(c, [0.88, 0.50, 0.42], 0.34); return [c[0] * n, c[1] * n, c[2] * n, z > 0.05 && abs(y - 0.071) < 0.02 && ax < 0.040 ? 0.48 : 0.55 - 0.06 * g(ax, 0, 0.05)]; }
const headF = (x, y, z) => D.head(x, y - 2, z);
// mí mắt chớp và lông mi: gắn vào khớp mí, xoay quanh tâm nhãn cầu
const LASH = Array.from({ length: 5 }, (_, i) => { const u = lerp(0.42, 0.98, i / 4), px = u * HW, py = lidTop(u) + 0.0005, L = lerp(0.0035, 0.0100, pow((u + 1) / 2, 1.1)), R = ER + 0.0052, pz = sqrt(max(0, R * R - px * px - py * py)), o = lerp(-0.25, 1.05, (u + 1) / 2); return tube([[px, py, pz - 0.001, 0.0021], [px + L * 0.42 * o, py + L * 0.16, pz + L * 0.50, 0.0015], [px + L * 0.92 * o, py + L * 0.72, pz + L * 0.72, 0.0004]], 5); });
const EDGE = tube(Array.from({ length: 11 }, (_, i) => { const u = lerp(-0.97, 1.02, i / 10), px = u * HW, py = lidTop(clamp(u, -1, 1)) + 0.0008, R = ER + 0.0052, k = (u + 1) / 2; return [px + 0.004 * max(0, u - 0.9) * 10 * 0.6, py + 0.0022 * sst(0.7, 1, u), sqrt(max(0, R * R - px * px - py * py)), 0.0011 + 0.0014 * sin(PI * clamp(0.12 + 0.70 * k, 0, 1))]; }), 20);
const lidF = (x, yy, z) => { const p = abs(x) - EY[0], q = yy - 2 - EY[1], r = z - EY[2], R = len3(p, q, r); if (R > 0.09) return R - 0.08; let d = max(abs(R - ER - 0.0030) - 0.0013, (lidTop(clamp(p / HW, -1, 1)) + 0.0010 - q) * 0.8, -0.006 - r, abs(p) - 0.046); if (r > 0.01) { d = min(d, EDGE(p, q, r)); for (const l of LASH) d = min(d, l(p, q, r)); } return d; };
const lidC = (x, yy, z) => { const p = abs(x) - EY[0], q = yy - 2 - EY[1], r = z - EY[2]; return len3(p, q, r) > ER + 0.0048 || EDGE(p, q, r) < 0.0004 ? [0.085, 0.045, 0.035, 0.55] : [SKIN[0] * 0.90, SKIN[1] * 0.80, SKIN[2] * 0.76, 0.5]; };
// ---- tóc
const hairC = (dy, F) => (x, y, z) => { const [u, i] = H.info(...F(x, y - 2, z)), t = i < 0 ? 0.55 : 0.80 + 0.34 * H.L[i].tone, s = 0.72 + 0.34 * noise((u + 3) * 6 + i * 9.1, i * 3.7, y * 4) + 0.22 * noise((u + 3) * 17 + i * 3.1, i, y * 5); const k = t * s; return [0.395 * k, 0.215 * k, 0.128 * k, 0.54]; };
const squash = (x, y, z) => { const q = D1.cap2(x, y, z)[1], f = lerp(1, 2.6, sst(-0.20, -0.02, q)), dh = D.head(x, y, z); if (dh < 0.004 || f < 1.01) return [x, y, z]; const e = (dh - 0.004) * (f - 1), a = x, b = y - 0.205, c = z + 0.022, l = len3(a, b, c); return [x + a / l * e, y + b / l * e, z + c / l * e]; };
const hairCap = (x, yy, z) => { const y = yy - 2; if (y > 0.36 || y < -0.05 || abs(x) > 0.3 || abs(z) > 0.3) return 0.05; const q = D1.cap2(x, y, z)[1]; return max(H.hair(...squash(x, y, z)) * 0.55, q - 0.004); };
const c = (r, gg, b, ro) => { const n = 9; return (x, y, z) => { const k = 0.90 + 0.18 * fbm(x * 14, y * 14, z * 14, 3); return [r * k, gg * k, b * k, ro]; }; };
const GOLD = c(0.98, 0.74, 0.36, 0.26), LTH = (r, gg, b) => (x, y, z) => { const k = 0.74 + 0.42 * fbm(x * 16, y * 16, z * 16, 4); return [r * k, gg * k, b * k, 0.40 + 0.25 * (1 - k)]; };
const bootC = (r, gg, b, sole) => { const L = LTH(r, gg, b); return (x, y, z) => { if (y < 0.0345) return [...sole, 0.85]; if (y < 0.042) return [0.62, 0.46, 0.28, 0.7]; const e = T.eyelet(x, y, z); if (z > 0.02 && e < 0.0016) return [0.80, 0.62, 0.32, 0.3]; const o = L(x, y, z), k = T.vamp(abs(x) - HIP - 0.004, y, z) < 0 ? 0.82 : 1; return [o[0] * k, o[1] * k, o[2] * k, o[3]]; }; };
const S = { skin: [1, 0, 0], cloth: [0, 1, 0], hair: [0, 0, 1], hard: [0, 0, 0] };
// t: số tam giác mức gần nhất, q: độ nét so với trung bình, r: bước lưới khi khắc
const SETS = {
  mat: { size: 1024, parts: [
    { id: 'dau', f: headF, h: HX(), c: skinC, k: S.skin, w: wNeck, lo: [-0.24, 1.84, -0.26], hi: [0.24, 2.46, 0.26], r: 0.0030, t: 8600, q: 1 },
    { id: 'mi', f: lidF, c: lidC, k: S.skin, w: x => [[x < 0 ? B.lidL : B.lidR, 1]], lo: [-0.14, 2.10, 0.06], hi: [0.14, 2.28, 0.20], r: 0.0012, t: 1500, q: 0.9 }] },
  dua: { size: 2048, parts: [
    { id: 'toc', f: hairCap, h: (x, y, z) => H.strand(...squash(x, y - 2, z)) * 0.8, c: hairC(0, squash), k: S.hair, w: wHead, lo: [-0.27, 1.97, -0.28], hi: [0.27, 2.36, 0.27], r: 0.0038, t: 4200, q: 1.05 },
    { id: 'tay', f: T.hand, c: (x, y, z) => { const [u, v] = arm(abs(x), y), n = 0.97 + 0.06 * fbm(x * 30, y * 30, z * 30, 3), q = T.nail(u, v, z); let k = mix(SKIN, [0.90, 0.52, 0.43], 0.30 * sst(-0.875, -0.94, v) + 0.18 * g(v, -0.885, 0.012)); if (q < 0.0006) k = mix(k, [0.97, 0.76, 0.70], 0.8); return [k[0] * n, k[1] * n, k[2] * n, q < 0 ? 0.32 : 0.55]; }, k: S.skin, w: wHand, lo: [-0.95, 1.0, -0.10], hi: [0.95, 1.32, 0.12], r: 0.0030, t: 3000, q: 1.15 },
    { id: 'ao', f: D1.coat, h: D1.coatH, c: D1.coatC, k: S.cloth, w: wCoat, lo: [-0.86, 0.60, -0.32], hi: [0.86, 1.96, 0.32], r: 0.0050, t: 5600, q: 1 },
    { id: 'co', f: D1.collar, h: wool, c: c(...D1.DARK, 0.9), k: S.cloth, w: () => [[B.torso, 0.92], [B.head, 0.08]], lo: [-0.24, 1.78, -0.24], hi: [0.24, 2.02, 0.24], r: 0.0035, t: 500, q: 0.8 },
    { id: 'lung', f: D1.belt, h: D1.beltH, c: LTH(0.27, 0.155, 0.095), k: S.hard, w: (x, y, z) => wCoat(x, 1.235, z), lo: [-0.28, 1.17, -0.24], hi: [0.28, 1.31, 0.24], r: 0.0030, t: 900, q: 1 },
    { id: 'khoa', f: D1.buckle, c: GOLD, m: 1, k: S.hard, w: (x, y, z) => wCoat(0, 1.235, z), lo: [-0.06, 1.18, 0.10], hi: [0.06, 1.30, 0.26], r: 0.0018, t: 420, q: 1.2 },
    { id: 'cuc', f: D1.button, c: GOLD, m: 1, k: S.hard, w: wCoat, lo: [-0.26, 0.92, -0.05], hi: [0.26, 1.96, 0.34], r: 0.0022, t: 900, q: 1.2 },
    { id: 'khan', f: D1.scarf, h: D1.scarfH, c: (x, y, z) => [...D1.scarfC(x, y, z), 0.92], k: S.cloth, w: wScarf, lo: [-0.22, 1.36, -0.22], hi: [0.22, 2.06, 0.30], r: 0.0034, t: 3400, q: 1.15 },
    { id: 'day', f: D1.strap, h: D1.bagH, c: LTH(0.50, 0.29, 0.16), k: S.hard, w: wStrap, lo: [-0.32, 1.06, -0.28], hi: [0.32, 1.96, 0.28], r: 0.0030, t: 700, q: 0.9 },
    { id: 'tui', f: D1.bag, h: D1.bagH, c: LTH(0.50, 0.29, 0.16), k: S.hard, w: () => [[B.bag, 1]], lo: [-0.42, 0.84, -0.18], hi: [-0.2, 1.14, 0.18], r: 0.0030, t: 1000, q: 1 },
    { id: 'khoatui', f: D1.bagM, c: GOLD, m: 1, k: S.hard, w: () => [[B.bag, 1]], lo: [-0.42, 0.88, -0.14], hi: [-0.3, 1.0, 0.12], r: 0.0018, t: 360, q: 1.1 },
    { id: 'thu', f: D1.letter, c: (x, y, z) => { const n = 0.94 + 0.08 * noise(x * 90, y * 90, z * 90); return [0.96 * n, 0.91 * n, 0.80 * n, 0.85]; }, k: S.hard, w: () => [[B.bag, 1]], lo: [-0.40, 0.95, -0.14], hi: [-0.24, 1.16, 0.12], r: 0.0024, t: 200, q: 0.7 },
    { id: 'mu', f: D1.capS, h: D1.capH, c: (x, y, z) => { const k = D1.capC(x, y, z); return [k[0], k[1], k[2], k[3] || 0.9]; }, k: S.cloth, w: wHead, lo: [-0.32, 2.12, -0.34], hi: [0.32, 2.58, 0.42], r: 0.0040, t: 1900, q: 1.05 },
    { id: 'huy', f: D1.badge, c: GOLD, m: 1, k: S.hard, w: wHead, lo: [-0.1, 2.21, 0.1], hi: [0.1, 2.38, 0.28], r: 0.0016, t: 700, q: 1.4 },
    { id: 'quan', f: T.pants, h: T.pantsH, c: c(0.185, 0.215, 0.325, 0.92), k: S.cloth, w: wPants, lo: [-0.24, 0.34, -0.2], hi: [0.24, 0.86, 0.2], r: 0.0050, t: 900, q: 0.8 },
    { id: 'giay', f: T.boot, h: T.bootH, c: bootC(0.40, 0.225, 0.13, [0.085, 0.065, 0.055]), k: S.hard, w: wBoot, lo: [-0.24, -0.02, -0.14], hi: [0.24, 0.45, 0.26], r: 0.0036, t: 2400, q: 1 },
    { id: 'daygiay', f: T.lace, c: c(0.88, 0.78, 0.57, 0.9), k: S.cloth, w: wBoot, lo: [-0.2, 0.12, -0.02], hi: [0.2, 0.46, 0.14], r: 0.0021, t: 1500, q: 0.55 }] }
};
SETS.phao = { size: 2048, parts: require('./aophao')({ SETS, B, SKIN, wCoat, wPants, wBoot, wHand, wHead, wTorso, hairC, c, GOLD, LTH, bootC, S, mix, headF, mix }) };
// ---- vai xuôi: hạ khớp vai HA, thu ngắn cánh tay còn CO, dùng chung cho mọi bộ đồ (sửa ở một chỗ, bộ nào cũng được hưởng)
const HA = 0.058, CO = 0.95, wa = [0, 0], nan = (x, y) => { const ax = abs(x), t = sst(0.27, 0.34, ax) * sst(0.86, 0.96, y), k = HA * max(sst(0.055, 0.215, ax) * sst(1.25, 1.62, y) * lerp(1, 0.12, sst(1.84, 1.93, y)), t), y1 = y + k; const [, v] = arm(ax, y1), dv = t > 0 && v < 0 ? v * (1 / CO - 1) * t : 0; wa[0] = x + (x < 0 ? 1 : -1) * T.SA * dv; wa[1] = y1 + T.CA * dv; return wa; };
const GIU = new Set(['toc', 'mu', 'huy', 'quan', 'giay', 'daygiay', 'tui', 'khoatui', 'thu', 'gong', 'dem', 'trong', 'daykinh', 'lung', 'khoa', 'balo', 'chan']);
for (const set of ['dua', 'phao']) for (const p of SETS[set].parts) { if (GIU.has(p.id)) continue; for (const k of ['f', 'h', 'c', 'w']) if (p[k]) { const f = p[k]; p[k] = (x, y, z) => { const [a, b] = nan(x, y); return f(a, b, z); }; } if (p.geo) { const g0 = p.geo; p.geo = () => { const m = g0(); for (let i = 0; i < m.P.length; i += 3) { let y = m.P[i + 1]; for (let q = 0; q < 4; q++) y = m.P[i + 1] - (nan(m.P[i], y)[1] - y); m.P[i + 1] = y; } return m; }; } if (p.lo) p.lo = [p.lo[0], p.lo[1] - (p.lo[1] > 0.8 ? 0.06 : 0), p.lo[2]]; }
module.exports = { SETS, BONES, B, SKIN, wCoat, wPants, wBoot, wHand, wHead, wScarf, wTorso, hairC, c, GOLD, LTH, bootC, S, mix, headF };
