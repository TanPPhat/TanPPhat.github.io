'use strict';
// =========================================================
// 21. THE SETTINGS PANEL
//     One table of rows per tab; each row changes one entry of OPT (01c-options.js), and `then` makes it felt at once.
//     To add a setting: a default in OPT_DEFAULT, the place that reads it, and a row here.
//     row kinds: head (a heading)   pick [[value, label, what it means]...], a menu that drops down   slide [min, max, step, how the value is shown]   flip (on/off)   push (a button)   note
// =========================================================
const redraw = () => { applyPicture(); }, slowly = f => { showToast('⏳ Đang đổi đồ họa, chờ chút…'); setTimeout(f, 80); }; // new lamps or shadows mean new shaders, which stops the redraw for a moment
const percent = v => v + '%', pixels = n => COARSE ? '' : `Bản đồ bóng ${n}`;
const SETTINGS = [
  ['pic', '🖼️', 'Đồ họa', [
    { k: 'preset', t: 'Mức đồ họa', kind: 'pick', else: '🎛️ Tùy chỉnh', of: [['auto', '⚙️ Tự động', 'Tự giảm bớt khi máy đuối'], ['lite', '🍃 Nhẹ máy', 'Tắt bóng đổ, chạy được trên máy yếu'], ['sharp', '💎 Siêu nét', 'Vẽ dư điểm ảnh rồi thu lại'], ['max', '🔥 Max hết', 'Bật hết, cần card đồ họa rời']], then: () => { Object.assign(OPT, PRESETS[OPT.preset]); slowly(redraw); }, sub: () => OPT.preset === 'own' ? 'Bạn đang tự chỉnh từng mục bên dưới' : 'Chọn một mức, hoặc tự chỉnh từng mục bên dưới' },
    { kind: 'head', t: 'Chất lượng hình' },
    { k: 'res', t: 'Độ nét', kind: 'slide', of: [50, 200, 5, percent], own: true, late: redraw },
    { k: 'shadow', t: 'Bóng đổ', kind: 'pick', of: [[0, 'Tắt', 'Nhẹ máy nhất'], [1, 'Vừa', pixels(2048)], [2, 'Cao', pixels(4096)], [3, 'Tối đa', COARSE ? '' : 'Mịn và xa nhất']], own: true, then: () => slowly(redraw) },
    { k: 'detail', t: 'Chi tiết các vật', kind: 'pick', of: [[0, 'Thấp'], [1, 'Vừa'], [2, 'Cao'], [3, 'Tối đa', 'Luôn hiện, xa mấy cũng vẽ']], own: true, then: redraw, sub: () => 'Đồ nhỏ, biển hiệu, bóng của người ở xa hiện ra từ bao xa' },
    { k: 'far', t: 'Tầm nhìn xa', kind: 'pick', of: [[0, 'Gần', 'Sương dày, bớt nhà phải vẽ'], [1, 'Vừa'], [2, 'Xa', 'Trời trong nhất']], own: true, then: redraw },
    { k: 'lamps', t: 'Đèn chiếu sáng thật', kind: 'pick', of: LAMP_STEPS.map((n, i) => [i, ['Ít', 'Vừa', 'Nhiều'][i], n + ' đèn quanh bạn']), own: true, then: () => slowly(redraw) },
    { k: 'snow', t: 'Tuyết rơi', kind: 'pick', of: [[0, 'Tắt'], [1, 'Ít'], [2, 'Vừa'], [3, 'Dày']], own: true, then: redraw },
    { kind: 'head', t: 'Màn hình' },
    { k: 'bright', t: 'Độ sáng', kind: 'slide', of: [60, 150, 5, percent] },
    { k: 'cap', t: 'Giới hạn khung hình', kind: 'pick', of: [[0, 'Không giới hạn'], [30, '30 khung/giây'], [60, '60 khung/giây'], [120, '120 khung/giây']], sub: () => 'Giới hạn lại thì máy mát và đỡ tốn pin hơn' },
    { k: 'fps', t: 'Hiện số khung hình mỗi giây', kind: 'flip', then: () => { $('fps').hidden = !OPT.fps; } }
  ]],
  ['ctl', '🖱️', 'Điều khiển', [
    { t: 'Góc nhìn', kind: 'pick', of: Object.keys(VIEWS).map(v => [v, VIEWS[v][0] + ' ' + VIEWS[v][1], { follow: 'Nhìn từ trên cao', third: 'Ngay sau lưng', first: 'Bằng mắt nhân vật', free: 'Camera bay khắp làng' }[v]]), get: () => cam.mode, set: v => setView(v, false), sub: () => 'Phím V để đổi nhanh' },
    { k: 'mouse', t: 'Độ nhạy chuột', kind: 'slide', of: [10, 300, 5, percent], sub: () => 'Dùng cho góc thứ 1, góc thứ 3 và ống nhòm' },
    { k: 'drag', t: 'Độ nhạy khi kéo, khi vuốt', kind: 'slide', of: [10, 300, 5, percent] },
    { k: 'invert', t: 'Đảo chiều lên xuống', kind: 'flip' },
    { k: 'fov', t: 'Góc nhìn rộng', kind: 'slide', of: [50, 100, 1, v => v + '°'], sub: () => 'Rộng thì thấy nhiều, hẹp thì vật to hơn' },
    { k: 'turn', t: 'Góc thứ 3: camera tự xoay theo hướng đi', kind: 'flip' },
    { k: 'bob', t: 'Góc thứ 1: hình nhún theo bước chân', kind: 'flip', sub: () => 'Tắt đi nếu bạn dễ chóng mặt' },
    { k: 'hold', t: 'Ngồi thấp và bò', kind: 'pick', of: [[false, 'Bấm một lần', 'Bấm lại lần nữa để đứng dậy'], [true, 'Giữ phím', 'Thả phím ra là đứng dậy']], sub: () => 'Phím C ngồi thấp, phím Z bò. Space hoặc Shift cũng đứng dậy' }
  ]],
  ['snd', '🔊', 'Âm thanh', [
    { t: 'Nhạc nền', kind: 'flip', get: () => music.on, set: on => on ? startTrack(music.track, true) : stopMusic() },
    { k: 'music', t: 'Âm lượng nhạc', kind: 'slide', of: [0, 100, 5, percent], then: setVolumes },
    { k: 'sfx', t: 'Chuông, pháo hoa, tiếng động', kind: 'slide', of: [0, 100, 5, percent], then: setVolumes, late: () => { if (sounds.on) chime(); } }
  ]],
  ['hud', '🪧', 'Hiển thị', [
    { k: 'names', t: 'Tên và lời thoại', kind: 'pick', of: [['near', 'Khi lại gần', 'Nhiều nhất năm người'], ['all', 'Luôn hiện'], ['off', 'Tắt hết']] },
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
// a menu that drops down: closed it shows what is chosen; click, tap, or the arrow keys. It opens upwards where there is no room below
let shutMenu = null;
function dropDown(r, get) {
  const box = el('div', 'drop'), b = el('button', 'drop-now'), now = el('span'), list = el('div', 'drop-list'), id = 'drop-' + r.t.replace(/\W+/g, '') + drawn.length; b.type = 'button'; b.append(now, el('i')); list.id = id; list.hidden = true; let at = 0;
  for (const [k, v] of [['role', 'combobox'], ['aria-haspopup', 'listbox'], ['aria-expanded', false], ['aria-controls', id], ['aria-label', r.t]]) b.setAttribute(k, v); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', r.t);
  const rows = r.of.map(([v, label, note], i) => { const o = el('div', 'drop-opt'); o.id = id + '-' + i; o.setAttribute('role', 'option'); o.append(el('b', '', label)); if (note) o.append(el('small', '', note)); o.addEventListener('pointermove', () => point(i)); o.addEventListener('click', e => { e.stopPropagation(); choose(i); b.blur(); }); list.append(o); return o; });
  const point = i => { at = i; rows.forEach((o, k) => o.classList.toggle('at', k === i)); b.setAttribute('aria-activedescendant', rows[i].id); }, index = () => r.of.findIndex(o => o[0] === get()), open = () => !list.hidden;
  const shut = () => { if (!open()) return; list.hidden = true; box.classList.remove('open'); b.setAttribute('aria-expanded', false); b.removeAttribute('aria-activedescendant'); if (shutMenu === shut) shutMenu = null; };
  const unfold = () => {
    if (shutMenu) shutMenu(); shutMenu = shut; list.hidden = false; box.classList.add('open'); b.setAttribute('aria-expanded', true); point(Math.max(0, index()));
    const a = b.getBoundingClientRect(), v = $('set-body').getBoundingClientRect(), k = a.width / (b.offsetWidth || 1) || 1, below = (v.bottom - a.bottom) / k - 10, above = (a.top - v.top) / k - 10; list.style.maxHeight = ''; const up = list.scrollHeight > below && above > below; box.classList.toggle('up', up); list.style.maxHeight = Math.max(90, up ? above : below) + 'px'; rows[at].scrollIntoView({ block: 'nearest' });
  };
  const choose = i => { shut(); if (r.of[i][0] !== get()) changeOption(r, r.of[i][0]); };
  b.addEventListener('click', e => { e.stopPropagation(); b.focus(); open() ? shut() : unfold(); }); // stopPropagation: 20-app.js takes the keyboard away from a button that was clicked
  b.addEventListener('keydown', e => {
    const k = e.key, n = rows.length, step = { ArrowDown: 1, ArrowUp: -1 }[k], side = { ArrowRight: 1, ArrowLeft: -1 }[k]; let mine = true;
    if (step) { if (!open()) unfold(); else { point((at + step + n) % n); rows[at].scrollIntoView({ block: 'nearest' }); } } else if (side && !open()) choose(clamp(index() + side, 0, n - 1)); else if (open() && (k === 'Home' || k === 'End')) point(k === 'Home' ? 0 : n - 1);
    else if (k === 'Enter' || k === ' ') { if (!e.repeat) open() ? choose(at) : unfold(); } else if (k === 'Escape' && open()) shut(); else { mine = false; if (k === 'Tab') shut(); } if (mine) { e.preventDefault(); e.stopPropagation(); }
  });
  b.addEventListener('blur', () => shut()); list.addEventListener('mousedown', e => e.preventDefault()); // keeps the focus on the button while something is picked
  box.append(b, list); return [box, () => { const i = index(); now.textContent = i < 0 ? r.else || '' : r.of[i][1]; rows.forEach((o, k) => { o.classList.toggle('on', k === i); o.setAttribute('aria-selected', k === i); }); }];
}
document.addEventListener('pointerdown', e => { if (shutMenu && !(e.target.closest && e.target.closest('.drop.open'))) shutMenu(); }, true);
// inside the panel these keys belong to the panel, not to the figure behind it
$('set-panel').addEventListener('keydown', e => { if (e.key === 'Tab' || e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter' || e.key.startsWith('Arrow'))) e.stopPropagation(); });
function drawRow(r) {
  if (r.kind === 'head') return el('div', 'set-part', r.t);
  const row = el('div', 'set-row ' + r.kind), left = el('div', 'set-what'), sub = el('div', 'set-sub'), get = r.get || (() => OPT[r.k]); left.append(el('div', 'set-name', r.t), sub); row.append(left); let show = () => 0;
  if (r.kind === 'pick') { const [box, fresh] = dropDown(r, get); show = fresh; row.append(box); }
  else if (r.kind === 'slide') { const [a, b, step, as] = r.of, i = el('input'), out = el('output'); Object.assign(i, { type: 'range', min: a, max: b, step }); i.setAttribute('aria-label', r.t); i.addEventListener('input', () => changeOption(r, +i.value)); i.addEventListener('change', () => { if (r.late) r.late(); }); i.addEventListener('pointerup', () => i.blur()); show = () => { i.value = get(); i.style.setProperty('--at', (get() - a) / (b - a) * 100 + '%'); out.textContent = as(get()); }; const box = el('div', 'set-slide'); box.append(i, out); row.append(box); }
  else if (r.kind === 'flip') { const b = el('button', 'switch'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', r.t); b.append(el('i')); b.addEventListener('click', () => changeOption(r, !get())); show = () => { b.classList.toggle('on', get()); b.setAttribute('aria-checked', get()); }; row.append(b); }
  else { const b = el('button', 'btn' + (r.danger ? ' danger' : ''), r.label); b.type = 'button'; let t = 0; const calm = () => { clearTimeout(t); t = 0; b.textContent = r.label; b.classList.remove('sure'); }; b.addEventListener('click', () => { if (r.sure && !t) { b.textContent = 'Bấm lần nữa để xóa'; b.classList.add('sure'); t = setTimeout(calm, 3500); return; } calm(); r.do(); }); row.append(b); } // what cannot be undone asks for a second press
  drawn.push(() => { show(); row.hidden = !!r.if && !r.if(); const s = r.sub ? r.sub() : ''; sub.textContent = s; sub.hidden = !s; }); return row;
}
const freshSettings = () => drawn.forEach(f => f());
function drawSettings() {
  if (shutMenu) shutMenu(); drawn.length = 0; const body = $('set-body'), tabs = $('set-tabs'); body.textContent = tabs.textContent = '';
  for (const [id, icon, name, rows] of SETTINGS) {
    const b = el('button', '', icon + ' ' + name); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === tab); b.classList.toggle('on', id === tab); b.addEventListener('click', e => { tab = id; drawSettings(); if (!e.detail) $('set-tabs').querySelector('.on').focus(); }); tabs.append(b);
    if (id === tab) rows.forEach(r => body.append(drawRow(r)));
  } body.scrollTop = 0; freshSettings();
}
$('set-default').addEventListener('click', () => { Object.assign(OPT, OPT_DEFAULT); keepOptions(); applyOptions(); slowly(redraw); drawSettings(); showToast('↺ Đã về cài đặt mặc định. Nhân vật và chỗ đứng vẫn giữ nguyên'); });
$('btn-set').addEventListener('click', freshSettings); new MutationObserver(freshSettings).observe($('set-panel'), { attributes: true, attributeFilter: ['class'] }); // opened with Esc as well
function applyOptions() { sizeUi(); setVolumes(); document.body.classList.toggle('nohints', !OPT.hints); $('fps').hidden = !OPT.fps; }
applyOptions(); drawSettings();
