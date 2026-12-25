// Head, drawn face, hair. Head space: chin at y 0, top of the skull at 0.318, front -Z, metres before the head's own size.
import { D, TAU, clamp, mix, sm, bell, sp, curve, Loft, spline } from './clay.js';
export const EYE = { th: 0.43, y: 0.1385 }, SPAN = 1.95, TOP = 0.318; // the face drawing covers SPAN radians and 0.23 m
const ROWS = (j, c, w) => [[0, 0.022, 0.096, -0.034], [0.008, 0.042 * j, 0.106, 0], [0.026, 0.064 * j, 0.1095 + c, 0.03], [0.054, 0.0865 * mix(j, 1, 0.3), 0.111 + c * 0.6, 0.058], [0.09, 0.1055 * mix(j, 1, 0.6), 0.113, 0.09], [0.13, 0.1185, 0.115, 0.114], [0.17, 0.1255, 0.1175, 0.127], [0.21, 0.126, 0.1175, 0.131], [0.25, 0.1165, 0.107, 0.124], [0.282, 0.094, 0.083, 0.103], [0.304, 0.06, 0.052, 0.068], [0.315, 0.026, 0.022, 0.03], [TOP, 0.0005, 0.0005, 0.0005]].map(r => [r[0], r[1] * w, r[2], r[3]]);
export class Head {
  constructor(R, { jaw = 1, chin = 0, wide = 1, nose = 1, tall = 1 } = {}) {
    this.R = R; this.k = R.HK; this.tall = tall; this.L = new Loft(ROWS(jaw, chin, wide), { n: 2.12 });
    this.dent = (x, y) => { const ax = Math.abs(x); return -0.0055 * bell(ax - 0.05, 0.03) * bell(y - 0.143, 0.021) + 0.003 * bell(ax - 0.062, 0.022) * bell(y - 0.088, 0.02) + 0.0045 * bell(x, 0.03) * bell(y - 0.046, 0.017) + 0.0035 * bell(x, 0.024) * bell(y - 0.012, 0.014) + 0.003 * bell(ax - 0.035, 0.03) * bell(y - 0.178, 0.011); };
    this.nose = (x, y, wid = 1) => nose * (0.0185 * bell(x, 0.0125 * wid) * bell(y - 0.088, y > 0.088 ? 0.019 : 0.0095) + 0.0075 * bell(x, 0.0095 * wid) * sm(0.17, 0.125, y) * sm(0.075, 0.095, y) + 0.004 * bell(Math.abs(x) - 0.0115, 0.0065) * bell(y - 0.085, 0.008));
  }
  loc(h, y, off = 0, raw) { const p = this.L.pt(h, y, off); if (!raw && Math.cos(h) > 0) p[2] -= this.dent(p[0], y) + this.nose(p[0], y, this.fat || 1); return p; }
  m(p) { return [p[0] * this.k, this.R.CHIN + p[1] * this.k * this.tall, p[2] * this.k + 0.006]; } // head space -> model
  S(deg, y, off = 0) { return this.m(this.L.pt(deg * D, y, off)); } P(x, y, z) { return this.m([x, y, z]); }
  mid() { return this.P(0, 0.16, 0.01); }
}
const phi = (H, p) => Math.atan2(p[0], -(p[2] - 0.006)); // around the head, 0 = front
export function skull(M, H, { skin, w = 'head' }) {
  const low = M.low; H.fat = low ? 1.7 : 1.15; const Y = p => (p[1] - H.R.CHIN) / H.k / H.tall;
  M.surf({ nu: low ? 18 : 32, nv: low ? 12 : 23, lu: 1, lv: 1, raw: true, cu: [0.5], cv: low ? [0.277, 0.31] : null, wrap: true, w, part: 'head', k: 3, col: skin, g: 0.16, f: (u, v) => { const s = u * 2 - 1, h = Math.PI * (0.42 * s + 0.58 * s * s * s), y = TOP * v; return H.m(H.loc(h, y)); },
    uv: (u, v, p) => [0.5 + phi(H, p) / SPAN, (Y(p) + 0.004) / 0.23], uvIn: (u, v, u0, u1, v0, v1) => v1 * TOP < 0.226 && [u0, u1].every(q => { const s = q * 2 - 1; return Math.abs(Math.PI * (0.42 * s + 0.58 * s ** 3)) < 0.93; }) });
  for (const s of [1, -1]) { const e = H.S(s * 93, 0.128, 0.004), k = H.k, m = { w, part: 'head', k: 1, col: skin, g: 0.16 }; M.surf({ ...m, nu: 12, nv: 5, wrap: true, tint: (u, v) => v < 0.45 ? [0.8, 0.6, 0.55] : 1, f: (u, v) => { const a = u * TAU, r = [0.12, 0.62, 0.86, 1, 0.55][Math.min(4, Math.round(v * 5))] ?? 0, q = Math.round(v * 5), R = [0.0, 0.55, 0.78, 1, 0.92, 0.5][q], o = [0.002, 0.001, 0.0075, 0.007, -0.002, -0.008][q], z = Math.cos(a) * 0.0185 * R, y = Math.sin(a) * (Math.sin(a) > 0 ? 0.031 : 0.026) * R * (1 - 0.12 * Math.cos(a)); return [e[0] + s * (o + 0.006 + z * 0.32) * k, e[1] + y * k, e[2] + (z + 0.004 + y * 0.18) * k]; } }); }
}
// The skin of the head pushed out: cloth or short hair from a hairline up to the top. line = [[deg from the front, lowest y]]
export function cap(M, H, line, o) { const lo = h => curve(line, Math.abs((((h / D) % 360) + 540) % 360 - 180), [])[1], off = typeof o.off === 'function' ? o.off : () => o.off; M.surf({ nu: 36, nv: 9, w: 'head', part: 'head', k: 2, wrap: true, ...o, f: (u, v) => { const h = u * TAU + Math.PI, y0 = lo(h); if (v < 1e-6) return H.m(H.L.pt(h, y0, -0.004)); const t = (v * 9 - 1) / 8; if (v < 0.12) return H.m(H.L.pt(h, y0 + 0.001, off(h, 0))); const q = 1 - (1 - clamp(t, 0, 1)) ** 1.7, y = mix(y0, TOP, q), p = H.L.pt(h, y, off(h, q) * (1 - 0.7 * sm(0.8, 1, q))); p[1] += off(h, q) * sm(0.45, 1, q); return H.m(p); } }); }
// one thick strand of hair: flat against the head, round on the outside, ends in a point. dark = root shade, hi = tip shade
export function lock(M, H, pts, w, t, o = {}) {
  const c = o.c || H.mid(), k = H.k, prof = o.prof || (v => (0.62 + 0.38 * Math.sin(Math.min(1, v * 1.7) * Math.PI / 2)) * Math.pow(1 - Math.pow(v, o.pt ?? 2.6), 0.75)), dk = o.dark ?? 0.62, hi = o.hi ?? 1.12;
  M.tube(pts, v => w * k * prof(v), { raw: true, nu: 6, lu: 1, nv: o.nv ?? 9, w: 'head', part: 'head', k: 2, g: 0.12, n: 1.75, flat2: t / w, up: p => [p[0] - c[0], p[1] - c[1], p[2] - c[2]], tint: (u, v) => mix(dk, hi, sm(0, 0.75, v)), ...o, nv: M.low ? 3 : Math.max(5, Math.round((o.nv ?? 9) * 0.78)), lv: 1, nu: M.low ? 4 : 6, col: o.col });
}
export const strand = (H, q) => q.map(p => p.length === 4 ? H.P(p[0], p[1], p[2]) : H.S(p[0], p[1], p[2] || 0));

// ---- the drawing: 3 x 2 squares: calm, blink, focus / joy, hurt, badge
export const CELLS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], AW = 3, AH = 2;
const hex = n => '#' + n.toString(16).padStart(6, '0'), dim = (n, k, b = 0) => `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(clamp(v * (Array.isArray(k) ? k[i] : k) + b, 0, 255))).join(',')})`;
export function drawFace(g, N, F, e) { // F = the person's face, e = 0..4; the square is N pixels = 0.23 m
  const q = N / 0.23, X = m => N / 2 + (m / 0.118 / SPAN) * N, Y = y => N - (y + 0.004) * q, U = m => m * q; g.save(); g.lineCap = g.lineJoin = 'round';
  const ink = F.ink ?? 0x2b1a1c, skin = F.skin, blob = (x, y, r, c, a, sy = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, sy); const G = g.createRadialGradient(0, 0, 0, 0, 0, U(r)); G.addColorStop(0, c); G.addColorStop(1, c.replace('rgb(', 'rgba(').replace(')', ',0)')); g.globalAlpha = a; g.fillStyle = G; g.beginPath(); g.arc(0, 0, U(r), 0, 7); g.fill(); g.restore(); };
  const warm = dim(skin, [0.95, 0.52, 0.46]), deep = dim(skin, [0.72, 0.46, 0.42]);
  for (const s of [1, -1]) { blob(s * 0.066, 0.087, 0.03, warm, F.blush ?? 0.5, 0.62); blob(s * 0.051, 0.15, 0.036, deep, 0.24, 0.55); } blob(0, 0.09, 0.017, warm, 0.45); blob(0, 0.03, 0.022, deep, 0.2, 0.35); blob(0, 0.2, 0.085, deep, 0.22, 0.28);
  g.strokeStyle = deep; g.globalAlpha = 0.75; g.lineWidth = U(0.0019); g.beginPath(); g.moveTo(X(-0.0085), Y(0.0805)); g.quadraticCurveTo(X(0), Y(0.0765), X(0.0085), Y(0.0805)); g.stroke(); g.globalAlpha = 1; // under the nose
  if (F.freckles) { g.fillStyle = deep; g.globalAlpha = 0.5; for (const s of [1, -1]) for (const [x, y, r] of [[0.03, 0.1, 1.1], [0.04, 0.094, 1.3], [0.05, 0.1, 1], [0.045, 0.106, 0.9], [0.06, 0.095, 1], [0.022, 0.093, 0.9]]) { g.beginPath(); g.arc(X(s * x), Y(y), U(r * 0.001), 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (F.stubble) for (const s of [1, -1]) blob(s * 0.045, 0.025, 0.05, dim(F.browC, 1), F.stubble, 0.7);
  if (F.mark) F.mark(g, X, Y, U);
  for (const s of [1, -1]) eye(g, F, e, s, X, Y, U, ink, skin); mouth(g, F, e, X, Y, U, ink, skin); g.restore();
}
function eye(g, F, e, s, X, Y, U, ink, skin) {
  const { eyeW = 0.0295, eyeH = 0.021, tilt = 0.003, lash = 1, iris = 0x7a4a22, browC = 0x2a1a18, browT = 0.0052, browY = 0.176, arch = 0.006, browTilt = 0.002, lidLow = 0 } = F, cx = 0.0505, cy = EYE.y, P = (x, y) => [X(s * (cx + x * eyeW)), Y(cy + y * eyeH + (x > 0 ? tilt * x : tilt * 0.4 * x))], open = [1, 0, 0.74, 1.06, 0][e], jit = e === 2 ? -0.14 : 0;
  // brow
  const by = browY + [0, -0.001, -0.0085, 0.007, -0.006][e] + (e === 4 ? 0 : 0), inn = [0, 0, -0.0055, 0.002, -0.004][e], A = x => [X(s * (cx + x * 0.034)), by + (x < 0 ? inn * -x : 0) + arch * (1 - (x - 0.35) ** 2) - (x > 0.35 ? browTilt * (x - 0.35) * 2 : 0)]; g.fillStyle = hex(browC); g.beginPath(); const up = [], dn = []; for (let i = 0; i <= 14; i++) { const x = -0.92 + (i / 14) * 2.02, [px, y] = A(x), t = browT * (0.55 + 0.45 * sm(-0.95, -0.6, x)) * (1 - 0.86 * sm(0.1, 1.1, x)); up.push([px, Y(y + t)]); dn.push([px, Y(y - t)]); } g.moveTo(...up[0]); for (const p of up) g.lineTo(...p); for (const p of dn.reverse()) g.lineTo(...p); g.closePath(); g.fill();
  if (!open) { // closed: a clean arc, or squeezed shut
    g.strokeStyle = hex(ink); g.lineWidth = U(0.0042); g.beginPath(); if (e === 4) { g.moveTo(...P(0.8, 0.62)); g.lineTo(...P(-0.62, 0.02)); g.lineTo(...P(0.8, -0.5)); } else { g.moveTo(...P(-0.95, -0.12)); g.quadraticCurveTo(...P(0.05, -0.95), ...P(1.02, 0.06)); } g.stroke(); if (lash > 1 && e !== 4) { g.lineWidth = U(0.0028); g.beginPath(); g.moveTo(...P(0.8, -0.18)); g.lineTo(...P(1.24, -0.3)); g.moveTo(...P(0.98, 0.0)); g.lineTo(...P(1.36, 0.02)); g.stroke(); } return;
  }
  const top = 1.0 * open - lidLow, shape = () => { g.beginPath(); g.moveTo(...P(-1, -0.2)); g.bezierCurveTo(...P(-0.82, top * 0.85 + 0.12 + jit * 2), ...P(-0.2, top + 0.2 + jit), ...P(0.22, top + 0.08)); g.bezierCurveTo(...P(0.66, top - 0.04), ...P(0.95, 0.6 * open), ...P(1.02, 0.14)); g.bezierCurveTo(...P(0.94, -0.62), ...P(0.45, -1.02), ...P(-0.02, -1.0)); g.bezierCurveTo(...P(-0.5, -0.98), ...P(-0.86, -0.7), ...P(-1, -0.2)); g.closePath(); };
  g.save(); shape(); g.fillStyle = '#fffdf9'; g.fill(); g.clip();
  const [ix, iy] = P(-0.04, 0.02), ry = U(eyeH * 1.0), rx = U(eyeH * 0.86), G = g.createLinearGradient(0, iy - ry, 0, iy + ry); G.addColorStop(0, dim(iris, 0.34)); G.addColorStop(0.42, dim(iris, 0.85)); G.addColorStop(0.8, dim(iris, 1.35, 22)); G.addColorStop(1, dim(iris, 1.6, 40));
  g.fillStyle = dim(iris, 0.26); g.beginPath(); g.ellipse(ix, iy, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = G; g.beginPath(); g.ellipse(ix, iy, rx * 0.86, ry * 0.87, 0, 0, 7); g.fill(); g.fillStyle = '#160d10'; g.beginPath(); g.ellipse(ix, iy, rx * 0.42, ry * 0.45, 0, 0, 7); g.fill();
  g.save(); shape(); g.clip(); const [, ty] = P(0, top + 0.1); const H = g.createLinearGradient(0, ty, 0, ty + U(eyeH * 0.75)); H.addColorStop(0, 'rgba(70,40,70,.55)'); H.addColorStop(1, 'rgba(70,40,70,0)'); g.fillStyle = H; g.fillRect(ix - rx * 4, ty - 5, rx * 8, U(eyeH)); g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - rx * 0.36, iy - ry * 0.36 + (1 - open) * ry * 0.5, rx * 0.27, ry * 0.27, 0, 0, 7); g.fill(); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(ix + rx * 0.38, iy + ry * 0.42, rx * 0.13, ry * 0.12, 0, 0, 7); g.fill(); g.restore();
  // upper line, thick outside, with a small wing; thin line below; crease
  g.fillStyle = hex(ink); const L = 0.0032 * (0.8 + lash * 0.32), l = L / eyeH; g.beginPath(); g.moveTo(...P(-1.04, -0.24)); g.bezierCurveTo(...P(-0.86, top * 0.85 + 0.14 + jit * 2 + l * 0.5), ...P(-0.2, top + 0.22 + jit + l), ...P(0.24, top + 0.1 + l * 1.05)); g.bezierCurveTo(...P(0.7, top + l), ...P(1.0, 0.72 * open + l * 0.7), ...P(1.12 + lash * 0.1, 0.24 + lash * 0.13)); g.quadraticCurveTo(...P(1.04, 0.12), ...P(1.0, 0.02)); g.bezierCurveTo(...P(0.93, 0.56 * open), ...P(0.66, top - 0.07), ...P(0.22, top + 0.03)); g.bezierCurveTo(...P(-0.2, top + 0.15 + jit), ...P(-0.8, top * 0.8 + 0.08 + jit * 2), ...P(-1.04, -0.24)); g.fill();
  if (lash > 1) { g.beginPath(); g.moveTo(...P(0.86, 0.62 * open + 0.1)); g.lineTo(...P(1.34, 0.72 * open + 0.22)); g.lineTo(...P(1.0, 0.36 * open)); g.fill(); }
  g.strokeStyle = dim(skin, [0.55, 0.32, 0.3]); g.globalAlpha = 0.75; g.lineWidth = U(0.0014); g.beginPath(); g.moveTo(...P(0.92, -0.42)); g.bezierCurveTo(...P(0.66, -0.98), ...P(0.3, -1.1), ...P(-0.2, -1.08)); g.stroke(); g.globalAlpha = 0.55; g.beginPath(); g.moveTo(...P(-0.55, top + 0.42 + jit)); g.bezierCurveTo(...P(-0.1, top + 0.62 + jit * 0.5), ...P(0.5, top + 0.5), ...P(0.95, 0.75 * open + 0.42)); g.stroke(); g.globalAlpha = 1;
}
function mouth(g, F, e, X, Y, U, ink, skin) {
  const my = F.mouthY ?? 0.0485, w = F.mouthW ?? 0.024, lip = F.lip ? hex(F.lip) : dim(skin, [0.82, 0.5, 0.46]), k = F.smirk ?? 0.35, M = (x, y) => [X(x * w), Y(my + y * 0.01)];
  if (e === 3) { // wide open laugh
    g.beginPath(); g.moveTo(...M(-1.12, 0.75)); g.quadraticCurveTo(...M(0, 0.2), ...M(1.12, 0.75)); g.bezierCurveTo(...M(1.02, -1.4), ...M(0.5, -2.35), ...M(0, -2.35)); g.bezierCurveTo(...M(-0.5, -2.35), ...M(-1.02, -1.4), ...M(-1.12, 0.75)); g.closePath(); g.save(); g.fillStyle = '#5a1420'; g.fill(); g.clip(); g.fillStyle = '#ee6b78'; g.beginPath(); g.ellipse(...M(0, -2.3), U(w * 0.66), U(0.011), 0, 0, 7); g.fill(); g.fillStyle = '#fffdf8'; g.beginPath(); g.moveTo(...M(-1.2, 1)); g.lineTo(...M(1.2, 1)); g.lineTo(...M(0.98, 0.1)); g.quadraticCurveTo(...M(0, -0.5), ...M(-0.98, 0.1)); g.fill(); g.restore(); g.strokeStyle = hex(ink); g.lineWidth = U(0.0024); g.stroke(); return;
  }
  if (e === 2) { // teeth set
    g.beginPath(); g.moveTo(...M(-0.8, 0.12)); g.quadraticCurveTo(...M(0, 0.02), ...M(0.92, 0.5)); g.quadraticCurveTo(...M(0.86, -0.62), ...M(0.1, -0.66)); g.quadraticCurveTo(...M(-0.6, -0.62), ...M(-0.8, 0.12)); g.closePath(); g.fillStyle = '#fffdf8'; g.fill(); g.strokeStyle = hex(ink); g.lineWidth = U(0.0024); g.stroke(); return;
  }
  if (e === 4) { g.strokeStyle = hex(ink); g.lineWidth = U(0.003); g.beginPath(); g.moveTo(...M(-0.8, -0.3)); g.quadraticCurveTo(...M(-0.45, 0.5), ...M(-0.1, -0.1)); g.quadraticCurveTo(...M(0.3, -0.7), ...M(0.75, 0.1)); g.stroke(); return; }
  if (F.grin) { g.beginPath(); g.moveTo(...M(-0.98, 0.42)); g.quadraticCurveTo(...M(0, -0.12), ...M(1.0, 0.5 + k * 0.4)); g.quadraticCurveTo(...M(0.72, -1.15), ...M(0.05, -1.15)); g.quadraticCurveTo(...M(-0.66, -1.12), ...M(-0.98, 0.42)); g.closePath(); g.fillStyle = '#fffdf8'; g.fill(); g.strokeStyle = hex(ink); g.lineWidth = U(0.0023); g.stroke(); }
  else {
    if (F.lip) { g.fillStyle = lip; g.beginPath(); g.moveTo(...M(-0.82, 0.12)); g.quadraticCurveTo(...M(-0.3, 0.62), ...M(0, 0.4)); g.quadraticCurveTo(...M(0.3, 0.62), ...M(0.86, 0.2 + k * 0.4)); g.quadraticCurveTo(...M(0.45, -0.95), ...M(0, -0.98)); g.quadraticCurveTo(...M(-0.45, -0.95), ...M(-0.82, 0.12)); g.fill(); g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(...M(0.05, -0.5), U(w * 0.26), U(0.0016), 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    else { g.strokeStyle = lip; g.globalAlpha = 0.8; g.lineWidth = U(0.0032); g.beginPath(); g.moveTo(...M(-0.4, -0.85)); g.quadraticCurveTo(...M(0, -1.1), ...M(0.42, -0.82)); g.stroke(); g.globalAlpha = 1; }
    g.strokeStyle = dim(skin, [0.36, 0.17, 0.18]); g.lineWidth = U(0.0028); g.beginPath(); g.moveTo(...M(-0.94, 0.2)); g.bezierCurveTo(...M(-0.4, -0.28), ...M(0.35, -0.22), ...M(1.0, 0.3 + k)); g.stroke(); g.lineWidth = U(0.0018); g.beginPath(); g.moveTo(...M(1.02, 0.0 + k)); g.quadraticCurveTo(...M(1.16, 0.4 + k), ...M(1.02, 0.72 + k)); g.stroke();
  }
}
