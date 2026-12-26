import * as THREE from 'three';
import { Kit, G } from './kit.js';
import { PAL } from './palette.js';
// Asphalt, edge lines, dashes, kerbs in bends, start line and gantry. Areas add their own barriers and roadside.
// look: other colours for another track (src/world/tracks/*/index.js `look.road`). start: false = the track builds its own gate.
export function buildRoad(mats, quality, lay, look = {}) {
  const C = { asphalt: PAL.asphalt, line: PAL.line, shoulder: PAL.shoulder, kerbA: PAL.kerbA, kerbB: PAL.kerbB, dash: PAL.line, gate: PAL.violet, gateDark: PAL.navy, gateFoot: PAL.yellow, start: true, ...look }, k = new Kit('road', mats, quality, lay); k.open = true; const T = k.T, H = T.half, W = T.wall, len = T.length, o = { mat: 'road', step: 4, cast: false };
  k.along(0, len, [[W + 1.6, -0.7], [W, -0.02], [H, 0]], 0, { ...o, colors: [C.shoulder, C.shoulder] });
  k.along(0, len, [[H, 0], [H - 0.35, 0.01], [H - 0.65, 0.01], [0, 0.03]], 0, { ...o, colors: [C.asphalt, C.line, C.asphalt] });
  k.along(0, len, [[0, 0.03], [-H + 0.65, 0.01], [-H + 0.35, 0.01], [-H, 0]], 0, { ...o, colors: [C.asphalt, C.line, C.asphalt] });
  k.along(0, len, [[-H, 0], [-W, -0.02], [-W - 1.6, -0.7]], 0, { ...o, colors: [C.shoulder, C.shoulder] });
  if (C.dash !== null) k.along(0, len, [[0.16, 0.05], [-0.16, 0.05]], C.dash, { ...o, step: 3, gaps: s => s % 12 > 5 });
  const bend = s => { const i = Math.floor(s / T.ds) % T.N; let c = 0; for (let j = -6; j <= 6; j += 3) c = Math.max(c, Math.abs(T.curv[(i + j + T.N) % T.N])); return c > 0.017; };
  for (const g of [1, -1]) { const pr = [[g * (H + 1), 0.02], [g * (H + 0.85), 0.13], [g * (H + 0.1), 0.1], [g * H, 0.02]]; k.along(0, len, g > 0 ? pr : pr.reverse(), (s, n) => (n % 2 ? C.kerbA : C.kerbB), { ...o, step: 2, gaps: s => !bend(s) }); }
  // chequered start line
  const p = T.at(0); for (let r = 0; r < 3; r++) for (let c = 0; c < 14; c++) { const q = T.at(r * 1.05, -H + 0.7 + (c + 0.5) * ((T.width - 1.4) / 14)); k.add(G.box((T.width - 1.4) / 14, 0.02, 1.05, (r + c) % 2 ? PAL.navy : PAL.white), q.x, q.y + 0.045, q.z, q.h, 'road', { cast: false }); }
  if (!C.start) return k;
  // start gantry
  for (const g of [1, -1]) { const q = T.at(1, g * (W + 0.6)); k.add(G.round(1.1, 7.4, 1.1, 0.12, C.gate, C.gateDark), q.x, q.y - 0.3, q.z, q.h); k.add(G.round(1.7, 0.9, 1.7, 0.15, C.gateFoot), q.x, q.y - 0.2, q.z, q.h); k.solid(q.x, q.z, 1.5, 1.5, q.h, q.y, 7); }
  const m = T.at(1); k.add(G.round(W * 2 + 3, 2.2, 1.3, 0.25, C.gate, C.gateDark), m.x, m.y + 6.2, m.z, m.h);
  for (let i = 0; i < 24; i++) { const d = -W + 0.5 + i * ((W * 2 - 1) / 23), q = T.at(1, d); for (const f of [-0.68, 0.68]) k.add(G.box(0.72, 0.36, 0.06, i % 2 ? PAL.white : PAL.navy), q.x + Math.sin(m.h) * f, q.y + 6.35, q.z + Math.cos(m.h) * f, m.h, 'solid', { cast: false }); }
  return k;
}
