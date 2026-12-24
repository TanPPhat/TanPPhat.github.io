'use strict';
// Làng Giáng Sinh TanPPhat. Các file trong js/ chạy lần lượt theo số thứ tự và dùng chung một phạm vi biến.
if (typeof THREE === 'undefined') { window.__villageStop = true; document.getElementById('boot-msg').textContent = 'Không tải được Three.js. Kiểm tra mạng rồi tải lại trang.'; throw new Error('THREE missing'); }

// =========================================================
// 1. HELPERS, ZONES & GROUND HEIGHT
// =========================================================
const DEBUG = new URLSearchParams(location.search).has('debug');
const TAU = Math.PI * 2, WORLD = { x0: -190, z0: -208, size: 396 }, WX1 = WORLD.x0 + WORLD.size, WZ1 = WORLD.z0 + WORLD.size;
const COARSE = window.matchMedia('(pointer: coarse)').matches;
let MAXED = false; // the "Max" setting: everything drawn, at any distance

let rnd = Math.random; // the sim only draws from rnd(), so a test run can be seeded
function seedRandom(s) {
  rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function fixedRandom(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; } // decor looks the same every visit
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const LINTELS = []; // what is over the doorways between rooms: walked under, but in the way of a camera
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const wrapAngle = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const between = (a, b) => a + rnd() * (b - a);
const dist2D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const ZONES = {
  plaza: {
    name: 'Quảng Trường & Sân Khấu', x: 3, z: 4, camDist: 42,
    desc: 'Trung tâm làng: cây thông 6 tầng, lò sưởi ngoài trời với 4 băng ghế đôi, và sân khấu nơi Lofi Girl ngồi học còn Mixi DJ đứng bàn mix.',
    channels: ['#cổng-cây-thông', 'Sân Khấu Giáng Sinh', 'Chuyện Bên Lò Sưởi', 'Gác Radio Mixi']
  },
  checkin: {
    name: 'Cổng Kiểm Soát & Nhận Phòng', x: 0, z: 78, camDist: 30,
    desc: 'Khách mới ghé Quầy Nhận Phòng làm thẻ ID, qua barie rồi đọc Bảng Nội Quy. Bên phải là chốt AutoMod, bảo vệ ghi Sổ Trực Đêm tại đây giữa các vòng tuần tra.',
    channels: ['#quầy-nhận-phòng', '#nội-quy-mùa-đông', '#nhật-ký-automod', '#sổ-trực-đêm', '#sổ-ân-nhân']
  },
  cocoa: {
    name: 'Sảnh Cacao Ấm & Hòm Thư Noel', x: -38, z: 9, camDist: 30,
    desc: 'Khách xếp hàng, gọi món, chờ Barista pha rồi mới bưng ly ra bàn. Uống xong người thì tự bỏ ly vào thùng, người thì để lại cho Nhân Viên Dọn.',
    channels: ['#sảnh-cacao-ấm', '#hòm-thư-noel']
  },
  vinyl: {
    name: 'Gác Đĩa Than & Kệ Link Trò Chơi', x: -22, z: -19, camDist: 28,
    desc: 'Lựa đĩa trong thùng, đặt lên mâm rồi đeo tai nghe nghe thử. Phía sau có phòng nghe và phòng thu, bên cạnh là mái che 3 máy arcade. Bấm nút bên dưới để đổi nhạc nền.',
    channels: ['#gác-đĩa-than', '#kệ-link-trò-chơi'], hasMusicPicker: true
  },
  library: {
    name: 'Thư Viện — Library', x: -55, z: -12, camDist: 26,
    desc: 'Lấy sách từ kệ, ngồi bàn đèn xanh học tiếng Đức, đọc xong cất lại đúng kệ. Phía sau kệ là phòng tự học và kho sách quý.',
    channels: ['#học-tiếng-đức', 'Library']
  },
  factory: {
    name: 'Xưởng Rùa Noel', x: -3, z: -43, camDist: 30,
    desc: 'Rùa-Bot vác gỗ từ bãi vào xưởng, cưa, đóng hộp quà rồi chất lên xe trượt trước cửa. Phía sau là kho quà và phòng sơn. Người Gửi Thư chở quà ra cây thông.',
    channels: ['#xưởng-rùa-noel', '#bản-tin-quản-gia']
  },
  shrine: {
    name: 'Rừng Thông & Đền Nến Cổ', x: -54, z: -47, camDist: 28,
    desc: 'Lấy nến ở bàn bên phải, thắp trước bệ thờ rồi thả đèn ước. Gác Đền quét sân và giữ lửa nến ở đây.',
    channels: ['#đền-nến-cổ', '#lời-nguyện-trăng-non']
  },
  ski: {
    name: 'Núi Trượt Tuyết', x: 64, z: -46, camDist: 74, yaw: -0.62, pitch: 0.36,
    desc: 'Dốc dài gấp đôi, cao 24 mét. Lấy ván ở trạm chân núi, móc cáp kéo lên đỉnh rồi lách cờ mà xuống, hoặc lao qua hai bệ phóng tuyết bên phải.',
    channels: ['Đồi Trượt Tuyết', 'Trạm Ván & Gậy']
  },
  lake: {
    name: 'Hồ Băng & Cầu Câu Cá', x: 39, z: 37, camDist: 38,
    desc: 'Ngồi băng ghế ven hồ xỏ giày rồi ra vòng trượt. Khu câu cá nằm riêng sau hàng cọc tiêu, có cầu gỗ và một hố câu ngoài băng.',
    channels: ['Hồ Trượt Băng', 'Cầu Câu Cá Mùa Đông']
  },
  icepark: {
    name: 'Công Viên Băng', x: 88, z: 38, camDist: 62, yaw: -0.5, pitch: 0.42,
    desc: 'Trượt từ hồ qua cổng băng là tới. Có đồi cao với đường băng lao dốc, bệ phóng lớn bay qua hàng quà, bàn nhảy, sóng băng, khúc gỗ để nhảy qua và hàng cọc để lách. Space để nhảy, bấm lần nữa trên không để xoay 360°.',
    channels: ['Công Viên Băng', 'Đường Lao Dốc']
  },
  station: {
    name: 'Ga Tàu Làng Giáng Sinh', x: 0, z: 106, camDist: 46, yaw: 0.35, pitch: 0.34,
    desc: 'Cứ hai phút có một chuyến tàu hơi nước chạy vòng quanh làng: qua mặt biển, chui hầm dưới núi rồi vòng sau đồi tuyết. Lên tàu bằng phím E lúc tàu đậu. Nghe nói cột gạch giữa sân ga số 9 và số 10 hơi lạ…',
    channels: ['Sân Ga Số 9', 'Tàu Giáng Sinh']
  },
  harbour: {
    name: 'Biển & Bến Cảng', x: -118, z: 62, camDist: 56, yaw: -0.9, pitch: 0.34,
    desc: 'Bến đá có tàu cá, cần cẩu và chợ cá nhỏ. Đi hết cầu gỗ là Ga Biển, tàu lửa ghé ngay trên mặt nước. Cuối đê có ngọn hải đăng, tối quét đèn ra khơi.',
    channels: ['Bến Cảng', 'Ga Biển', 'Hải Đăng']
  },
  afk: {
    name: 'Nhà Trọ AFK', x: -12, z: 58.5, camDist: 28,
    desc: 'Khu khách của làng, sáu phòng riêng, sảnh có lò sưởi. Chủ trọ là Tín, lâu lâu xuống quầy thu tiền. Phòng 4 giảm nửa giá, lý do thì hỏi Tín.',
    channels: ['Phòng Ngủ (AFK)', 'Phòng Kín Nửa Đêm']
  },
  clock: {
    name: 'Tháp Đồng Hồ & Nhà Ăn Làng', x: 10.5, z: -17, camDist: 38, pitch: 0.2,
    desc: 'Tháp đồng hồ kiểu Anh chạy đúng giờ máy của bạn, mỗi 15 phút ngân một khúc, tròn giờ thì đổ chuông. Bên cạnh là Nhà Ăn: đói thì vào lấy khay, ngồi bàn dài ăn cùng nhau.',
    channels: ['Tháp Đồng Hồ', 'Nhà Ăn Làng']
  },
  market: {
    name: 'Chợ Giáng Sinh', x: 34, z: -9, camDist: 26,
    desc: 'Hai quầy hạt dẻ, bánh gừng, súp nóng và xúc xích. Mua xong ngồi bàn gỗ ngoài trời, vụn bánh thì chim sẻ lo.',
    channels: ['Chợ Giáng Sinh']
  },
  family: {
    name: 'Nhà Ông Bà', x: -65, z: 50, camDist: 27,
    desc: 'Gia đình bảy người từ em bé tới ông bà. Ban ngày mỗi người một việc, tới bữa thì cả nhà quây quần quanh gà tây rồi mở quà bên cây thông.',
    channels: ['Tiệc Gà Tây', 'Góc Mở Quà']
  },
  fair: {
    name: 'Hội Chợ Mùa Đông', x: 48, z: 74, camDist: 46, yaw: -0.7, pitch: 0.3,
    desc: 'Đu quay Sao Băng cao hai mươi mét, vòng xoay tuần lộc gỗ của Bác Gỗ, cây Búa Thần và quầy kẹo bông. Canh đúng giờ bắn pháo hoa mà leo đu quay là chỗ đẹp nhất làng.',
    channels: ['Hội Chợ Mùa Đông', 'Đu Quay Sao Băng']
  },
  shops: {
    name: 'Phố Tiệm Giáng Sinh', x: 0, z: 46, camDist: 34, yaw: 0.2, pitch: 0.3,
    desc: 'Năm tiệm nối từ quảng trường ra cổng làng: tiệm may Cô Lụa có gương thử đồ, tiệm quà lưu niệm, lò bánh, tiệm đồ chơi và nhà kính mùa hè.',
    channels: ['Tiệm May Cô Lụa', 'Tiệm Quà Lưu Niệm']
  },
  peak: {
    name: 'Đỉnh Ngắm Cảnh & Góc Trốn Tìm Của Tín', x: 2, z: -98, camDist: 34, yaw: 2.75, pitch: 0.3,
    desc: 'Leo đường dốc zigzag lên đỉnh. Tín ở căn chòi trên này: ngồi máy tính làm thiết kế, quản nhà trọ từ xa, rảnh thì trốn quanh đỉnh núi. Có lan can, ống nhòm, ghế và bếp lửa để ngồi ngắm cả làng.',
    channels: ['Góc Trốn Tìm Của Tín', 'Tín nhận thiết kế', 'Đài Ngắm Cảnh']
  }
};

const LAKE = { x: 42, z: 38, y: -0.06 };
const PLAZA = { x: 4, z: 4, r: 17.5, rx: 25, rz: 17.5 }; // an oval square; r: its short half
const ICEPARK = { x: 84, z: 38, rx: 22, rz: 17.5, foot: 103, top: 125, h: 11, lane: 3.4 }, RAMPS = []; // the ice park: a second sheet of ice, a hill with an ice run, ramps (06b-icepark.js)

const SKIHILL = { x: 86, z: -80, h: 25, r: 38.5 }, KICKS = []; // the ski hill; KICKS: snow ramps on it {x, z, dx, dz, len, w, h}
// ---- the sea: everything west of a wavy coast and south of the northern woods. seaD: how far out from the shore, negative on land
const coastX = z => -118 + 4 * Math.sin(z * 0.052) + 2.4 * Math.sin(z * 0.131 + 1), seaD = (x, z) => Math.min(coastX(z) - x, z + 30 + 3.5 * Math.sin(x * 0.08)), SEA = { y: -0.75, bed: -3.4 };
// ---- the railway: one round of a rounded rectangle about the whole village. railD: distance from the track, negative inside
const RAIL = { cx: -2.5, cz: -12, hx: 145.5, hz: 128, R: 36 }, railD = (x, z) => { const a = Math.abs(x - RAIL.cx) - RAIL.hx + RAIL.R, b = Math.abs(z - RAIL.cz) - RAIL.hz + RAIL.R; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - RAIL.R; };
const railSpot = (x, z) => { const a = x - RAIL.cx, b = z - RAIL.cz, u = Math.abs(a) - RAIL.hx + RAIL.R, v = Math.abs(b) - RAIL.hz + RAIL.R, sx = Math.sign(a) || 1, sz = Math.sign(b) || 1; if (u > 0 && v > 0) { const l = Math.hypot(u, v); return [RAIL.cx + sx * (RAIL.hx - RAIL.R + u / l * RAIL.R), RAIL.cz + sz * (RAIL.hz - RAIL.R + v / l * RAIL.R)]; } return u > v ? [RAIL.cx + sx * RAIL.hx, z] : [x, RAIL.cz + sz * RAIL.hz]; }; // the nearest point of the track
const TUNNEL_H = 6.4; // where the land is higher than this on the line, the train goes underneath

// ---- the lookout mountain: a flat top, steep sides, and one zigzag trail carved into the front
const PEAK = { x: 2, z: -104, h: 31, top: 15, foot: 48, wide: 1.12 };
const polar = (r, deg) => { const a = deg * Math.PI / 180; return [PEAK.x + PEAK.wide * r * Math.sin(a), PEAK.z + r * Math.cos(a)]; };
const TRAIL = (() => {
  const c = new THREE.CatmullRomCurve3([[53, 7.5], [48, 9], [45, 22], [43, 38], [41, 50], [36.5, 54], [33.5, 48], [31.5, 30], [30, 5], [28.8, -22], [27.4, -42], [24, -50], [21.8, -42], [20.4, -20], [19.4, 2], [17.6, 20], [14, 29], [9.5, 26]].map(([r, d]) => { const [x, z] = polar(r, d); return new THREE.Vector3(x, 0, z); }), false, 'centripetal');
  const n = Math.round(c.getLength() / 0.6), pts = c.getSpacedPoints(n), d = pts.map(p => Math.hypot((p.x - PEAK.x) / PEAK.wide, p.z - PEAK.z)), i0 = d.findIndex(v => v < 49), i1 = d.findIndex(v => v < 14.2);
  return pts.map((p, i) => ({ x: p.x, z: p.z, y: PEAK.h * clamp((i - i0) / (i1 - i0), 0, 1), turn: Math.max(0, 1 - Math.min(Math.abs(d[i] - 36.5), Math.abs(d[i] - 24)) / 2.2) }));
})();
const trailCells = new Map(); TRAIL.forEach((p, i) => { const cx = Math.floor(p.x / 6), cz = Math.floor(p.z / 6); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (cx + a) * 1000 + cz + b; if (!trailCells.has(k)) trailCells.set(k, []); trailCells.get(k).push(i); } });
// nearest trail point within ~6 units: {d, y, i} or null
function trailAt(x, z) { const l = trailCells.get(Math.floor(x / 6) * 1000 + Math.floor(z / 6)); if (!l) return null; let b = 1e9, bi = 0; for (const i of l) { const p = TRAIL[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; bi = i; } } return { d: Math.sqrt(b), y: TRAIL[bi].y, i: bi, half: 1.7 + TRAIL[bi].turn * 1.2 }; }

function landHeight(x, z) {
  const dxS = (x - SKIHILL.x) / SKIHILL.r, dzS = (z - SKIHILL.z) / SKIHILL.r;
  let h = Math.max(0, SKIHILL.h * Math.exp(-(dxS * dxS + dzS * dzS) * 1.45) - 0.55);
  const dxN = (x + 75) / 16, dzN = (z + 73) / 16;
  h += Math.max(0, 6.6 * Math.exp(-(dxN * dxN + dzN * dzN) * 1.8) - 0.4);
  const dxL = (x - LAKE.x) / 16.5, dzL = (z - LAKE.z) / 14, r2L = dxL * dxL + dzL * dzL;
  if (r2L < 1) h -= Math.min(0.32, (1 - r2L) * 0.45);
  if (x > 50 && z > 10 && z < 66) {
    const I = ICEPARK, u = (x - I.x) / (I.rx + 1.3), v = (z - I.z) / (I.rz + 1.3), r2 = Math.min(u * u + v * v, x < 66 ? ((z - I.z) / 3.95) ** 2 : 9); if (r2 < 1 && r2L >= 1) h -= Math.min(0.32, (1 - r2) * 0.45); else if (r2 < 1) h = Math.min(h, -Math.min(0.32, (1 - r2) * 0.45));
    if (x > I.foot) h += I.h * Math.min(1, (x - I.foot) / (I.top - I.foot)) * (1 - smooth(clamp((x - I.top - 4) / 10, 0, 1))) * (1 - smooth(clamp((Math.abs(z - I.z) - 6.6) / 13, 0, 1)));
  }
  const r = Math.hypot((x - PEAK.x) / PEAK.wide, z - PEAK.z);
  if (r < PEAK.foot) {
    const t = clamp((PEAK.foot - r) / (PEAK.foot - PEAK.top), 0, 1), mid = 4 * t * (1 - t), crag = Math.sin(x * 0.41 + z * 0.23) * 1.1 + Math.sin(x * 0.19 - z * 0.52) * 1.2 + Math.sin(x * 0.83 + z * 0.71) * 0.5;
    h = Math.max(h, PEAK.h * lerp(t, smooth(t), 0.4) + crag * mid);
  }
  const tr = trailAt(x, z); if (tr) { const w = 1 - smooth(clamp((tr.d - tr.half - 0.3) / 2.7, 0, 1)); h = lerp(h, tr.y, w); }
  return h;
}
function rawHeight(x, z) {
  let h = landHeight(x, z); const sd = seaD(x, z), rd = Math.abs(railD(x, z)); if (sd > -7) h = lerp(h, SEA.bed, smooth(clamp((sd + 7) / 12, 0, 1)));
  if (rd < 10 && sd < 2) { // a level bed for the railway, cut into the slopes; under the mountain the ground stays closed over the tunnel
    if (landHeight(...railSpot(x, z)) > TUNNEL_H) h = Math.max(h, 7.6 * (1 - smooth(clamp((rd - 4.4) / 5, 0, 1)))); else h = lerp(Math.min(0, h), h, smooth(clamp((rd - 3.2) / 6.8, 0, 1)));
  }
  const edge = Math.max(WORLD.x0 - x, x - WX1, WORLD.z0 - z, z - WZ1); if (edge > 0) h -= edge * 0.12; // the snowfield slips under the far plain
  return h;
}
// One height field feeds the visible mesh AND the feet, so nobody floats or sinks on a slope
const HF = { x0: WORLD.x0 - 6, z0: WORLD.z0 - 6, n: WORLD.size + 13, h: null };
HF.h = new Float32Array(HF.n * HF.n); for (let k = 0; k < HF.n; k++) for (let i = 0; i < HF.n; i++) HF.h[k * HF.n + i] = rawHeight(HF.x0 + i, HF.z0 + k);
function terrainY(x, z) {
  const u = clamp(x - HF.x0, 0, HF.n - 1.001), v = clamp(z - HF.z0, 0, HF.n - 1.001), i = u | 0, k = v | 0, a = u - i, b = v - k, o = k * HF.n + i, H = HF.h;
  return a + b <= 1 ? H[o] + a * (H[o + 1] - H[o]) + b * (H[o + HF.n] - H[o]) : H[o + HF.n + 1] + (1 - a) * (H[o + HF.n] - H[o + HF.n + 1]) + (1 - b) * (H[o + 1] - H[o + HF.n + 1]);
}
const slopeAt = (x, z) => Math.hypot(terrainY(x + 0.5, z) - terrainY(x - 0.5, z), terrainY(x, z + 0.5) - terrainY(x, z - 0.5));
function isOnLake(x, z) { const dx = (x - LAKE.x) / 15.2, dz = (z - LAKE.z) / 12.8; if (dx * dx + dz * dz < 1) return true; if (x < 54 || x > ICEPARK.x + ICEPARK.rx) return false; if (x < 64 && Math.abs(z - ICEPARK.z) < 3.2) return true; const u = (x - ICEPARK.x) / ICEPARK.rx, v = (z - ICEPARK.z) / ICEPARK.rz; return u * u + v * v < 1; } // lake, channel, ice park
const inRun = (x, z) => x > ICEPARK.foot - 0.6 && x < ICEPARK.top + 3 && Math.abs(z - ICEPARK.z) < ICEPARK.lane;
function rampAt(x, z) { // how high a ramp is here, -1 where there is none. dir: which way along x it rises, prof: [how far along, how high]
  if (x < 60 || x > ICEPARK.foot + 2) return -1; for (const r of RAMPS) { const u = (x - r.x) * r.dir; if (u < 0 || u > r.len || Math.abs(z - r.z) > r.w / 2) continue; const p = r.prof; let i = 0; while (i < p.length - 2 && u > p[i + 1][0]) i++; return lerp(p[i][1], p[i + 1][1], (u - p[i][0]) / (p[i + 1][0] - p[i][0])); } return -1;
}
const iceAt = (x, z) => inRun(x, z) || isOnLake(x, z) && (rampAt(x, z) >= 0 || groundY(x, z) <= LAKE.y + 0.01);

const PLATFORMS = []; // raised floors: {cx, cz, hw, hd, y}
function addPlatform(cx, cz, w, d, y) { PLATFORMS.push({ cx, cz, hw: w / 2, hd: d / 2, y }); }
const PAVE_N = Math.ceil(WORLD.size * 2), PAVE = new Uint8Array(PAVE_N * PAVE_N), paveIx = (x, z) => Math.floor((x - WORLD.x0) * 2) + PAVE_N * Math.floor((z - WORLD.z0) * 2); // half-metre squares of the ground that are paved
const paveAt = (x, z) => { if (x > WORLD.x0 && z > WORLD.z0 && x < WORLD.x0 + WORLD.size && z < WORLD.z0 + WORLD.size) PAVE[paveIx(x, z)] = 1; }, onRoad = (x, z) => x > WORLD.x0 && z > WORLD.z0 && x < WORLD.x0 + WORLD.size && z < WORLD.z0 + WORLD.size && PAVE[paveIx(x, z)] === 1;
const plazaK = (x, z) => Math.hypot((x - PLAZA.x) / PLAZA.rx, (z - PLAZA.z) / PLAZA.rz), onPlaza = (x, z) => plazaK(x, z) < 1;
// a snow ramp on the ski hill: how much it adds to the ground
function kickAt(x, z) { if (x < 40 || z > -20) return 0; for (const k of KICKS) { const u = (x - k.x) * k.dx + (z - k.z) * k.dz, v = (x - k.x) * k.dz - (z - k.z) * k.dx; if (u >= 0 && u <= k.len && Math.abs(v) <= k.w / 2) return k.h * Math.pow(u / k.len, 1.7); } return 0; }

// Height a foot actually lands on (floor, dock, shrine slab, road...), not just the snow under it
function groundY(x, z) {
  let y = terrainY(x, z) + kickAt(x, z);
  if (isOnLake(x, z)) y = LAKE.y + Math.max(0, rampAt(x, z));
  if (onRoad(x, z)) y += 0.075; else if (onPlaza(x, z)) y += 0.07; else if (z < -48) { const t = trailAt(x, z); if (t && t.d < 1.5) y += 0.05; }
  for (const p of PLATFORMS) if (x > p.cx - p.hw && x < p.cx + p.hw && z > p.cz - p.hd && z < p.cz + p.hd && p.y > y) y = p.y;
  return y;
}

// =========================================================
// 2. RENDERER, TEXTURES & MATERIALS
// =========================================================
const wrap = document.getElementById('canvas-wrap');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x16244a, 0.0046);
const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 900);
let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
catch (e) { window.__villageStop = true; document.getElementById('boot-msg').textContent = 'Máy hoặc trình duyệt này chưa bật WebGL nên không dựng được cảnh 3D.'; throw e; }
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputEncoding = THREE.sRGBEncoding;
wrap.appendChild(renderer.domElement);

const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
const ANISO = Math.min(COARSE ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
const BIG_TEX = COARSE ? 1024 : 2048;

function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO; return t;
}
const grey = v => { const g = Math.round(clamp(v, 0, 255)); return `rgb(${g},${g},${g})`; };

const TEX = {
  // planks run along U, one repeat covers 2 world units
  wood: canvasTex(512, 512, (c, w, h) => {
    const r = fixedRandom(11), rows = 6, ph = h / rows;
    for (let i = 0; i < rows; i++) {
      c.fillStyle = grey(214 + r() * 38); c.fillRect(0, i * ph, w, ph);
      for (let k = 0; k < 16; k++) {
        const y = i * ph + 6 + r() * (ph - 12), a = 0.05 + r() * 0.1;
        c.strokeStyle = `rgba(40,20,5,${a})`; c.lineWidth = 1 + r() * 1.4; c.beginPath(); c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 9, w * 0.7, y + (r() - 0.5) * 9, w, y); c.stroke();
      }
      c.fillStyle = 'rgba(25,12,4,0.62)'; c.fillRect(0, i * ph, w, 3);
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(0, i * ph + 3, w, 2);
      const jx = Math.floor(r() * w); c.fillStyle = 'rgba(25,12,4,0.5)'; c.fillRect(jx, i * ph, 3, ph);
    }
  }, true),
  // paving, one repeat covers one road tile
  brick: canvasTex(512, 512, (c, w, h) => {
    const r = fixedRandom(23), rows = 6, cols = 3, bh = h / rows, bw = w / cols;
    c.fillStyle = grey(118); c.fillRect(0, 0, w, h);
    for (let i = 0; i < rows; i++) for (let k = -1; k < cols; k++) {
      const x = k * bw + (i % 2 ? bw / 2 : 0), y = i * bh;
      const v = 178 + ((i * 7 + ((k + cols) % cols) * 13) % 11) * 6;
      const wraps = i % 2 && k === -1 ? [x, x + w] : [x];
      for (const xx of wraps) {
        c.fillStyle = grey(v); c.fillRect(xx + 4, y + 4, bw - 8, bh - 8);
        c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(xx + 4, y + 4, bw - 8, 4);
        c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(xx + 4, y + bh - 9, bw - 8, 5);
      }
    }
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '20,25,40'},${r() * 0.14})`; c.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(244,249,255,${0.2 + r() * 0.4})`; c.beginPath(); c.ellipse(r() * w, Math.floor(r() * rows) * bh + 2, 6 + r() * 20, 3 + r() * 3, 0, 0, TAU); c.fill(); }
  }, true),
  stone: canvasTex(512, 512, (c, w, h) => {
    const r = fixedRandom(37), rows = 5, bh = h / rows; c.fillStyle = grey(110); c.fillRect(0, 0, w, h);
    for (let i = 0; i < rows; i++) {
      let x = 0; const cuts = []; while (x < w - 90) { x += 80 + r() * 90; cuts.push(Math.min(x, w)); } cuts[cuts.length - 1] = w;
      let p = 0; for (const q of cuts) {
        c.fillStyle = grey(176 + r() * 66); c.fillRect(p + 4, i * bh + 4, q - p - 8, bh - 8);
        c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(p + 4, i * bh + 4, q - p - 8, 5);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(p + 4, i * bh + bh - 10, q - p - 8, 6); p = q;
      }
    }
    for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '10,15,30'},${r() * 0.13})`; c.fillRect(r() * w, r() * h, 2, 2); }
  }, true),
  snow: canvasTex(512, 512, (c, w, h) => {
    const r = fixedRandom(5); c.fillStyle = '#f4f7fc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, R = 14 + r() * 46, dark = r() < 0.5, a = 0.05 + r() * 0.07;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox < -R || x + ox > w + R || y + oy < -R || y + oy > h + R) continue;
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R);
        g.addColorStop(0, dark ? `rgba(150,178,220,${a})` : `rgba(255,255,255,${a * 2})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(x + ox - R, y + oy - R, R * 2, R * 2);
      }
    }
    for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.55 ? `rgba(255,255,255,${0.35 + r() * 0.6})` : `rgba(128,156,204,${r() * 0.26})`; const s = r() < 0.9 ? 1 : 2; c.fillRect(r() * w, r() * h, s, s); }
  }, true),
  ice: canvasTex(BIG_TEX / 2, BIG_TEX / 2, (c, w, h) => {
    const r = fixedRandom(77), g = c.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
    g.addColorStop(0, '#8fc9e8'); g.addColorStop(0.72, '#a9d8ef'); g.addColorStop(0.93, '#d9eefa'); g.addColorStop(1, '#f2f8fd');
    c.fillStyle = g; c.fillRect(0, 0, w, h); c.lineCap = 'round';
    for (let i = 0; i < 230; i++) { // skate marks
      c.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.36})`; c.lineWidth = 0.8 + r() * 1.3; c.beginPath();
      const R = w * (0.08 + r() * 0.34), a = r() * TAU; c.arc(w * (0.36 + r() * 0.3), h * (0.32 + r() * 0.3), R, a, a + 0.25 + r() * 0.8); c.stroke();
    }
    for (let i = 0; i < 13; i++) { // cracks
      let x = w * (0.15 + r() * 0.7), y = h * (0.15 + r() * 0.7), a = r() * TAU; c.strokeStyle = 'rgba(52,118,160,0.34)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * w * 0.035; y += Math.sin(a) * h * 0.035; c.lineTo(x, y); } c.stroke();
    }
  }),
  plaza: canvasTex(BIG_TEX, BIG_TEX, (c, w) => {
    const r = fixedRandom(91), R = w / 2, rings = 17; c.fillStyle = '#39445c'; c.fillRect(0, 0, w, w); c.translate(R, R);
    for (let i = 0; i < rings; i++) {
      const r0 = R * i / rings, r1 = R * (i + 1) / rings, n = i === 0 ? 1 : Math.round(TAU * (i + 0.5) / 1.25), off = r();
      for (let k = 0; k < n; k++) {
        const gap = i === 0 ? 0 : 3.4 / ((r0 + r1) / 2), a0 = (k + off) / n * TAU + gap, a1 = (k + 1 + off) / n * TAU - gap, v = 92 + r() * 46, band = i % 6 === 5 ? 34 : 0;
        c.fillStyle = `rgb(${v + band},${v + 10 + band},${v + 28 + band * 0.7})`; c.beginPath(); c.arc(0, 0, r1 - 3, a0, a1); c.arc(0, 0, r0 + 3, a1, a0, true); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.15)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r1 - 4, a0, a1); c.stroke();
      }
    }
    for (let i = 0; i < 520; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; c.fillStyle = `rgba(240,246,255,${0.06 + r() * 0.2 * (d / R)})`; c.beginPath(); c.ellipse(Math.cos(a) * d, Math.sin(a) * d, 4 + r() * 22, 3 + r() * 9, r() * 3, 0, TAU); c.fill(); }
  })
};

function glowTex(inner, mid) {
  return canvasTex(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 63);
    g.addColorStop(0, inner); g.addColorStop(0.3, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
}
const warmGlow = glowTex('rgba(255,236,186,0.9)', 'rgba(255,160,56,0.24)');
const fireGlow = glowTex('rgba(255,214,120,0.9)', 'rgba(255,100,24,0.28)');
const blueGlow = glowTex('rgba(186,230,253,0.9)', 'rgba(56,189,248,0.22)');
const NO_HIT = () => {};

const poolTex = glowTex('rgba(255,196,110,0.55)', 'rgba(255,150,60,0.16)');
const matCache = {};
// Plain opaque colours are later merged per area with vertex colours (see bakeStatics)
function mat(hex, o = {}) {
  const key = hex + JSON.stringify(o);
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshStandardMaterial({
    color: lin(hex), map: o.tex ? TEX[o.tex] : null,
    roughness: o.roughness !== undefined ? o.roughness : 0.82, metalness: o.metalness || 0.02,
    emissive: lin(o.emissive || 0), emissiveIntensity: o.emissiveIntensity || 0,
    transparent: !!o.transparent, opacity: o.opacity !== undefined ? o.opacity : 1, flatShading: !!o.flat
  });
  m.userData = { bake: !o.transparent, plain: !o.transparent && !o.emissive, hex, tex: o.tex || '', flat: !!o.flat, shiny: (o.roughness !== undefined && o.roughness < 0.5) || (o.metalness || 0) > 0.4 };
  return (matCache[key] = m);
}
const glassMat = new THREE.MeshStandardMaterial({ color: lin(0xcfeaff), roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, emissive: lin(0xffa84a), emissiveIntensity: 0 });
const GLASS_DAY = lin(0xcfeaff), GLASS_NIGHT = lin(0x6b4214);

function place(m, parent, x, y, z, o) {
  m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false; m.receiveShadow = true; parent.add(m); return m;
}
function addBox(parent, w, h, d, hex, x, y, z, o = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (o.tex) { // world-scaled UVs so planks and stones keep one size everywhere
    const uv = g.attributes.uv, s = 1 / (o.uv || 2), dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] * s, uv.getY(i) * dims[f][1] * s); }
  }
  const { rx, ry, rz, cast, uv: _u, ...mo } = o; return place(new THREE.Mesh(g, mat(hex, mo)), parent, x, y, z, o);
}
function addCyl(parent, rt, rb, h, seg, hex, x, y, z, o = {}) {
  const { rx, ry, rz, cast, uv: _u, ...mo } = o; return place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(hex, mo)), parent, x, y, z, o);
}
function addBall(parent, r, hex, x, y, z, o = {}) {
  const { rx, ry, rz, cast, seg, ...mo } = o; return place(new THREE.Mesh(new THREE.SphereGeometry(r, seg || 12, Math.max(6, (seg || 12) - 4)), mat(hex, mo)), parent, x, y, z, o);
}
function addGlass(parent, w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat); m.position.set(x, y, z); m.raycast = NO_HIT; m.userData.noBake = true; parent.add(m); return m;
}
function addHalo(parent, x, y, z, size, tex = warmGlow, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.position.set(x, y, z); s.scale.set(size, size, 1); s.raycast = NO_HIT; parent.add(s); return s;
}

// Readable signs drawn on canvas; redrawn once the web font is in
const SIGNS = [];
function addSign(parent, text, w, h, x, y, z, o = {}) {
  const px = 170, c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO;
  const draw = () => {
    const g = c.getContext('2d'), W = c.width, H = c.height, lines = Array.isArray(text) ? text : [text];
    g.fillStyle = o.bg || '#121a30'; g.fillRect(0, 0, W, H);
    g.strokeStyle = o.border || o.fg || '#ffd98a'; g.lineWidth = Math.max(3, H * 0.035); g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg || '#ffd98a';
    const lh = H / (lines.length + 0.35);
    lines.forEach((ln, i) => {
      let fs = lh * (o.scale || 0.62); g.font = `800 ${fs}px Inter, 'Segoe UI', sans-serif`;
      const mw = g.measureText(ln).width, max = W - H * 0.3; if (mw > max) { fs *= max / mw; g.font = `800 ${fs}px Inter, 'Segoe UI', sans-serif`; }
      if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = fs * 0.35; }
      g.fillText(ln, W / 2, H / 2 + (i - (lines.length - 1) / 2) * lh * 0.92 + fs * 0.05); g.shadowBlur = 0;
    });
    if (o.scribble) { g.fillStyle = 'rgba(70,52,30,0.5)'; for (let i = 0; i < o.scribble; i++) g.fillRect(W * 0.12, H * (0.42 + i * 0.1), W * (0.5 + ((i * 37) % 26) / 100), H * 0.026); }
    t.needsUpdate = true;
  };
  draw(); SIGNS.push({ draw, text: [].concat(text).join('') });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: new THREE.Color().setScalar(o.dim || 1) }));
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; m.userData.noBake = true; parent.add(m); return m;
}
if (document.fonts && document.fonts.load) {
  const redraw = () => document.fonts.load("800 60px Inter", SIGNS.map(s => s.text).join('')).then(f => f.length && SIGNS.forEach(s => s.draw())).catch(() => {});
  setTimeout(redraw, 0); document.addEventListener('fontcss', redraw); // the font may arrive before or after the village is built
}

// =========================================================
// 3. SOLID OBSTACLES (one list feeds both path-finding and collision)
// =========================================================
const BODY_R = 0.42;  // physical body
const NAV_R = 0.5;    // clearance kept by planned paths, always wider than the body
const SOLIDS = [], BUCKET = 6, buckets = new Map();
function indexSolid(s) {
  const hw = s.seg ? Math.abs(s.ex) + s.r : s.r || s.hw, hd = s.seg ? Math.abs(s.ez) + s.r : s.r || s.hd, pad = 1.2;
  for (let i = Math.floor((s.x - hw - pad) / BUCKET); i <= Math.floor((s.x + hw + pad) / BUCKET); i++)
    for (let k = Math.floor((s.z - hd - pad) / BUCKET); k <= Math.floor((s.z + hd + pad) / BUCKET); k++) {
      const key = i * 1000 + k; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(s);
    }
}
function solidCircle(x, z, r, tag = '') { const s = { x, z, r, tag }; SOLIDS.push(s); indexSolid(s); }
function solidBox(x, z, w, d, tag = '') { const s = { x, z, hw: w / 2, hd: d / 2, tag }; SOLIDS.push(s); indexSolid(s); }
// A thin wall between two points (rope fences, railings, trail edges); stored by its middle and half vector
function solidLine(ax, az, bx, bz, r, tag = '') { const s = { seg: true, x: (ax + bx) / 2, z: (az + bz) / 2, ex: (bx - ax) / 2, ez: (bz - az) / 2, r, tag }; s.ll = s.ex * s.ex + s.ez * s.ez || 1e-6; SOLIDS.push(s); indexSolid(s); }
const segX = (s, x, z) => { const t = clamp(((x - s.x) * s.ex + (z - s.z) * s.ez) / s.ll, -1, 1); return t; };
const EMPTY = [];
const solidsNear = (x, z) => buckets.get(Math.floor(x / BUCKET) * 1000 + Math.floor(z / BUCKET)) || EMPTY;

// Distance from a point to the nearest solid (negative when inside); reliable up to ~1.2
function clearance(x, z) {
  let best = 9;
  for (const s of solidsNear(x, z)) {
    let d;
    if (s.seg) { const t = segX(s, x, z); d = Math.hypot(x - s.x - s.ex * t, z - s.z - s.ez * t) - s.r; }
    else if (s.r) d = Math.hypot(x - s.x, z - s.z) - s.r;
    else { const ax = Math.abs(x - s.x) - s.hw, az = Math.abs(z - s.z) - s.hd; d = ax > 0 && az > 0 ? Math.hypot(ax, az) : Math.max(ax, az); }
    if (d < best) best = d;
  }
  return best;
}
// Is the straight walk a->b free for a body of radius r?
function segClear(ax, az, bx, bz, r) {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / 0.2));
  for (let i = 0; i <= n; i++) if (clearance(ax + dx * i / n, az + dz * i / n) < r) return false;
  return true;
}
function resolveSolids(x, z, r, over = 0, L = null) { // over: how high above the ground, somebody in the air clears low things. soft: ramps, only paths go around them
  for (let pass = 0; pass < 4; pass++) {
    let hit = false;
    for (const s of L || solidsNear(x, z)) {
      if (s.soft || s.low && over > s.low - 0.2) continue;
      if (s.r) {
        const t = s.seg ? segX(s, x, z) : 0, qx = s.x + (s.seg ? s.ex * t : 0), qz = s.z + (s.seg ? s.ez * t : 0), dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz), m = s.r + r;
        if (d < m) { hit = true; if (d > 1e-4) { x = qx + dx / d * m; z = qz + dz / d * m; } else x += m; }
      } else {
        const ax = Math.abs(x - s.x) - s.hw, az = Math.abs(z - s.z) - s.hd;
        if (ax >= r || az >= r) continue;
        if (ax > 0 && az > 0) { // rounded corner
          const d = Math.hypot(ax, az); if (d >= r) continue; hit = true;
          const k = (r - d) / d; x += Math.sign(x - s.x) * ax * k; z += Math.sign(z - s.z) * az * k;
        } else { hit = true; if (ax > az) x = s.x + (x < s.x ? -1 : 1) * (s.hw + r); else z = s.z + (z < s.z ? -1 : 1) * (s.hd + r); }
      }
    }
    if (!hit) break;
  }
  return { x: clamp(x, WORLD.x0, WX1), z: clamp(z, WORLD.z0, WZ1) };
}

const CLICKABLES = [], SEATS = [], SPOTS = []; // every place an actor stands to do something
function clickable(obj, info) { obj = obj.userData.shell || obj; obj.userData.clickInfo = info; CLICKABLES.push(obj); }
// A spot: where to stand (x,z), what to look at (fx,fz), who has booked it (by)
function spot(tag, x, z, fx, fz) { const s = { tag, x, z, fx, fz, by: null }; SPOTS.push(s); return s; }

// =========================================================
// 3b. FLICKER GUARD
//     Two faces lying in exactly the same plane fight for the same pixels and shimmer as the camera moves
//     (kerb against road slab, saw teeth against the blade...). Before anything is merged, every such pair
//     is found and the smaller piece is grown by a few millimetres so that one of them clearly wins.
// =========================================================
function coplanarPairs(root) {
  root.updateMatrixWorld(true); const cells = new Map(), pairs = [], q = new THREE.Quaternion(), sc = new THREE.Vector3(), o0 = new THREE.Vector3(), ax = [0, 1, 2].map(() => new THREE.Vector3());
  root.traverse(o => {
    if (!o.isMesh || !o.geometry.parameters || !o.material.color) return; const p = o.geometry.parameters, box = o.geometry.type === 'BoxGeometry', cyl = o.geometry.type === 'CylinderGeometry'; if (!box && !cyl) return;
    let dyn = 'static'; for (let k = o; k; k = k.parent) if (k.userData.dyn) { dyn = k.uuid; break; }
    o.matrixWorld.decompose(o0, q, sc); ax[0].set(1, 0, 0).applyQuaternion(q); ax[1].set(0, 1, 0).applyQuaternion(q); ax[2].set(0, 0, 1).applyQuaternion(q);
    const half = box ? [p.width / 2, p.height / 2, p.depth / 2] : [Math.max(p.radiusTop, p.radiusBottom) * 0.75, p.height / 2, Math.max(p.radiusTop, p.radiusBottom) * 0.75], g = o.userData.grow || [0, 0, 0, 0, 0, 0];
    for (let a = 0; a < 3; a++) { if (cyl && a !== 1) continue; for (const s of [1, -1]) {
      const n = ax[a].clone().multiplyScalar(s), d = n.dot(o0) + half[a] + g[a * 2 + (s > 0 ? 0 : 1)], u = ax[(a + 1) % 3].clone(), v = ax[(a + 2) % 3].clone(), hu = half[(a + 1) % 3], hv = half[(a + 2) % 3];
      const f = { o, a, s, n, d, u, v, hu, hv, c: o0.clone(), area: hu * hv, mat: o.material }, kd = Math.floor(d / 0.01), kn = [n.x, n.y, n.z].map(e => Math.round(e * 50)).join(); f.kn = kn;
      for (const j of [kd - 1, kd, kd + 1]) { const l = cells.get(dyn + kn + '|' + j); if (l) for (const e of l) {
        if (e.o === o || Math.abs(e.d - d) > 0.0035 || (e.mat === f.mat && !f.mat.map)) continue;
        const r = e.area > f.area ? e : f, k = r === e ? f : e, dx = k.c.clone().sub(r.c), cu = dx.dot(r.u), cv = dx.dot(r.v), eu = Math.abs(k.u.dot(r.u)) * k.hu + Math.abs(k.v.dot(r.u)) * k.hv, ev = Math.abs(k.u.dot(r.v)) * k.hu + Math.abs(k.v.dot(r.v)) * k.hv;
        if (Math.min(r.hu, cu + eu) - Math.max(-r.hu, cu - eu) > 0.012 && Math.min(r.hv, cv + ev) - Math.max(-r.hv, cv - ev) > 0.012) pairs.push([k, r]);
      } }
      const key = dyn + kn + '|' + kd; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(f);
    } }
  });
  return pairs;
}
function unflicker(root) {
  let fixed = 0;
  for (let pass = 0; pass < 8; pass++) {
    const pairs = coplanarPairs(root), done = new Set(); if (!pairs.length) break;
    for (const [k] of pairs) { const id = k.o.uuid + k.a + k.s; if (done.has(id)) continue; done.add(id); fixed++;
      const g = k.o.userData.grow = k.o.userData.grow || [0, 0, 0, 0, 0, 0], P = k.o.geometry.attributes.position, e = 0.007 + 0.0013 * (fixed % 3); g[k.a * 2 + (k.s > 0 ? 0 : 1)] += e;
      for (let i = 0; i < P.count; i++) { const c = P.getComponent ? P.getComponent(i, k.a) : P.array[i * 3 + k.a]; if (c * k.s > 1e-6) P.array[i * 3 + k.a] = c + k.s * e; } }
  }
  return fixed;
}
