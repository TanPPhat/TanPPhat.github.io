'use strict';
// =========================================================
// 6g. LAMPS, KERBS, FOREST AND ROCKS: placed last, around everything else
// =========================================================
{
  const r = fixedRandom(2024), OPEN = [[-56, 37, -40, 59], [-21, 53, 0, 66], [-20, 34, -4, 56], [23, -12, 41, -1], [1, -27, 25, -10], [5, -55, 13, -24], [-38.5, -47, -19.5, -28], [-6, 16, 6, 74], [-34, 68, 40, 93], [-104, 36, -70, 84], [45, -24, 66, -11], [55, 9, 92, 20], [80, 56, 94, 70]]; // clearings kept free of trees
  const far = (x, z, m) => { if (clearance(x, z) < m) return false; for (const s of SPOTS) if (Math.hypot(s.x - x, s.z - z) < 3.4) return false; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (onRoad(x + i * 2.6, z + k * 2.6)) return false; return true; };
  // street lamps: slide along the kerb, or change sides, when a door, a sign or a bench is in the way
  const lampOk = (x, z) => { if (clearance(x, z) < 1.25 || onRoad(x, z) || onPlaza(x, z)) return false; for (const s of SPOTS) if (Math.hypot(s.x - x, s.z - z) < 1.3) return false; for (const d of DOORS) if (Math.hypot(d.x - x, d.z - z) < 2.6) return false; return !LIGHT_SPOTS.some(l => l.street && Math.hypot(l.x - x, l.z - z) < 8); };
  buildCurbs(); for (let i = 0, n = 13; i < n; i++) for (const o of [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15]) { const a = (i + 0.5) / n * TAU + o * 2, x = PLAZA.x + Math.cos(a) * (PLAZA.rx + 0.9), z = PLAZA.z + Math.sin(a) * (PLAZA.rz + 0.9); if (lampOk(x, z)) { buildLamp(x, z); break; } } // a ring of them round the square
  for (const [x, z, i, k, side] of lampSites) for (const [d, s] of [[0, 1], [1.5, 1], [-1.5, 1], [0, -1], [3, 1], [-3, 1], [2, -1], [-2, -1]]) { const px = x + i * d + k * side * s * 2.15, pz = z + k * d + i * side * s * 2.15; if (lampOk(px, pz)) { buildLamp(px, pz); break; } }
  const MAX = 560; let n = 0; for (let i = 0; i < 12000 && n < MAX; i++) {
    const x = lerp(WORLD.x0 + 3, WX1 - 3, r()), z = lerp(WORLD.z0 + 3, WZ1 - 3, r()), edge = Math.max(-66 - x, x - 66, z - 60, -62 - z), dp = Math.hypot((x - PEAK.x) / PEAK.wide, z - PEAK.z); if (edge < 0 && r() < 0.8) continue; if (OPEN.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3])) continue;
    if (plazaK(x, z) < 1.22 || (x > 20 && z > 18 && x < 136 && z < 58) || onPiste(x, z, 1) || seaD(x, z) > -4.5 || Math.abs(railD(x, z)) < 6) continue; if (dp < PEAK.top + 1.5) continue; const sl = slopeAt(x, z); if (sl > 1.15) continue; const t = trailAt(x, z); if (t && t.d < t.half + 2.4) continue; if (dp < PEAK.foot && r() < 0.35) continue;
    const s = 0.85 + r() * 0.75; if (sl > 0.72) buildPine(x, z, s * 0.9, false); else { if (!far(x, z, 2.7)) continue; buildPine(x, z, s); } n++;
  }
  for (let i = 0, k = 0; i < 900 && k < 46; i++) { const a = r() * TAU, d = PEAK.top + 3 + r() * (PEAK.foot - PEAK.top), x = PEAK.x + Math.sin(a) * d * PEAK.wide, z = PEAK.z + Math.cos(a) * d, t = trailAt(x, z); if ((t && t.d < 3.6) || clearance(x, z) < 2 || Math.abs(railD(x, z)) < 7 && terrainY(x, z) < 11) continue; buildRock(x, z, 0.6 + r() * 1.5, slopeAt(x, z) < 0.72); k++; }
  plantForest();
}
