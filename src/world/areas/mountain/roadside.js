// Barriers, chevrons, poles and plants along the road and on the slopes.
import * as THREE from 'three';
import { G, join, rng, shade } from '../../core/kit.js';
import { S0, S1, TUN, sm, h1, noise } from './surf.js';
import { block, pineGeo, rockGeo, tuftGeo, flowerGeo } from './plants.js';
export const GAPS = { '-1': [[1127, 1135], [1500, 1504]], 1: [[1302, 1311], [1348, 1352], [1112, 1116]] }; // openings for walkers
const inTun = (s, m = 0) => s > TUN[0] - 2 - m && s < TUN[1] + 2 + m;
export function buildBarriers(k, S) {
  const { T, PAL: P } = k, posts = [], refl = [], stones = [], R = rng(41), gap = (s, g) => GAPS[g].some(([a, b]) => s > a && s < b);
  for (const g of [1, -1]) {
    const wall = []; for (let s = S0; s < S1; s += 2) wall.push(S.walled(s, g)); // smooth out short pieces
    const isW = s => { const i = Math.floor((s - S0) / 2); let c = 0; for (let j = -3; j <= 3; j++) c += wall[Math.max(0, Math.min(wall.length - 1, i + j))] ? 1 : 0; return c > 3; };
    // metal guardrail: folded profile, both faces
    const w = [[11.42, 0.42], [11.34, 0.5], [11.46, 0.62], [11.34, 0.74], [11.42, 0.84], [11.5, 0.84], [11.55, 0.62], [11.5, 0.42], [11.42, 0.42]].map(([d, y]) => [g * d, y]);
    const no = s => inTun(s) || isW(s) || gap(s, g);
    k.along(S0, S1, g > 0 ? w : w.reverse(), (s, i, j) => (j % 8 === 3 || j % 8 === 4 ? 0xe4ebf5 : 0xc3ccda), { mat: 'solid', step: 4, gaps: no });
    for (let s = S0 + 2; s < S1; s += 4) { if (no(s) && no(s - 2) && no(s + 1.9)) continue; const p = T.at(s, g * 11.72); posts.push([p.x, p.y - 0.4, p.z, p.h]); const q = T.at(s, g * 11.72); refl.push([q.x, q.y + 1.02, q.z, p.h, 1, g > 0 ? 0xffb02e : 0xfff3d8]); if (!no(s)) { const c = T.at(s, g * 11.7); k.solid(c.x, c.z, 0.5, 4.1, c.h, c.y, 1, 'wall'); } }
    // dry-stone wall where there is rock behind
    for (let s = S0 + 1; s < S1; s += 2) if (isW(s) && !inTun(s, 1) && !gap(s, g)) { const p = T.at(s, g * 11.95); stones.push([p.x, p.y - 0.3, p.z, p.h + (R() > 0.5 ? Math.PI : 0), [1, R(0.88, 1.15), 2.12 / 2], R() > 0.5 ? 0xffffff : 0xe9dcee]); if ((Math.round((s - S0 - 1) / 2) & 1) === 0) { const c = T.at(s + 1, g * 12); k.solid(c.x, c.z, 1, 4.1, c.h, c.y, 1.1, 'wall'); } }
    // rock face behind it
    for (let s = S0 + 3; s < S1; s += 6) if (!inTun(s, -4)) { const p = T.at(s, g * 18); if (S.side(s, g * 18) - p.y > 2) { const c = T.at(s, g * 17.6); k.solid(c.x, c.z, 4.4, 6.6, c.h, c.y - 1, 12, 'wall'); } }
  }
  k.scatter(join([G.box(0.24, 1.42, 0.24, P.wood, P.woodDark), G.box(0.3, 0.07, 0.3, shade(P.wood, 0.25)).translate(0, 1.4, 0)]), posts, 'solid', { cell: 999 });
  k.scatter(G.box(0.26, 0.12, 0.13, 0xffffff), refl, 'glow', { cast: false, receive: false, cell: 999 });
  const st = [], c = [0xb59a8b, 0x978ba4, 0xc9b3a4, 0xa58a92, 0xbdb0b6]; let i = 0;
  for (const [y, n] of [[0, 2], [0.5, 3], [0.98, 2]]) for (let j = 0; j < n; j++) { const l = 2 / n, z = -1 + l * (j + 0.5) + (n === 2 && y ? 0.12 : 0); st.push(block(0.86 - y * 0.18 + h1(i, 2) * 0.12, y > 0.9 ? 0.34 : 0.52, l * 0.98, c[i % 5], shade(c[i % 5], -0.18)).translate((h1(i, 5) - 0.5) * 0.08, y, z)); i++; }
  k.scatter(join(k.quality === 'low' ? [G.box(0.9, 1.3, 2, 0xb8a2a0, 0x85778d)] : st), stones, 'ground', { cell: 999 });
  // chevron boards on the outside of the bends
  const arrow = G.extrude([[-0.42, 0.62], [0, 0.62], [0.45, 0], [0, -0.62], [-0.42, -0.62], [0.03, 0]], 0.06, P.white), board = join([G.round(1.9, 1.75, 0.12, 0.05, P.kerbA).translate(0, 0.75, 0), arrow.clone().translate(-0.42, 1.62, 0.07), arrow.clone().translate(0.45, 1.62, 0.07), G.box(0.16, 1.2, 0.16, P.woodDark).translate(-0.6, -0.4, -0.1), G.box(0.16, 1.2, 0.16, P.woodDark).translate(0.6, -0.4, -0.1)]);
  const rt = [], lf = []; for (const [a, b, g] of [[1090, 1112, -1], [1146, 1178, -1], [1264, 1292, 1], [1336, 1364, 1], [1404, 1432, 1], [1518, 1540, -1]]) for (let s = a; s < b; s += 7) { const p = T.at(s, g * 12.75); (g < 0 ? rt : lf).push([p.x, p.y + 0.55, p.z, p.h + Math.PI + g * 0.5]); }
  k.scatter(board, rt, 'solid', { cell: 999 }); const L = board.clone(); L.rotateZ(Math.PI).translate(0, 3.24, 0); // same board pointing left
  k.scatter(join([G.round(1.9, 1.75, 0.12, 0.05, P.kerbA).translate(0, 0.75, 0), ...[-0.42, 0.45].map(x => arrow.clone().rotateZ(Math.PI).translate(x, 1.62, 0.07)), G.box(0.16, 1.2, 0.16, P.woodDark).translate(-0.6, -0.4, -0.1), G.box(0.16, 1.2, 0.16, P.woodDark).translate(0.6, -0.4, -0.1)]), lf, 'solid', { cell: 999 });
}
export function buildPlants(k, S, keep) {
  const { T, L, PAL: P } = k, R = rng(77), low = k.quality === 'low', y = S.top;
  const up = (x, z) => { const e = 1.6; return 1 / Math.hypot((y(x + e, z) - y(x - e, z)) / (2 * e), 1, (y(x, z + e) - y(x, z - e)) / (2 * e)); };
  const ok = (x, z, m) => k.mine(x, z) && L.groundAt(x, z).surface !== 'water' && k.roadDist(x, z) > 11 + m && !keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
  const firm = (x, z, e, m) => { const h = y(x, z); return [[e, 0], [-e, 0], [0, e], [0, -e], [e, e], [-e, -e], [e, -e], [-e, e]].every(([a, b]) => Math.abs(y(x + a, z + b) - h) < m); }; // same height all round, so it cannot float
  const pine = [[], []], tr = [], add = (x, z, s) => { const h = y(x, z), t = [0xffffff, 0xe6f2d8, 0xd2e8e2, 0xfff2d0][Math.floor(R(0, 4))]; pine[h + noise(x / 9, z / 9) * 7 > 43 ? 1 : 0].push([x, h - 0.35, z, R(0, 6.28), [s * R(0.88, 1.12), s * R(0.92, 1.25), s * R(0.88, 1.12)], t]); tr.push([x, z, s]); if (k.y(x, z) > h - 1.6 && k.y(x, z) < 45) k.solid(x, z, 0.8, 0.8, 0, k.y(x, z), 6, 'tree'); };
  const far = (x, z, d) => tr.every(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 > (d * (0.6 + t[2] * 0.4)) ** 2);
  // near row: groups on both sides, set by hand along the road [s, d]
  for (const [s, d, z] of [[1064, 17, 1.1], [1069, 21, 0.8], [1092, -16.5, 0.9], [1097, -20, 1.2], [1101, -16.5, 0.65], [1121, -17, 1], [1141, -16, 0.7], [1146, -18.5, 1.15], [1176, -17.5, 0.8], [1294, 16.5, 1.1], [1298, 19.5, 0.8], [1316, 16, 0.75], [1320, 18.5, 1.2], [1325, 16.5, 0.9], [1334, 17, 1.25], [1346, 19, 1], [1357, 17, 0.8], [1362, 20, 1.2], [1498, -17, 1.1], [1508, -16, 0.8], [1512, -19.5, 1.25], [1522, -18, 0.9], [1530, 17, 1.1], [1526, 20.5, 0.8], [1535, -20, 1.2]]) { const p = T.at(s, d); if (ok(p.x, p.z, 3) && up(p.x, p.z) > 0.6) add(p.x, p.z, z); }
  // forests climbing the slopes, in clumps
  const want = Math.round(158 * k.dense); for (let i = 0; i < 9000 && tr.length < want; i++) { const x = R(95, 400), z = R(-315, 12), q = T.nearest(x, z); if (noise(x / 24 + 3, z / 24) < (Math.abs(q.d) < 60 ? -0.12 : 0.1) || !ok(x, z, 4.5)) continue; const h = y(x, z); if (h < 6 || h > 64 + noise(x / 12, z / 12) * 6 || up(x, z) < (h > 38 ? 0.6 : 0.7) || !far(x, z, 3.7) || !firm(x, z, 2.2, 3)) continue; add(x, z, R(0.62, 1.25) * (1 - sm(42, 66, h) * 0.35)); }
  k.scatter(pineGeo(P, low ? { seg: 7, tiers: 4 } : {}), pine[0], 'foliage', { cell: 210 }); k.scatter(pineGeo(P, low ? { seg: 7, tiers: 4, snow: 1, seed: 4 } : { snow: 1, seed: 4 }), pine[1], 'foliage', { cell: 210 });
  // boulders: a few big ones by hand near the road, scree under the cliffs, some in the meadows
  const big = [], sml = [], tint = () => [0xffffff, 0xefe2f4, 0xfff0e0, 0xdcdcf0][Math.floor(R(0, 4))];
  const rock = (x, z, s, solid) => { const h = y(x, z); big.push([x, h - 0.15 * s, z, R(0, 6.28), [s * R(0.9, 1.35), s * R(0.75, 1.15), s * R(0.85, 1.15)], tint()]); if (solid) k.solid(x, z, s * 1.8, s * 1.7, 0, k.y(x, z), s * 0.9, 'prop'); };
  for (const [s, d, z] of [[1062, -15, 1], [1066, -17.5, 1.7], [1086, 14.6, 0.8], [1106, -15, 1.3], [1118, 14.5, 0.9], [1150, -15.4, 0.9], [1181, -20, 1.8], [1259, 15.5, 1.4], [1262, 18, 2.1], [1290, 15, 0.9], [1329, 14.8, 1.5], [1340, 15.5, 0.9], [1354, 15, 1.4], [1494, -15, 1.6], [1504, -20, 1.2], [1516, -15.5, 1.1], [1534, 15.5, 1.5]]) { const p = T.at(s, d); if (ok(p.x, p.z, 2.4) && firm(p.x, p.z, 1.6, 1.8)) rock(p.x, p.z, z, true); }
  for (let i = 0; i < 1500 && big.length < 70 * k.dense; i++) { const x = R(110, 395), z = R(-312, 8); if (ok(x, z, 4) && firm(x, z, 2.5, 2.1) && y(x, z) > 5) rock(x, z, R(0.6, 2.4), y(x, z) < k.y(x, z) + 1); }
  for (let s = S0 + 8; s < S1; s += 1.6 / k.dense) for (const g of [1, -1]) if (!inTun(s) && S.walled(s, g) && R() > 0.35) { const p = T.at(s, g * R(12.7, 13.7)), z = R(0.18, 0.55); sml.push([p.x, p.y - 0.3, p.z, R(0, 6.28), [z * 1.2, z, z], tint()]); }
  for (let i = 0; i < 160 * k.dense; i++) { const x = R(110, 395), z = R(-312, 8); if (ok(x, z, 3) && firm(x, z, 2, 1.5) && y(x, z) > 20) { const s = R(0.25, 0.9); sml.push([x, y(x, z) - 0.1, z, R(0, 6.28), s, tint()]); } }
  k.scatter(rockGeo(1, low ? 0 : 1), big, 'ground', { cell: 999 }); k.scatter(rockGeo(5, 0), sml, 'ground', { cell: 999, cast: false });
  // grass and flowers near the road and in the two meadows
  const tf = [], fl = [];
  const grow = (x, z, m) => { if (!k.mine(x, z) || k.roadDist(x, z) < 12.4 || S.at(x, z) > k.y(x, z) || S.slopeAt(x, z) > 0.55) return; const n = noise(x / 5, z / 5); if (n > 0.18 && m) fl.push([x, k.y(x, z), z, R(0, 6.28), R(0.8, 1.5)]); else tf.push([x, k.y(x, z) - 0.03, z, R(0, 6.28), [R(0.8, 1.5), R(0.7, 1.5), R(0.8, 1.5)]]); };
  for (let i = 0; i < 520 * k.dense; i++) { const p = T.at(R(S0, S1), (R() > 0.5 ? 1 : -1) * R(12.4, 20)); if (!inTun(T.nearest(p.x, p.z).s)) grow(p.x, p.z, true); }
  for (const [cx, cz, r] of [[191, -48, 30], [330, -184, 28]]) for (let i = 0; i < 380 * k.dense; i++) { const a = R(0, 6.28), d = Math.sqrt(R()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!keep.some(([p, q, e]) => e < 12 && Math.hypot(x - p, z - q) < e * 0.8)) grow(x, z, true); }
  k.scatter(tuftGeo(P), tf, 'leafcard', { cast: false, cell: 999 }); [[P.yellow, P.white], [P.pink, P.coral], [P.violet, P.white]].forEach((c, i) => k.scatter(flowerGeo(P, c), fl.filter(f => Math.floor((noise(f[0] / 11, f[2] / 11) + 1) * 1.499) === i), 'leafcard', { cast: false, cell: 9999 }));
}
