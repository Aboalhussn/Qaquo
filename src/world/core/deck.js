// The body of a bridge: the road itself comes from road.js. Slab, side beams and pillars down to the ground, none of them on a road below.
import { G } from './kit.js';
// k = Kit, [s0, s1] = metres along the lap. o: { beam, under, pillar, pillarDark, gap, thick, wide, round, rail(s0, s1) }
export function buildDeck(k, [s0, s1], { beam = 0xa8764c, under = 0x6f452c, pillar = 0x7d5238, pillarDark = 0x4d3322, gap = 12, thick = 1.1, r = 0.55, step = 4, brace = true } = {}) {
  const T = k.T, W = T.wall + 0.9, L = k.L, y0 = 0.02;
  k.along(s0, s1, [[-W, -0.75], [W, -0.75]].reverse().map(([d, y]) => [d, y - thick + 0.75]).reverse(), under, { step, cast: true });                                      // from below
  k.along(s0, s1, [[W, -thick], [W, y0], [T.wall + 0.1, y0]], beam, { step }); k.along(s0, s1, [[-T.wall - 0.1, y0], [-W, y0], [-W, -thick]], beam, { step });
  const below = (x, z, s, m) => { for (let i = 0; i < T.N; i++) if (Math.abs(T.wrap(i * T.ds - s)) > 40 && Math.hypot(T.x[i] - x, T.z[i] - z) < T.wall + m) return true; return false; }; // another stretch of road under here
  for (let s = s0 + gap / 2; s < s1; s += gap) {
    const mid = T.at(s); k.add(G.box(W * 2, 0.6, 0.9, under), mid.x, mid.y - thick - 0.6, mid.z, mid.h);
    for (const e of [1, -1]) {
      const p = T.at(s, e * (W - 0.8)), foot = L.terrainY(p.x, p.z) - 1.2, high = p.y - thick - foot; if (high < 0.8) continue;
      if (below(p.x, p.z, s, 1.8)) continue;
      k.add(G.cyl(r * 1.1, r, high, 8, pillar, pillarDark), p.x, foot, p.z);
      if (brace && high > 4 && !below(mid.x, mid.z, s, W + 2)) k.add(G.box(W * 1.7, 0.35, 0.3, pillar), mid.x, foot + high * 0.55, mid.z, mid.h, 'solid', { rz: e * 0.12 });
    }
  }
}
