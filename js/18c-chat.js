'use strict';
// =========================================================
// 18c. TALKING: press Enter anywhere, type, press Enter again. In a room everybody hears it; whoever of the
//      villagers stands closest answers, also when you are alone. The mouse stays yours the whole time.
// =========================================================
const says = { on: false, wait: null, n: 0 };
const bareWords = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const SAID = [ // what a villager makes of it: the first line that fits. A string or a list is said, a function decides for itself
  [/\b(tam biet|bye|di day|ve day|ngu ngon)\b/, ['Ừ, đi cẩn thận nha {hey}! 👋', 'Mai lại ghé nha {hey}!', 'Bái bai {hey}, coi chừng đường trơn đó!']],
  [/\b(cam on|thank|thanks|tks)\b/, ['Có gì đâu {hey}! 😄', 'Khách sáo quá à {hey}!', 'Chuyện nhỏ mà {hey}!']],
  [/\b(may gio|gio roi)\b/, () => { const d = villageNow(); return `Mới coi tháp đồng hồ nè: ${d.getHours()} giờ ${String(d.getMinutes()).padStart(2, '0')} đó {hey}!`; }],
  [/\b(ten gi|la ai|ten la gi)\b/, n => `Ủa, không nhớ hả? ${n.name} nè {hey}!`],
  [/\b(o dau|dau vay|cho nao|day la dau)\b/, () => { const p = $('hud-place').textContent.replace(/^\S+\s/, ''); return p ? `{you} đang đứng ngay ${p} đó!` : 'Đi theo bảng chỉ đường là tới à {hey}!'; }],
  [/(ong gia noel|santa|tuan loc)/, ['Suỵt… nghe nói có cái rương đỏ dưới gầm cầu thang nhà số 4 đó {hey}. 🤫', 'Nửa đêm canh ống khói đi {hey}, gặp liền!']],
  [/(giang sinh|noel|christmas|xmas|merry)/, ['Giáng Sinh an lành nha {hey}! 🎄', 'Noel vui vẻ {hey}! Ăn gà tây chưa?', 'Merry Christmas {hey}! 🎁']],
  [/\b(lanh|ret|cong)\b/, ['Lạnh thiệt chớ! Vô Sảnh Cacao sưởi đi {hey}. ☕', 'Quấn khăn vô {hey}, gió núi buốt lắm!']],
  [/\b(doi|an gi|an chua|them)\b/, ['Ra chợ Noel đi {hey}, hạt dẻ mới rang thơm lắm! 🌰', 'Nhà Ăn Làng còn gà tây đó {hey}! 🍗']],
  [/(\byeu\b|\bthuong\b|de thuong|xinh|dep qua|dep trai|dep gai)/, ['Trời ơi, ngại quá {hey}! ☺️', 'Nói vậy ai mà chịu nổi {hey}! 💛']],
  [/\b(haha+|hihi+|hehe+|kk+|lol)\b/, ['Cười gì mà cười hoài vậy {hey}? 😆', 'Hahaha! 😂']],
  [/\b(chao|hello|hi|hey|alo|helo)\b/, 'hello'],
];
function answer(n, text) {
  if (n.chat || n.pose === 'lie') return; if (net.guest) return bareWords(text).match(/\b(chao|hello|hi|hey|alo)\b/) ? heyPlayer(n, 'hello') : askPlayer(n); const t = bareWords(text), q = SAID.find(k => k[0].test(t)); if (!q) return askPlayer(n); if (q[1] === 'hello') return heyPlayer(n, 'hello');
  const a = typeof q[1] === 'function' ? q[1](n) : pick(q[1]); n.lookAt = player; n.lookT = 4; if (n.pose !== 'crouch') n.wave = 0.9; say(n, fill(a, n, player), 3 + a.length * 0.04);
}
function reply(n, text) { player.speechT = Math.min(player.speechT, 0.5); n.speech = ''; answer(n, text); if (n.speech) sayLine(n.name, n.speech); } // one bubble at a time, and in the corner for whoever looks through their own eyes
// the last few lines stay on the screen for a moment; while you type, more of them come back
function sayLine(who, text, mine) {
  const L = $('say-log'), e = document.createElement('div'), b = document.createElement('b'); b.textContent = who + ': '; e.append(b, text); if (mine) e.className = 'mine'; L.appendChild(e); while (L.children.length > 8) L.firstChild.remove(); setTimeout(() => e.classList.add('old'), 9000);
}
function openSay() {
  if (says.on || maker.on || $('veil').classList.contains('on')) return; if (menuPick || panelOpen()) closePanels();
  says.on = true; for (const k in keys) keys[k] = false; stick.on = false; stick.x = stick.y = 0; document.body.classList.add('talking'); $('say-in').focus({ preventScroll: true });
}
function closeSay() { if (!says.on) return; says.on = false; document.body.classList.remove('talking'); $('say-in').blur(); }
// say it: a bubble over your own head, a line in the corner, and out to the room
function speak(text) {
  const t = plain(text, 80); if (!t) return true; const now = Date.now(); if (now - (net.saidAt || 0) < 650) return false; net.saidAt = now;
  player.speech = t; player.speechT = 3 + t.length * 0.07; logChat(net.name || 'Bạn', t, true); if (net.on) tellRoom('chat', t);
  if (!player.aloft && !player.deck && !friendList().some(f => dist2D(f, player) < 12)) { const n = witness(7); if (n) says.wait = { n, t, s: 1.1 }; } return true; // with friends around, the village lets you talk among yourselves
}
animated.push({ type: 'fn', f: dt => { if (says.on && (maker.on || $('veil').classList.contains('on'))) closeSay(); const w = says.wait; if (w && (w.s -= dt) <= 0) { says.wait = null; if (dist2D(w.n, player) < 12) reply(w.n, w.t); } } });
function startSay() { // called once by startNet, when the page has everything
  const f = $('say-form'), i = $('say-in'), send = f.querySelector('button');
  f.addEventListener('submit', e => { e.preventDefault(); if (!says.on) return; if (!speak(i.value)) return; i.value = ''; closeSay(); });
  i.addEventListener('keydown', e => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); }); // the Enter that opened the line is still being held
  i.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== i) closeSay(); }, 0)); // clicking back into the game ends it; what was typed is still there next time
  send.addEventListener('pointerdown', e => e.preventDefault()); $('btn-chat').addEventListener('click', () => says.on ? closeSay() : openSay());
  if (window.visualViewport) { const lift = () => document.documentElement.style.setProperty('--kb', Math.max(0, window.innerHeight - visualViewport.height - visualViewport.offsetTop).toFixed(0) + 'px'); visualViewport.addEventListener('resize', lift); visualViewport.addEventListener('scroll', lift); } // above the keyboard of a phone
}
