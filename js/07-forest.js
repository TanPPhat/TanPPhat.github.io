'use strict';
// =========================================================
// 6g. LAMPS, KERBS, FOREST AND ROCKS: placed last, around everything else
// =========================================================
{
  const r = fixedRandom(2024), OPEN = [[-56, 37, -40, 59], [-21, 53, 0, 66], [-20, 34, -4, 56], [23, -12, 41, -1], [1, -27, 25, -10], [5, -55, 13, -24], [-38.5, -47, -19.5, -28], [-6, 16, 6, 66]]; // clearings kept free of trees
  const far = (x, z, m) => { if (clearance(x, z) < m) return false; for (const s of SPOTS) if (Math.hypot(s.x - x, s.z - z) < 3.4) return false; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (onRoad(x + i * 2.6, z + k * 2.6)) return false; return true; };
  buildCurbs(); for (const [x, z] of lampSites) { let ok = clearance(x, z) > 1.32 && !onRoad(x, z) && !onPlaza(x, z); for (const s of SPOTS) if (Math.hypot(s.x - x, s.z - z) < 1.2) ok = false; if (ok) buildLamp(x, z); }
  const MAX = COARSE ? 210 : 330; let n = 0; for (let i = 0; i < 6000 && n < MAX; i++) {
    const x = lerp(WORLD.x0 + 3, WX1 - 3, r()), z = lerp(WORLD.z0 + 3, WZ1 - 3, r()), edge = Math.max(Math.abs(x) - 66, z - 58, -62 - z), dp = Math.hypot((x - PEAK.x) / PEAK.wide, z - PEAK.z); if (edge < 0 && r() < 0.8) continue; if (OPEN.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3])) continue;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 21 || (x > 20 && z > 20 && x < 64 && z < 58) || (x > 34 && x < 58 && z < -6 && z > -58)) continue; if (dp < PEAK.top + 1.5) continue; const sl = slopeAt(x, z); if (sl > 1.15) continue; const t = trailAt(x, z); if (t && t.d < t.half + 2.4) continue; if (dp < PEAK.foot && r() < 0.35) continue;
    const s = 0.85 + r() * 0.75; if (sl > 0.72) buildPine(x, z, s * 0.9, false); else { if (!far(x, z, 2.7)) continue; buildPine(x, z, s); } n++;
  }
  for (let i = 0, k = 0; i < 900 && k < 46; i++) { const a = r() * TAU, d = PEAK.top + 3 + r() * (PEAK.foot - PEAK.top), x = PEAK.x + Math.sin(a) * d * PEAK.wide, z = PEAK.z + Math.cos(a) * d, t = trailAt(x, z); if ((t && t.d < 3.6) || clearance(x, z) < 2) continue; buildRock(x, z, 0.6 + r() * 1.5, slopeAt(x, z) < 0.72); k++; }
  plantForest();
}
