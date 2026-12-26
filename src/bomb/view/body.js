// The rest of the own body: legs with big shoes and the front of the trunk, for slides, high jumps and looking down.
// Leg bones: thigh from the hip along -Z to the knee, shin from the knee along -Z to the ankle, foot: ankle at the origin, toes along -Z, sole at y = -SOLE.
import { M, loft, lathe, ball, ring, cord, dome, badge, starPoints } from './kit.js';
import { THIGH, SHIN, FOOT, TORSO, LEGS } from './bones.js';
import { KIND } from './skin.js';
export const SOLE = 0.10;
const alloy = { rough: 0.3, metal: 1 }, W = 0.066;
const LEG = { tin: { rough: 0.3, metal: 0.15, kind: KIND.tin }, glass: { rough: 0.12, kind: 0 }, bamboo: { rough: 0.45, kind: KIND.wood }, copper: { rough: 0.34, metal: 1, kind: KIND.hammered }, wood: { rough: 0.42, kind: KIND.wood }, plush: { rough: 0.95, kind: KIND.plush } };
export function buildLeg(B, P, low) {
  const L = P.leg, o = LEG[L.kind] || LEG.wood, s = low ? 5 : 9, thin = L.kind === 'bamboo' ? 0.62 : L.kind === 'plush' ? 1.25 : 1, r = 0.05 * thin, T = LEGS.thigh, N = LEGS.shin;
  B.add(lathe([[r * 1.25, 0.03], [r * 1.35, -0.04], [r * 1.15, -T * 0.6], [r, -T + 0.03], [r * 0.8, -T + 0.01]], s), null, { color: L.main, bone: THIGH, ...o });
  B.add(ball(r * 1.12, s, low ? 3 : 6), M(0, 0, 0), { color: L.joint, bone: SHIN, ...(L.kind === 'tin' || L.kind === 'copper' ? alloy : L.kind === 'glass' ? { rough: 0.08 } : o) });
  B.add(lathe([[r * 0.8, -0.02], [r * 1.02, -0.05], [r * 1.12, -N * 0.4], [r * 0.92, -N * 0.75], [r * 0.85, -N]], s), null, { color: L.main, bone: SHIN, ...o });
  for (const z of low ? [0.42] : [0.36, 0.46]) B.add(ring(r * 1.11, low ? 0.012 : 0.0075, low ? 6 : 10, low ? 3 : 4), M(0, 0, -N * z, 0, 0, 0, [1, 1, 1.5]), { color: L.stripe, bone: SHIN, rough: 0.5, kind: o.kind === KIND.plush ? KIND.knit : 0 });
  // sock, shoe, sole, laces
  const H = P.shoe, c = low ? 7 : 12, y = -0.034; B.add(lathe([[r * 0.95, -N + 0.09], [r * 1.12, -N + 0.085], [r * 1.15, -N + 0.05], [r * 1.0, -N]], s, { open: true }), null, { color: L.kind === 'bamboo' ? P.hand.cuff2 : H.second, bone: SHIN, rough: 0.9, kind: KIND.knit });
  const up = [[0.092, 0.03, 0.05, 0.004], [0.082, 0.054, 0.062, 0.006], [0.05, 0.066, 0.075, 0.012], [0.0, 0.070, 0.080, 0.016], [-0.05, 0.073, 0.064, 0.000], [-0.10, 0.080, 0.052, -0.010], [-0.150, 0.084, 0.050, -0.012], [-0.195, 0.078, 0.046, -0.014], [-0.225, 0.058, 0.036, -0.020], [-0.240, 0.026, 0.020, -0.026]];
  if (low) up.splice(3, 1), up.splice(6, 1); B.add(loft(up.map(([z, a, b, h]) => ({ z, rx: a, ry: b, y: y + h, n: 2.4 })), c), null, { color: H.main, bone: FOOT, rough: 0.42, kind: KIND.leather, rest: 0.7 });
  { const t = [[-0.166, 0.0845, 0.0515, -0.0125], [-0.169, 0.0868, 0.0535, -0.0125], [-0.195, 0.0805, 0.0490, -0.014], [-0.222, 0.0645, 0.0405, -0.019], [-0.238, 0.042, 0.030, -0.024], [-0.2465, 0.012, 0.012, -0.029]]; B.add(loft(t.map(([z, a, b, h]) => ({ z, rx: a, ry: b, y: y + h, n: 2.4 })), low ? 6 : 12, { from: -0.35, to: Math.PI + 0.35 }), null, { color: H.toe, bone: FOOT, rough: 0.28, kind: KIND.rubber }); }
  const sole = (g, y0, h) => [[0.104, 0.05], [0.098, 0.066], [0.04, 0.077], [-0.05, 0.080], [-0.15, 0.092], [-0.205, 0.086], [-0.243, 0.060], [-0.256, 0.03]].map(([z, a], i) => ({ z: z + (i ? 0 : g) - (i === 7 ? g : 0), rx: a + g, ry: h * (i === 0 || i === 7 ? 0.75 : 1), y: y0, n: 3.4 }));
  B.add(loft(sole(0, -SOLE + 0.024, 0.024), c), null, { color: H.sole, bone: FOOT, rough: 0.6 }); if (!low) { B.add(loft(sole(0.0022, -SOLE + 0.029, 0.0042), c), null, { color: H.main, bone: FOOT, rough: 0.4 });
    // the seam where the upper opens, and a heel tab
    B.add(cord([[-0.052, 0.012, -0.112], [-0.030, 0.022, -0.122], [0, 0.0265, -0.126], [0.030, 0.022, -0.122], [0.052, 0.012, -0.112]], 0.0030, 4, { soft: 6 }), null, { color: H.second, bone: FOOT, rough: 0.6 }); B.add(loft([{ z: 0.094, rx: 0.020, ry: 0.040, y: 0.0 }, { z: 0.100, rx: 0.019, ry: 0.038, y: 0.0 }, { z: 0.103, rx: 0.014, ry: 0.030, y: 0.0 }].reverse().map(k => ({ ...k, n: 3 })), 10), null, { color: H.toe, bone: FOOT, rough: 0.4 }); }
  B.add(ring(0.054, 0.014, low ? 6 : 12, low ? 4 : 5, 1), M(0, 0.042, 0.012, Math.PI / 2 + 0.15, 0, 0), { color: H.second, bone: FOOT, rough: 0.9, kind: KIND.knit }); // padded collar
  if (low) { B.add(cord([[-0.05, 0.012, -0.07], [0, 0.03, -0.07], [0.05, 0.012, -0.07]], 0.009, 4), null, { color: H.lace, bone: FOOT, rough: 0.8 }); return; }
  for (let i = 0; i < 3; i++) { const z = -0.035 - i * 0.026, h = 0.040 - i * 0.0085, w = 0.036; B.add(cord([[-w, h - 0.014, z], [-w * 0.5, h - 0.0005, z - 0.004], [0, h + 0.0035, z - 0.006], [w * 0.5, h - 0.0005, z - 0.004], [w, h - 0.014, z]], 0.0056, 3), null, { color: H.lace, bone: FOOT, rough: 0.8, kind: KIND.string }); }
  for (const x of [-1, 1]) B.add(cord([[0, 0.049, -0.022], [x * 0.022, 0.066, -0.020], [x * 0.043, 0.057, -0.026], [x * 0.032, 0.045, -0.032], [0, 0.047, -0.026]], 0.0048, 3), null, { color: H.lace, bone: FOOT, rough: 0.8, kind: KIND.string });
  B.add(badge(starPoints(0.024, 0.0115), 0.003), M(0.0745, -0.026, 0.0, 0, 0, -Math.PI / 2, 1), { color: H.second, bone: FOOT, rough: 0.4 });
}
// The trunk as its owner sees it from above: chest towards -Z, neck at the origin
export function buildTrunk(B, P, low) {
  const k = P.hand.kind, big = k === 'copper' || k === 'plush' || k === 'rubber' ? 1.18 : 1, o = { tin: LEG.tin, copper: LEG.copper, wood: { rough: 0.92, kind: KIND.knit }, plush: { rough: 0.85, kind: KIND.knit }, paper: { rough: 0.62, kind: KIND.paper }, rubber: { rough: 0.28, kind: KIND.rubber } }[k] || LEG.wood, main = k === 'plush' ? P.second : P.main;
  const g = [[-0.10, 0.09, 0.06], [-0.16, 0.15, 0.10], [-0.30, 0.18 * big, 0.13 * big], [-0.44, 0.185 * big, 0.15 * big], [-0.56, 0.16 * big, 0.13 * big], [-0.64, 0.11, 0.09]].map(([z, a, b]) => ({ z, rx: a, ry: b, n: 2.3 })); B.add(loft(g, low ? 7 : 14), M(0, 0, 0, -Math.PI / 2, 0, 0), { color: main, bone: TORSO, rest: 0.5, ...o });
  B.add(ring(0.178 * big, 0.016, low ? 7 : 14, 4, 0.80), M(0, -0.40, 0, Math.PI / 2, 0, 0), { color: k === 'plush' ? P.accent : P.accent, bone: TORSO, rough: 0.4 });
}
// a little tin with a ring, held in the fist: smoke
export function buildCan(B, low, bone) { const s = low ? 6 : 10, a = M(0, -0.054, -0.084, 0, Math.PI / 2, 0); for (const [z0, z1, r, color, metal] of [[0.055, -0.092, 0.0285, 0x6b4be0, 0.3], [0.060, 0.050, 0.030, 0xd7dbe4, 1], [-0.088, -0.098, 0.030, 0xd7dbe4, 1], [-0.070, -0.080, 0.0292, 0xfff3da, 0.1]].slice(0, low ? 2 : 4)) B.add(lathe([[0, z0], [r * 0.94, z0], [r, z0 - 0.002], [r, z1 + 0.002], [r * 0.94, z1], [0, z1]], s, { open: true }), a, { color, bone, rough: 0.3, metal }); }
export { W as HIP };
