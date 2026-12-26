// node scripts/check-track.mjs <id> [out.ppm]   The road as numbers: bends, slopes, distances, features. Fast, no browser.
import fs from 'node:fs';
import { layoutOf } from '../shared/race/index.js';
const id = process.argv[2] ?? 'marsh', L = layoutOf(id), T = L.TRACK, bad = [], say = (...a) => console.log(...a);
let rMin = 1e9, up = 0, down = 0, at = 0; for (let i = 0; i < T.N; i++) { const r = 1 / Math.max(1e-6, Math.abs(T.curv[i])); if (r < rMin) { rMin = r; at = i * T.ds; } const g = (T.y[(i + 3) % T.N] - T.y[i]) / (3 * T.ds); up = Math.max(up, g); down = Math.min(down, g); }
const P = s => { const n = T.knots.length; let i = 0; while (i + 1 < n && T.knots[i + 1] <= s) i++; const b = i + 1 < n ? T.knots[i + 1] : T.length; return (i + (s - T.knots[i]) / (b - T.knots[i])).toFixed(1); };
say(`${id}: ${T.length.toFixed(0)} m, tightest bend ${rMin.toFixed(1)} m at p ${P(at)}, up ${(up * 100).toFixed(0)}% down ${(down * 100).toFixed(0)}%`);
if (rMin < T.wall + 4) bad.push(`bend too tight at p ${P(at)}`);
// stretches too close to each other (not above one another)
let last = -99; for (let i = 0; i < T.N; i += 2) for (let j = i + 40; j < T.N; j += 2) { if (T.N - j + i < 40) continue; const d = Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]), dy = Math.abs(T.y[i] - T.y[j]), need = T.wall * 2 + 4; if (d < need && dy < 5.5 && i - last > 12) { last = i; bad.push(`p ${P(i * T.ds)} and p ${P(j * T.ds)} are ${d.toFixed(0)} m apart, ${dy.toFixed(1)} m in height`); } }
for (const [n, list] of [['boost', L.BOOSTS], ['ramp', L.RAMPS.filter(r => r.cut === undefined)], ['row', L.ITEM_ROWS.map(s => ({ s, len: 0 }))]]) for (const f of list) { let c = 0; for (let a = 0; a <= f.len + 8; a += 2) c = Math.max(c, Math.abs(T.curv[Math.floor((((f.s + a) % T.length) + T.length) % T.length / T.ds) % T.N])); if (n !== 'row' && c > 1 / 32) bad.push(`${n} at p ${P(f.s)} lies in a bend of ${(1 / c).toFixed(0)} m`);
  for (const r of L.RAMPS) if (n === 'row' && r.cut === undefined) { const g = T.wrap(f.s - r.s); if (g > -6 && g < 40) bad.push(`row at p ${P(f.s)} is under a jump`); } }
for (const c of L.CUTS) { say(`shortcut ${c.id}: ${c.length.toFixed(0)} m instead of ${(c.s1 - c.s0).toFixed(0)}`); if (Math.abs(T.nearest(c.x[0], c.z[0]).d) > T.half || Math.abs(T.nearest(c.x[c.N], c.z[c.N]).d) > T.half) bad.push(`shortcut ${c.id} does not end on the road`); }
// ground above the road or a shortcut
if (id !== 'island') { let worst = -9, w = 0; for (let i = 0; i < T.N; i++) for (let d = -T.wall - 1; d <= T.wall + 1; d += 1.5) { const p = T.at(i * T.ds, d), over = L.terrainY(p.x, p.z) - p.y; if (L.onDeck(i * T.ds) && T.nearest(p.x, p.z).i !== i && Math.abs(T.nearest(p.x, p.z).i - i) > 40) continue; if (over > worst) { worst = over; w = i * T.ds; } } say(`ground under the road: highest ${worst.toFixed(2)} m at p ${P(w)}`); if (worst > -0.05) bad.push(`ground comes through the road at p ${P(w)}: ${worst.toFixed(2)}`);
  for (const c of L.CUTS) { let m = -9; for (let t = 0.08; t < 0.93; t += 0.01) for (const d of [-c.half, 0, c.half]) { const p = c.at(t, d); if (Math.abs(T.nearest(p.x, p.z).d) < T.wall + 1) continue; m = Math.max(m, L.terrainY(p.x, p.z) - p.y); } if (m > -0.02) bad.push(`ground comes through shortcut ${c.id}: ${m.toFixed(2)}`); } }
say(bad.length ? bad.map(b => 'BAD  ' + b).join('\n') : 'ok');
if (process.argv[3]) { // a map as a plain .ppm picture
  const W = L.WORLD, k = 1.2, w = Math.round((W.maxX - W.minX) * k), h = Math.round((W.maxZ - W.minZ) * k), px = Buffer.alloc(w * h * 3);
  const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) px.set(c, (y * w + x) * 3); }, disc = (x, z, r, c) => { const X = (x - W.minX) * k, Z = (z - W.minZ) * k; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r) set(X + a, Z + b, c); };
  for (let j = 0; j < h; j += 3) for (let i = 0; i < w; i += 3) { const y = L.terrainY(W.minX + i / k, W.minZ + j / k), v = Math.max(20, Math.min(250, Math.round(80 + y * 2.8))), c = L.WATER !== null && y < L.WATER ? [74, 169, 201] : [v, v, Math.round(v * 0.75)]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) set(i + a, j + b, c); }
  const order = [...Array(T.N).keys()].sort((a, b) => T.y[a] - T.y[b]); for (let q = 0; q < order.length; q += 1) { const i = order[q]; disc(T.x[i], T.z[i], Math.round(T.wall * k), L.onDeck(i * T.ds) ? [140, 80, 20] : [30, 30, 40]); if (q % 1 === 0) disc(T.x[i], T.z[i], Math.round(T.half * k) - 1, [235, 235, 240]); }
  for (const c of L.CUTS) for (let t = 0; t <= 1; t += 0.004) { const p = c.at(t); disc(p.x, p.z, 5, [190, 100, 0]); }
  const dot = (s, d, c, r) => { const p = T.at(s, d); disc(p.x, p.z, r, c); }; for (const b of L.BOOSTS) dot(b.s, b.d, [255, 130, 0], 5); for (const r of L.RAMPS) if (r.cut === undefined) dot(r.s, r.d, [0, 0, 255], 7); for (const r of L.ITEM_ROWS) for (const d of L.ITEM_LANES) dot(r, d, [210, 0, 210], 2); for (const m of L.movers) dot(m.at(3).s, 0, [255, 0, 0], 6);
  const D = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', ':': '02020' };
  T.knots.forEach((q, i) => { const p = T.at(q); let X = (p.x - W.minX) * k - 14; const Z = (p.z - W.minZ) * k - 5; for (const ch of `${i}:${Math.round(p.y)}`) { [...D[ch]].forEach((r, y) => { for (let x = 0; x < 3; x++) if (r >> (2 - x) & 1) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) set(X + x * 2 + a, Z + y * 2 + b, [0, 110, 0]); }); X += 8; } });
  fs.writeFileSync(process.argv[3], Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`), px]));
}
