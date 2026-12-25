// Clay for the painters' heads: a signed distance field built from soft bars and balls. Head space: chin at y 0, skull top near 0.32, f = towards the front, metres.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bell = (x, s) => Math.exp(-((x / s) ** 2)), D = Math.PI / 180;
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, c, r) => { const X = x - c[0], Y = y - c[1], Z = z - c[2], k0 = Math.hypot(X / r[0], Y / r[1], Z / r[2]), k1 = Math.hypot(X / (r[0] * r[0]), Y / (r[1] * r[1]), Z / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
export const seg = (x, y, z, a, b, ra, rb = ra) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2], t = clamp((X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return Math.hypot(X - dx * t, Y - dy * t, Z - dz * t) - (ra + (rb - ra) * t); };
export const grad = (F, p, e = 4e-4) => { const [x, y, z] = p, g = [F(x + e, y, z) - F(x - e, y, z), F(x, y + e, z) - F(x, y - e, z), F(x, y, z + e) - F(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map(v => v / l); };
export const project = (F, p, n = 6, max = 0.006) => { p = [...p]; for (let i = 0; i < n; i++) { const d = clamp(F(...p), -max, max); if (Math.abs(d) < 2e-5) break; const g = grad(F, p); for (let k = 0; k < 3; k++) p[k] -= g[k] * d * 0.95; } return p; };
export const march = (F, o, d, t0 = 0.3) => { let t = t0; for (let i = 0; i < 90; i++) { const v = F(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (v < 3e-5) break; t -= v * 0.8; if (t < 0.01) break; } return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; };

// ---- one person's head. S = the person (shape), E = the mood. Returns the field and the curves of lids, mouth and brows.
export function head(S, E) {
  const s = { ...BASE, ...S }, m = { ...s.mouth, ...E.mouth }, R = s.eyeR, C = [s.eyeX, s.eyeY, s.eyeF], jd = E.jaw || 0, ck = (E.cheek || 0) + (s.smileCheek || 0), J = s.jawW, ch = s.chin, sy = s.faceY || 0;
  const jawA = [0.071 * J, s.jawY, -0.002], jawB = [0.03 * ch.w, 0.026 - jd + ch.y, 0.066 + ch.f];
  const T = s.tip, nw = s.noseW, nl = s.noseY, br = s.bridge, brD = E.browIn || 0, brO = E.browOut || 0;
  // everything but lids and lips
  const base = (x, y, f) => {
    const ax = Math.sqrt(x * x + 9e-6); let d = ell(ax, y, f, [0, 0.198, -0.012], [0.1195 * s.wide, 0.119 * s.high, 0.124]);
    d = smin(d, ell(ax, y, f, [0, 0.113, 0.009], [0.1025 * s.faceW, 0.086, 0.0955]), 0.05);
    d = smin(d, seg(ax, y, f, jawA, jawB, 0.024 * s.jawR, 0.02), 0.045);
    d = smin(d, ell(ax, y, f, [0, 0.0245 - jd + ch.y, 0.078 + ch.f], [0.028 * ch.w, 0.0235, 0.0235]), 0.03);
    d = smin(d, ell(ax, y, f, [0, 0.058 - jd * 0.4, 0.076 + s.muzzle], [0.037, 0.03, 0.026]), 0.034);
    d = smin(d, ell(ax, y, f, [0.054 * s.faceW, 0.08 + ck * 0.008 + s.cheekY, 0.063 + ck * 0.0035], [0.033 * s.cheek, 0.028 * s.cheek, 0.032 * s.cheek]), 0.045);
    d = smin(d, ell(ax, y, f, [0.079 * s.faceW, 0.113, 0.04], [0.024, 0.018, 0.034]), 0.03); // cheekbone
    d = smin(d, ell(ax, y, f, [0, 0.215, 0.066], [0.07, 0.05, 0.045]), 0.05); // forehead
    d = smax(d, -ell(ax, y, f, [0.15 * s.wide, 0.168, 0.066], [0.036, 0.04, 0.05]), 0.03); // temple
    const by = 0.171 + s.browY; d = smin(d, seg(ax, y, f, [0.016, by - 0.004 + brD * 0.6, 0.097 + s.ridge], [0.07, by + 0.001 + brO * 0.6, 0.074 + s.ridge], 0.0125, 0.0105), 0.024);
    d = smax(d, -ell(ax, y, f, [C[0] - 0.001, C[1] + 0.001, C[2] + 0.0475], [0.036, 0.027, 0.024]), 0.022); // socket
    d = smax(d, -ell(ax, y, f, [0.027, C[1] + 0.002, C[2] + 0.046], [0.009, 0.013, 0.012]), 0.02); // beside the bridge
    // nose
    d = smin(d, seg(ax, y, f, [0, 0.157, 0.09 + br * 0.6], [0, nl + 0.012, T.f - 0.0105], 0.0088 * s.bridgeW, 0.0092 * nw), 0.016);
    let n = ell(ax, y, f, [0, nl + T.up, T.f - 0.0105], [0.0132 * T.r * Math.sqrt(nw), 0.0112 * T.r, 0.0122 * T.r]);
    n = smin(n, ell(ax, y, f, [0.0118 * nw, nl - 0.0025, T.f - 0.024], [0.0082 * s.wing, 0.0082 * s.wing, 0.0118]), 0.0065);
    d = smin(d, n, 0.0085);
    { const X = (ax - 0.0061 * nw) / 0.0036, Y = (y - nl + 0.0098) / 0.0042, Z = (f - T.f + 0.0185) / 0.0062; d += 0.0032 * Math.exp(-(X * X + Y * Y + Z * Z)); } // nostril
    { const a = nl - 0.0165, b = m.y + m.lu + 0.0025 + (m.gu || 0); d += 0.0014 * bell(ax, 0.0036) * sm(b - 0.002, b + 0.003, y) * sm(a + 0.004, a - 0.003, y) * sm(0.08, 0.1, f); } // philtrum
    { const q = m.y - m.ll - (m.gl || 0) - jd * 1.2 - 0.0088; d += 0.0017 * bell(ax, 0.015) * bell(y - q, 0.0045) * sm(0.05, 0.08, f); } // under the lower lip
    d = smin(d, seg(ax, y, f, [0, 0.075, -0.026], [0, -0.07, -0.036], 0.047 * s.neckW, 0.042 * s.neckW), 0.016); // neck
    return d;
  };
  // mouth curves: t = 0 middle .. 1 corner, g = +1 upper, -1 lower
  const mw = m.w, tau = t => Math.sqrt(Math.max(0, 1 - t * t)), my = t => m.y - jd * 0.35 + m.c * Math.pow(Math.abs(t), 2.15) + (m.bow || 0) * bell(t, 0.3) , gap = (t, g) => g > 0 ? (m.gu || 0) * Math.pow(tau(t), 0.9) : ((m.gl || 0) + jd * 0.9) * Math.pow(1 - Math.pow(Math.abs(t), m.sq || 2.4), 0.8), LH = (t, g) => (g > 0 ? m.lu * (0.82 + 0.22 * bell(Math.abs(t) - 0.24, 0.2)) : m.ll) * Math.pow(tau(t), g > 0 ? 0.75 : 0.62) + 0.0007;
  const F0 = [], NF = 24; for (const g of [1, -1]) { const a = []; for (let i = 0; i <= NF + 4; i++) { const t = i / NF, q = Math.min(1, t), y = my(q) + g * gap(q, g) + g * LH(q, g) * 0.5; a.push(march(base, [t * mw, y, 0], [0, 0, 1], 0.2)[2]); } F0.push(a); }
  const ff = (t, g) => { const a = F0[g > 0 ? 0 : 1], q = clamp(Math.abs(t), 0, 1.16) * NF, i = Math.min(a.length - 2, Math.floor(q)); return mix(a[i], a[i + 1], q - i) - 0.0012 - (m.tuck || 0) * t * t; };
  const lipR = (t, g) => (g > 0 ? m.fu : m.fl) * (0.25 + 0.75 * Math.pow(tau(Math.min(1, Math.abs(t))), 0.8));
  const lip = (x, y, f, g) => { const t = clamp(Math.abs(x) / mw, 0, 1), o = Math.max(0, Math.abs(x) - mw), h = LH(t, g) * 0.5 + 0.0004, yc = my(t) + g * (gap(t, g) + LH(t, g) * 0.5), rf = lipR(t, g), Y = (y - yc) / h, Z = (f - ff(t, g)) / rf, k = Math.hypot(Y, Z), k1 = Math.hypot(Y / h, Z / rf); return Math.hypot(Math.max(0, k * (k - 1) / (k1 + 1e-6)), o) + (k < 1 ? (k - 1) * Math.min(h, rf) : 0); };
  // lids: a shell round the ball. Angles in degrees: a to the outside, e up; the whole eye is turned a little outwards
  const turn = s.eyeTurn * D, dir = (a, e) => { const A = a * D + turn, q = Math.cos(e * D); return [Math.sin(A) * q, Math.sin(e * D), Math.cos(A) * q]; }, L = s.lid, W = L.w;
  const corner = t => mix(L.inn, L.out, (t + 1) / 2), up = t => { const q = Math.pow((t + 1) / 2, L.skew ?? 1) * 2 - 1; return corner(t) + L.up * Math.pow(1 - Math.pow(Math.abs(q), L.pu ?? 2.2), 0.72); }, lo = t => { const q = Math.pow((t + 1) / 2, L.skewL ?? 1) * 2 - 1; return corner(t) - L.lo * Math.pow(1 - Math.pow(Math.abs(q), L.pl ?? 2.3), 0.75); };
  const lowLid = t => lo(t) + (E.low || 0) * Math.pow(1 - t * t, 0.7) * 1, margin = (t, g) => { const l = lowLid(t); if (g < 0) return l; const o = E.open ?? 1, c = l - 1.2, u = up(t) + (E.lidIn || 0) * sm(0.6, -0.9, t) * Math.pow(1 - t * t, 0.5); return o <= 1 ? mix(c, u, o) : u + (o - 1) * L.up * (1 - t * t); };
  const RL = R + s.lidT, lidBall = (x, y, f) => Math.hypot(x - C[0], y - C[1], f - C[2]) - RL;
  const F = (x, y, f) => { const ax = Math.abs(x); let d = base(x, y, f); if (f > 0.02 && y > 0.08 && y < 0.21) { const l = lidBall(ax, y, f), k = mix(0.011, s.crease, sm(C[1] - 0.004, C[1] + 0.012, y) * sm(C[0] - 0.022, C[0] - 0.004, ax)); d = smin(d, l, k); if (Math.abs(l) < 0.012) { const X = ax - C[0], Y = y - C[1], Z = f - C[2], e = Math.asin(clamp(Y / (l + RL), -1, 1)) / D, a = (Math.atan2(X, Z) - turn) / D / W; if (Math.abs(a) < 1.15) { const t = clamp(a, -1, 1), eF = margin(t, 1) + s.fold[0], q = (e - eF) / s.fold[2]; d += s.fold[1] * Math.exp(-q * q) * sm(1.05, 0.6, Math.abs(a)) * (0.35 + 0.65 * (E.open ?? 1)); } } } if (f > 0.03 && y < 0.1 && ax < mw + 0.02) { const a = lip(x, y, f, 1), b = lip(x, y, f, -1), k = 0.0045; d = smin(d, smin(a, b, 0.0012), k); d += (s.dimple ?? 0.0018) * Math.exp(-(((ax - mw - 0.0042) / 0.0042) ** 2) - (((y - my(1) - 0.0003) / 0.0062) ** 2)); } return d; };
  // brow line
  const B = s.brow, brow = t => [mix(B.x0, B.x1, t), 0.1715 + s.browY + B.y + B.arch * Math.sin(Math.pow(t, B.peak ?? 1.35) * Math.PI) + B.tilt * (t - 0.5) + mix(brD, brO, sm(0.05, 0.9, t))];
  return { nos: [0.0061 * nw, nl - 0.0088, T.f - 0.0185], s, m, F, base, C, R, RL, dir, margin, up, lo, my, gap, LH, ff, lipR, brow, jd, mw, tau };
}
export const BASE = { fold: [9.5, 0.0022, 2.8], eyeR: 0.0345, eyeX: 0.0475, eyeY: 0.137, eyeF: 0.0705, eyeTurn: 7, lidT: 0.003, crease: 0.005, wide: 1, high: 1, faceW: 1, jawW: 1, jawR: 1, jawY: 0.074, chin: { w: 1, y: 0, f: 0 }, cheek: 1, cheekY: 0, muzzle: 0, browY: 0, ridge: 0, noseW: 1, noseY: 0.0965, bridge: 0, bridgeW: 1, tip: { r: 1, f: 0.129, up: 0 }, wing: 1, neckW: 1,
  lid: { w: 63, inn: -7, out: 3, up: 40, lo: 27 }, brow: { x0: 0.0175, x1: 0.083, y: 0.004, arch: 0.006, tilt: 0.004, w: 0.0062, t: 0.0036 }, mouth: { y: 0.0525, w: 0.025, c: 0.003, lu: 0.0062, ll: 0.0085, fu: 0.0045, fl: 0.0055, gu: 0, gl: 0 } };
