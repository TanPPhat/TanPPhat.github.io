// Đầu: hộp sọ, mặt, tai, cổ, mí mắt. Gốc ở khớp đầu (y = 0 là y = 2.0 của game), mặt nhìn về +z
const { clamp, lerp, sst, len3, sph, ell, cone, box, smin, smax } = require('./khac'); const { abs, max, min, sqrt, exp, sin, cos, pow } = Math;
const EY = [0.0672, 0.180, 0.1025], ER = 0.0500; // tâm và bán kính nhãn cầu
const HW = 0.0405; // nửa bề ngang khe mắt
// mép mí trên và dưới: độ cao theo hoành độ quanh nhãn cầu (u: -1 khóe trong, 1 khóe ngoài)
const lidTop = u => 0.0188 * pow(max(0, 1 - pow(abs(u + 0.04), 2.4)), 0.60) + 0.0040 * u, lidBot = u => -0.0168 * pow(max(0, 1 - pow(abs(u - 0.12), 2.5)), 0.75) + 0.0040 * u;
function openEye(ax, y) { const u = (ax - EY[0]) / HW, v = y - EY[1]; if (abs(u) >= 0.985) return Math.hypot((abs(u) - 0.985) * HW, max(0, abs(v - 0.004 * u) - 0.001)) + 0.0004; return max(v - lidTop(u), lidBot(u) - v) * 0.8; } // âm: bên trong khe mắt
const g = (v, c, w) => { v = (v - c) / w; return exp(-v * v); };
const mouthY = ax => 0.0690 + 5.0 * ax * ax; // đường khép môi, khóe nhếch lên một chút
function lips(ax, y) { // độ nhô của môi so với mặt
  const u = ax / 0.037, end = pow(max(0, 1 - u * u), 0.6), my = mouthY(ax), v = y - my, bow = 0.0098 + 0.0016 * g(ax, 0.0095, 0.006) - 0.0016 * g(ax, 0, 0.0045), up = v > 0 && v < bow ? pow(sin(Math.PI * v / bow), 0.7) : 0, lw = 0.0125, lo = v < 0 && v > -lw ? pow(sin(Math.PI * -v / lw), 0.7) : 0;
  return end * (0.0042 * up + 0.0058 * lo) - 0.0042 * g(v, 0, 0.0019) * sst(0.042, 0.035, ax) - 0.0030 * g(ax, 0.0400, 0.0035) * g(v, 0.0005, 0.0035) + 0.0014 * g(ax, 0.050, 0.010) * g(v, 0.002, 0.010); }
function head(x, y, z) { const ax = abs(x), sx = sqrt(x * x + 1.6e-4);
  let d = ell(x, y, z, 0, 0.250, -0.026, 0.166, 0.172, 0.186); // sọ
  d = smin(d, ell(x, y, z, 0, 0.148, 0.022, 0.122, 0.122, 0.132), 0.07); // mặt
  d = smin(d, cone(sx, y, z, 0.074, 0.094, 0.004, 0.030, 0.024, 0.026, 0.094, 0.026), 0.050); // hàm
  d = smin(d, ell(x, y, z, 0, 0.021, 0.107, 0.036, 0.026, 0.028), 0.040); // cằm
  d = smin(d, ell(sx, y, z, 0.064, 0.118, 0.092, 0.044, 0.042, 0.040), 0.070); // má
  d = smin(d, cone(sx, y, z, 0.020, 0.226, 0.146, 0.012, 0.104, 0.226, 0.098, 0.013), 0.045); // gờ mày
  d = smax(d, -ell(ax, y, z, 0.066, 0.182, 0.190, 0.044, 0.028, 0.036), 0.035); // hốc mắt
  d = smin(d, cone(x, y, z, 0, 0.208, 0.140, 0.0110, 0, 0.147, 0.1735, 0.0122), 0.034); // sống mũi
  d = smin(d, ell(x, y, z, 0, 0.1365, 0.1760, 0.0158, 0.0140, 0.0155), 0.018); // đầu mũi
  d = smin(d, ell(ax, y, z, 0.0170, 0.1290, 0.1610, 0.0095, 0.0088, 0.0125), 0.012); // cánh mũi
  d = smax(d, -ell(ax, y, z, 0.0092, 0.1205, 0.1695, 0.0050, 0.0036, 0.0072), 0.005);
  d = smin(d, ell(x, y, z, 0, 0.072, 0.118, 0.050, 0.036, 0.034), 0.060); // gò môi
  if (z > 0.06) { const f = sst(0.06, 0.10, z); d -= f * (lips(ax, y) - 0.0020 * g(ax, 0, 0.0060) * g(y, 0.098, 0.012) - 0.0042 * g(ax, 0, 0.028) * g(y, 0.047, 0.010)); }
  { const c = cos(0.30), s = sin(0.30), ex = ax - 0.163, ey = y - 0.158, ez = z + 0.020, a = ex * c + ez * s, b = -ex * s + ez * c - ey * 0.22; // tai
    if (abs(ex) < 0.08) { let e = ell(a, ey, b, 0, 0, 0, 0.0125, 0.040 - 0.006 * sst(0, -0.04, ey), 0.026 - 0.008 * sst(0, -0.04, ey)); e = smax(e, -ell(a, ey, b, 0.0140, 0.004, 0.003, 0.0100, 0.029, 0.0170), 0.006); e = smin(e, ell(a, ey, b, 0.005, 0.002, -0.004, 0.0050, 0.020, 0.0055), 0.007); e = smax(e, -ell(a, ey, b, 0.010, -0.004, 0.009, 0.010, 0.009, 0.006), 0.006); d = smin(d, e, 0.012); } }
  d = smin(d, cone(x, y, z, 0, 0.05, -0.030, 0.062, 0, -0.18, -0.028, 0.072), 0.045); // cổ
  d = smin(d, cone(sx, y, z, 0.056, 0.05, -0.03, 0.010, 0.016, -0.150, 0.040, 0.011), 0.03);
  const er = len3(ax - EY[0], y - EY[1], z - EY[2]); if (er < 0.095) { const op = openEye(ax, y);
    d = smin(d, max(er - ER - 0.0062, EY[2] - 0.01 - z), 0.016); // mí ôm lấy nhãn cầu
    const u = (ax - EY[0]) / HW, k = clamp(u, -1, 1), cr = lidTop(k) + 0.0088; if (y > EY[1]) d += 0.0030 * g(y - EY[1], cr, 0.0022) * sst(1.25, 0.8, abs(u)) * sst(EY[2] + 0.005, EY[2] + 0.03, z); // nếp mí
    if (z > EY[2]) d = smax(d, -op, 0.0035); else d = max(d, -(0.02)); }
  return d; }
module.exports = { head, EY, ER, HW, lidTop, lidBot, openEye, mouthY, lips, g };
if (require.main === module) { const K = require('./khac'), t0 = Date.now(), m = K.mesh(head, [-0.24, -0.2, -0.26], [0.24, 0.46, 0.26], 0.003); console.log('s', (Date.now() - t0) / 1000); require('./thu')([{ m, f: head, col: () => [0.93, 0.74, 0.62], rough: 0.55, ao: head }], [['/tmp/a1.jpg', 0, 0.2, 1.35, 0, 0.17, 0], ['/tmp/a2.jpg', 0.95, 0.22, 0.95, 0, 0.17, 0], ['/tmp/a3.jpg', 1.35, 0.2, 0, 0, 0.17, 0]], { W: 1100, H: 1200, extra(T, s) { for (const k of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(ER, 48, 32), new T.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.1 })); e.position.set(k * EY[0], EY[1], EY[2]); s.add(e); const i = new T.Mesh(new T.SphereGeometry(ER * 1.004, 40, 20, 0, 7, 0, 0.40), new T.MeshStandardMaterial({ color: 0x3a1f0e, roughness: 0.1 })); i.rotation.x = Math.PI / 2; i.position.copy(e.position); s.add(i); } } }); }
