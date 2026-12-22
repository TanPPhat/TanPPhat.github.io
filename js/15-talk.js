'use strict';
// =========================================================
// 15. LỜI THOẠI: ai nói với ai thì xưng hô đúng vai đó
//     lv: 0 em bé, 1 thiếu nhi, 2 thanh niên, 3 cô chú, 4 ông bà.  t: thanh niên gọi là gì,  kt: con nít gọi là gì
//     Trong câu: {me} người nói tự xưng, {you} gọi người nghe, {hey} gọi kèm tên, {da} chữ "dạ" khi nói với người lớn hơn, {nay} buổi trong ngày
// =========================================================
const WHO = {
  'Ông Nội': { lv: 4, g: 'm', t: 'ông', kt: 'ông', call: 'ông nội Bin' }, 'Bà Nội': { lv: 4, g: 'f', t: 'bà', kt: 'bà', call: 'bà nội Bin' },
  'Bố': { lv: 3, g: 'm', t: 'anh', kt: 'chú', call: 'bố Bin' }, 'Mẹ': { lv: 3, g: 'f', t: 'chị', kt: 'cô', call: 'mẹ Bin' },
  'Mai': { lv: 1, g: 'f', age: 12 }, 'Bin': { lv: 1, g: 'm', age: 7 }, 'Bé Na': { lv: 0, g: 'f', age: 1 }, 'Tín': { lv: 1, g: 'm', age: 13 },
  'Barista': { lv: 2, g: 'm', t: 'anh', s: 'Barista' }, 'Nhân Viên Dọn': { lv: 2, g: 'm', t: 'anh', s: 'dọn quán', peer: 'bạn dọn quán' }, 'Lễ Tân ID': { lv: 2, g: 'f', t: 'chị', s: 'Lễ Tân' },
  'Rùa-Bot': { lv: 2, g: 'm', t: 'bạn Rùa', s: '', peer: 'Rùa' }, 'Lofi Girl': { lv: 2, g: 'f', t: 'chị', s: 'Lofi' }, 'Mixi DJ': { lv: 2, g: 'm', t: 'anh', s: 'Mixi' }, 'Gamer': { lv: 2, g: 'm', t: 'anh', s: 'Gamer' },
  'Sinh Viên Đức': { lv: 2, g: 'm', t: 'anh', s: 'Sinh Viên' }, 'Vận Động Viên': { lv: 2, g: 'm', t: 'anh', s: 'Vận Động Viên' }, 'Người Gửi Thư': { lv: 2, g: 'm', t: 'anh', s: 'đưa thư', peer: 'bạn đưa thư' }, 'Khách Mới': { lv: 2, g: 'm', t: 'anh', s: '', peer: 'bạn' },
  'Bảo Vệ AutoMod': { lv: 3, g: 'm', t: 'anh', kt: 'chú', s: 'Bảo Vệ' }, 'Quản Gia': { lv: 3, g: 'm', t: 'chú', kt: 'chú', s: 'Quản Gia' }, 'Bếp Trưởng': { lv: 3, g: 'm', t: 'chú', kt: 'chú', s: 'Bếp Trưởng' },
  'Cô Hạt Dẻ': { lv: 3, g: 'f', t: 'cô', kt: 'cô', s: 'Hạt Dẻ' }, 'Chú Xúc Xích': { lv: 3, g: 'm', t: 'chú', kt: 'chú', s: 'Xúc Xích' }, 'Cần Thủ': { lv: 4, g: 'm', t: 'bác', kt: 'ông', s: 'Cần Thủ' }, 'Gác Đền': { lv: 4, g: 'm', t: 'ông', kt: 'ông', s: 'Gác Đền' }
};
const FAMILY = ['Ông Nội', 'Bà Nội', 'Bố', 'Mẹ', 'Mai', 'Bin', 'Bé Na'];
const playerName = () => player.name.replace(/^★ /, '');
const who = n => n.isPlayer || n.isFriend ? { lv: 2, g: '', me: true } : WHO[n.name];
const near2 = t => t === 'anh' || t === 'chị'; // addressed as an elder sibling rather than as an uncle or aunt
// {me, you, hey, da}: how a speaks to b
function addr(a, b) {
  const A = who(a), B = who(b), r = (me, you, hey = you) => ({ me, you, hey, da: A.lv < B.lv && B.lv > 1 ? 'dạ ' : '' });
  if (FAMILY.includes(a.name) && FAMILY.includes(b.name)) {
    const i = FAMILY.indexOf(a.name), k = FAMILY.indexOf(b.name), up = ['ông', 'bà', 'bố', 'mẹ', 'chị', 'anh', 'bé'], kid = b.name === 'Bé Na' ? 'Na' : b.name;
    if (i < 2) return k < 2 ? r('tôi', up[k]) : r(k < 4 ? ['bố', 'mẹ'][i] : up[i], 'con', k < 4 ? 'con' : kid); if (i < 4) return k < 2 ? r('con', ['bố', 'mẹ'][k]) : k < 4 ? r(i === 2 ? 'anh' : 'em', i === 2 ? 'em' : 'anh') : r(up[i], 'con', kid);
    return k < 4 ? r('con', up[k]) : i < k ? r(up[i], b.name === 'Bé Na' ? 'Na' : 'em', kid) : r('em', up[k], up[k] + ' ' + b.name);
  }
  const title = (A.lv === 1 || A.lv === 0) ? 'kt' : 't', name = b.isPlayer ? playerName() : b.name, tt = B[title] || B.t || '', full = B.call || (tt + ' ' + (B.s || '')).trim();
  if (B.lv < 2 && A.lv > 1) return r(A.me ? 'mình' : A[A.lv > 2 ? 'kt' : 't'], B.lv ? (A.lv > 2 ? 'con' : 'em') : 'bé', B.lv ? name : 'bé Na');
  if (A.lv < 2) {
    if (B.lv < 2) { const d = (A.age || 0) - (B.age || 0); return d > 2 ? r(A.g === 'f' ? 'chị' : 'anh', 'em', name) : d < -2 ? r('em', (B.g === 'f' ? 'chị ' : 'anh ') + name) : r('mình', name); }
    if (B.me) return r('em', name); if (b.name === 'Rùa-Bot') return r('mình', 'bạn Rùa'); return B.lv === 2 ? r('em', B.t, full) : r('con', tt, full);
  }
  if (A.lv === 2) return B.lv === 2 ? r('mình', 'bạn', B.me ? name : B.peer || B.s) : B.lv === 3 ? r(near2(B.t) ? 'em' : 'con', B.t, full) : r('con', B.t, full);
  if (A.lv === 3) { if (B.lv === 2) { const y = near2(A.t) ? 'em' : 'con'; return r(A.t, y, B.me ? name : b.name === 'Khách Mới' ? y : B.peer || B.s); } if (B.lv === 3) { const y = B.g === 'm' ? 'anh' : 'chị'; return r('tôi', y, B.call || y + ' ' + B.s); } return r('con', B.t, full); }
  if (B.lv === 4) { const y = B.g === 'm' ? 'ông' : 'bà'; return r('tôi', y, B.call || y + ' ' + B.s); } if (B.lv === 3) { const y = B.g === 'm' ? 'anh' : 'chị'; return r('tôi', y, B.call || y + ' ' + B.s); }
  return r(A.t, 'con', B.me ? name : b.name === 'Khách Mới' ? 'con' : B.peer || B.s);
}
const partOfDay = () => { const h = hourOf(villageNow()); return h < 4 ? 'tối nay' : h < 10.5 ? 'sáng nay' : h < 13.5 ? 'trưa nay' : h < 17.7 ? 'chiều nay' : 'tối nay'; };
const tidy = s => { s = s.replace(/\s+/g, ' ').replace(/ ([,.!?…])/g, '$1').trim(); return s.replace(/(^|[.!?] )(\p{Ll})/gu, (m, p, c) => p + c.toLocaleUpperCase('vi')); };
const fill = (s, a, b) => { const x = b ? addr(a, b) : null; return tidy(s.replace(/\{(\w+)\}/g, (m, k) => k === 'nay' ? partOfDay() : k === 'txt' ? a.txt || 'đi dạo' : k === 'name' ? playerName() : x ? x[k] : '')); };

// ---- what somebody says while doing something. any / k / y / m / e: everyone, children, young people, uncles and aunts, elders; or a name
const BABY = { cheer: ['Oaaa!', 'Bùm! Bùm!'], fireworks: ['Bông! Bông!', 'Oaaa!', 'Nữa! Nữa!'], after: ['Buồn ngủ…', 'Bế! Bế!'], sing: ['La la la!'], gift: ['Ô! Ô!', 'Gấu! Gấu!'], table: ['Măm!'], toast: ['Dô!'], any: ['A! A!', 'Chơi! Chơi!', 'Tuyết! Tuyết!'] };
const VOICE = {
  cheer: { k: ['Giáng Sinh vui vẻ!', 'Woaaa, bự quá!', 'Yeah, Noel tới rồi!'], y: ['Giáng Sinh an lành!', 'Merry Christmas!', 'Đẹp quá trời!'], m: ['Giáng Sinh an lành nha cả làng!', 'Chúc bà con Giáng Sinh ấm áp!'], e: ['Giáng Sinh an lành, mấy đứa!', 'Lại thêm một mùa Noel nữa rồi!'], 'Sinh Viên Đức': ['Frohe Weihnachten!'], 'Mixi DJ': ['Giáng Sinh vui vẻ, cả làng ơi!'], 'Bảo Vệ AutoMod': ['Giáng Sinh an lành! Đứng sau vạch giúp nha!'] },
  fireworks: { any: ['Trái đó đẹp ghê!', 'Coi kìa, trái vàng vàng kìa!', 'Sáng cả làng luôn!'], k: ['Bự quá! Bự quá!', 'Trái đó giống cây thông kìa!', 'Bắn nữa đi!'], y: ['Để quay lại một đoạn mới được.', 'Ước gì đêm nào cũng vầy.'], m: ['Năm nay bắn đẹp hơn năm ngoái.'], e: ['Hồi xưa làm gì có pháo hoa đẹp vầy.', 'Già rồi mà coi vẫn thấy nôn nao.'] },
  sing: { any: ['♪ Là là lá la… ♪', '♪ Đêm Noel, đêm Noel… ♪', '♪ Tính tình tinh… ♪'], k: ['♪ Leng keng leng keng! ♪', '♪ La la la la! ♪'], e: ['♪ Hừm hứm hừm… ♪'] },
  after: { k: ['Con đi coi ông già Noel để quà chưa!', 'Chưa buồn ngủ xíu nào luôn!'], y: ['Đi kiếm gì nóng nóng uống thôi!', 'Vui quá, ở lại chơi thêm chút.', 'Giáng Sinh năm nay đã ghê!'], m: ['Thôi, đi làm ly gì cho ấm bụng.', 'Vui thiệt, mai lại dậy sớm.'], e: ['Coi xong mát lòng mát dạ.', 'Lạnh rồi, kiếm chỗ ngồi cho ấm.'], 'Ông Nội': ['Về nhà ăn khuya thôi bà ơi.'], 'Bà Nội': ['Về hâm lại nồi súp cho tụi nhỏ.'], 'Bố': ['Về nhà mở quà nào cả nhà!'], 'Mẹ': ['Mấy đứa quàng khăn vô rồi về nhà mở quà.'], Mai: ['Về mở quà thôi bố mẹ ơi!'], Bin: ['Mở quà! Mở quà!'], 'Tín': ['Coi trên này là đẹp nhất làng luôn!'], 'Người Gửi Thư': ['Còn mấy hộp quà, giao nốt cho kịp.'], 'Bảo Vệ AutoMod': ['Mọi người về cẩn thận, đường trơn nha!'] },
  orderCocoa: { k: ['{hey} ơi, cho {me} ly cacao thiệt nhiều marshmallow!', 'Cho {me} cacao, đừng nóng quá nha {you}!'], y: ['Cho mình một cacao marshmallow nha!', 'Một ly cacao nóng, ít ngọt giúp mình.', 'Như mọi khi nhé Barista!'], m: ['Cho {me} một ly cacao nóng, ít đường nha.', 'Lấy {me} ly cacao mang đi nha.'], e: ['Cho {me} ly cacao ấm ấm thôi, nóng quá uống không được.'], 'Khách Mới': ['Quán mình có món gì ngon nhất, cho mình một ly nha!'], 'Vận Động Viên': ['Cho mình ly cacao nóng, vừa trượt xong lạnh cóng luôn!'], 'Mixi DJ': ['Một cacao nóng, mình phải quay lại sân khấu liền.'] },
  thanks: { k: ['{me} cảm ơn {you}!'], y: ['Cảm ơn nha!', 'Cảm ơn {you}, thơm quá!'], m: ['Cảm ơn {you} nha.'], e: ['Cảm ơn {you}, giỏi lắm.'] },
  full: { any: ['Đông quá, lát quay lại vậy.'] },
  cocoa: { any: ['Ấm cả người luôn.', 'Hôm nay quán đông vui ghê.'], k: ['Dính marshmallow lên mũi rồi!', 'Ngon quá, uống từ từ cho lâu hết.'], y: ['Marshmallow tan ra ngon ghê.', 'Ngồi đây ngắm tuyết là hết ý.', 'Uống xong mình đi dạo tiếp.'], m: ['Trời này có ly cacao là đủ rồi.'], e: ['Ngồi đây coi người ta qua lại cũng vui.'], 'Sinh Viên Đức': ['Một ly nữa rồi về học tiếp bài chia động từ.'], Gamer: ['Nạp năng lượng xong quay lại phá đảo.'], 'Người Gửi Thư': ['Nghỉ chân chút, chiều còn cả túi thư.'], 'Quản Gia': ['Quán giữ sạch lắm, ghi điểm mười.'], 'Bảo Vệ AutoMod': ['Uống nhanh rồi đi tuần tiếp.'], 'Bố': ['Lát mua thêm ly mang về cho cả nhà.'], 'Mẹ': ['Mấy phút yên tĩnh hiếm hoi của mẹ tụi nhỏ.'], 'Khách Mới': ['Chỗ này xinh ghê, phải khoe bạn bè mới được.'], 'Vận Động Viên': ['Uống xong khởi động lại, còn mấy vòng hồ.'] },
  fire: { any: ['Lửa ấm ghê!', 'Tuyết rơi mà ngồi đây là nhất.', 'Tay đỡ cóng rồi.'], k: ['Có marshmallow không, nướng đi!', 'Kể chuyện ma đi, em không sợ đâu!'], y: ['Ai có marshmallow không, nướng luôn.', '{nay} có ai kể chuyện ma không?'], m: ['Củi khô cháy đượm ghê.'], e: ['Ngồi gần lửa cho đỡ nhức khớp.', 'Mùa đông năm nào cũng nhớ bếp lửa hồi nhỏ.'], 'Rùa-Bot': ['Củi này Rùa cưa đó, cháy êm không?'], 'Cần Thủ': ['Có con cá tươi mà nướng ở đây là tuyệt.'], 'Bảo Vệ AutoMod': ['Sưởi năm phút rồi đi tuần tiếp.'], 'Người Gửi Thư': ['Đi giao cả ngày, chân lạnh ngắt.'], 'Khách Mới': ['Lần đầu mình sưởi lửa giữa trời tuyết đó.'], 'Ông Nội': ['Hồi xưa đêm nào cũng quây quần quanh bếp lửa.'] },
  study: { 'Sinh Viên Đức': ['der Schnee… tuyết là giống đực.', 'Ich trinke gern Kakao.', 'die Weihnacht, das Geschenk…', 'Sao động từ lại nằm cuối câu ta?', 'Guten Abend! Phát âm vậy chuẩn chưa?'], 'Khách Mới': ['Guten Tag là chào ban ngày hả ta?', 'Chữ dài quá, đọc hụt hơi luôn.'], any: ['Thư viện yên tĩnh ghê.'] },
  recordPick: { any: ['Bìa đẹp ghê, nghe thử coi.'], y: ['Tìm được đĩa này rồi!'] }, record: { any: ['Bản này chill ghê 🎶', 'Tiếng than nghe đã thiệt.'] },
  arcadeWin: { any: ['Qua màn rồi! 🎉'], Gamer: ['Phá kỷ lục rồi!', 'Combo hoàn hảo luôn!'], Mai: ['Thắng rồi, khoe Bin mới được!'] }, arcadeLose: { any: ['Ơ, suýt nữa…', 'Thua rồi, làm lại!'], Gamer: ['Lag tay quá, làm lại!'] },
  rules: { any: ['Ok, nhớ rồi!', 'Nội quy dễ thương ghê.'] },
  pray: { any: ['Mong năm mới bình an.', 'Chúc cả làng mạnh khỏe.'], y: ['Mong mọi việc suôn sẻ.'], e: ['Cầu cho con cháu khỏe mạnh.'], 'Khách Mới': ['Mong được quay lại đây nhiều lần nữa.'], 'Sinh Viên Đức': ['Mong thi B1 đậu ngay lần đầu.'] },
  mail: { any: ['Gửi rồi, mong tới sớm!'], 'Mẹ': ['Thiệp gửi bà ngoại tụi nhỏ, mong tới kịp.'], 'Khách Mới': ['Gửi bạn bè tấm thiệp, rủ tụi nó qua chơi.'], 'Quản Gia': ['Thiệp mời đã gửi đủ.'] },
  photo: { any: ['Lên hình đẹp ghê!'], 'Bố': ['Tấm này rửa ra treo phòng khách.'], 'Khách Mới': ['Đăng lên khoe liền!'] },
  snowman: { any: ['Mập hơn rồi đó!'], k: ['Cho nó thêm cái bụng bự nữa!', 'Đặt tên nó là Mập nha!'] },
  dance: { y: ['Bài này cuốn quá!', 'Mixi ơi, thêm bài nữa!'], k: ['Nhảy nè! Nhảy nè!'], any: ['Nhạc hay quá, đứng yên không được!'] },
  skiGo: { any: ['Xuống nè!', 'Tránh đường nha! 🎿'] }, skiEnd: { any: ['Phê quá, làm chuyến nữa!'], 'Vận Động Viên': ['Qua đủ 5 cờ luôn! 🏁', 'Nhanh hơn hôm qua ba giây!'], 'Khách Mới': ['Không té! Mình không té luôn!'] },
  bite: { any: ['Cá cắn câu rồi!'] }, fish: { any: ['Con này bự ghê! 🐟'], 'Cần Thủ': ['Từ từ… lên rồi! Con này cỡ hai ký.', 'Bữa nay có cá nướng!'], 'Khách Mới': ['Con cá đầu tiên trong đời mình!'] }, fishLost: { any: ['Sổng mất tiêu…'], 'Cần Thủ': ['Thôi, để nó lớn thêm chút.'] }, fishFull: { any: ['Đủ một xô, mang về thôi!'] },
  sleepy: { y: ['Buồn ngủ quá, AFK chút nha…'], any: ['Thôi, đi ngủ cho khỏe.'] }, wake: { any: ['Ngủ ngon ghê!'], y: ['Tỉnh hẳn luôn!'] },
  innfire: { any: ['Ghế này êm ghê.', 'Tiếng củi nổ nghe thích thiệt.'], 'Quản Gia': ['Báo nói mai tuyết rơi dày, phải nhắc mọi người.', 'Mười phút thư giãn, rồi lại đi kiểm tra.'], 'Cần Thủ': ['Báo ghi mai trời lặng gió, câu cá là hợp.'] },
  buffet: { k: ['Con xin cái đùi gà ạ!'], y: ['Cho mình phần gà nướng nha!', 'Súp bí thơm quá!'], m: ['Lấy tôi phần súp với ổ bánh nha.'], e: ['Cho tôi chén súp nóng, ít thôi.'] },
  eat: { any: ['Trời lạnh mà có súp nóng là nhất.', 'Truyền giúp lọ muối với.'], y: ['Gà nướng mềm ghê!', 'Ăn chậm thôi, còn bánh kem nữa.', 'Bếp Trưởng nấu lên tay đó.'], m: ['Làm cả buổi mới được bữa ngon.', 'Anh Bếp Trưởng nêm vừa miệng ghê.'], e: ['Súp nóng, răng yếu ăn cũng được.', 'Ăn chậm nhai kỹ mới khỏe.'], 'Sinh Viên Đức': ['Lecker! Tức là ngon đó.'], Gamer: ['Ăn lẹ rồi vô trận.'], 'Vận Động Viên': ['Phải nạp đủ đạm mới leo dốc nổi.'], 'Rùa-Bot': ['Rùa ăn rau trước, gà tính sau.'], 'Khách Mới': ['Đồ ăn ở đây ngon hơn mình tưởng.'], 'Bảo Vệ AutoMod': ['Ăn nhanh còn đổi ca.'] },
  eatTea: { any: ['No quá trời.', 'Ngồi thêm chút cho xuôi cơm.'] },
  orderSausage: { k: ['{hey} ơi, cho {me} một xúc xích bự!'], y: ['Cho {me} một xúc xích nóng nha {you}!', '{me} lấy một phần xúc xích bánh mì.'], m: ['Cho tôi hai xúc xích nướng kỹ nha.'], e: ['Cho tôi một cái, nướng mềm thôi.'] },
  orderNuts: { k: ['{hey} ơi, {me} mua một bánh gừng hình người!'], y: ['Cho {me} bịch hạt dẻ nóng nha {you}!', '{me} lấy một bánh gừng.'], m: ['Cho tôi hai bịch hạt dẻ mang về.'], e: ['Cho tôi bịch hạt dẻ, lựa hạt bùi bùi giùm.'] },
  snack: { any: ['Nóng hổi, vừa thổi vừa ăn.', 'Chim sẻ kìa, cho nó miếng vụn.'], k: ['Ngon quá, chia chim sẻ một miếng thôi!'], y: ['Ngon ghê, mua thêm bịch nữa quá.'], m: ['Mua thêm một phần mang về mới được.'] },
  feed: { any: ['Từ từ, con nào cũng có phần.', 'Lại đây nè chim ơi!'] },
  bench: { any: ['Làng mình yên bình ghê.', 'Không khí trong lành thiệt.'], y: ['Ngồi chút cho đỡ mỏi chân.'], m: ['Lâu lâu mới có chút rảnh rang.'], e: ['Ngồi chút cho đỡ mỏi gối.', 'Tuổi này đi mười bước nghỉ một bước.'], 'Khách Mới': ['Ở đây yên bình ghê, không muốn về.'], 'Người Gửi Thư': ['Nghỉ năm phút rồi đi giao tiếp.'] },
  rail: { any: ['Từ đây thấy hết cả làng luôn!', 'Tháp đồng hồ nhỏ xíu kìa!', 'Leo mệt mà đáng.'] }, scope: { any: ['Thấy ai đang trượt băng kìa!'], y: ['Ủa, Mixi đang quẩy hả?'] }, peak: { any: ['Trên này gió mà có lửa thì ấm.', 'Ngắm hoài không chán.'], y: ['Tín ơi, có khoai nướng không?'] },
  deer: { any: ['Ngoan ghê, ăn từ từ thôi.', 'Suỵt, nó lại gần kìa!'], 'Ông Nội': ['Con này năm ngoái còn nhỏ xíu.'], 'Gác Đền': ['Mùa đông thiếu cỏ, ăn đi con.'], Bin: ['Nó liếm tay con kìa!'] },
  seek: { any: ['Chơi mệt mà vui!', 'Lần sau Tín đi tìm nha.'] },
  sofa: { 'Bố': ['Ngồi chút rồi ra quét tuyết tiếp.', 'Lò sưởi ấm ghê.'], 'Mẹ': ['Nghỉ chút rồi nấu cơm.', 'Nhà ấm vầy là vui rồi.'], any: ['Lò sưởi ấm ghê.'] },
  story: { 'Mẹ': ['…rồi ông già Noel chui xuống ống khói.', 'Đoạn này mẹ thích nhất nè.'], Mai: ['Tới đoạn hay rồi nè!', 'Đọc nốt chương này đã.'], any: ['…và mọi người sống vui vẻ bên nhau.'] },
  hit: { any: ['Trúng rồi nha!', 'Hụt rồi, lêu lêu!', 'Đỡ nè!'] }, ouch: { k: ['Á, lạnh!', 'Trúng áo rồi!', 'Để coi, tới lượt nè!'], any: ['Ơ, ai ném vậy?', 'Á, lạnh cổ!'] },
  gift: { Mai: ['Đúng cuốn con thích luôn!', 'Con cảm ơn ông bà, cảm ơn bố mẹ!'], Bin: ['Xe lửa! Con có xe lửa rồi!', 'Con cảm ơn ông bà!'], any: ['Woaaa!'] },
  table: { Bin: ['Con muốn cái đùi!'], Mai: ['Con lấy miếng ức nha bố!'], 'Bà Nội': ['Cắt cho tụi nhỏ trước đi con.'], 'Ông Nội': ['Da giòn vậy là đạt rồi.'], 'Mẹ': ['Anh cắt mỏng thôi, cho con dễ ăn.'], any: ['Thơm quá!'] },
  toast: { 'Ông Nội': ['Chúc cả nhà bình an!'], 'Bà Nội': ['Con cháu đủ mặt là bà vui rồi.'], 'Mẹ': ['Giáng Sinh ấm áp nha cả nhà!'], Mai: ['Con chúc ông bà mạnh khỏe!'], Bin: ['Cụng ly! Cụng ly!'], any: ['Giáng Sinh an lành!'] },
  watchKids: { 'Ông Nội': ['Nhìn tụi nhỏ vui ghê.', 'Hồi nhỏ thằng bố nó cũng vậy.'], 'Bà Nội': ['Năm nay đông đủ là quý rồi.', 'Trà gừng ấm bụng.'], 'Bố': ['Bin mở từ từ, rách hộp bây giờ.', 'Nhìn tụi nhỏ vui ghê.'], 'Mẹ': ['Nhớ cảm ơn ông bà nha con.', 'Năm nay đông đủ là quý rồi.'], any: ['Vui ghê.'] },
  hallo: { any: ['Chào {hey}!'] },
  litter: { any: ['Ai làm rơi ở đây vậy ta?', 'Nhặt lên là sạch liền.', 'Tuyết trắng vầy mà có rác là thấy liền.'] }
};
const groupOf = n => ['b', 'k', 'y', 'm', 'e'][who(n).lv];
function voice(n, key, to = null) {
  if (n.isFriend) return ''; if (n.baby) return pick(BABY[key] || BABY.any); const V = VOICE[key]; if (!V) return ''; const g = V[groupOf(n)] || [], own = V[n.name];
  let L = own && (rnd() < 0.65 || !(g.length || V.any)) ? own : g.length && V.any ? g.concat(V.any) : g.length ? g : V.any || own || []; if (!to) L = L.filter(s => !/\{(me|you|hey)\}/.test(s)); return L.length ? fill(pick(L), n, to) : '';
}

// ---- conversations. q is asked by a, r is the answer in b's own words, about b's own work
const JOBS = {
  Barista: [['Quán bữa nay đông không {you}?', '{da}tay pha không kịp nghỉ luôn, mà vui.'], ['Có món gì mới không {hey}?', '{da}cacao vỏ cam, {you} ghé thử nha.']],
  'Nhân Viên Dọn': [['Dọn cả ngày có mệt không {you}?', '{da}ai cũng tự bỏ ly vô thùng là {me} khỏe re.']],
  'Bảo Vệ AutoMod': [['Cổng làng yên ổn không {you}?', '{da}yên hết, chỉ có mấy bé tuyết lăn qua.'], ['{hey} đi tuần hả?', '{da}đúng rồi, {me} đi một vòng cho chắc.']],
  'Rùa-Bot': [['Xưởng đóng được mấy hộp quà rồi {hey}?', '{da}thêm vài hộp nữa là đầy xe trượt.'], ['Cưa gỗ hoài có mỏi tay không {hey}?', '{da}mỏi chứ, nhưng quà phải kịp Noel.']],
  'Quản Gia': [['Mọi thứ trong làng ổn không {you}?', '{da}ổn cả, chỉ nhắc mọi người đóng cửa cho ấm.'], ['{you} lại đi kiểm tra hả?', '{da}đúng rồi, còn hai khu nữa là xong sổ.']],
  Gamer: [['Phá kỷ lục chưa {hey}?', '{da}còn thiếu hai trăm điểm, tức ghê.'], ['Bữa nay chơi máy nào đó?', '{da}máy giữa, nút bấm êm nhất.']],
  'Cần Thủ': [['{nay} câu được không {you}?', '{da}được hai con rồi, lát nướng chia cho.'], ['Ngồi câu lâu vậy có lạnh không {you}?', '{da}quen rồi, cá cắn câu là hết lạnh.']],
  'Sinh Viên Đức': [['Học tới đâu rồi {hey}?', '{da}tới bài động từ tách, nhức đầu ghê.'], ['Chào buổi sáng tiếng Đức nói sao?', '{da}Guten Morgen, dễ mà!']],
  'Gác Đền': [['Đền {nay} đông không {you}?', 'Vắng mới tĩnh. Rảnh thì ghé thắp cây nến.'], ['{you} quét sân xong chưa?', 'Vừa quét xong là tuyết lại rơi.']],
  'Vận Động Viên': [['{nay} trượt mấy vòng rồi {hey}?', '{da}mười vòng hồ, giờ lên dốc thêm chuyến nữa.'], ['Sao {you} chạy hoài không mệt vậy?', '{da}đứng yên mới mệt đó!']],
  'Người Gửi Thư': [['Có thư cho {me} không {hey}?', '{da}có một tấm thiệp, lát {me} mang tới liền.'], ['Túi thư nặng không {you}?', '{da}nặng, nhưng toàn lời chúc nên thấy nhẹ.']],
  'Khách Mới': [['Mới tới làng hả {hey}?', '{da}đúng rồi, {me} đang đi coi từng chỗ một.'], ['Thấy làng thế nào?', '{da}dễ thương quá, chụp hình không kịp luôn.']],
  'Bếp Trưởng': [['{nay} có món gì ngon không {you}?', '{da}gà nướng mật ong với súp bí, ghé ăn nha.']],
  'Mixi DJ': [['Lát mở bài nào vui vui nha {hey}!', '{da}ok, để {me} mở nhạc Noel cho cả làng.']], 'Lofi Girl': [['Bữa nay học được nhiều không {hey}?', '{da}được ba chương rồi, nghỉ mắt chút.']],
  'Tín': [['Chỗ trốn mới có xịn không {hey}?', 'Bí mật! Lên núi chơi rồi biết.']]
};
const KIN = { // inside the family
  'Ông Nội>Bà Nội': [['Bà ra ngoài nhớ choàng khăn vô.', 'Tôi biết rồi, ông lo cái gậy của ông kìa.']], 'Bà Nội>Ông Nội': [['Ông đi chậm thôi, đường trơn.', 'Tôi đi được mà, bà cứ lo.']],
  'Bố>Mẹ': [['Nhà mình còn thiếu gì không em, anh ghé chợ luôn?', 'Mua giúp em bịch hạt dẻ cho tụi nhỏ nha anh.'], ['Em nghỉ tay chút đi, để anh dọn cho.', 'Vậy em ngồi năm phút thôi đó.']], 'Mẹ>Bố': [['Anh quét tuyết trước cửa giúp em nha.', 'Anh quét rồi, giờ đi lấy thêm củi.']],
  'old>kid': [['{hey} đi đâu đó con? Quàng khăn vô chưa?', 'Dạ rồi {you}, {me} {txt} nè!', 'Ừ, đi coi chừng trơn nghe con.'], ['Lại đây {me} coi, tay lạnh ngắt rồi nè!', 'Dạ không lạnh đâu {you}, {me} chơi vui lắm!']],
  'kid>old': [['{you} ơi, lát kể chuyện cho con nghe nha!', 'Ừ, ăn cơm xong {me} kể.'], ['{you} ơi, {you} đi đâu vậy?', '{me} {txt}. Con đi chơi nhớ về ăn cơm nghe.']],
  'parent>kid': [['{hey}, nhớ về ăn cơm đúng giờ nha con.', 'Dạ, {me} {txt} chút xíu rồi về liền!'], ['Mang găng tay vô chưa con?', 'Dạ con mang rồi {you}!']],
  'kid>parent': [['{you} ơi, {me} {txt} chút nha!', 'Ừ, đừng đi xa, lát về ăn cơm.'], ['{you} ơi, tối nay nhà mình ăn gì?', 'Có gà nướng với khoai nghiền đó con.']],
  'parent>old': [['{you} đi dạo hả, có lạnh không?', 'Không sao, đi cho khỏe chân con à.'], ['Lát cả nhà ăn cơm, {you} về sớm nha.', 'Ừ, {me} biết rồi con.']], 'old>parent': [['Tụi nhỏ đâu hết rồi con?', 'Dạ chơi ngoài sân đó {you}.']],
  'Mai>Bin': [['Bin, chạy từ từ thôi, té bây giờ!', 'Em không té đâu, chị đuổi theo đi!'], ['Lát đắp người tuyết với chị không?', 'Đi! Em làm cái đầu nha!']], 'Bin>Mai': [['Chị Mai ơi, ném tuyết không?', 'Ném thì ném, thua đừng có khóc nha!']]
};
const FESTIVE = [['Giáng Sinh an lành nha {hey}!', 'Giáng Sinh an lành! Chúc {you} luôn vui khỏe.'], ['{nay} cả làng ra đông vui ghê {you} ha!', '{da}vui thiệt, lâu lắm mới đông đủ vậy.'], ['{you} có lạnh không, uống ly cacao nha?', '{da}có chứ, cho {me} xin một ly.'], ['Năm mới {you} có ước gì không?', '{da}ước cả làng mạnh khỏe là đủ rồi.']];
const FEST_BEFORE = [['Mấy phút nữa bắn pháo hoa vậy {you}?', '{da}sắp rồi, nhìn đồng hồ trên tháp kìa!'], ['{you} đứng đây coi rõ không?', '{da}rõ lắm, ngay trước mặt luôn.']], FEST_AFTER = [['{you} thích trái nào nhất?', '{da}trái hình trái tim, đẹp mê luôn.'], ['Đẹp quá {you} ha!', '{da}đẹp thiệt, năm sau coi nữa nha.']];
const kinKey = (a, b) => { const g = n => n === 'Ông Nội' || n === 'Bà Nội' ? 'old' : n === 'Bố' || n === 'Mẹ' ? 'parent' : 'kid', p = a.name + '>' + b.name; return KIN[p] ? p : g(a.name) + '>' + g(b.name); };
function chatLines(a, b, festive = false) {
  const F = (s, x, y) => [x, fill(s, x, y)], byName = n => a.name === n ? a : b.name === n ? b : null, na = byName('Bé Na');
  if (na) { const o = na === a ? b : a; return [F(pick(['{hey} đi đâu đó, cưng quá!', '{hey} ơi, lại đây {me} coi nè!']), o, na), [na, pick(['Chơi! Chơi!', 'Tuyết! Tuyết!', 'Bế! Bế!'])], F('Đi từ từ kẻo té nghe {hey}.', o, na)]; }
  const kin = FAMILY.includes(a.name) && FAMILY.includes(b.name);
  if (festive) { const L = kin ? [['Giáng Sinh vui vẻ nha {you}!', 'Giáng Sinh vui vẻ! Lát về nhà mở quà nha.'], ['{you} đứng sát vô cho ấm nè.', '{da}ấm rồi, có cả nhà ở đây mà.']] : FESTIVE.concat(fest.gather ? FEST_BEFORE : FEST_AFTER), [q, r] = pick(L); return [F(q, a, b), F(r, b, a)]; }
  if (kin) { const L = pick(KIN[kinKey(a, b)] || KIN['parent>kid']); return L.map((s, i) => i % 2 ? F(s, b, a) : F(s, a, b)); }
  const g = byName('Bảo Vệ AutoMod'), o = g === a ? b : a;
  if (g && !o.hasId) return [F('Mới tới làng hả {you}? Qua Quầy Nhận Phòng làm thẻ ID trước nha.', g, o), F('{da}{me} đang {txt} nè!', o, g)];
  if (JOBS[b.name] && rnd() < 0.55) { const [q, r] = pick(JOBS[b.name]); return [F(q, a, b), F(r, b, a)]; } if (JOBS[a.name] && rnd() < 0.4) { const [q, r] = pick(JOBS[a.name]); return [F(q, b, a), F(r, a, b)]; }
  if (g) return [F('Chào {hey}, {nay} đi đâu đó?', g, o), F('{da}{me} {txt}.', o, g), F(pick(['Đường trơn, đi cẩn thận nha {you}!', 'Vui vẻ nha, có gì cứ gọi {me}.']), g, o)];
  const same = who(a).lv === 2 && who(b).lv === 2, h = hourOf(villageNow()), L = [['Chào {hey}! {you} đi đâu đó?', '{da}{me} {txt}. Còn {you}?', '{da}{me} thì {txt}. Lát gặp nha!'], ['{nay} lạnh ghê {you} ha!', '{da}lạnh thiệt, nên {me} {txt} đây.', 'Đi coi chừng trơn nha {you}.']];
  if (same && h > 14 && h < 22) L.push(['{hey} ơi, tối nay ra sân khấu không?', 'Để {me} {txt} xong đã nha.', 'Ok, hẹn ở lò sưởi!']);
  return pick(L).map((s, i) => i % 2 ? F(s, b, a) : F(s, a, b));
}

// ---- talking to the visitor: a greeting when they pass by, and a real answer when they stop to ask
const HELLO = {
  Barista: ['Mời {you} vào làm ly cacao nóng!', '{hey}! Cacao vỏ cam mới có nè.'], 'Nhân Viên Dọn': ['Sàn mới lau, coi chừng trơn nha!', 'Uống xong nhớ bỏ ly vô thùng giúp {me} nha!'], 'Bảo Vệ AutoMod': ['Chào {hey}, cổng vẫn an toàn!', 'Đi đường cẩn thận nha {hey}!'], 'Lễ Tân ID': ['Chào {hey}, cần gì cứ hỏi {me}!', 'Bạn bè tới chơi thì dắt qua đây làm thẻ nha!'],
  'Rùa-Bot': ['Coi chừng dằm gỗ nha {hey}!', 'Rùa đang chạy đơn quà Noel đây!'], 'Lofi Girl': ['Suỵt… đang học bài. Chào {hey}!', 'Nhạc vừa tai không {hey}?'], 'Mixi DJ': ['Yo {hey}, muốn nghe bài gì?', '{hey} tới rồi, quẩy lên cả làng ơi!'], 'Tín': ['Suỵt! Đừng chỉ chỗ {me} trốn!', '{hey}! Lên núi chơi trốn tìm không?'],
  'Quản Gia': ['Chào {hey}, mọi thứ đã sẵn sàng.', 'Ra ngoài nhớ quàng khăn nghe {hey}.'], Gamer: ['{hey}, solo một ván không?', 'Máy giữa đang trống kìa!'], 'Cần Thủ': ['Ngồi câu với {me} cho vui, {hey}.', 'Nói nhỏ thôi, cá nghe đó.'], 'Sinh Viên Đức': ['Hallo {hey}! Wie geht’s?', 'Chào {hey}, học chung không?'], 'Gác Đền': ['Vô thắp cây nến đi {you}.', 'Đi chậm thôi {you}, ở đây không ai vội.'], 'Vận Động Viên': ['{hey}, đua một vòng hồ không?', 'Khởi động kỹ rồi hãy trượt nha!'], 'Người Gửi Thư': ['{hey} có thư nè! À nhầm, của nhà bên.', 'Chào {hey}, có gì cần gửi không?'], 'Khách Mới': ['Chào {hey}! Mình mới tới, làng đẹp ghê.', '{hey} ơi, chỗ nào ngắm cảnh đẹp nhất vậy?'],
  'Bếp Trưởng': ['Đói chưa {hey}? Lấy khay đi, súp mới nấu đó!'], 'Cô Hạt Dẻ': ['Hạt dẻ nóng không {hey}?', 'Bánh gừng mới ra lò nè {you}!'], 'Chú Xúc Xích': ['Xúc xích nóng hổi đây, {hey}!'], 'Ông Nội': ['À, {hey} ghé chơi hả con?', 'Ngồi xuống đây {me} kể chuyện cho nghe.'], 'Bà Nội': ['Lạnh vầy mà không quàng khăn hả con?', '{hey} ăn gì chưa, vô nhà bà múc súp cho.'], 'Bố': ['Chào {hey}! Vô nhà chơi với tụi nhỏ nha.', '{hey} khỏe không? Tối ghé ăn gà nha.'], 'Mẹ': ['{hey} tới chơi hả, vô nhà cho ấm!', 'Ăn miếng bánh nha {hey}, mới nướng đó.'], Mai: ['{hey} ơi, đi trượt băng với em không?', 'Em chào {hey}!'], Bin: ['{hey} ơi, chơi ném tuyết không?', 'Đố {hey} bắt được em!'], 'Bé Na': ['A! A!', 'Chào! Chào!']
};
const ABOUT = {
  Barista: ['Bí quyết là cho chút muối vô cacao. Đừng kể ai nha!', 'Đứng quầy từ sáng, vui nhất là lúc khách uống ngụm đầu tiên.', 'Muốn uống thì xếp hàng phía trước quầy, tới lượt {me} pha liền.'], 'Nhân Viên Dọn': ['Ly để quên trên bàn thì {me} gom, còn bỏ thùng được thì càng tốt.', 'Kính trong veo vầy là {me} lau hai lượt đó.'], 'Bảo Vệ AutoMod': ['Một đêm {me} đi ba vòng quanh làng, xách đèn cho dễ thấy.', 'Nội quy ngắn thôi: tử tế với nhau là được.'], 'Lễ Tân ID': ['Khách mới tới là {me} làm thẻ trong ba phút.', 'Trà gừng để sẵn ở quầy, lạnh thì ghé uống nha.'],
  'Rùa-Bot': ['Gỗ lấy ở bãi, cưa, đóng hộp rồi chất lên xe. Rùa chậm mà chắc!', 'Đủ sáu hộp thì bạn đưa thư tới chở ra cây thông.'], 'Lofi Girl': ['Học ba mươi phút nghỉ năm phút, cuối kỳ mới sống sót.', 'Có nhạc nền thì {me} học vô hơn.'], 'Mixi DJ': ['Đêm Giáng Sinh {me} mở nhạc Noel từ đầu tới cuối luôn.', 'Thấy sàn nhảy trống là {me} ngứa tay liền.'], 'Tín': ['Có năm chỗ trốn, mà {me} không nói đâu!', 'Tối nhìn từ đỉnh xuống, làng như hộp đèn vậy đó.', 'Pháo hoa coi ở trên này là ngang tầm mắt luôn.'],
  'Quản Gia': ['Làng yên ổn được là nhờ ai cũng đóng cửa, tắt lửa.', 'Bản tin mới dán trước xưởng, rảnh ghé đọc nha.'], Gamer: ['Kỷ lục máy giữa là của {me}, ai phá được {me} bao cacao.', 'Muốn chơi thì đứng trước máy là được.'], 'Cần Thủ': ['Câu cá là ngồi yên cho đầu óc nghỉ, có cá hay không tính sau.', 'Lấy cần ở kệ đầu cầu, phao nhúc nhích thì giật liền.'], 'Sinh Viên Đức': ['Tuyết là der Schnee, giống đực. Đừng hỏi {me} tại sao.', 'Thi B1 đầu năm, giờ ngày nào {me} cũng ở thư viện.'], 'Gác Đền': ['Mỗi cây nến là một lời chúc, {me} giữ cho đừng tắt.', 'Thắp nến xong nhìn lên, đèn ước bay cao lắm.'], 'Vận Động Viên': ['Vô cua thì hạ thấp người, nhìn ra xa.', 'Giày trượt ở kệ bên hồ, ngồi ghế xỏ cho chặt rồi hãy ra.'], 'Người Gửi Thư': ['Cuối năm thư nhiều gấp ba, mà toàn thư vui.', 'Bỏ thiệp vô hòm đỏ trước quán cacao, {me} đi phát liền.'], 'Khách Mới': ['{me} tính ở chơi một bữa mà giờ không muốn về nữa.', 'Danh sách hôm nay: trượt băng, ăn hạt dẻ, chụp cây thông.'],
  'Bếp Trưởng': ['Súp bí phải nấu lửa nhỏ, vội là hỏng.', 'Lấy khay bên phải, chọn món rồi kiếm chỗ ngồi nha {you}.'], 'Cô Hạt Dẻ': ['Hạt dẻ phải khứa một đường trước khi rang, không là nó nổ.', 'Bánh gừng này công thức của má {me} đó.'], 'Chú Xúc Xích': ['Trở đều tay, vỏ nứt nhẹ là vừa chín tới.', 'Đứng chờ chút, {me} nướng cho cái mới.'], 'Ông Nội': ['Hồi {me} dựng căn nhà này, quanh đây chỉ có cây thông với tuyết.', 'Cả nhà ngồi chung bàn, vậy là Giáng Sinh rồi.'], 'Bà Nội': ['Khăn này {me} đan cho Bin, còn len thì đan cho con một cái.', 'Nước sốt gà phải nấu từ sáng mới ngọt.'], 'Bố': ['Cắt gà phải chờ mười phút cho nước rút vô thịt.', 'Sáng nào {me} cũng quét tuyết trước cửa, coi như tập thể dục.'], 'Mẹ': ['Bin chạy cả ngày, tới bữa phải gọi ba lần mới về.', 'Nhà đông nên lúc nào bếp cũng có gì đó để ăn.'], Mai: ['Em trượt lùi được rồi đó, để em làm cho coi!', 'Em đang đọc truyện tới đoạn gay cấn.'], Bin: ['Em ném tuyết giỏi nhất nhà luôn!', 'Ông già Noel có thiệt đó, em thấy dấu chân rồi!'], 'Bé Na': ['Gấu! Gấu!', 'Măm măm!', 'Bế! Bế!']
};
const hello = n => fill(pick(HELLO[n.name] || VOICE.hallo.any), n, player), about = n => { const L = ABOUT[n.name] || HELLO[n.name] || VOICE.hallo.any; let s = pick(L); if (s === n.told && L.length > 1) s = L[(L.indexOf(s) + 1) % L.length]; n.told = s; return fill(s, n, player); };
