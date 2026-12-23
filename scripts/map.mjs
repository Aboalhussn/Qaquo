// Prints map facts and draws a top view as SVG: node scripts/map.mjs out.svg
import { writeFileSync } from 'node:fs';
import * as L from '../shared/layout.js';
const T = L.TRACK; let m = 0; for (const c of T.curv) m = Math.max(m, Math.abs(c));
let slope = 0; for (let i = 0; i < T.N; i++) slope = Math.max(slope, Math.abs(T.y[(i + 1) % T.N] - T.y[i]) / T.ds);
let close = [Infinity]; for (let i = 0; i < T.N; i++) for (let j = i + 45; j < T.N - 45 + Math.min(45, i); j++) { const d = Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]); if (d < close[0]) close = [d, T.x[i], T.z[i]]; }
console.log('lap', T.length.toFixed(0), 'min radius', (1 / m).toFixed(1), 'max slope', slope.toFixed(3), 'closest stretches', close.map(v => v.toFixed(0)), 'bridges', JSON.stringify(L.BRIDGES));
for (const id of L.AREA_IDS) console.log(id, JSON.stringify(L.roadRanges(id).map(r => r.map(Math.round))));
let worst = 0; for (let i = 0; i < T.N; i++) for (const d of [-T.wall, 0, T.wall]) { const p = T.at(i * T.ds, d); worst = Math.max(worst, L.terrainY(p.x, p.z) - p.y); } console.log('ground above road by at most', worst.toFixed(2));
if (process.argv[2]) {
  const col = { city: '#9aa', oldtown: '#db8', meadow: '#8c4', mountain: '#a99', forest: '#4a4' }; let s = '';
  for (let z = L.WORLD.minZ; z < L.WORLD.maxZ; z += 10) for (let x = L.WORLD.minX; x < L.WORLD.maxX; x += 10) { const g = L.groundAt(x + 5, z + 5); s += `<rect x="${x}" y="${z}" width="10" height="10" fill="${g.surface === 'water' ? '#39c' : col[L.areaAt(x + 5, z + 5)]}" fill-opacity="${Math.min(1, 0.35 + g.y / 70)}"/>`; }
  s += `<polygon points="${[...T.x].map((x, i) => x + ',' + T.z[i]).join(' ')}" fill="none" stroke="#223" stroke-width="15"/><circle cx="${T.x[0]}" cy="${T.z[0]}" r="8" fill="red"/>`;
  writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-400 -390 880 760" width="1100" height="950"><rect x="-400" y="-390" width="880" height="760" fill="#fff"/>${s}</svg>`);
}
