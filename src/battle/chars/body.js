// The parts every person shares: skeleton, head with face, torso, arms with hands, legs, shoes.
import { Prof, T, sm, tab } from './build.js';
export const HEAD = 1.345, SH = [0.172, 1.2], ELB = 0.23, WR = 0.22, HIP = [0.08, 0.8], THI = 0.355, SHI = 0.355, ANK = 0.09, EYE = [0.057, 0.186, -0.099];
export const BONES = [['hips', null, 0, 0.8, 0], ['spine', 'hips', 0, 0.93, 0], ['chest', 'spine', 0, 1.07, 0], ['neck', 'chest', 0, 1.29, 0.005], ['head', 'neck', 0, HEAD, 0], ['lids', 'head', 0, HEAD + EYE[1], EYE[2]], ['prop', 'chest', 0, 1.12, 0.12], ['tail', 'head', 0, HEAD + 0.26, 0.14],
  ['armR', 'chest', SH[0], SH[1], 0], ['foreR', 'armR', SH[0], SH[1] - ELB, 0], ['handR', 'foreR', SH[0], SH[1] - ELB - WR, 0], ['armL', 'chest', -SH[0], SH[1], 0], ['foreL', 'armL', -SH[0], SH[1] - ELB, 0], ['handL', 'foreL', -SH[0], SH[1] - ELB - WR, 0],
  ['thiR', 'hips', HIP[0], HIP[1], 0], ['shiR', 'thiR', HIP[0], HIP[1] - THI, 0], ['footR', 'shiR', HIP[0], ANK, 0], ['thiL', 'hips', -HIP[0], HIP[1], 0], ['shiL', 'thiL', -HIP[0], HIP[1] - THI, 0], ['footL', 'shiL', -HIP[0], ANK, 0],
  ['skFR', 'hips', 0.05, 0.86, 0], ['skFL', 'hips', -0.05, 0.86, 0], ['skBR', 'hips', 0.05, 0.86, 0], ['skBL', 'hips', -0.05, 0.86, 0]];
export const headProf = (k = {}) => new Prof([[0, 0.05, 0.092, 0.03], [0.02, 0.088, 0.119, 0.06], [0.055, 0.118, 0.132, 0.092], [0.1, 0.14, 0.136, 0.12], [0.148, 0.15, 0.137, 0.137], [0.195, 0.152, 0.136, 0.146], [0.245, 0.148, 0.135, 0.147], [0.29, 0.132, 0.122, 0.133], [0.325, 0.1, 0.094, 0.102], [0.35, 0.052, 0.05, 0.054], [0.358, 0.004, 0.004, 0.004]].map(([y, x, f, b]) => { const j = 1 - sm(0.02, 0.15, y); return [HEAD + 0.012 + y * (k.tall || 1), x * (k.wide || 1) * (1 + j * (k.jaw || 0)), f * (1 + j * (k.chin || 0)), b]; }), { n: 2.35 });
export const wTorso = (x, y) => y < 0.98 ? [['hips', 1 - sm(0.86, 0.98, y)], ['spine', sm(0.86, 0.98, y) + 1e-4]] : y < 1.27 ? [['spine', 1 - sm(1.0, 1.12, y) + 1e-4], ['chest', sm(1.0, 1.12, y)]] : [['chest', 1 - sm(1.29, 1.35, y)], ['neck', sm(1.29, 1.35, y) + 1e-4]];
const wArm = s => (x, y) => { const e = SH[1] - ELB, k = sm(e + 0.05, e - 0.05, y); return [['arm' + s, 1 - k + 1e-4], ['fore' + s, k + 1e-4]]; };
const wLeg = s => (x, y) => { const e = HIP[1] - THI, k = sm(e + 0.06, e - 0.06, y); return [['thi' + s, 1 - k + 1e-4], ['shi' + s, k + 1e-4]]; };
export const SIDES = [['R', 1], ['L', -1]];
export const torsoRows = ({ w = 1, belly = 0, bust = 0, hip = 1, sh = 1 } = {}) => [[0.735, 0.05, 0.05, 0.06], [0.77, 0.118, 0.088, 0.102], [0.83, 0.15, 0.108, 0.124], [0.89, 0.15, 0.108, 0.114], [0.96, 0.141, 0.106, 0.098], [1.04, 0.15, 0.113, 0.104], [1.12, 0.166, 0.121, 0.114], [1.18, 0.176, 0.114, 0.114], [1.228, 0.172, 0.094, 0.102], [1.262, 0.13, 0.074, 0.088], [1.294, 0.066, 0.056, 0.066]].map(([y, x, f, b]) => { const B = Math.exp(-(((y - 0.95) / 0.12) ** 2)) * belly, U = Math.exp(-(((y - 1.125) / 0.05) ** 2)) * bust, h = 1 - sm(0.86, 0.98, y), u = sm(1.02, 1.12, y); return [y, x * w * (1 + (hip - 1) * h) * (1 + (sh - 1) * u) + B * 0.5, f * w + B + U, b * w * (1 + (hip - 1) * h * 0.8) + B * 0.2]; });

export function skull(M, H, { skin, blush = 0.5, stubble = 0, ears = 1 }) {
  const cheek = (x, y, z) => { const d = Math.hypot((Math.abs(x) - 0.088) / 0.045, (y - HEAD - 0.125) / 0.032) + (z > -0.02 ? 9 : 0), k = blush * Math.max(0, 1 - d), j = stubble * (1 - sm(HEAD + 0.085, HEAD + 0.13, y - Math.abs(x) * 0.35)) * (z < 0.05 ? 1 : 0); return [1 - j * 0.42, (1 - k * 0.42) * (1 - j * 0.36), (1 - k * 0.32) * (1 - j * 0.22)]; };
  M.def = { w: 'head', part: 'head' };
  M.shell(H, { ys: H.rows.map(r => r[0]).slice(0, 8), seg: 22, col: skin, tint: cheek, g: 0.3 });
  M.ball(0, H.rows[0][0] + 0.012, -0.03, 0.055, 0.02, 0.06, { col: skin, seg: 8, rows: 5, tint: cheek });
  if (ears) for (const [, s] of SIDES) { M.ball(s * 0.156, HEAD + 0.172, 0.012, 0.017, 0.04, 0.027, { col: skin, seg: 8, rows: 5, rot: [0.2, s * 0.35, 0], g: 0.3, tint: () => [1, 0.9, 0.9] }); if (0) M.ball(s * 0.167, HEAD + 0.174, 0.006, 0.009, 0.025, 0.015, { col: skin, seg: 6, rows: 5, rot: [0.2, s * 0.35, 0], tint: () => [0.72, 0.55, 0.52] }); }
}
// iris colour, lid colour (skin), brow {col, y, tilt, thick}, nose size, mouth 'grin' | 'smile' | 'smirk'
export function face(M, H, { skin, iris = 0x5a3420, lash = 0x2a1a18, lashes = 0, brow = {}, nose = 1, noseCol, mouth = 'grin', lip = 0, mw = 0.046, my = 0.076, lid = 24 }) {
  const lp = lip || skin, lt = lip ? undefined : () => [0.9, 0.62, 0.58]; M.def = { w: 'head', part: 'head' }; const [ex, ey, ez] = EYE, R = 0.0415, D = Math.PI / 180;
  for (const [, s] of SIDES) {
    const cx = s * ex, cy = HEAD + ey, look = -s * 0.07, A = [0, 14.5, 31, 88], S = M.seg(14);
    M.grid(4, S, (r, k) => { const f = A[r] * D, h = (k / S) * Math.PI * 2, x = Math.sin(f) * Math.cos(h), y = Math.sin(f) * Math.sin(h), z = -Math.cos(f), c = Math.cos(look), q = Math.sin(look); return [cx + R * (x * c - z * q), cy + R * y, ez + R * (z * c + x * q)]; }, { wrap: true, col: r => r === 0 ? 0x140d0e : r === 1 ? iris : 0xfffcf4, g: 0.85, flat: true, face: [0, 0, -1] });
    if (!M.low) M.ball(cx + s * -0.002 + 0.009, cy + 0.012, ez - R + 0.0035, 0.0062, 0.0062, 0.004, { col: 0xffffff, g: 2, seg: 6, rows: 4, flat: true });
    const lidS = (f0, f1, w, rr, c, edge) => { const n = M.seg(9), q = 4; M.grid(q, n + 1, (r, k) => { const be = (k / n) * Math.PI, f = (f0 + (f1 - f0) * (r / (q - 1))) * D, e = edge && r === 0 ? 0.0022 : 0; return [cx + (rr + e) * Math.cos(be), cy + (rr + e) * Math.sin(be) * Math.sin(f), ez - (rr + e) * Math.sin(be) * Math.cos(f)]; }, { w, col: r => (r === 0 && edge ? lash : c), face: [0, 0.3 * Math.sign(f1), -1], g: 0.3, tint: () => [1, 0.95, 0.93] }); };
    lidS(lid + 8, 118, 'lids', R + 0.0025, skin, true); if (lid + 8 > 20) lidS(-46, -115, 'head', R + 0.0018, skin, false);
    if (lashes && !M.low) M.tube([[s * (ex + 0.03), cy + 0.022, ez - 0.03], [s * (ex + 0.046), cy + 0.03, ez - 0.022]], [0.0035, 0.001], { col: lash, w: 'lids', seg: 4 });
    const { col = 0x2a1a18, y = 0.248, tilt = 0.1, thick = 0.0095, arch = 0.012, len = 0.036 } = brow, pts = [-1, -0.35, 0.35, 1].map(u => { const x = s * (ex + 0.001 + u * len), yy = HEAD + y + arch * (1 - u * u) - tilt * u * len; return [x, yy, H.z(x, yy) - 0.004]; });
    M.tube(pts, [thick * 0.75, thick, thick * 0.9, thick * 0.35], { col, seg: 6, flat2: 0.75, up: [0, 0, 1] });
  }
  const nc = noseCol || skin, nz = y => H.z(0, HEAD + y), nt = () => [1, 0.86, 0.83];
  M.tube([[0, HEAD + 0.195, nz(0.195) + 0.012], [0, HEAD + 0.165, nz(0.165) - 0.006 * nose], [0, HEAD + 0.135, nz(0.135) - 0.017 * nose], [0, HEAD + 0.118, nz(0.12) - 0.007 * nose]], [0.009, 0.0155 * nose, 0.0235 * nose, 0.017 * nose], { col: nc, seg: 9, g: 0.35, tint: nt });
  if (!M.low) for (const [, s] of SIDES) M.ball(s * 0.019 * nose, HEAD + 0.126, nz(0.126) - 0.004, 0.0125 * nose, 0.011 * nose, 0.014, { col: nc, seg: 6, rows: 5, tint: nt });
  const n = M.low ? 6 : 10, at = (x, y, o) => [x, HEAD + y, H.z(x, HEAD + y) - o];
  if (mouth === 'grin') {
    const up = u => my + 0.009 * u * u, h = 0.031, lo = u => up(u) - h * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.8)));
    M.grid(4, n + 1, (r, k) => { const u = (k / n) * 2 - 1, x = u * mw, t = [0, 0.46, 0.74, 1][r]; return at(x, up(u) + (lo(u) - up(u)) * t, 0.0028 - (r === 1 ? 0 : 0.0006)); }, { col: r => [0xfffaf0, 0x7a2428, 0xe87870][r], g: 0.4, face: [0, 0, -1], flat: true });
    if (lip) M.tube([-1, -0.5, 0, 0.5, 1].map(u => at(u * mw * 1.04, up(u) + 0.003, 0.0015)), [0.0016, 0.003, 0.0034, 0.003, 0.0016], { col: lip, seg: 4, up: [0, 0, 1] });
    M.tube([-0.95, -0.55, 0, 0.55, 0.95].map(u => at(u * mw, lo(u) - 0.003, 0.0015)), [0.0016, 0.004, 0.0054, 0.004, 0.0016], { col: lp, tint: lt, seg: 5, up: [0, 0, 1] });
  } else {
    const c = mouth === 'smirk' ? u => my + 0.012 * u * u + 0.009 * u : u => my - 0.004 + 0.018 * u * u;
    M.tube([-1, -0.5, 0, 0.5, 1].map(u => at(u * mw * 0.85, c(u), 0.0008)), [0.002, 0.0042, 0.0045, 0.0042, 0.0025], { col: 0x7a2c2a, seg: 5, up: [0, 0, 1] });
    M.tube([-0.6, 0, 0.6].map(u => at(u * mw * 0.8, c(u) - 0.0085, 0.0005)), [0.002, 0.0062, 0.002], { col: lp, tint: lt, seg: 5, up: [0, 0, 1] });
  }
}
export function neck(M, skin, r = 0.056) { M.def = { w: (x, y) => [['chest', 1 - sm(1.27, 1.34, y) + 1e-4], ['head', sm(1.27, 1.36, y) + 1e-4]] }; M.shell(new Prof([[1.24, r * 1.25, r * 1.1, r * 1.2], [1.29, r, r, r], [1.33, r * 0.95, r * 0.95, r], [1.39, r, r, r]], { cz: 0.008 }), { ys: [1.24, 1.29, 1.33, 1.39], seg: 12, col: skin }); }
// arm: r scale, sleeveTo = distance below the shoulder where the sleeve ends, cuff colour; skin below. Returns nothing.
export function arms(M, { skin, cloth, r = 1, sleeve = 0.42, cuff, cuffW = 0.03, loose = 1.15, band = 'T', glove, handS = 1.2, stripe, pat, cuffPat, bandG = 0.2, handPat }) {
  for (const [S, s] of SIDES) {
    const rows = [[0.054, 0.001], [0.046, 0.028], [0.027, 0.049], [0, 0.058], [-0.07, 0.056], [-0.15, 0.05], [-0.2, 0.047], [-0.23, 0.047], [-0.27, 0.047], [-0.33, 0.044], [-0.4, 0.036], [-0.45, 0.033]].map(([y, q]) => [SH[1] + y, q * r, q * r, q * r * 1.05]).reverse(), P = new Prof(rows, { n: 2.1, cx: s * SH[0] }), w = wArm(S);
    M.def = { w, limb: true };
    if (sleeve < 0.4) M.shell(P, { ys: [0.45, 0.4, 0.33, 0.27, 0.23, 0.18, Math.min(0.16, sleeve - 0.02)].map(d => SH[1] - d), seg: 10, col: skin, g: 0.3 });
    const ds = [0.42, 0.34, 0.265, 0.23, 0.195, 0.11, 0.03, -0.027, -0.046, -0.054].filter(d => d < sleeve - 0.012), top = [sleeve, ...ds];
    M.shell(P, { ys: top.map(d => SH[1] - d), seg: 11, rim: false, off: (t, h, y) => { const d = SH[1] - y; return d < -0.04 ? 0 : (loose - 1) * 0.05 * sm(0.0, 0.13, d) + (d > 0.1 ? 0.0028 * Math.sin(h * 3 + d * 40) + 0.0032 * Math.sin(d * 75 + h) : 0); }, col: (q, k, h, t) => stripe && Math.cos(h - s * Math.PI / 2) > 0.8 ? stripe : cloth, pat });
    const cy = SH[1] - sleeve; if (cuff !== undefined) M.shell(P, { ys: [cy, cy + cuffW], rim: true, seg: 12, off: (loose - 1) * 0.05 + 0.007, inner: 0.0, col: cuff, pat: cuffPat });
    if (S === 'L' && band) M.shell(P, { ys: [SH[1] - 0.135, SH[1] - 0.12, SH[1] - 0.095, SH[1] - 0.08], rim: true, seg: 12, off: t => (loose - 1) * 0.05 + (t > 0.2 && t < 0.8 ? 0.0105 : 0.008), col: band, g: bandG });
    hand(M, S, s, glove ? glove.col : skin, handS * (glove ? glove.s || 1 : 1), glove, handPat);
  }
}
// a fist round a grip: fingers down (-Y), palm inward, thumb to the front (-Z)
export const GRIP = [0.03, -0.075];
function hand(M, S, s, c, k, glove, pat) {
  const m = T(s * SH[0], SH[1] - ELB - WR, 0, 0, 0, 0, [s * k, k, k]), o = { w: 'hand' + S, limb: true, m, col: c, g: glove ? glove.g ?? 0.1 : 0.3 }; M.def = {};
  M.ball(0.006, -0.042, 0, 0.0225, 0.052, 0.046, { ...o, seg: 10, rows: 6, n: 2.6, pat }); M.tube([[0, 0.015, 0], [0.002, -0.02, 0]], [0.031, 0.034], { ...o, seg: 9, up: [0, 0, 1] });
  const G = [-GRIP[0], GRIP[1]], N = M.low ? 1 : 4, tips = glove?.tips ?? c;
  for (let i = 0; i < N; i++) { const z = N === 1 ? 0 : -0.034 + i * 0.0228, R = 0.034 - (i === 3 ? 0.004 : 0), pts = [15, -50, -118, -190].map(a => [G[0] + Math.cos((a * Math.PI) / 180) * R, G[1] + Math.sin((a * Math.PI) / 180) * R * 0.95, z]), q = N === 1 ? 0.0145 : i === 3 ? 0.0118 : 0.0135; M.tube(pts, N === 1 ? 0.016 : [q, q * 1.12, q * 1.06, q * 0.85], { ...o, seg: 4, up: [0, 0, 1], ...(N === 1 ? { flat2: 2.7 } : {}), col: r => (r >= 2 ? tips : c) }); }
  M.tube([[0.004, -0.018, -0.03], [-0.008, -0.04, -0.052], [-0.028, -0.062, -0.056], [-0.05, -0.07, -0.05]], [0.016, 0.0175, 0.0155, 0.012], { ...o, seg: 7 });
  if (glove?.cuff) M.lathe([[0.036, 0.05], [0.046, 0.05], [0.045, 0.02], [0.04, -0.004], [0.034, -0.004]], { ...o, seg: 12, col: glove.cuff });
  if (glove?.pad && !M.low) M.ball(0.03, -0.045, 0, 0.007, 0.034, 0.034, { ...o, col: glove.pad, seg: 8, rows: 5, n: 3 });
}
// legs: cloth to `to` (height above ground), then skin/sock
export function legs(M, { cloth, skin, r = 1, to = 0.1, flare = 1, cuff, sock, sockTo = 0, fold = 1, side, knee, pat, sockPat, cuffPat, g }) {
  for (const [S, s] of SIDES) {
    const base = [[0.07, 0.046], [0.17, 0.052], [0.28, 0.066], [0.39, 0.061], [0.445, 0.062], [0.5, 0.066], [0.6, 0.079], [0.72, 0.089], [0.81, 0.082], [0.87, 0.04], [0.885, 0.001]], P = new Prof(base.map(([y, q]) => [y, q * r, q * r * 1.02, q * r * 1.06]), { n: 2.1, cx: s * HIP[0] }), w = wLeg(S), Lp = { w, part: 'x', limb: false }; M.def = Lp;
    if (to > 0.15) M.shell(P, { ys: [0.07, 0.12, 0.18, 0.27, 0.36, 0.41, 0.45, 0.49, 0.55].filter(y => y < to + 0.06), seg: 10, g: 0.3, col: (q, k, h, t) => (skin) });
    if (sockTo) M.shell(P, { ys: [0.08, 0.14, 0.2, 0.28, 0.34, sockTo - 0.05, sockTo - 0.025, sockTo], rim: true, seg: 11, off: 0.006, col: q => (q === 5 ? 'T' : Array.isArray(sock) ? sock[s > 0 ? 0 : 1] : sock), pat: sockPat && { ...sockPat, only: q => q < 5 } });
    const ys = [to, ...base.map(b => b[0]).filter(y => y > to + 0.02)]; if (to < 0.15) ys.splice(1, 0, to + 0.015);
    M.shell(P, { ys, seg: 13, off: (t, h, y) => (y > 0.86 ? 0 : 0.004 + (flare - 1) * 0.05 * sm(0.7, 0.2, y)) + fold * (0.004 * Math.sin(y * 60 + h * 2 + s) * sm(0.36, 0.12, y) + 0.0045 * Math.sin(y * 70 + Math.cos(h) * 2) * Math.exp(-(((y - 0.45) / 0.07) ** 2)) + 0.003 * Math.sin(h * 4 + y * 9)), col: (q, k, h) => side !== undefined && Math.cos(h - s * Math.PI / 2) > 0.82 ? side : cloth, pat, g });
    if (cuff !== undefined) M.shell(P, { ys: [to - 0.004, to + 0.036], rim: true, seg: 12, off: 0.011 + (flare - 1) * 0.05, col: cuff, pat: cuffPat });
    if (knee) M.spot(P, 0, 0.45, 0.042, 0.045, { col: knee, off: 0.019, seg: 10 });
  }
}
// shoe pointing -Z. style: col, sole, toe, lace, high (ankle height), len
export function shoes(M, { col, sole = 0xfff6e6, toe, lace = 0xffffff, high = 0.12, accent, k = 1, tread, g = 0.35 }) {
  for (const [S, s] of SIDES) {
    const m = T(s * HIP[0], 0, 0, 0, -s * 0.1, 0, [s * k, 1, k]); M.def = { w: 'foot' + S, part: 'x', m };
    // side view rows from heel to toe: z, half width, bottom, top
    const Z = [[0.078, 0.001, 0.05, 0.06], [0.074, 0.03, 0.026, high * 0.86], [0.045, 0.044, 0.024, high], [-0.04, 0.05, 0.024, high * 0.8], [-0.085, 0.057, 0.024, 0.082], [-0.13, 0.06, 0.024, 0.073], [-0.178, 0.047, 0.024, 0.06], [-0.2, 0.001, 0.034, 0.042]], S2 = M.seg(12);
    M.grid(Z.length, S2, (r, q) => { const [z, w, b, t] = Z[r], h = (q / S2) * Math.PI * 2, c = Math.cos(h), y = (b + t) / 2 + ((t - b) / 2) * Math.sign(c) * Math.pow(Math.abs(c), 0.85), nar = c > 0 ? 1 - 0.32 * c * c * (z > -0.1 ? 1 : 0.4) : 1; return [w * nar * Math.sign(Math.sin(h)) * Math.pow(Math.abs(Math.sin(h)), 0.8), y, z]; }, { wrap: true, g, col: (r, q) => { const h = Math.abs((((q + 0.5) / S2) * 2 + 1) % 2 - 1) ; return r >= 5 && toe !== undefined ? toe : accent !== undefined && r === 2 && h > 0.25 && h < 0.75 ? accent : r === 0 && accent !== undefined ? accent : col; } });
    const O = 15, out = q => { const h = (q / M.seg(O)) * Math.PI * 2, c = Math.cos(h), z = c > 0 ? 0.088 * c : 0.212 * c, w = z < -0.02 ? 0.068 : 0.056; return [w * Math.sign(Math.sin(h)) * Math.pow(Math.abs(Math.sin(h)), 0.75), z]; };
    M.grid(3, M.seg(O), (r, q) => { const [x, z] = out(q), e = [0.95, 1, 0.92][r], up = z < -0.15 ? 0.008 : 0; return [x * e, [0.0, 0.026, 0.037][r] + up, z * e]; }, { wrap: true, col: r => r === 0 && tread ? tread : sole, g: 0.2 });
    if (!M.low && lace !== null) for (let i = 0; i < 2; i++) { const z = -0.045 - i * 0.034, y = [high * 0.8 + 0.002, 0.088][i] - (high > 0.13 ? 0 : 0); M.tube([[-0.026, y - 0.006, z], [0, y + 0.004, z - 0.002], [0.026, y - 0.006, z]], 0.0062, { col: lace, seg: 4 }); }
  }
}
// hair or cloth over the head: line = [[deg from front, lowest height]], symmetric
export const overHead = (M, H, line, o) => M.shell(H, { seg: 21, rows: 6, lo: h => HEAD + tab(line, Math.abs((((h * 180) / Math.PI + 180 + 360) % 360) - 180)), hi: () => H.rows[H.rows.length - 1][0], w: 'head', part: 'head', pole: true, ...o });
export const skirtW = (x, y, z) => { const k = sm(0.9, 0.74, y), l = Math.hypot(x, z) + 1e-5, F = sm(-0.7, 0.7, -z / l), R = sm(-0.7, 0.7, x / l); return k < 0.02 ? wTorso(x, y) : k < 0.98 ? [['hips', 1 - k], [R > 0.5 ? 'skFR' : 'skFL', k * F], [R > 0.5 ? 'skBR' : 'skBL', k * (1 - F)]] : [['skFR', F * R], ['skFL', F * (1 - R)], ['skBR', (1 - F) * R], ['skBL', (1 - F) * (1 - R)]]; };
