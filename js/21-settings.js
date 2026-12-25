'use strict';
// =========================================================
// 21. THE SETTINGS PANEL
//     One table of rows per tab; each row changes one entry of OPT (01c-options.js), and `then` makes it felt at once.
//     To add a setting: a default in OPT_DEFAULT, the place that reads it, and a row here.
//     row kinds: pick [[value, label]...]   slide [min, max, step, how the value is shown]   flip (on/off)   push (a button)   note
// =========================================================
const redraw = () => { applyPicture(); }, slowly = f => { showToast('⏳ Đang đổi đồ họa, chờ chút…'); setTimeout(f, 80); }; // new lamps or shadows mean new shaders, which stops the redraw for a moment
const percent = v => v + '%', LOWHIGH = ['Thấp', 'Vừa', 'Cao', 'Tối đa'].map((t, i) => [i, t]);
const SETTINGS = [
  ['pic', '🖼️', 'Đồ họa', [
    { k: 'preset', t: 'Mức chung', kind: 'pick', of: [['auto', '⚙️ Tự động'], ['lite', '🍃 Nhẹ máy'], ['sharp', '💎 Siêu nét'], ['max', '🔥 Max hết']], then: () => { Object.assign(OPT, PRESETS[OPT.preset]); slowly(redraw); }, sub: () => ({ auto: 'Tự giảm bớt khi máy đuối, giữ hình mượt', lite: 'Tắt bóng đổ, bớt chi tiết, chạy được trên máy yếu', sharp: 'Vẽ dư điểm ảnh rồi thu lại cho nét', max: 'Bật hết. Cần card đồ họa rời', own: 'Bạn đang tự chỉnh từng mục bên dưới' })[OPT.preset] },
    { k: 'res', t: 'Độ nét', kind: 'slide', of: [50, 200, 5, percent], own: true, late: redraw },
    { k: 'shadow', t: 'Bóng đổ', kind: 'pick', of: [[0, 'Tắt'], [1, 'Vừa'], [2, 'Cao'], [3, 'Tối đa']], own: true, then: () => slowly(redraw) },
    { k: 'detail', t: 'Chi tiết các vật', kind: 'pick', of: LOWHIGH, own: true, then: redraw, sub: () => 'Đồ nhỏ, biển hiệu, bóng của người ở xa hiện ra từ bao xa' },
    { k: 'far', t: 'Tầm nhìn xa', kind: 'pick', of: [[0, 'Gần'], [1, 'Vừa'], [2, 'Xa']], own: true, then: redraw },
    { k: 'lamps', t: 'Đèn chiếu sáng thật', kind: 'pick', of: [[0, 'Ít'], [1, 'Vừa'], [2, 'Nhiều']], own: true, then: () => slowly(redraw) },
    { k: 'snow', t: 'Tuyết rơi', kind: 'pick', of: [[0, 'Tắt'], [1, 'Ít'], [2, 'Vừa'], [3, 'Dày']], own: true, then: redraw },
    { k: 'bright', t: 'Độ sáng', kind: 'slide', of: [60, 150, 5, percent] },
    { k: 'cap', t: 'Giới hạn khung hình', kind: 'pick', of: [[0, 'Không'], [30, '30'], [60, '60'], [120, '120']], sub: () => 'Giới hạn lại thì máy mát và đỡ tốn pin hơn' },
    { k: 'fps', t: 'Hiện số khung hình mỗi giây', kind: 'flip', then: () => { $('fps').hidden = !OPT.fps; } }
  ]],
  ['ctl', '🖱️', 'Điều khiển', [
    { t: 'Góc nhìn', kind: 'pick', of: Object.keys(VIEWS).map(v => [v, VIEWS[v][0] + ' ' + VIEWS[v][1]]), get: () => cam.mode, set: v => setView(v, false), sub: () => 'Phím V để đổi nhanh' },
    { k: 'mouse', t: 'Độ nhạy chuột', kind: 'slide', of: [10, 300, 5, percent], sub: () => 'Dùng cho góc thứ 1, góc thứ 3 và ống nhòm' },
    { k: 'drag', t: 'Độ nhạy khi kéo, khi vuốt', kind: 'slide', of: [10, 300, 5, percent] },
    { k: 'invert', t: 'Đảo chiều lên xuống', kind: 'flip' },
    { k: 'fov', t: 'Góc nhìn rộng', kind: 'slide', of: [50, 100, 1, v => v + '°'], sub: () => 'Rộng thì thấy nhiều, hẹp thì vật to hơn' },
    { k: 'turn', t: 'Góc thứ 3: camera tự xoay theo hướng đi', kind: 'flip' },
    { k: 'bob', t: 'Góc thứ 1: hình nhún theo bước chân', kind: 'flip', sub: () => 'Tắt đi nếu bạn dễ chóng mặt' }
  ]],
  ['snd', '🔊', 'Âm thanh', [
    { t: 'Nhạc nền', kind: 'flip', get: () => music.on, set: on => on ? startTrack(music.track, true) : stopMusic() },
    { k: 'music', t: 'Âm lượng nhạc', kind: 'slide', of: [0, 100, 5, percent], then: setVolumes },
    { k: 'sfx', t: 'Chuông, pháo hoa, tiếng động', kind: 'slide', of: [0, 100, 5, percent], then: setVolumes, late: () => { if (sounds.on) chime(); } }
  ]],
  ['hud', '🪧', 'Hiển thị', [
    { k: 'names', t: 'Tên và lời thoại', kind: 'pick', of: [['near', 'Khi lại gần'], ['all', 'Luôn hiện'], ['off', 'Tắt hết']] },
    { k: 'ui', t: 'Cỡ chữ, cỡ nút', kind: 'slide', of: [80, 130, 5, percent], late: () => sizeUi() },
    { k: 'hints', t: 'Bảng nhắc phím ở góc trái', kind: 'flip', then: () => document.body.classList.toggle('nohints', !OPT.hints) },
    { t: 'Ẩn hết bảng, chỉ ngắm cảnh', kind: 'push', label: '🙈 Ẩn (phím H)', do: () => { closePanels(); toggleBare(); } }
  ]],
  ['me', '🧍', 'Nhân vật & dữ liệu', [
    { t: 'Ngoại hình', kind: 'push', label: '🧍 Đổi ngoại hình', do: () => openMaker() },
    { t: 'Về lại người', kind: 'push', label: '🧍 Về lại người (phím B)', do: () => { closePanels(); backToMe(); }, if: () => changed() },
    { t: 'Đi về cổng làng', kind: 'push', label: '⛩️ Về cổng làng', do: () => { closePanels(); goHome(); } },
    { k: 'place', t: 'Nhớ chỗ đứng và phòng cũ', kind: 'flip', then: () => { if (OPT.place) keepPlace(true); else { unlearn('lang.cho'); unlearn('lang.phong'); drawRoom(); } }, sub: () => OPT.place ? 'Lần sau vào lại đúng chỗ cũ, tay còn cầm đồ' : 'Lần nào vào cũng bắt đầu ở cổng làng' },
    { k: 'me', t: 'Nhớ tên, skin và trang phục', kind: 'flip', then: () => { if (OPT.me) { if (me.made) saveMe(); } else unlearn('lang.ban'); }, sub: () => OPT.me ? 'Lần sau vào vẫn là nhân vật này' : 'Lần nào vào cũng là một nhân vật mới' },
    { t: 'Xóa chỗ đứng, đồ cầm, phòng cũ', kind: 'push', sure: true, label: '📍 Xóa', do: () => forget(['lang.cho', 'lang.phong']) },
    { t: 'Xóa tên, skin, trang phục', kind: 'push', sure: true, label: '🧍 Xóa', do: () => forget(['lang.ban']) },
    { t: 'Xóa sạch, như mới vào lần đầu', kind: 'push', sure: true, danger: true, label: '🧹 Xóa sạch', do: () => forget(null), sub: () => 'Gồm cả cài đặt, nhạc và thành tích đã có' }
  ]]
];
// wipe and start the page afresh, outside any room. null: everything this game ever wrote
function forget(keys) {
  if (!keys) { keys = []; try { for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i).startsWith('lang.')) keys.push(localStorage.key(i)); } catch (e) { /* private window */ } }
  forgetting = true; keys.forEach(unlearn); showToast('🧹 Đã xóa, đang mở lại làng…'); setTimeout(startAfresh, 500);
}
const startAfresh = () => location.replace(location.pathname + (DEBUG ? '?debug&save' : ''));
const sizeUi = () => document.documentElement.style.setProperty('--ui', OPT.ui / 100);

let tab = 'pic'; const drawn = []; // drawn: how to bring each row on screen up to date
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function changeOption(r, v) { if (r.set) r.set(v); else { OPT[r.k] = v; if (r.own) OPT.preset = 'own'; if (r.then) r.then(); keepOptions(); } freshSettings(); }
function drawRow(r) {
  const row = el('div', 'set-row ' + r.kind), left = el('div', 'set-what'), sub = el('div', 'set-sub'), get = r.get || (() => OPT[r.k]); left.append(el('div', 'set-name', r.t), sub); row.append(left); let show = () => 0;
  if (r.kind === 'pick') { const box = el('div', 'seg'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', r.t); const bs = r.of.map(([v, label]) => { const b = el('button', '', label); b.type = 'button'; b.addEventListener('click', () => changeOption(r, v)); box.append(b); return [b, v]; }); show = () => bs.forEach(([b, v]) => { b.classList.toggle('on', v === get()); b.setAttribute('aria-pressed', v === get()); }); row.append(box); }
  else if (r.kind === 'slide') { const [a, b, step, as] = r.of, i = el('input'), out = el('output'); Object.assign(i, { type: 'range', min: a, max: b, step }); i.setAttribute('aria-label', r.t); i.addEventListener('input', () => changeOption(r, +i.value)); i.addEventListener('change', () => { if (r.late) r.late(); }); i.addEventListener('pointerup', () => i.blur()); show = () => { i.value = get(); i.style.setProperty('--at', (get() - a) / (b - a) * 100 + '%'); out.textContent = as(get()); }; const box = el('div', 'set-slide'); box.append(i, out); row.append(box); }
  else if (r.kind === 'flip') { const b = el('button', 'switch'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', r.t); b.append(el('i')); b.addEventListener('click', () => changeOption(r, !get())); show = () => { b.classList.toggle('on', get()); b.setAttribute('aria-checked', get()); }; row.append(b); }
  else { const b = el('button', 'btn' + (r.danger ? ' danger' : ''), r.label); b.type = 'button'; let t = 0; const calm = () => { clearTimeout(t); t = 0; b.textContent = r.label; b.classList.remove('sure'); }; b.addEventListener('click', () => { if (r.sure && !t) { b.textContent = 'Bấm lần nữa để xóa'; b.classList.add('sure'); t = setTimeout(calm, 3500); return; } calm(); r.do(); }); row.append(b); } // what cannot be undone asks for a second press
  drawn.push(() => { show(); row.hidden = !!r.if && !r.if(); const s = r.sub ? r.sub() : ''; sub.textContent = s; sub.hidden = !s; }); return row;
}
const freshSettings = () => drawn.forEach(f => f());
function drawSettings() {
  drawn.length = 0; const body = $('set-body'), tabs = $('set-tabs'); body.textContent = tabs.textContent = '';
  for (const [id, icon, name, rows] of SETTINGS) {
    const b = el('button', '', icon + ' ' + name); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === tab); b.classList.toggle('on', id === tab); b.addEventListener('click', () => { tab = id; drawSettings(); }); tabs.append(b);
    if (id === tab) rows.forEach(r => body.append(drawRow(r)));
  } body.scrollTop = 0; freshSettings();
}
$('set-default').addEventListener('click', () => { Object.assign(OPT, OPT_DEFAULT); keepOptions(); applyOptions(); slowly(redraw); drawSettings(); showToast('↺ Đã về cài đặt mặc định. Nhân vật và chỗ đứng vẫn giữ nguyên'); });
$('btn-set').addEventListener('click', freshSettings); new MutationObserver(freshSettings).observe($('set-panel'), { attributes: true, attributeFilter: ['class'] }); // opened with Esc as well
function applyOptions() { sizeUi(); setVolumes(); document.body.classList.toggle('nohints', !OPT.hints); $('fps').hidden = !OPT.fps; }
applyOptions(); drawSettings();
