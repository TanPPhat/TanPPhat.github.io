'use strict';
// =========================================================
// 16. NHẠC: các bài Noel cổ điển (đã hết bản quyền) chơi trọn bài, nối nhau rồi lặp lại, cùng hai bản nền Lo-Fi và Jazz.
//     Tất cả được trình duyệt tổng hợp tại chỗ, không tải file nhạc nào.
//     Cách ghi: "G4" một phách, "G4:2" hai phách, "-" dấu lặng, "|" vạch nhịp. Ô đầu có thể là nhịp lấy đà.
// =========================================================
const J1 = 'D4 B4 A4 G4 | D4:3 D4:.5 D4:.5 | D4 B4 A4 G4 | E4:4 | E4 C5 B4 A4 | F#4:4 | D5 D5 C5 A4 | B4:4 | D4 B4 A4 G4 | D4:4 | D4 B4 A4 G4 | E4:3 E4 | E4 C5 B4 A4 | D5 D5 D5 D5 | E5 D5 C5 A4 | G4:2 D5:2',
  J2 = 'B4 B4 B4:2 | B4 B4 B4:2 | B4 D5 G4:1.5 A4:.5 | B4:4 | C5 C5 C5:1.5 C5:.5 | C5 B4 B4 B4:.5 B4:.5', NOEL = 'D4:1.5 E4:.5 F#4:.5 G4:.5 | A4:2 B4:.5 C#5:.5 | D5 C#5 B4 | A4:2 B4:.5 C#5:.5 | D5 C#5 B4 | A4 B4 C#5 | D5 A4 G4',
  TREE_A = 'F4:.75 F4:.25 F4:1.5 G4:.5 | A4:.75 A4:.25 A4:1.5 A4:.5 | G4:.5 A4:.5 Bb4 E4', DECK = 'C5:1.5 Bb4:.5 A4 G4 | F4 G4 A4 F4 | G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 | F4 E4 F4:2', KING = 'G4 G4 G4 A4 | G4 G4 D4:2 | E4 D4 E4 F#4 | G4:2 G4:2', ANGEL = 'A4 A4 A4 C5 | C5:1.5 Bb4:.5 A4:2 | A4 G4 A4 C5 | A4:1.5 G4:.5 F4:2', GLORIA = 'C5:2 D5:.5 C5:.5 Bb4:.5 A4:.5 | Bb4:2 C5:.5 Bb4:.5 A4:.5 G4:.5 | A4:2 Bb4:.5 A4:.5 G4:.5 F4:.5 | G4:1.5 C4:.5 C4:2 | F4 G4 A4 Bb4 | A4:2 G4:2', REST = 'E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4';
const SONGS = [
  { id: 'jingle', name: 'Jingle Bells', bpm: 186, beats: 4, reps: 2, feel: 'bright', lead: `${J1} | ${J2} | B4 A4 A4 B4 | A4:2 D5:2 | ${J2} | D5 D5 C5 A4 | G4:4`, chords: 'G|G|G|C|Am|D|D7|G|G|G|G|C|Am|D|D7|G D|G|G|G|G|C|G|A7|D|G|G|G|G|C|G|D7|G' },
  { id: 'silent', name: 'Silent Night', bpm: 88, beats: 3, reps: 2, feel: 'calm', lead: 'G4:1.5 A4:.5 G4 | E4:3 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | B4:3 | C5:2 C5 | G4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | F5:1.5 D5:.5 B4 | C5:3 | E5:3 | C5 G4 E4 | G4:1.5 F4:.5 D4 | C4:3 | -:3', chords: 'C|C|C|C|G|G7|C|C|F|F|C|C|F|F|C|C|G7|G7|C|C|C|G7|C|C' },
  { id: 'deck', name: 'Deck the Halls', bpm: 158, beats: 4, reps: 3, feel: 'bright', lead: `${DECK} | ${DECK} | G4:1.5 A4:.5 Bb4 G4 | A4:1.5 Bb4:.5 C5 G4 | A4:.5 B4:.5 C5 D5:.5 E5:.5 F5 | E5 D5 C5:2 | C5:1.5 Bb4:.5 A4 G4 | F4 G4 A4 F4 | D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 | A4 G4 F4:2`, chords: 'F|F|C7 F|C F|F|F|C7 F|C F|C7|F C|F|G C|F|F|Bb F|C F' },
  { id: 'faithful', name: 'O Come, All Ye Faithful', bpm: 106, beats: 4, reps: 2, feel: 'grand', lead: 'G4 | G4:2 D4 G4 | A4:2 D4:2 | B4 A4 B4 C5 | B4:2 A4 G4 | G4:2 F#4 E4 | F#4 G4 A4 B4 | F#4:2 E4:1.5 D4:.5 | D4:4 | D5:2 C5 B4 | C5:2 B4:2 | A4 B4 G4 A4 | F#4:1.5 E4:.5 D4 G4 | G4 F#4 G4 A4 | G4:2 D4 B4 | B4 A4 B4 C5 | B4:2 A4 B4 | C5 B4 A4 G4 | F#4:2 G4 C5 | B4:2 A4:1.5 G4:.5 | G4:3', chords: 'G|G|D|G|G D|Em|D|A7|D|G|C G|D|D G|G|G|G|G D|Am|D C|G D|G' },
  { id: 'wish', name: 'We Wish You a Merry Christmas', bpm: 166, beats: 3, reps: 4, feel: 'bright', lead: 'D4 | G4 G4:.5 A4:.5 G4:.5 F#4:.5 | E4 E4 E4 | A4 A4:.5 B4:.5 A4:.5 G4:.5 | F#4 D4 D4 | B4 B4:.5 C5:.5 B4:.5 A4:.5 | G4 E4 D4:.5 D4:.5 | E4 A4 F#4 | G4:2 D4 | G4 G4 G4 | F#4:2 F#4 | G4 F#4 E4 | D4:2 A4 | B4 A4 G4 | D5 D4 D4:.5 D4:.5 | E4 A4 F#4 | G4:2', chords: 'G|G|C|A7|D|B7|Em|C|G|G|D|A7|D|G|G|C|G' },
  { id: 'tree', name: 'O Christmas Tree', bpm: 100, beats: 3, reps: 2, feel: 'calm', lead: `C4:.5 | ${TREE_A} | G4 F4 -:.5 C4:.5 | ${TREE_A} | G4 F4 -:.5 C5:.5 | C5:.5 A4:.5 D5:1.5 C5:.5 | C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 | Bb4:.5 G4:.5 C5:1.5 Bb4:.5 | Bb4:.5 A4:.5 A4 -:.5 C4:.5 | ${TREE_A} | G4 F4:1.5`, chords: 'F|F|F|Gm C7|F|F|F|Gm C7|F|F|C7|C7|F|F|F|Gm C7|F' },
  { id: 'joy', name: 'Joy to the World', bpm: 88, beats: 2, reps: 3, feel: 'grand', lead: 'D5 C#5:.75 B4:.25 | A4:1.5 G4:.5 | F#4 E4 | D4:1.5 A4:.5 | B4:1.5 B4:.5 | C#5:1.5 C#5:.5 | D5:1.5 D5:.5 | D5:.5 C#5:.5 B4:.5 A4:.5 | A4:.75 G4:.25 F#4:.5 D5:.5 | D5:.5 C#5:.5 B4:.5 A4:.5 | A4:.75 G4:.25 F#4:.5 F#4:.5 | F#4:.5 F#4:.5 F#4:.5 F#4:.25 G4:.25 | A4:1.5 G4:.25 F#4:.25 | E4:.5 E4:.5 E4:.5 E4:.25 F#4:.25 | G4:1.5 F#4:.25 E4:.25 | D4:.5 D5 B4:.5 | A4:.75 G4:.25 F#4:.5 G4:.5 | F#4 E4 | D4:2 | -:2', chords: 'D|D|D A|D|G|A|D|D|D|D|D|D|D|A|A7|D G|D|D A7|D|D' },
  { id: 'noel', name: 'The First Noel', bpm: 104, beats: 3, reps: 2, feel: 'calm', lead: `F#4:.5 E4:.5 | ${NOEL} | F#4:2 F#4:.5 E4:.5 | ${NOEL} | F#4:2 F#4:.5 E4:.5 | D4:1.5 E4:.5 F#4:.5 G4:.5 | A4:2 D5:.5 C#5:.5 | B4:2 B4 | A4:3 | D5 C#5 B4 | A4 B4 C#5 | D5 A4 G4 | F#4:2`, chords: 'D|D|D|G|D|G|D|A7|D|D|D|G|D|G|D|A7|D|D|D|G|D|G|D|A7|D' },
  { id: 'king', name: 'Good King Wenceslas', bpm: 144, beats: 4, reps: 2, feel: 'bright', lead: `${KING} | ${KING} | D5 C5 B4 A4 | B4 A4 G4:2 | E4 D4 E4 F#4 | G4:2 G4:2 | D4 D4 E4 F#4 | G4 G4 A4:2 | D5 C5 B4 A4 | G4:2 C5:2 | G4:4`, chords: 'G|G|C D|G|G|G|C D|G|G D|G|C D|G|G C|G D|G D|Em C|G' },
  { id: 'angels', name: 'Angels We Have Heard on High', bpm: 118, beats: 4, reps: 2, feel: 'grand', lead: `${ANGEL} | ${ANGEL} | ${GLORIA} | ${GLORIA} | F4:4`, chords: 'F|C F|F C|C F|F|C F|F C|C F|F|Gm C|F Bb|C|F Bb|F C|F|Gm C|F Bb|C|F Bb|F C|F' },
  { id: 'rest', name: 'God Rest Ye Merry, Gentlemen', bpm: 134, beats: 4, reps: 2, feel: 'grand', lead: `E4 | ${REST} | B4:3 E4 | ${REST} | B4:3 B4 | C5 A4 B4 C5 | D5 E5 B4 A4 | G4 E4 F#4 G4 | A4:2 G4 A4 | B4:2 C5 B4 | B4 A4 G4 F#4 | E4:2 G4:.5 F#4:.5 E4 | A4:2 G4 A4 | B4 C5 D5 E5 | B4 A4 G4 F#4 | E4:3`, chords: 'Em|Em|Em|C|B7|Em|Em|C|B7|Am|G|Em|D|G|Em|Em|D|G|Em B7|Em' },
  { id: 'auld', name: 'Auld Lang Syne', bpm: 98, beats: 4, reps: 2, feel: 'grand', lead: 'C4 | F4:1.5 F4:.5 F4 A4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 F4:.5 A4 C5 | D5:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 D4:.5 D4 C4 | F4:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 D5 | C5:1.5 A4:.5 A4 C5 | D5:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 D4:.5 D4 C4 | F4:3', chords: 'F|F|C|F|Bb|F|C|Bb C|F|F|C|F|Bb|F|C|Bb C|F' }
];
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; }, hz = m => 440 * Math.pow(2, (m - 69) / 12);
function parseChord(s) { const m = /^([A-G][#b]?)(m7b5|maj7|m7|m|7)?$/.exec(s), r = midi(m[1] + '3') % 12, q = m[2] || '', t = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10] }[q]; return { root: r, tones: t.map(k => (r + k) % 12) }; }
for (const S of SONGS) { // into bars of {notes: [{m, at, d}], chords: [{root, tones, at, d}], len}
  const ch = S.chords.split('|'); S.bars = S.lead.split('|').map((b, i) => { let at = 0; const notes = []; for (const w of b.trim().split(/\s+/)) { const [p, d = '1'] = w.split(':'); if (p !== '-') notes.push({ m: midi(p), at, d: +d }); at += +d; } const c = ch[i].trim().split(' '); return { notes, len: at, chords: c.map((x, k) => ({ ...parseChord(x), at: at * k / c.length, d: at / c.length })) }; });
  S.secs = S.bars.reduce((a, b) => a + b.len, 0) * 60 / S.bpm * S.reps;
}

// ---- the instruments, for a live or an offline audio context
function makeSynth(ctx, out) {
  const N = f => { const o = ctx.createOscillator(); o.frequency.value = f; return o; }, env = (t, peak, a, d) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; };
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const wet = ctx.createGain(); wet.gain.value = 0.34; const dry = ctx.createGain(); dry.connect(out);
  const ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.9), ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * 0.5; } const hall = ctx.createConvolver(); hall.buffer = ir; wet.connect(hall); hall.connect(out);
  const to = (g, w = 1) => { g.connect(dry); if (w) { if (w === 1) g.connect(wet); else { const k = ctx.createGain(); k.gain.value = w; g.connect(k); k.connect(wet); } } }, play = (o, g, t, end) => { o.connect(g); o.start(t); o.stop(end); };
  const hiss = (t, d, v, f, type = 'highpass', q = 0.7) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = env(t, v, 0.004, d); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); to(g, 0.3); s.start(t, Math.random() * 0.6); s.stop(t + d + 0.05); };
  return {
    bell(m, t, d, v) { const f = hz(m); [[1, 1, 1.9], [2, 0.42, 1.3], [3.01, 0.2, 0.8], [5.42, 0.07, 0.35]].forEach(([k, a, l]) => { const g = env(t, v * a, 0.004, l); play(N(f * k), g, t, t + l + 0.1); to(g); }); },
    flute(m, t, d, v) { const f = hz(m), g = ctx.createGain(), o = N(f), o2 = N(f * 2), g2 = ctx.createGain(), vib = N(5.2), vg = ctx.createGain(); g2.gain.value = 0.16; vg.gain.value = f * 0.004; vib.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + Math.max(0.07, d * 0.8)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.12); o.type = 'triangle'; o.connect(g); o2.connect(g2); g2.connect(g); for (const x of [o, o2, vib]) { x.start(t); x.stop(t + d + 0.2); } to(g); },
    pluck(m, t, d, v) { const f = hz(m), g = env(t, v, 0.005, 0.9), o = N(f); o.type = 'triangle'; play(o, g, t, t + 1); to(g, 0.6); },
    keys(m, t, d, v) { const f = hz(m), g = env(t, v, 0.012, Math.max(0.7, d * 1.1)), o = N(f), mod = N(f * 2), mg = ctx.createGain(); mg.gain.setValueAtTime(f * 0.9, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5); mod.connect(mg); mg.connect(o.frequency); mod.start(t); mod.stop(t + d * 1.2 + 1); play(o, g, t, t + Math.max(0.7, d * 1.1) + 0.1); to(g, 0.5); },
    pad(ms, t, d, v) { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 850; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.3, d * 0.4)); g.gain.setValueAtTime(v, t + d * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.35); lp.connect(g); for (const m of ms) for (const k of [-5, 5]) { const o = N(hz(m)); o.type = 'sawtooth'; o.detune.value = k; o.connect(lp); o.start(t); o.stop(t + d + 0.4); } to(g); },
    bass(m, t, d, v) { const g = env(t, v, 0.012, Math.max(0.45, d * 0.95)), o = N(hz(m)); o.type = 'triangle'; play(o, g, t, t + Math.max(0.45, d) + 0.1); to(g, 0.15); },
    sleigh(t, v) { hiss(t, 0.07, v, 7200); hiss(t + 0.045, 0.05, v * 0.5, 8600); }, hat(t, v) { hiss(t, 0.045, v, 8200); }, snare(t, v) { hiss(t, 0.13, v, 1800, 'bandpass', 0.6); }, ride(t, v) { hiss(t, 0.28, v, 6800); }, crackle(t, v) { hiss(t, 0.006, v, 3000); },
    kick(t, v) { const g = env(t, v, 0.004, 0.22), o = N(110); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); play(o, g, t, t + 0.3); to(g, 0); }
  };
}
const near = (pc, m) => { let k = pc + 12 * Math.floor(m / 12); if (k > m) k -= 12; return k; }; // the highest note of that pitch class at or below m
// one bar of a carol. rep 0: music box, soft strings; later: fuller, with a second voice and sleigh bells
function carolBar(S, y, bar, rep, t, len) {
  const b = 60 / S.bpm, calm = S.feel === 'calm', full = rep > 0;
  for (const n of bar.notes) { const at = t + n.at * b, d = n.d * b, acc = n.at === 0 ? 1.12 : 1, c = bar.chords.filter(q => q.at <= n.at + 0.01).pop() || bar.chords[0]; y.bell(n.m + 12, at, d, (full ? 0.062 : 0.082) * acc); if (full || calm) y.flute(n.m, at, d, 0.052); if (full && n.d >= 1) { let h = -1; for (const pc of c.tones) h = Math.max(h, near(pc, n.m - 3)); y.flute(h, at, d, 0.03); } }
  for (const c of bar.chords) {
    const at = t + c.at * b, d = Math.min(c.d, len - c.at) * b, r = 36 + c.root + (c.root < 4 ? 12 : 0), up = c.tones.map(pc => near(pc, 67)).sort((p, q) => p - q); if (d <= 0) continue; y.pad(up, at, d, full ? 0.02 : 0.015);
    if (S.feel === 'bright') for (let k = 0; k < c.d - 0.01; k++) { const u = at + k * b; if (S.beats === 3 ? k === 0 : k % 2 === 0) y.bass(k % 4 === 2 ? r + 7 : r, u, b, 0.11); else up.forEach(m => y.pluck(m, u, b, 0.026)); }
    else if (calm) { y.bass(r, at, d, 0.085); const arp = [...up, up[0] + 12, up[2], up[1]]; for (let k = 0, n = Math.round(c.d * 2); k < n; k++) y.pluck(arp[k % arp.length] + (full ? 12 : 0), at + k * b / 2, b, 0.024); }
    else { y.bass(r, at, d, 0.11); y.bass(r + 12, at, d, 0.05); for (let k = 0; k < c.d - 0.01; k++) up.forEach(m => y.pluck(m, at + k * b, b, 0.02)); }
  }
  if (S.feel === 'bright' || full && !calm) for (let k = 0; k < bar.len; k += S.beats === 2 ? 0.5 : 1) y.sleigh(t + k * b, k % (S.beats === 3 ? 3 : 2) === 0 ? 0.03 : 0.018);
}
// endless background pieces: a few chord forms, and a melody that wanders over them, never twice the same
const LOFI = ['Fmaj7 Em7|Dm7 Cmaj7|Fmaj7 Em7|Am7 Am7|Dm7 G7|Cmaj7 Am7|Fmaj7 G7|Cmaj7 Cmaj7', 'Am7 D7|Gmaj7 Cmaj7|F#m7b5 B7|Em7 E7|Am7 D7|Bm7 Em7|Am7 B7|Em7 Em7'], JAZZ = ['Dm7|G7|Cmaj7|Am7|Dm7|G7|Em7 A7|Dm7 G7', 'Cmaj7|F7|Em7 A7|Dm7 G7|Cm7 F7|Bbmaj7|Am7 D7|G7'];
function wander(st, tones, scale) { let m = st.note || 72; const step = pick2([-2, -1, -1, 1, 1, 2, 3, -3]); let i = scale.indexOf(m % 12); if (i < 0) i = 0; i += step; m = m - m % 12 + scale[(i + 700) % scale.length] + 12 * Math.floor(i / scale.length); if (m > 84) m -= 12; if (m < 67) m += 12; if (Math.random() < 0.4) m = near(pick2(tones), m + 2); return (st.note = m); }
const pick2 = a => a[Math.floor(Math.random() * a.length)]; // music never touches the village's own dice
const TRACKS = [
  { name: 'Nhạc Noel', bar: carols }, { name: 'Lo-Fi', st: { k: 0 }, bar: lofiBar }, { name: 'Jazz Đêm', st: { k: 0 }, bar: jazzBar }, { name: 'Chỉ tiếng chuông & pháo hoa', bar: () => 1 }
];
function carols(y, t) { // returns how many seconds it wrote
  const C = music.carol; let S = SONGS[C.order[C.i % C.order.length]]; if (C.bar >= S.bars.length) { C.bar = 0; if (++C.rep >= S.reps) { C.rep = 0; C.i++; music.changed = true; return 2.4; } } S = SONGS[C.order[C.i % C.order.length]];
  if (C.bar === 0 && C.rep === 0) music.changed = true; const b = S.bars[C.bar]; let len = b.len; const last = C.bar === S.bars.length - 1; carolBar(S, y, b, C.rep, t, len); C.bar++;
  return len * 60 / S.bpm + (last && C.rep === S.reps - 1 ? 1.2 : 0);
}
function lofiBar(y, t) {
  const s = this.st, b = 60 / 74, form = LOFI[Math.floor(s.k / 16) % 2].split('|'), c = form[s.k % 8].split(' ').map(parseChord), sw = b * 0.09, quiet = s.k % 32 < 2; s.k++;
  c.forEach((q, i) => { const at = t + i * 2 * b, v = q.tones.map(pc => near(pc, 69)); v.forEach((m, k) => y.keys(m, at + k * 0.022, b * 2, 0.034)); if (Math.random() < 0.5) v.slice(1).forEach(m => y.keys(m, at + b * 1.5 + sw, b * 0.6, 0.017)); y.bass(36 + q.root, at, b * 1.4, 0.13); if (Math.random() < 0.6) y.bass(36 + q.root + 7, at + b * 1.5 + sw, b * 0.5, 0.07); if (s.k % 4 !== 0) for (let k = 0; k < 4; k++) if (Math.random() < 0.42) y.bell(wander(s, q.tones, [0, 2, 4, 7, 9]), at + k * b / 2 + (k % 2 ? sw : 0), b, 0.026); });
  if (!quiet) { y.kick(t, 0.24); y.kick(t + b * 2.5 + sw, 0.17); y.snare(t + b, 0.075); y.snare(t + b * 3, 0.08); for (let k = 0; k < 8; k++) y.hat(t + k * b / 2 + (k % 2 ? sw : 0), k % 2 ? 0.012 : 0.02); } for (let k = 0; k < 5; k++) if (Math.random() < 0.6) y.crackle(t + Math.random() * b * 4, 0.02); return b * 4;
}
function jazzBar(y, t) {
  const s = this.st, b = 60 / 112, form = JAZZ[Math.floor(s.k / 16) % 2].split('|'), c = form[s.k % 8].split(' ').map(parseChord), next = parseChord(form[(s.k + 1) % 8].split(' ')[0]), sw = b * 0.17; s.k++;
  c.forEach((q, i) => { const at = t + i * 4 / c.length * b, n = 4 / c.length, v = q.tones.slice(1).map(pc => near(pc, 67)); v.push(near((q.root + 2) % 12, 72)); for (const k of n === 4 ? pick2([[0, 2.5], [1.5], [0.5, 3], [0]]) : [pick2([0, 0.5])]) v.forEach(m => y.keys(m, at + k * b + (k % 1 ? sw : 0), b * 1.2, 0.026)); for (let k = 0; k < n; k++) { const last = k === n - 1, tone = k === 0 ? q.root : last ? (i === c.length - 1 ? next.root + pick2([1, 11]) : c[i + 1].root + 1) : pick2(q.tones.slice(1)); let m = 36 + tone % 12; if (m < 40) m += 12; y.bass(m, at + k * b, b * 0.9, 0.125); }
    if (s.k % 8 > 1) for (let k = 0; k < n * 2; k++) if (Math.random() < 0.38) y.flute(wander(s, q.tones, [0, 2, 4, 5, 7, 9, 11]), at + k * b / 2 + (k % 2 ? sw : 0), b * pick2([0.4, 0.4, 0.9]), 0.034); });
  for (let k = 0; k < 4; k++) { y.ride(t + k * b, 0.02); if (k % 2) { y.ride(t + (k + 0.5) * b + sw, 0.012); y.hat(t + k * b, 0.022); } } return b * 4;
}

// ---- the player: writes the score a little ahead of time, so a busy frame never makes it stumble
const music = { ctx: null, on: false, track: 0, bus: null, synth: null, fx: null, at: 0, timer: 0, changed: false, carol: { i: 0, bar: 0, rep: 0, order: SONGS.map((s, i) => i).filter(i => SONGS[i].id !== 'auld') } };
const musicSaved = (() => { try { return JSON.parse(localStorage.getItem('lang.nhac') || '{}'); } catch (e) { return {}; } })(); if (musicSaved.track > 0 && musicSaved.track < TRACKS.length) music.track = Math.floor(musicSaved.track);
const saveMusic = () => { try { localStorage.setItem('lang.nhac', JSON.stringify({ track: music.track, on: music.on })); } catch (e) { /* private window */ } };
const musicTitle = () => music.track ? TRACKS[music.track].name : SONGS[music.carol.order[music.carol.i % music.carol.order.length]].name;
function openAudio() { if (!music.ctx) { music.ctx = new (window.AudioContext || window.webkitAudioContext)(); const c = music.comp = music.ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.connect(music.ctx.destination); } return music.ctx; }
function freshBus() { // a new piece starts on a clean bus; whatever was already written for the old one fades with it
  const c = music.ctx; const g = music.bus; if (g) { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.08); setTimeout(() => g.disconnect(), 700); music.bus = null; } if (!music.on) return;
  music.bus = c.createGain(); music.bus.gain.value = 1.35; music.bus.connect(music.comp); music.synth = makeSynth(c, music.bus); music.at = c.currentTime + 0.12;
}
function pumpMusic() {
  if (!music.on || !music.ctx || music.ctx.state !== 'running') return; const c = music.ctx, ahead = document.hidden ? 3 : 1.1; if (music.at < c.currentTime) music.at = c.currentTime + 0.1;
  let guard = 0; while (music.at < c.currentTime + ahead && guard++ < 24) music.at += TRACKS[music.track].bar(music.synth, music.at); if (music.changed) { music.changed = false; showMusic(); }
}
function showMusic() { setText('btn-audio', music.on ? '🔊' : '🔇', (music.on ? '' : 'Nhạc: ') + musicTitle()); $('btn-audio').classList.toggle('active', music.on); $('btn-next').hidden = !music.on; }
function startTrack(i, quiet = false) { music.track = i; music.on = true; openAudio(); freshBus(); music.ctx.resume().then(pumpMusic, () => {}); clearInterval(music.timer); music.timer = setInterval(pumpMusic, 200); saveMusic(); showMusic(); if (!quiet) showToast('💿 Đang phát: ' + musicTitle()); }
function stopMusic() { music.on = false; clearInterval(music.timer); if (music.ctx) freshBus(); saveMusic(); showMusic(); }
function nextTune() { if (music.track === 0) { const C = music.carol; C.i++; C.bar = C.rep = 0; startTrack(0); } else startTrack((music.track + 1) % TRACKS.length); }
function playSong(id, quiet = true) { if (!music.on) return; const C = music.carol, k = SONGS.findIndex(s => s.id === id); let i = C.order.indexOf(k); if (i < 0) { C.order.push(k); i = C.order.length - 1; } C.i = i; C.bar = C.rep = 0; startTrack(0, quiet); } // midnight opens with the right song, then the playlist carries on
const wakeAudio = () => { if ((music.on || sounds.on) && music.ctx && music.ctx.state !== 'running') music.ctx.resume().then(pumpMusic, () => {}); };
// sound was on last time: browsers only allow it after the first touch or key, so wait for that
if (musicSaved.on) { const go = () => { removeEventListener('pointerup', go); removeEventListener('keydown', go); if (!music.on) startTrack(music.track, true); }; addEventListener('pointerup', go); addEventListener('keydown', go); }
addEventListener('pointerup', wakeAudio); document.addEventListener('visibilitychange', wakeAudio);
// The village's own sounds (the tower bell, fireworks) have their own switch and do not need the music
const sounds = { on: true }; try { sounds.on = localStorage.getItem('lang.tieng') !== 'tat'; } catch (e) { /* private window */ }
function setSounds(on) { sounds.on = on; try { localStorage.setItem('lang.tieng', on ? 'bat' : 'tat'); } catch (e) { /* private window */ } if (music.fx) music.fx.gain.value = on ? 1 : 0; if (on) { openAudio(); music.ctx.resume().catch(() => {}); } }
{ const go = () => { removeEventListener('pointerup', go); removeEventListener('keydown', go); if (sounds.on) { openAudio(); music.ctx.resume().catch(() => {}); } }; addEventListener('pointerup', go); addEventListener('keydown', go); } // browsers allow sound only after the first touch or key
const soundReady = () => { if (!sounds.on || !music.ctx || music.ctx.state !== 'running') return null; if (!music.fx) { music.fx = music.ctx.createGain(); music.fx.connect(music.comp); } return music.fx; };
