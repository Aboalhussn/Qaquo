// Hands and sleeves of the six toys, each another kind of thing: printed tin with ball joints, one glossy rubber glove, cotton string and paper tape, hammered copper
// over leather, turned wood, plush. Built once per toy out of the colours of ../cast/table.js. hand(B, P, low): the right one; the caller mirrors it for the left.
import { M, S, loft, lathe, ball, dome, ring, cord, cone, slab, melt, grow, patch, stitches, onSkin, join, badge, starPoints } from './kit.js';
import { FINGERS, REST, REST_INV, FORE, HAND, CUFF, UPPER, finger, ARM } from './bones.js';
import { KIND } from './skin.js';
import { Matrix4, Vector3 } from 'three';
const PI = Math.PI, T = (i, k) => REST[i * 3 + k], on = (i, k, m) => new Matrix4().multiplyMatrices(T(i, k), m), v = new Vector3();
const alloy = { rough: 0.3, metal: 1 };
export const FAT = { tin: 0.94, rubber: 1, paper: 0.92, copper: 0.95, wood: 0.96, plush: 1.12 }; // thickness of the fingers

// ---------- the soft hand: palm, ball of the thumb and four fingers grown together
function softHand(fat, { swell = 0, puff = 0, wrist = 0.030 } = {}) {
  const palm0 = slab(0.001, 0, -0.050, 0.053 + puff, 0.0255 + puff, 0.045 + puff, 0.024 + puff), thumb = cone(-0.017, -0.012, -0.022, FINGERS[0].at[0], FINGERS[0].at[1], FINGERS[0].at[2] - 0.004, 0.0275 + puff, 0.0235 * fat), heel = cone(0.022, -0.010, -0.022, 0.026, -0.009, -0.052, 0.024 + puff, 0.021 + puff), arm = cone(0, 0, 0.03, 0, 0, -0.02, wrist, wrist + 0.001);
  const palm = (x, y, z) => melt(melt(melt(palm0(x, y, z), thumb(x, y, z), 0.022), heel(x, y, z), 0.02), arm(x, y, z), 0.03);
  const fs = FINGERS.map((f, i) => { const seg = [0, 1, 2].map(k => { const a = v.set(0, 0, k ? 0 : 0.012).applyMatrix4(T(i, k)).toArray(), b = v.set(0, 0, -f.len[k]).applyMatrix4(T(i, k)).toArray(); return cone(...a, ...b, f.r[k] * fat, f.r[k + 1] * fat); }), knots = swell ? [1, 2].map(k => { const p = v.set(0, 0, 0).applyMatrix4(T(i, k)).toArray(); return cone(...p, p[0], p[1], p[2] - 0.0001, f.r[k] * fat + swell, f.r[k] * fat + swell); }) : null; return (x, y, z) => { let d = Math.min(seg[0](x, y, z), seg[1](x, y, z), seg[2](x, y, z)); if (knots) for (const g of knots) d = melt(d, g(x, y, z), 0.012); return d; }; });
  const f = (x, y, z) => { const p = palm(x, y, z); let d = p; for (const g of fs) d = Math.min(d, melt(p, g(x, y, z), 0.020)); return d; }; f.fingers = fs; f.palm = palm; return f;
}
// which bones move a point of the soft hand
function weigh(x, y, z, w) {
  let best = 9, bi = 0, s = 0; for (let i = 0; i < 4; i++) { v.set(x, y, z).applyMatrix4(REST_INV[i * 3]); const f = FINGERS[i], L = f.len[0] + f.len[1] + f.len[2], u = Math.min(L, Math.max(0, -v.z)), d = Math.hypot(v.x, v.y, v.z + u) / f.r[0]; if (d < best) { best = d; bi = i; s = -v.z; } }
  const f = FINGERS[bi], b = bi ? 0.012 : 0.014, a1 = f.len[0], a2 = a1 + f.len[1], over = best > 1.9 ? 0 : 1; const k0 = S(-b, b, s) * over, k1 = S(a1 - b, a1 + b, s), k2 = S(a2 - b, a2 + b, s);
  if (s < a1 - b) { w[0] = HAND; w[1] = 1 - k0; w[2] = finger(bi, 0); w[3] = k0; } else if (s < a2 - b) { w[0] = finger(bi, 0); w[1] = 1 - k1; w[2] = finger(bi, 1); w[3] = k1; } else { w[0] = finger(bi, 1); w[1] = 1 - k2; w[2] = finger(bi, 2); w[3] = k2; }
}
const BOX = [-0.158, -0.080, -0.232, 0.098, 0.056, 0.016];
const soft = (B, f, low, o) => B.add(grow(f, BOX, low ? 0.0148 : o.cell || 0.0092), null, { weigh, shade: f, ...o });
const near = (x, y, z, w) => weigh(x, y, z, w); // sewn on things move with the skin under them

// ---------- fingers and palms of hard parts
const links = f => { for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) f(i, k, FINGERS[i].len[k], FINGERS[i].r[k], FINGERS[i].r[k + 1], k === 2); };
const palmRings = (g = 0) => [[0.004, 0.026, 0.021, 2], [-0.002, 0.034, 0.025, 2.2], [-0.012, 0.042, 0.027, 2.5], [-0.034, 0.052, 0.029, 3], [-0.062, 0.0565, 0.028, 3.2], [-0.080, 0.056, 0.0255, 3.2], [-0.088, 0.052, 0.021, 3], [-0.091, 0.044, 0.014, 2.6]].map(([z, a, b, n]) => ({ z, rx: a + g, ry: b + g, n, y: -0.001 }));

const kinds = {
  tin(B, P, low) {
    const H = P.hand, s = low ? 6 : 10, paint = { rough: 0.3, metal: 0.15, kind: KIND.tin }, brass = { ...alloy, color: P.metal };
    B.add(loft(palmRings(), low ? 10 : 16), null, { color: H.palm, bone: HAND, ...paint }); // the box of the palm, and on it a shell with a rolled edge
    const shell = palmRings(0.0035).slice(1, 7); shell[5].z = -0.0845; B.add(loft([{ ...shell[0], rx: shell[0].rx - 0.004, ry: shell[0].ry - 0.004 }, ...shell, { ...shell[5], z: -0.0865, rx: shell[5].rx - 0.0035, ry: shell[5].ry - 0.0035 }], low ? 8 : 14, { from: -0.12, to: PI + 0.12 }), null, { color: H.back, bone: HAND, ...paint });
    B.add(badge(starPoints(0.0215, 0.0098), 0.0022), M(0.002, low ? 0.0335 : 0.0315, -0.047, 0.03, 0, 0), { color: P.accent, bone: HAND, rough: 0.28, metal: 0.25 });
    if (!low) { B.add(ring(0.0262, 0.0011, 18, 4), M(0.002, 0.0312, -0.047, PI / 2 + 0.03, 0, 0), { color: P.main, bone: HAND, ...paint }); for (const [x, z] of [[-0.033, -0.016], [0.033, -0.016], [-0.044, -0.077], [0.046, -0.077]]) B.add(dome(0.0042, 0.0032, 7), M(x, 0.0245 + (z < -0.05 ? 0.0005 : 0), z, PI / 2, 0, x < 0 ? 0.25 : -0.25), { ...brass, bone: HAND }); }
    links((i, k, L, a, b, end) => { const r = a * FAT.tin, q = b * FAT.tin, bone = finger(i, k), g = k ? 0.005 : 0.008;
      B.add(ball(r * (k ? 0.86 : 0.98), low ? 6 : 8, low ? 3 : 5), T(i, k), { color: H.joint, bone, rough: 0.22, metal: 0.1 }); if (!low) B.add(dome(r * 0.3, r * 0.2, 6), on(i, k, M((k ? 0.8 : 0.9) * r, 0, 0, 0, -PI / 2, 0)), { ...brass, bone });
      B.add(end ? lathe([[r * 0.72, -g + 0.001], [r * 0.99, -g - 0.0005], [r, -g - 0.003], [r * 0.92, -g - 0.0048], [r * 0.93, -L * 0.62], [q * 0.98, -L * 0.7], [q * 0.99, -L * 0.8], [q * 0.92, -L - q * 0.42], [q * 0.66, -L - q * 0.78], [q * 0.3, -L - q * 0.95], [0, -L - q]].filter((_, j) => !low || ![2, 6].includes(j)), s, { open: true }) : lathe([[r * 0.72, -g + 0.001], [r * 0.99, -g - 0.0005], [r, -g - 0.003], [r * 0.92, -g - 0.0048], [q * 0.92, -L + g + 0.0045], [q, -L + g + 0.003], [q * 0.99, -L + g + 0.0005], [q * 0.72, -L + g - 0.001]].filter((_, j) => !low || ![2, 5].includes(j)), s, { open: true }), T(i, k), { color: k === 1 ? P.main : H.tip, bone, ...paint }); });
    B.add(lathe([[0.024, 0.004], [0.028, 0.006], [0.028, 0.012], [0.024, 0.014]], s), null, { color: P.dark, bone: FORE, rough: 0.5 }); // the gap at the wrist
    gauntlet(B, H, s, low, paint, brass);
  },
  wood(B, P, low) {
    const H = P.hand, s = low ? 6 : 10, wood = { rough: 0.42, kind: KIND.wood }, paint = { rough: 0.3, kind: KIND.wood };
    B.add(loft(palmRings(), low ? 10 : 16), null, { color: H.back, bone: HAND, ...wood });
    B.add(loft(palmRings(0.0012).slice(2, 7), low ? 8 : 14, { from: PI + 0.35, to: PI * 2 - 0.35 }), null, { color: H.palm, bone: HAND, ...paint }); // the painted palm
    if (!low) for (const [r, c, h] of [[0.0215, P.main, 0.0010], [0.0150, P.accent, 0.0016], [0.0080, P.second, 0.0022]]) B.add(lathe([[r, 0.003], [r, -h * 0.4], [r * 0.93, -h], [0, -h]], 14, { open: true }), M(0.002, 0.0282, -0.046, PI / 2 + 0.02, 0, 0), { color: c, bone: HAND, ...paint }); // rings like on the top itself
    else B.add(lathe([[0.02, 0.002], [0.019, -0.001], [0, -0.0012]], 10, { open: true }), M(0.002, 0.0282, -0.046, PI / 2, 0, 0), { color: P.main, bone: HAND, ...paint });
    links((i, k, L, a, b, end) => { const r = a * FAT.wood, q = b * FAT.wood, bone = finger(i, k); // turned beads on a pin
      B.add(ball(r * 0.72, low ? 5 : 7, low ? 3 : 4), T(i, k), { color: H.joint, bone, rough: 0.5, kind: KIND.wood }); const g = k ? 0.0045 : 0.0065, z = u => -g - (L - 2 * g) * u;
      const bead = end ? [[r * 0.5, 0], [r * 0.92, 0.05], [r * 1.02, 0.3], [q * 1.02, 0.62]] : [[r * 0.5, 0], [r * 0.9, 0.05], [r * 1.02, 0.3], [r * 1.0, 0.5], [q * 1.0, 0.72], [q * 0.88, 0.95], [q * 0.5, 1]], pts = bead.map(([w, u]) => [w, z(u)]); if (end) pts.push([q * 0.97, -L - q * 0.1], [q * 0.82, -L - q * 0.52], [q * 0.5, -L - q * 0.84], [0, -L - q]);
      B.add(lathe(pts.filter((_, j) => !low || j !== 3), s, { open: true }), T(i, k), { color: end ? H.palm : H.back, bone, ...(end ? paint : wood) });
      if (!low && k < 2) B.add(ring(r * 1.005, 0.0013, 10, 3), on(i, k, M(0, 0, z(0.45))), { color: k ? P.accent : P.main, bone, ...paint }); });
    // cord round the wrist, with its end hanging
    const c = { color: H.cuff, bone: CUFF, rough: 0.85, kind: KIND.string, rest: 1.6 }; for (let i = 0; i < (low ? 2 : 4); i++) B.add(ring(0.0315 + (i & 1) * 0.0012, low ? 0.0075 : 0.0042, low ? 8 : 13, low ? 4 : 5, 0.9), M(0, 0, 0.007 + i * (low ? 0.012 : 0.0074), 0.12 * (i & 1 ? 1 : -1), 0.07 * (i - 1.5), 0), c);
    B.add(cord([[0.02, 0.027, 0.012], [0.026, 0.033, 0.006], [0.036, 0.028, -0.002], [0.042, 0.014, -0.004], [0.043, -0.002, 0.0]], 0.0034, low ? 4 : 6), null, c); if (!low) B.add(ball(0.0062, 7, 5), M(0.043, -0.004, 0), c);
    ribbed(B, P, H.cuff2, 0.036, 0.040, low);
  },
  rubber(B, P, low) {
    const H = P.hand, f = softHand(FAT.rubber, { swell: 0.0016 }), o = { rough: 0.16, kind: KIND.rubber };
    soft(B, f, low, { color: H.back, ...o, paint: (x, y, z, nx, ny, nz, c) => { if (ny < -0.2) c.multiplyScalar(1 - 0.12 * S(0.2, 0.8, -ny)); } });
    const drop = Array.from({ length: low ? 8 : 14 }, (_, i, n = low ? 8 : 14) => { const a = i / n * PI * 2, r = 0.0125 * (1 - Math.sin(a / 2) ** 0 * 0) ; const t = Math.abs(a - PI) / PI; return [Math.sin(a) * r * (0.72 + 0.28 * Math.cos(a)) * 1.15, -Math.cos(a) * r * 1.25 + (t < 0.2 ? 0 : 0)]; });
    const dy = onSkin(f, [0.002, 0.09, -0.046], [0, -1, 0]).y; B.add(badge(drop, 0.0030), M(0.002, dy + 0.0006, -0.046, 0.10, PI, 0), { color: P.second, bone: HAND, rough: 0.2 }); if (!low) B.add(ball(0.0036, 7, 4), M(-0.001, dy + 0.0032, -0.0415, 0, 0, 0, [1, 0.4, 1]), { color: H.cuff2, bone: HAND, rough: 0.2 });
    // the rolled white cuff
    const w = { bone: CUFF, rough: 0.24, kind: KIND.rubber }; B.add(loft([[0.002, 0.0295, 0.0285], [-0.002, 0.034, 0.0325], [-0.001, 0.0385, 0.0365], [0.006, 0.0415, 0.0395], [0.018, 0.0435, 0.0415], [0.030, 0.0445, 0.0425], [0.0345, 0.0425, 0.0405], [0.034, 0.037, 0.035]].map(([z, a, b]) => ({ z, rx: a, ry: b })), low ? 10 : 16, { open: true }), null, { color: H.cuff, ...w });
    B.add(ring(0.0432, 0.0021, low ? 10 : 16, 4, 0.955), M(0, 0, 0.0135), { color: H.cuff2, ...w });
    B.add(loft([[0.026, 0.034, 0.032], [0.05, 0.037, 0.035], [0.12, 0.044, 0.042], [0.2, 0.051, 0.049], [ARM.fore - 0.02, 0.052, 0.05]].map(([z, a, b]) => ({ z, rx: a, ry: b })), low ? 10 : 16, { open: true }), null, { color: P.sleeve.main, bone: FORE, rough: 0.28, kind: KIND.rubber });
    for (const z of low ? [0.12] : [0.105, 0.12]) B.add(ring(0.0435 + (z - 0.105) * 0.12, low ? 0.006 : 0.0034, low ? 8 : 14, 4, 0.955), M(0, 0, z), { color: P.sleeve.stripe, bone: FORE, rough: 0.35 });
    B.add(ball(0.063, low ? 8 : 14, low ? 5 : 8), M(0, 0, ARM.fore), { color: P.sleeve.joint, bone: FORE, rough: 0.08 }); upper(B, P.sleeve.main, 0.052, 0.06, low, { rough: 0.28, kind: KIND.rubber }, true);
  },
  paper(B, P, low) {
    const H = P.hand, f = softHand(FAT.paper, { wrist: 0.027 }), str = { rough: 0.9, kind: KIND.string }, tape = { rough: 0.62, kind: KIND.paper };
    soft(B, f, low, { color: H.back, ...str });
    const s = low ? 6 : 10; for (let i = 0; i < 4; i++) { const F = FINGERS[i], r = F.r[2] * FAT.paper + (low ? 0.0032 : 0.0016), q = F.r[3] * FAT.paper + (low ? 0.0032 : 0.0016), L = F.len[2]; // coloured finger tips
      B.add(lathe([[r - 0.002, -0.0005], [r, -0.002], [r, -L * 0.45], [q, -L], [q * 0.86, -L - q * 0.5], [q * 0.52, -L - q * 0.86], [0, -L - q]], s, { open: true }), T(i, 2), { color: H.tip, bone: finger(i, 2), rough: 0.5, kind: KIND.paper }); if (!low) B.add(ring(r + 0.0003, 0.0012, 10, 3), on(i, 2, M(0, 0, -0.0035)), { color: H.cuff2, bone: finger(i, 2), ...tape }); }
    // tape round single fingers and the palm, windings of string over the back
    const band = (i, k, u, w, c) => { const r = FINGERS[i].r[k] * FAT.paper + (low ? 0.0034 : 0.0015), z = -FINGERS[i].len[k] * u; B.add(lathe([[r - 0.002, z + w / 2 + 0.0005], [r, z + w / 2], [r, z - w / 2], [r - 0.002, z - w / 2 - 0.0005]], s, { open: true }), T(i, k), { color: c, bone: finger(i, k), ...tape }); if (!low) B.add(badge([[-0.0045, -w / 2], [0.0045, -w / 2 - 0.001], [0.0052, w / 2], [-0.004, w / 2 + 0.001]], 0.0012, 0.95), on(i, k, M(0.004, r, z)), { color: c, bone: finger(i, k), ...tape }); };
    band(1, 0, 0.62, 0.015, P.bows[1]); band(3, 1, 0.45, 0.012, H.cuff); band(0, 1, 0.5, 0.013, H.cuff2); band(2, 1, 0.5, 0.011, P.bows[4]);
    const wind = (z, tilt, yaw, c, r = 0.0021) => { const pts = []; for (let i = 0; i <= (low ? 8 : 14); i++) { const a = i / (low ? 8 : 14) * PI * 2, ca = Math.cos(a), sa = Math.sin(a), x = ca * 0.09, y = sa * 0.07, zz = z + sa * tilt + ca * yaw; pts.push(onSkin(f.palm, [x, y, zz], [-ca, -sa * 0.8, 0]).toArray()); } B.add(cord(pts, r, low ? 3 : 4, { round: false }), null, { color: c, bone: HAND, rough: 0.8, kind: KIND.string, rest: 2 }); };
    for (const [z, a, b, c] of low ? [[-0.05, 0, 0.018, P.main]] : [[-0.040, 0, 0.022, P.main], [-0.046, 0, 0.022, P.main], [-0.052, 0, 0.022, P.second], [-0.050, 0, -0.022, H.joint], [-0.056, 0, -0.022, H.joint]]) wind(z, a, b, c);
    if (!low) { B.add(patch(f, [0.0, 0.08, -0.046], [1, 0, 0.35], [0, -1, 0], 0.0135, 0.0105, 0.0042, { n: 5, rows: 2, seg: 12 }), null, { color: P.accent, bone: HAND, ...tape }); }
    B.add(cord([[0.030, 0.02, -0.03], [0.044, 0.026, -0.022], [0.054, 0.016, -0.012], [0.056, -0.004, -0.008], [0.050, -0.022, -0.002]], 0.0019, low ? 3 : 5), null, { color: H.back, bone: HAND, rough: 0.8 });
    fringe(B, P, low);
  },
  copper(B, P, low) {
    const H = P.hand, f = softHand(FAT.copper), lea = { rough: 0.72, kind: KIND.leather }, cu = { rough: 0.34, metal: 1, kind: KIND.hammered }, s = low ? 5 : 8;
    soft(B, f, low, { color: H.palm, cell: 0.0104, ...lea });
    // a shell on every link, one over the other, with a rolled lip
    links((i, k, L, a, b, end) => { const r = a * FAT.copper, q = b * FAT.copper, bone = finger(i, k), u = 0.0026, z1 = end ? -L - q * 0.25 : -L - 0.002, back = k ? 0.004 : 0.002; const R = [{ z: back, rx: r + u - 0.0014 }, { z: back - 0.001, rx: r + u }, { z: (z1 + back) / 2, rx: (r + q) / 2 + u + 0.0006 }, { z: z1 + 0.004, rx: q + u + 0.0007 }, { z: z1 + 0.0024, rx: q + u + 0.0022 }, { z: z1, rx: q + u + 0.0016 }, { z: z1 + 0.001, rx: q + 0.0002 }]; if (end) R.splice(3, 4, { z: -L - q * 0.1, rx: q + u }, { z: -L - q * 0.62, rx: q * 0.82 + u * 0.8 }, { z: -L - q * 0.98, rx: q * 0.42 + u * 0.5 }, { z: -L - q - u, rx: 0.001 });
      B.add(loft(R.filter((_, j) => j !== 2 && (!low || j !== 4)), s, { from: -0.25, to: PI + 0.25 }), T(i, k), { color: end ? H.tip : H.back, bone, ...cu }); if (!low && k < 2) for (const x of [-1, 1]) B.add(dome(0.0032, 0.0026, 6), on(i, k, M(x * (r + u) * 0.985, 0.001, back - 0.005, 0, x > 0 ? -PI / 2 : PI / 2, 0)), { ...alloy, color: P.accent, bone }); });
    const plate = palmRings(0.0052).slice(1, 7), last = plate[5]; B.add(loft([{ ...plate[0], rx: plate[0].rx - 0.003, ry: plate[0].ry - 0.003 }, ...plate, { ...last, z: -0.0895, rx: last.rx + 0.0022, ry: last.ry + 0.0022 }, { ...last, z: -0.092, rx: last.rx + 0.001, ry: last.ry + 0.001 }, { ...last, z: -0.090, rx: last.rx - 0.003, ry: last.ry - 0.003 }], low ? 8 : 13, { from: 0.24, to: PI - 0.24 }), null, { color: H.back, bone: HAND, ...cu });
    if (!low) { for (const [x, z] of [[-0.036, -0.016], [0.036, -0.016], [-0.050, -0.074], [0.051, -0.074]]) B.add(dome(0.0045, 0.0034, 7), M(x, 0.0258 + (z < -0.05 ? 0.0005 : 0), z, PI / 2, 0, x < 0 ? 0.3 : -0.3), { ...alloy, color: P.accent, bone: HAND }); for (const [r, c] of [[0.0165, P.accent], [0.0095, P.second]]) B.add(ring(r, 0.0016, 14, 4), M(0.001, 0.0332, -0.049, PI / 2, 0, 0), { ...alloy, rough: 0.4, color: c, bone: HAND }); B.add(dome(0.006, 0.004, 9), M(0.001, 0.0325, -0.049, PI / 2, 0, 0), { ...alloy, color: P.accent, bone: HAND }); }
    if (!low) B.add(stitches(f, [0.004, -0.08, -0.050], [1, 0, 0], [0, 1, 0], 0.036, 0.026, 16, 0.0066, 0.0012, { across: false, n: 3, seg: 3 }), null, { color: P.accent, weigh: near, rough: 0.8 });
    // leather cuff with a brass rim, then rings one over the other
    B.add(loft([[0.000, 0.030, 0.029], [-0.004, 0.036, 0.0345], [-0.001, 0.039, 0.037], [0.02, 0.042, 0.040], [0.040, 0.0455, 0.0435], [0.043, 0.044, 0.042], [0.042, 0.038, 0.036]].map(([z, a, b]) => ({ z, rx: a, ry: b })), low ? 9 : 15, { open: true }), null, { color: H.cuff, bone: CUFF, ...lea });
    for (const z of [0.001, 0.038]) B.add(ring(0.0398 + z * 0.14, 0.0025, low ? 9 : 15, 4, 0.955), M(0, 0, z), { ...alloy, color: H.cuff2, bone: CUFF }); if (!low) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; B.add(dome(0.0036, 0.003, 6), M(Math.cos(a) * 0.0425, Math.sin(a) * 0.0405, 0.0195, 0, 0, a).multiply(M(0, 0, 0, 0, -PI / 2, 0)), { ...alloy, color: H.cuff2, bone: CUFF }); }
    const n = low ? 2 : 4; for (let i = 0; i < n; i++) { const z = 0.036 + i * (ARM.fore - 0.03) / n, l = (ARM.fore - 0.03) / n + 0.008, r = 0.0385 + i * 0.05 / n * 0.5; B.add(loft([[z, r - 0.003], [z + 0.001, r], [z + l * 0.6, r + 0.0035], [z + l - 0.004, r + 0.005], [z + l - 0.001, r + 0.0056], [z + l, r + 0.003]].map(([q, a]) => ({ z: q, rx: a, ry: a * 0.96 })), low ? 8 : 14, { open: true }), null, { color: i & 1 ? P.sleeve.stripe : P.sleeve.main, bone: FORE, ...cu }); }
    B.add(ball(0.066, low ? 7 : 14, low ? 5 : 8), M(0, 0, ARM.fore), { ...alloy, color: P.sleeve.joint, bone: FORE }); upper(B, P.sleeve.main, 0.052, 0.062, low, cu, true);
  },
  plush(B, P, low) {
    const H = P.hand, f = softHand(FAT.plush, { puff: 0.003, wrist: 0.034 }), fur = { rough: 0.95, kind: KIND.plush }, felt = { rough: 0.85, kind: KIND.leather };
    soft(B, f, low, { color: H.back, ...fur });
    const thread = { color: P.thread, rough: 0.7 }, pad = (o, u, w, a, b, h, N, count, wgh) => { B.add(patch(f, o, u, w, a, b, h, { n: N, rows: low ? 1 : 3, seg: low ? 8 : 14 }), null, { color: H.palm, ...felt, weigh: wgh || near }); if (!low && count) B.add(stitches(f, o, u, w, a * 1.0, b * 1.0, count, 0.0072, 0.0011, { n: N, h: h * 0.6, seg: 3 }), null, { ...thread, weigh: wgh || near }); };
    pad([0.004, -0.09, -0.056], [1, 0, 0], [0, 1, 0], 0.035, 0.028, 0.004, 2.4, 16); // the pads of the palm and the finger tips
    for (let i = 0; i < 4; i++) { const m = T(i, 2), L = FINGERS[i].len[2], o = v.set(0, -0.045, -L * 0.75).applyMatrix4(m).toArray(), w = v.set(0, 1, 0).transformDirection(m).toArray(), u = v.set(1, 0, 0).transformDirection(m).toArray(), bone = finger(i, 2); B.add(patch(f.fingers[i], o, u, w, 0.0125, 0.0145, 0.003, { rows: low ? 1 : 2, seg: low ? 6 : 10 }), null, { color: H.palm, ...felt, bone }); if (!low) B.add(stitches(f.fingers[i], o, u, w, 0.0125, 0.0145, 6, 0.006, 0.0011, { h: 0.0018, seg: 3 }), null, { ...thread, bone }); }
    // a darned patch on the back, sewn on by hand, and the seam along the outer side
    const po = [0.012, 0.09, -0.052], pw = [0, -1, 0]; B.add(patch(f, po, [1, 0, 0.3], pw, 0.0225, 0.0205, 0.0036, { n: 6, rows: low ? 1 : 3, seg: low ? 8 : 16 }), null, { color: P.patch, bone: HAND, rough: 0.9, kind: KIND.knit });
    if (!low) { B.add(stitches(f, po, [1, 0, 0.3], pw, 0.0225, 0.0205, 14, 0.009, 0.0013, { n: 6, h: 0.0036, seg: 4 }), null, { ...thread, bone: HAND }); const seam = []; for (let i = 0; i <= 8; i++) seam.push(onSkin(f, [0.1, -0.002, -0.004 - i * 0.0098], [-1, 0, 0]).toArray()); B.add(cord(seam, 0.0016, 5), null, { color: H.joint, bone: HAND, rough: 0.9 }); }
    // a sweatband of the team, then bare plush
    B.add(loft([[0.000, 0.034, 0.033], [-0.005, 0.040, 0.0385], [-0.003, 0.0435, 0.042], [0.006, 0.0455, 0.044], [0.026, 0.047, 0.0455], [0.036, 0.0455, 0.044], [0.038, 0.041, 0.040]].map(([z, a, b]) => ({ z, rx: a, ry: b })), low ? 9 : 15, { open: true }), null, { color: H.cuff, bone: CUFF, rough: 0.9, kind: KIND.knit });
    for (const z of low ? [0.016] : [0.011, 0.021]) B.add(ring(0.0459, low ? 0.004 : 0.0022, low ? 9 : 15, 4, 0.967), M(0, 0, z), { color: H.cuff2, bone: CUFF, rough: 0.9 });
    B.add(loft([[0.03, 0.040, 0.039], [0.06, 0.044, 0.043], [0.12, 0.050, 0.048], [0.2, 0.055, 0.053], [ARM.fore, 0.057, 0.055], [ARM.fore + 0.045, 0.045, 0.044], [ARM.fore + 0.06, 0, 0]].map(([z, a, b]) => ({ z, rx: a, ry: b })), low ? 8 : 14, { open: true }), null, { color: P.sleeve.main, bone: FORE, ...fur }); if (!low) { const g = { pos: [], nor: [], idx: [] }; for (let i = 0; i < 8; i++) join(g, cord([[-0.006, 0.0425 + i * 0.0014, 0.06 + i * 0.02], [0, 0.0446 + i * 0.0013, 0.063 + i * 0.02], [0.006, 0.0425 + i * 0.0014, 0.066 + i * 0.02]], 0.0014, 3, { round: false })); B.add(g, null, { ...thread, bone: FORE }); }
    upper(B, P.sleeve.main, 0.055, 0.066, low, fur); B.add(loft([[0.13, 0.072], [0.128, 0.078], [0.2, 0.086], [ARM.upper, 0.09]].map(([z, a]) => ({ z, rx: a })), low ? 7 : 12, { open: true }), null, { color: P.sleeve.stripe, bone: UPPER, rough: 0.85, kind: KIND.knit });
  },
};
// ---------- sleeves
function upper(B, color, a, b, low, o, ball = false) { B.add(loft([...(ball ? [[0.028, a * 0.78], [0.034, a * 0.86], [0.05, a * 0.9]] : [[-0.02, a * 0.9], [0.02, a]]), [0.14, (a + b) / 2], [ARM.upper, b]].map(([z, r]) => ({ z, rx: r })), low ? 6 : 10, { open: true }), null, { color, bone: UPPER, ...o }); }
function gauntlet(B, H, s, low, paint, brass) { // the flared cuff of the tin hand and its red tube
  const k = low ? 9 : 15; B.add(lathe([[0.0255, 0.012], [0.030, 0.009], [0.0325, 0.012], [0.036, 0.026], [0.044, 0.046], [0.0525, 0.059], [0.0545, 0.0595], [0.0545, 0.0625], [0.052, 0.063], [0.040, 0.050]], k, { open: true }), null, { color: H.cuff, bone: CUFF, ...paint }); B.add(ring(0.0536, 0.0026, k, 4), M(0, 0, 0.061), { color: H.cuff2, bone: CUFF, ...paint, kind: 0 }); B.add(lathe([[0.0335, 0.0145], [0.0355, 0.015], [0.0385, 0.0262], [0.0365, 0.0275]], k, { open: true }), null, { color: H.back, bone: CUFF, ...paint });
  if (!low) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2; B.add(dome(0.0033, 0.0026, 6), M(Math.cos(a) * 0.0447, Math.sin(a) * 0.0447, 0.046, 0, 0, a).multiply(M(0, 0, 0, 0.0, -PI / 2 - 0.55, 0)), { ...brass, bone: CUFF }); }
  const r = z => 0.031 + (z - 0.03) * 0.085; B.add(lathe([[r(0.03), 0.03], [r(0.1), 0.1], [r(0.2), 0.2], [r(0.225), 0.225], [r(0.225) - 0.006, 0.23]], k, { open: true }), null, { color: H.cuff, bone: FORE, ...paint }); const st = (z, w, u, c) => B.add(lathe([[r(z) - 0.001, z], [r(z) + u, z + 0.001], [r(z + w) + u, z + w - 0.001], [r(z + w) - 0.001, z + w]], k, { open: true }), null, { color: c, bone: FORE, ...paint });
  st(0.105, 0.034, 0.0016, H.back); if (!low) { st(0.099, 0.0055, 0.0026, H.cuff2); st(0.1395, 0.0055, 0.0026, H.cuff2); }
  B.add(ball(0.056, low ? 6 : 10, low ? 4 : 6), M(0, 0, ARM.fore), { ...brass, bone: FORE }); upper(B, H.cuff, 0.046, 0.056, low, paint, true);
}
function ribbed(B, P, stripe, a, b, low) { // hoodie sleeve: ribbed cuff, soft folds, a stripe
  const k = low ? 9 : 24, cloth = { rough: 0.92, kind: KIND.knit }, z0 = 0.034; B.add(loft([[z0 + 0.004, a - 0.005], [z0, a - 0.001], [z0 + 0.002, a + 0.002], [z0 + 0.016, a + 0.0045], [z0 + 0.032, a + 0.003], [z0 + 0.036, a - 0.001]].map(([z, r]) => ({ z, rx: r, ry: r * 0.95, wave: low ? null : [12, 0.03] })), k, { open: true }), null, { color: P.sleeve.main, bone: CUFF, ...cloth });
  B.add(ring(a + 0.0052, 0.0028, low ? 9 : 15, 4, 0.95), M(0, 0, z0 + 0.0165), { color: stripe, bone: CUFF, ...cloth });
  B.add(loft([[0.062, 0.036], [0.066, 0.045], [0.076, 0.0525], [0.092, 0.0515], [0.106, 0.0555], [0.13, 0.0545], [0.15, 0.0585], [0.2, 0.058], [ARM.fore, 0.062], [ARM.fore + 0.05, 0.05], [ARM.fore + 0.065, 0]].map(([z, r], i) => ({ z, rx: r, ry: r * 0.95, x: i & 1 ? 0.0012 : -0.0012 })), low ? 8 : 14, { open: true }), null, { color: P.sleeve.main, bone: FORE, ...cloth, paint: (x, y, z, nx, ny, nz, c) => { if (nz > 0.25 || nz < -0.35) c.multiplyScalar(0.8); } });
  B.add(loft([[0.1545, 0.0588], [0.155, 0.0602], [0.172, 0.0606], [0.1725, 0.0588]].map(([z, r]) => ({ z, rx: r, ry: r * 0.95 })), low ? 8 : 14, { open: true }), null, { color: P.sleeve.stripe, bone: FORE, ...cloth }); upper(B, P.sleeve.main, 0.06, 0.07, low, cloth);
}
function fringe(B, P, low) { // folded tissue paper over bamboo
  const n = low ? 6 : 12, st = (z0, z1, r0, r1, c, bone) => B.add(loft([[z0 + 0.003, r0 - 0.003], [z0, r0], [(z0 + z1) / 2, (r0 + r1) / 2], [z1, r1], [z1 + 0.0005, r1 - 0.0025], [(z0 + z1) / 2, (r0 + r1) / 2 - 0.004]].map(([z, r], i) => ({ z, rx: r, ry: r, wave: [n / 2, 0.035 + 0.085 * (i > 0 && i < 5 ? i / 3 : 1)] })), n * 2, { open: true }), null, { color: c, bone, rough: 0.62, kind: KIND.paper, paint: (x, y, z, nx, ny, nz, col) => { const a = Math.cos(Math.atan2(y, x) * n / 2); col.multiplyScalar(0.8 + 0.22 * a); } });
  B.add(lathe([[0.0265, -0.006], [0.0295, -0.004], [0.0305, 0.004], [0.0295, 0.012], [0.027, 0.014]], low ? 9 : 16, { open: true }), null, { color: P.hand.cuff2, bone: CUFF, rough: 0.6, kind: KIND.paper });
  st(0.004, 0.044, 0.0275, 0.050, P.hand.cuff, CUFF); st(0.030, 0.076, 0.030, 0.051, P.sleeve.stripe, CUFF); if (!low) st(0.060, 0.106, 0.031, 0.051, P.hand.cuff2, FORE);
  const wood = { color: P.sleeve.joint, bone: FORE, rough: 0.45, kind: KIND.wood }; B.add(lathe([[0.022, 0.0], [0.021, 0.09], [0.0215, 0.138], [0.0245, 0.142], [0.0245, 0.146], [0.0215, 0.15], [0.022, ARM.fore], [0.026, ARM.fore + 0.006], [0.02, ARM.fore + 0.02], [0, ARM.fore + 0.022]], low ? 8 : 12, { open: true }), null, wood); if (!low) for (let i = 0; i < 3; i++) B.add(ring(0.0235, 0.0021, 10, 4), M(0, 0, 0.17 + i * 0.0042, 0.05, 0, 0), { color: P.hand.back, bone: FORE, rough: 0.8 });
  upper(B, P.sleeve.main, 0.03, 0.07, low, { rough: 0.62, kind: KIND.paper });
}
export const buildHand = (B, P, low) => (kinds[P.hand.kind] || kinds.rubber)(B, P, low);
