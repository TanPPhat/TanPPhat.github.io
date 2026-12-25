'use strict';
// =========================================================
// 1c. OPTIONS AND WHAT THIS BROWSER REMEMBERS
//     Every key in localStorage starts with "lang.":
//       lang.caidat  the options below                        lang.cho    where you stood, what you held   lang.phong  the last room
//       lang.ban     your figure: name, clothes, face          lang.goc2   the last view                    lang.nhac   the last tune
//       lang.loc, lang.giao, lang.trung   what you have done (sleigh rides, eggs found)
//     The panel that changes the options is 18d-settings.js. Nothing else writes to OPT.
// =========================================================
const KEEP = !DEBUG || new URLSearchParams(location.search).has('save');
let forgetting = false; // set just before the page starts afresh, so that leaving it does not write everything back
const recall = k => { if (!KEEP) return null; try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, remember = (k, v) => { if (KEEP && !forgetting) try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } };
const unlearn = k => { if (KEEP) try { localStorage.removeItem(k); } catch (e) { /* private window */ } };

const OPT_DEFAULT = {
  preset: 'auto', res: 100, shadow: 2, detail: 1, far: 1, lamps: 1, snow: 2, cap: 0, bright: 100, fps: false, // picture
  mouse: 100, drag: 100, invert: false, fov: 64, turn: true, bob: true, hold: false, // hands and eyes. hold: crouch and crawl only while the key is down
  music: 100, sfx: 100, // sound
  names: 'near', hints: true, ui: 100, // on screen
  place: true, me: true // remember where I stood, who I am
};
// what a preset stands for. auto also lowers things by itself when the machine cannot keep up (20-app.js)
const PRESETS = {
  auto: { res: 100, shadow: 2, detail: 1, far: 1, lamps: 1, snow: 2 }, lite: { res: 60, shadow: 0, detail: 0, far: 0, lamps: 0, snow: 1 },
  sharp: { res: 135, shadow: 2, detail: 2, far: 1, lamps: 1, snow: 2 }, max: { res: 135, shadow: 3, detail: 3, far: 2, lamps: 2, snow: 3 }
};
const OPT = (() => {
  const o = { ...OPT_DEFAULT }, s = recall('lang.caidat');
  if (s && typeof s === 'object') { for (const k in o) if (typeof s[k] === typeof o[k]) o[k] = s[k]; }
  else if (KEEP) try { const q = localStorage.getItem('lang.net'), t = localStorage.getItem('lang.ten'); if (PRESETS[q]) Object.assign(o, PRESETS[q], { preset: q }); if (t === 'all' || t === 'off') o.names = t; if (localStorage.getItem('lang.tieng') === 'tat') o.sfx = 0; } catch (e) { /* private window */ } // from before there was one place for all of it
  const within = (k, a, b) => { o[k] = Math.max(a, Math.min(b, Math.round(o[k]))); }; within('shadow', 0, 3); within('detail', 0, 3); within('far', 0, 2); within('lamps', 0, 2); within('snow', 0, 3); within('res', 50, 200); within('bright', 60, 150); within('mouse', 10, 300); within('drag', 10, 300); within('fov', 50, 100); within('music', 0, 100); within('sfx', 0, 100); within('ui', 80, 130); if (![0, 30, 60, 120].includes(o.cap)) o.cap = 0; if (o.preset !== 'own' && !PRESETS[o.preset]) o.preset = 'auto'; if (!['near', 'all', 'off'].includes(o.names)) o.names = 'near';
  return o;
})();
const keepOptions = () => remember('lang.caidat', OPT);
// what each step means, from low to high
const DETAIL = { size: [0.5, 1, 2.2, 5], shade: [900, 3600, 10000, Infinity], items: [40, 70, 120, Infinity] }, FOG_FAR = [1.7, 1, 0.74], SNOWING = [0, 0.45, 1, 1], LAMP_STEPS = COARSE ? [2, 3, 6] : [3, 6, 14], SHADOW_SIZE = COARSE ? [0, 1024, 2048, 2048] : [0, 2048, 4096, 6144];
