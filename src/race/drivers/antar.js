// عنتر (Antar): the gentle strongman of the zurkhaneh. Huge arms, curled moustache, embroidered belt.
// His muscles are one smooth sculpted skin: soft-blended shapes (a distance field) turned into a mesh.
import * as THREE from 'three';
import { humanHead, paintFace, skinTone, twice, soft, eye, brow } from '../karts/driver.js';
import { curve } from '../karts/kit.js';

const SKIN = 0xd08a5c, SHADOW = 0x8a4326, GLOW = 0xe9ab7c, HAIR = 0x24150f, HAIR2 = 0x3d261a, VEST = 0x2b2450, GOLD = 0xffb81f, CLOTH = 0xd3243c, CLOTH2 = 0xa3162d, LEATHER = 0x7a4425, LEATHER2 = 0x55301c, CREAM = 0xfdf0d2, TEAL = 0x18b7a6;

// ------------------------------------------------------------- sculpting
const { hypot, min, max, abs, sqrt, sin, cos, PI } = Math;
const cl = (x, a = 0, b = 1) => min(b, max(a, x));
const ell = (c, r, k = 0.04) => ({ k, d: (x, y, z) => { const X = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2], a = hypot(X, Y, Z), b = hypot(X / r[0], Y / r[1], Z / r[2]); return b < 1e-6 ? -min(...r) : a * (a - 1) / b; } });
const cap = (a, b, r0, r1 = r0, k = 0.04) => { const v = b.map((q, i) => q - a[i]), L = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; return { k, d: (x, y, z) => { const t = cl(((x - a[0]) * v[0] + (y - a[1]) * v[1] + (z - a[2]) * v[2]) / L); return hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t, z - a[2] - v[2] * t) - r0 - (r1 - r0) * t; } }; };
// Muscle belly from a to b, r thick in the middle.
const belly = (a, b, r, k = 0.03) => { const c = a.map((q, i) => (q + b[i]) / 2), v = b.map((q, i) => q - a[i]), L = hypot(...v), n = v.map(q => q / L), h = L / 2; return { k, d: (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], s = p[0] * n[0] + p[1] * n[1] + p[2] * n[2], q = sqrt(max(0, p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - s * s)), A = hypot(s / h, q / r), B = hypot(s / h / h, q / r / r); return B < 1e-6 ? -r : A * (A - 1) / B; } }; };
const cut = p => ({ ...p, sub: true });
const field = (list, sym = true) => (x, y, z) => {
  if (sym) x = abs(x); let d = 1;
  for (const p of list) {
    const e = p.d(x, y, z), k = p.k;
    if (p.sub) { const h = max(k - abs(d + e), 0) / k; d = max(d, -e) + h * h * k * 0.25; }
    else { const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; }
  }
  return d;
};
// Surface nets: one vertex per crossed cell, neat quads.
function skinOf(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), at = (i, j, k) => (k * n[1] + j) * n[0] + i, F = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(F.length).fill(-1), P = [], T = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const C = [0, 1, 2, 3, 4, 5, 6, 7].map(q => [q & 1, q >> 1 & 1, q >> 2]), E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = C.map(c => F[at(i + c[0], j + c[1], k + c[2])]); let m = 0, q = [0, 0, 0];
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); m++; for (let e = 0; e < 3; e++) q[e] += C[a][e] + (C[b][e] - C[a][e]) * t; }
    if (m) { id[at(i, j, k)] = P.length; P.push([lo[0] + (i + q[0] / m) * s, lo[1] + (j + q[1] / m) * s, lo[2] + (k + q[2] / m) * s]); }
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = F[at(i, j, k)] < 0, quad = (A, B, C2, D, flip) => { if (min(A, B, C2, D) < 0) return; flip ? T.push([A, C2, B], [A, D, C2]) : T.push([A, B, C2], [A, C2, D]); };
    if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
    if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a);
    if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a);
  }
  return { P, T };
}
// Keep only where f(p) > 0, cut exactly along the line. rim: depth of a folded edge.
function trimTo({ P, T }, f, grad, rim = 0) {
  P = P.slice(); const V = P.map(p => f(...p)), O = [], mid = new Map();
  const X = (a, b) => { const key = a < b ? a * 1e5 + b : b * 1e5 + a; if (!mid.has(key)) { let l = 0, h = 1; const on = V[a] > 0, at = t => P[a].map((v, i) => v + (P[b][i] - v) * t); for (let i = 0; i < 7; i++) { const m = (l + h) / 2; if (f(...at(m)) > 0 === on) l = m; else h = m; } mid.set(key, P.length); P.push(at((l + h) / 2)); } return mid.get(key); };
  const edge = [];
  for (const t of T) {
    const s = t.map(i => V[i] > 0), c = s[0] + s[1] + s[2]; if (c === 3) { O.push(t); continue; } if (!c) continue;
    const r = c === 1 ? s.indexOf(true) : s.indexOf(false), a = t[r], b = t[(r + 1) % 3], d = t[(r + 2) % 3], p = X(a, b), q = X(a, d);
    if (c === 1) { O.push([a, p, q]); edge.push([p, q]); } else { O.push([p, b, d], [p, d, q]); edge.push([q, p]); }
  }
  if (rim) { const low = new Map(), L = i => { if (!low.has(i)) { const g = grad(P[i]); low.set(i, P.length); P.push(P[i].map((v, e) => v - g[e] * rim)); } return low.get(i); }; for (const [a, b] of edge) O.push([a, L(a), b], [b, L(a), L(b)]); }
  return { P, T: O };
}
const gradOf = f => p => { const e = 0.004, [x, y, z] = p, g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };
// Mesh -> geometry with true normals and a soft colour that darkens in the grooves between muscles.
function toGeometry({ P, T }, f, { base, dark = base, light = base, reach = 0.05, gain = 1 }) {
  const used = new Map(), p = [], nn = [], col = [], ix = [], G = gradOf(f), A = new THREE.Color(base), B = new THREE.Color(dark), C = new THREE.Color(light), c = new THREE.Color();
  for (const t of T) for (const i of t) {
    if (!used.has(i)) {
      used.set(i, used.size); const q = P[i], g = G(q), d0 = f(...q), h = (f(q[0] + g[0] * reach, q[1] + g[1] * reach, q[2] + g[2] * reach) - d0) / reach, inner = (f(q[0] - g[0] * reach * 0.8, q[1] - g[1] * reach * 0.8, q[2] - g[2] * reach * 0.8) - d0) / (reach * 0.8);
      p.push(...q); nn.push(...g); c.copy(A).lerp(B, cl((1 - h) * 1.5 * gain)); c.lerp(C, cl((1 + inner) * 1.1) * 0.6 * cl(0.45 + g[1] * 0.6)); col.push(c.r, c.g, c.b);
    }
    ix.push(used.get(i));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.userData.keepColor = true;
  return g;
}

// ----------------------------------------------------------------- anatomy (right side, mirrored)
const SH = [0.42, 0.5, 0.01], EL = [0.565, 0.2, -0.13], WR = [0.245, 0.345, -0.42];
const mix = (a, b, t, o = [0, 0, 0]) => a.map((v, i) => v + (b[i] - v) * t + o[i]);
const TORSO = [
  ell([0, 0.1, 0.01], [0.215, 0.24, 0.165], 0.05), ell([0, 0.39, 0.015], [0.3, 0.25, 0.19], 0.08),
  ell([0.27, 0.36, 0.06], [0.105, 0.2, 0.115], 0.05),                                    // lats
  ell([0.135, 0.45, -0.125], [0.155, 0.112, 0.095], 0.028),                              // chest
  ell([0.15, 0.49, 0.145], [0.13, 0.11, 0.075], 0.03),                                   // shoulder blades
  belly([0.055, 0.02, 0.15], [0.07, 0.42, 0.17], 0.05, 0.03),                            // lower back
  cap([0, 0.5, 0.01], [0, 0.78, -0.02], 0.13, 0.108, 0.07),                              // neck
  cap([0.05, 0.71, 0.045], [0.34, 0.565, 0.03], 0.075, 0.07, 0.06),                      // trapezius
  cut(cap([0, 0.02, 0.215], [0, 0.6, 0.235], 0.022, 0.022, 0.05)), cut(cap([0, 0.36, -0.235], [0, 0.54, -0.21], 0.012, 0.012, 0.05)),
];
const DELT = [belly([0.4, 0.655, -0.03], [0.52, 0.345, -0.07], 0.115, 0.03), belly([0.4, 0.655, 0.03], [0.53, 0.345, 0.0], 0.12, 0.025), belly([0.3, 0.6, 0.08], [0.5, 0.39, 0.05], 0.085, 0.03)];
const ARMS = [
  cap(SH, EL, 0.09, 0.07, 0.03), belly(mix(SH, EL, 0.2, [-0.02, 0, -0.055]), mix(SH, EL, 1.0, [-0.02, 0.01, -0.06]), 0.098, 0.022), // biceps
  belly(mix(SH, EL, 0.12, [0.02, 0, 0.055]), mix(SH, EL, 0.98, [0.02, 0, 0.055]), 0.09, 0.025),                                   // triceps
  cap(EL, WR, 0.068, 0.056, 0.03), belly(mix(EL, WR, -0.12, [0.005, 0.045, 0]), mix(EL, WR, 0.72, [0.02, 0.025, 0]), 0.083, 0.025), belly(mix(EL, WR, -0.08, [0, -0.03, 0.01]), mix(EL, WR, 0.66, [0, -0.02, 0]), 0.075, 0.025),
];
const H = [0.215, 0.375, -0.462]; // middle of the fist
const HAND = (() => { // knuckles outside, fingers curl round the front of the wheel
  const s = 1.32, q = (x, y, z) => [H[0] + x * s, H[1] + y * s, H[2] + z * s], l = [cap(WR, q(0.018, -0.012, 0.012), 0.056, 0.055, 0.04), ell(q(0.012, 0, 0.002), [0.05 * s, 0.054 * s, 0.05 * s], 0.05)];
  for (let i = 0; i < 4; i++) { const y = 0.042 - i * 0.0275, r = (i === 3 ? 0.0145 : 0.0165) * s; l.push(cap(q(0.038, y, -0.026), q(0.016, y, -0.066), r, r, 0.012), cap(q(0.016, y, -0.066), q(-0.034, y - 0.002, -0.05), r, r * 0.9, 0.012)); }
  l.push(cap(q(0.0, 0.035, 0.022), q(-0.04, 0.056, -0.004), 0.021 * s, 0.02 * s, 0.03), cap(q(-0.04, 0.056, -0.004), q(-0.058, 0.044, -0.04), 0.019 * s, 0.0155 * s, 0.02)); return l;
})();

// Singlet outline: > 0 inside the cloth. Wide scoop in front, narrow racer back.
const vestLine = (x, y, z) => {
  x = abs(x); const q = cl((z + 0.07) / 0.2), b = q * q * (3 - 2 * q), oval = (cx, cy, rx, ry) => (hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry);
  return min(oval(0, 0.72, 0.15 - 0.02 * b, 0.31 - 0.16 * b), oval(0.46, 0.5 + 0.02 * b, 0.215 + 0.08 * b, 0.27 + 0.04 * b), 0.4 - x, 0.8 - y);
};
// A band wrapped round anything: belt, headband, wrist guard. rows: [along, grow, colour below this row]
//   at(k, a) -> [start outside, direction inward]; reach(point, dir) -> distance to the surface.
function wrap(t, rows, n, at, reach, { both = false, wave = null } = {}) {
  const P = [], groups = new Map(); let any;
  rows.forEach(([k, grow]) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, [o, d] = at(wave ? k + wave(a) : k, a), r = reach(o, d) - grow; P.push(o.map((v, e) => v + d[e] * r)); } });
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = rows[k][2], hex = typeof c === 'function' ? c(i) : c; if (!groups.has(hex)) groups.set(hex, []); groups.get(hex).push([a, b, a + n], [b, b + n, a + n]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex([...groups.values()].flat(2)); g.computeVertexNormals(); any = g;
  // face outward whatever the axis direction is
  const v = P[n * 2], N = new THREE.Vector3().fromBufferAttribute(any.attributes.normal, n * 2), d = at(rows[2][0], 0)[1], flip = N.x * d[0] + N.y * d[1] + N.z * d[2] > 0; void v;
  if (flip) { const q = g.attributes.normal; for (let i = 0; i < q.count; i++) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i)); }
  for (const [hex, T] of groups) { const h = new THREE.BufferGeometry(), id = new Map(), p = [], nn = [], ix = []; for (const q of T) for (const e of flip ? [q[0], q[2], q[1]] : q) { if (!id.has(e)) { id.set(e, id.size); p.push(...P[e]); nn.push(g.attributes.normal.getX(e), g.attributes.normal.getY(e), g.attributes.normal.getZ(e)); } ix.push(id.get(e)); } h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); h.setIndex(ix); both ? t.both(hex, h) : t.add(hex, h); }
  return P;
}
const march = f => (o, d) => { let r = 0; for (let i = 0; i < 24; i++) r += f(o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r) * 0.9; return r; };

export const antar = {
  neck: [0, 0.945, -0.06], seat: [0, 0.55, 0.27], scale: 0.97,
  head(h) {
    const low = h.quality === 'low', geometry = humanHead({ size: [0.2, 0.24, 0.212], jaw: 0.98, chin: 0.034, nose: 0.082, cheek: 0.012, bumps: [
      { at: [0.74, -0.62, -0.4], r: 0.32, push: 0.034, both: true }, { at: [0.3, -0.86, -0.5], r: 0.2, push: 0.014, both: true }, { at: [0.11, -0.24, -0.97], r: 0.08, push: 0.012, both: true }, { at: [0.36, 0.27, -0.9], r: 0.2, push: 0.007, both: true }, { at: [0, -0.75, -0.66], r: 0.2, push: 0.012 },
    ] });
    const texture = paintFace(SKIN, g => {
      skinTone(g, SKIN, { blush: 0xc64a35, amount: 0.34 });
      // groomed beard shadow along the jaw
      g.save(); g.beginPath(); g.moveTo(-0.26, 0.03); g.lineTo(-0.183, 0.0); g.bezierCurveTo(-0.178, -0.09, -0.14, -0.1, -0.09, -0.094); g.quadraticCurveTo(0, -0.05, 0.09, -0.094); g.bezierCurveTo(0.14, -0.1, 0.178, -0.09, 0.183, 0.0); g.lineTo(0.26, 0.03); g.lineTo(0.26, -0.3); g.lineTo(-0.26, -0.3); g.closePath(); g.shadowColor = '#5a3322'; g.shadowBlur = 20; g.fillStyle = 'rgba(82,46,33,0.5)'; g.fill(); g.restore();
      soft(g, 0, 0.0, 0.016, 0.06, GLOW, 0.75); soft(g, 0.004, -0.044, 0.02, 0.016, 0xf6c49b, 0.8); twice(g, () => soft(g, 0.026, -0.058, 0.02, 0.016, SHADOW, 0.55)); // nose
      // open friendly smile under the moustache
      g.fillStyle = '#5a1c17'; g.beginPath(); g.moveTo(-0.078, -0.108); g.quadraticCurveTo(0, -0.124, 0.078, -0.108); g.bezierCurveTo(0.06, -0.184, -0.06, -0.184, -0.078, -0.108); g.fill();
      g.fillStyle = '#e2705f'; g.beginPath(); g.ellipse(0, -0.158, 0.03, 0.008, 0, 0, 7); g.fill();
      g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(-0.072, -0.108); g.quadraticCurveTo(0, -0.124, 0.072, -0.108); g.bezierCurveTo(0.055, -0.158, -0.055, -0.158, -0.072, -0.108); g.fill();
      soft(g, 0, -0.18, 0.045, 0.01, 0xd08068, 0.9);
      twice(g, s => {
        eye(g, s, { iris: 0x7b4a1c, skin: SKIN, x: 0.077, y: 0.016, w: 0.039, h: 0.031, tilt: 0.06, lid: 0.26, size: 0.84 });
        brow(g, { color: HAIR, x: 0.083, y: 0.076, w: 0.056, thick: 0.026, tilt: 0.04 });
        g.strokeStyle = '#8a4a2ebb'; g.lineWidth = 0.004; for (const [y, a] of [[0.02, 0.012], [0.008, -0.004]]) { g.beginPath(); g.moveTo(0.124, y); g.lineTo(0.14, y + a); g.stroke(); } // laugh lines
      });
    });
    h.mark('ears'); h.ball(SKIN, 0.022, 0.044, 0.034, 0.203, -0.008, 0.022, { both: true, segs: 10, rot: [0.15, 0.45, 0] });
    h.ball(0xa9613c, 0.007, 0.022, 0.013, 0.222, -0.002, 0.012, { both: true, segs: 7, rot: [0.15, 0.45, 0] });
    // short thick top, combed up and back, sculpted as one piece
    h.mark('hair'); const locks = [];
    for (const [x, lift, r, to] of [[-0.66, 0.0, 0.03, 2.2], [0.66, 0.0, 0.03, 2.2], [-0.42, 0.026, 0.038, 2.35], [0.44, 0.026, 0.038, 2.35], [-0.15, 0.05, 0.043, 2.5], [0.17, 0.058, 0.044, 2.45]]) {
      const N = 8, pts = Array.from({ length: N + 1 }, (_, i) => { const k = i / N, f = 0.74 + (to - 0.74) * k, X = x * (1 - 0.35 * k) + 0.05 * sin(k * 3), w = sqrt(1 - X * X), g = 1 + (lift * sin(min(1, k * 0.95 + 0.12) * PI) ** 0.8 + 0.006) / 0.22; return [X * 0.2 * (1 + lift), sin(f) * 0.24 * w * g, -cos(f) * 0.212 * w * g]; });
      const R = i => r * (0.7 + 0.38 * sin((i / N) ** 0.8 * PI) - 0.5 * (i / N) ** 4); for (let i = 0; i < N; i++) locks.push(cap(pts[i], pts[i + 1], R(i), R(i + 1), i ? 0.004 : 0.012));
    }
    const hf = field(locks, false);
    // barber's fade: a thin skin of stubble on the skull, darker toward the top
    const pos = geometry.attributes.position, nor = geometry.attributes.normal, get = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)], line = curve([-0.21, 0.15], [-0.12, 0.1], [-0.08, 0.045], [-0.058, 0.005], [-0.03, 0.03], [0.02, 0.045], [0.05, 0.03], [0.09, -0.02], [0.2, -0.06]);
    const T0 = []; for (let i = 0; i < geometry.index.count; i += 3) T0.push([0, 1, 2].map(e => geometry.index.getX(i + e)));
    const hairy = (x, y, z) => max(y - line(z), min(z - 0.05 - y * 0.35, 0.06 - y));
    const fade = trimTo({ P: Array.from({ length: pos.count }, (_, i) => { const n = get(nor, i); return get(pos, i).map((v, e) => v + n[e] * 0.0035); }), T: T0 }, hairy, null);
    const whole = geometry.clone(); geometry.setIndex(T0.filter(t => t.some(i => hairy(...get(pos, i)) < 0.012)).flat()); // no skin under the stubble
    fade.T = fade.T.filter(t => !t.every(i => { const [x, y, z] = fade.P[i], b = y - 0.012 * z / 0.21; return hf(x, y, z) < -0.003 || (b > 0.1 && b < 0.143); })); // nor under hair and headband
    const fg = new THREE.BufferGeometry(), A = new THREE.Color(0xc27f55), B = new THREE.Color(0x3a231a), C = new THREE.Color(), col = [];
    fade.P.forEach(p => { const k = cl((p[1] + 0.11) / 0.24); C.copy(A).lerp(B, k * k * (3 - 2 * k)); col.push(C.r, C.g, C.b); });
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fade.P.flat(), 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setIndex(fade.T.flat()); fg.computeVertexNormals(); fg.userData.keepColor = true;
    const used = new Map(), q = { p: [], n: [], c: [], i: [] }; for (const i of fade.T.flat()) { if (!used.has(i)) { used.set(i, used.size); q.p.push(...get(fg.attributes.position, i)); q.n.push(...(i < nor.count ? get(nor, i) : get(fg.attributes.normal, i))); q.c.push(...get(fg.attributes.color, i)); } q.i.push(used.get(i)); }
    const fh = new THREE.BufferGeometry(); fh.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); fh.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); fh.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); fh.setIndex(q.i); fh.userData.keepColor = true; h.add(0, fh);
    const hs = skinOf(hf, [-0.2, 0.1, -0.24], [0.2, 0.36, 0.26], low ? 0.031 : 0.0235); h.add(0, toGeometry(trimTo(hs, (x, y, z) => hypot(x / 0.2, y / 0.24, z / 0.212) - 1.0, null), hf, { base: 0x2e1b13, dark: 0x120a07, light: 0x7a5238, reach: 0.02, gain: 1.4 }));
    // moustache: thick waves with curled ends, and finer strands on top
    h.mark('whiskers'); for (const [dy, dz, r, c, seg] of [[0, 0, [0.02, 0.028, 0.026, 0.018, 0.012, 0.008, 0.003], HAIR, 17], [0.006, -0.014, [0.007, 0.0115, 0.01, 0.007, 0.005, 0.004, 0.002], 0x4d3122, 13]])
      h.sweep(c, [[0.003, -0.08 + dy, -0.244 + dz], [0.042, -0.092 + dy, -0.238 + dz], [0.09, -0.102 + dy, -0.214 + dz], [0.137, -0.088 + dy * 0.8, -0.184 + dz], [0.163, -0.052 + dy * 0.3, -0.17 + dz], [0.15, -0.022, -0.18 + dz * 0.8], [0.127, -0.03, -0.194 + dz * 0.7], [0.128, -0.05, -0.197 + dz * 0.6]], r, { segs: seg, sides: 6, both: true, up: [0, 0.2, 1] });
    // cloth headband with a gold stripe, knotted behind, two flying ends
    h.mark('band'); const skull = new THREE.Mesh(whole, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); whole.computeBoundingSphere();
    const hit = (o, d) => { ray.set(new THREE.Vector3(...o), new THREE.Vector3(...d)); return ray.intersectObject(skull)[0]?.distance ?? 0.3; };
    wrap(h, [[0.094, 0.002, CLOTH2], [0.098, 0.017, CLOTH], [0.112, 0.022, GOLD], [0.128, 0.022, CLOTH], [0.143, 0.017, CLOTH2], [0.148, 0.002, CLOTH]], low ? 16 : 24, (k, a) => { const y = k + 0.012 * cos(a); return [[sin(a) * 0.5, y, -cos(a) * 0.5], [-sin(a), 0, cos(a)]]; }, hit);
    h.mark('knot'); h.ball(CLOTH, 0.036, 0.034, 0.028, 0, 0.108, 0.228, { segs: 10 });
    for (const [s, L, p] of [[1, 0.36, 0], [-1, 0.3, 1.5]]) h.sheet(CLOTH, (u, v) => { const w = (v - 0.5) * (0.045 + 0.06 * u); return [s * (0.015 + 0.13 * u) + w * 0.75, 0.106 - 0.1 * u + 0.03 * sin(u * 6 + p) * u + w * 0.6 * s, 0.23 + L * u]; }, { nu: 8, nv: 2, thick: 0.007, color: i => i === 6 ? GOLD : i === 7 ? CLOTH2 : CLOTH });
    // a big man's head looks small on his shoulders
    const K = 0.92; geometry.scale(K, K, K); for (const g of Object.values(h.bins).flat()) g.scale(K, K, K);
    return { geometry, texture };
  },
  body(t) {
    const low = t.quality === 'low', s = low ? 0.064 : 0.047, sv = low ? 0.078 : 0.055, all = field([...TORSO, ...DELT, ...ARMS]), G = gradOf(all), skin = { base: SKIN, dark: SHADOW, light: GLOW, gain: 1.35 };
    const cuts = (m, fs, rim = 0) => fs.reduce((q, f, i) => trimTo(q, f, gc, i === 0 ? rim : 0), m);
    // singlet: cloth, gold edge, star on the back
    const chest = field([...TORSO, ...DELT]), gc = gradOf(chest), cloth = skinOf((x, y, z) => chest(x, y, z) - 0.013, [-0.42, 0.03, -0.3], [0.42, 0.8, 0.32], sv);
    t.mark('vest'); const lift = (m, g) => ({ P: m.P.map(p => { const n = gc(p); return p.map((v, i) => v + n[i] * g); }), T: m.T }), side = x => 0.37 - abs(x), E = 0.022;
    const inside = cuts(cloth, [side, (x, y) => y - 0.1]);
    t.add(0, toGeometry(cuts(inside, [(x, y, z) => vestLine(x, y, z) - E * 0.7]), chest, { base: VEST, dark: 0x120d2b, light: 0x4a3f86 }));
    t.mark('edge'); t.add(0, toGeometry(cuts(lift(inside, 0.004), [vestLine, (x, y, z) => E - vestLine(x, y, z)], 0.024), chest, { base: GOLD, dark: 0xb86d10 }));
    t.mark('star'); const onBack = (hex, R, r2, up, n = 16) => { // flat outline laid on the curved back
      const p = [], ix = [], put = (x, y) => { let z = 0.42; for (let i = 0; i < 20; i++) z -= chest(x, y, z) * 0.9; p.push(x, y, z + up); }; put(0, 0.4);
      for (const k of [0.5, 1]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = k * (i % 2 ? r2 : R); put(sin(a) * q, 0.4 + cos(a) * q); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + n + i, 1 + j, 1 + n + j, 1 + n + i); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); t.add(hex, g);
    };
    onBack(GOLD, 0.122, 0.086, 0.02); onBack(VEST, 0.098, 0.069, 0.0235); onBack(CLOTH, 0.08, 0.05, 0.027); onBack(GOLD, 0.03, 0.03, 0.031);
    // skin, open under the singlet and inside the wrist guards
    t.mark('arms'); const whole = skinOf(all, [-0.72, 0.0, -0.44], [0.72, 0.84, 0.34], s), ax = WR.map((v, i) => v - EL[i]), aL = hypot(...ax), along = p => ((abs(p[0]) - EL[0]) * ax[0] + (p[1] - EL[1]) * ax[1] + (p[2] - EL[2]) * ax[2]) / aL / aL;
    t.add(0, toGeometry(cuts(whole, [(x, y, z) => max(0.03 - vestLine(x, y, z), abs(x) - 0.33, -0.27 - z), (x, y, z) => max(0.68 - along([x, y, z]), hypot(abs(x) - WR[0], y - WR[1], z - WR[2]) - 0.2)]), all, skin));
    void G;
    t.mark('fists'); const fist = field(HAND, false); t.both(0, toGeometry(trimTo(skinOf(fist, [0.09, 0.24, -0.62], [0.36, 0.5, -0.38], low ? 0.031 : 0.0235), (x, y, z) => 1.04 - along([x, y, z]) + 0.0 > 0 && z > -0.45 ? -1 : 1, null), fist, { ...skin, reach: 0.02, gain: 1.3 }));

    // champion's belt: wide leather, gold rims, embroidered diamonds, round buckle
    t.mark('belt'); const waist = march(chest), W0 = 0.05, round = (k, a) => [[sin(a) * 0.5, k, 0.01 - cos(a) * 0.5], [-sin(a), 0, cos(a)]], n = low ? 18 : 26;
    wrap(t, [[W0 - 0.004, 0.004, GOLD], [W0, 0.03, GOLD], [W0 + 0.024, 0.034, LEATHER], [W0 + 0.027, 0.028, LEATHER], [W0 + 0.143, 0.028, GOLD], [W0 + 0.146, 0.034, GOLD], [W0 + 0.17, 0.03, GOLD], [W0 + 0.174, 0.004, GOLD]], n, round, waist);
    for (let i = 1; i < 12; i++) { const a = i / 12 * PI * 2, [o, d] = round(W0 + 0.085, a), r = waist(o, d) - 0.031, p = o.map((v, e) => v + d[e] * r); for (const [z, hex, g] of [[0.036, CREAM, 0], [0.021, i % 2 ? TEAL : CLOTH, 0.004]]) { const b = new THREE.OctahedronGeometry(1, 0); b.scale(z, z * 1.25, 0.009); b.rotateY(-a); b.translate(p[0] - d[0] * g, p[1], p[2] - d[2] * g); t.add(hex, b); } }
    { const [o, d] = round(W0 + 0.085, 0), z = o[2] + d[2] * (waist(o, d) - 0.036); t.cyl(GOLD, 0.088, 0.03, 0, W0 + 0.085, z, { segs: 18, r2: 0.078 }); t.ball(CLOTH, 0.045, 0.045, 0.022, 0, W0 + 0.085, z - 0.016, { segs: 10 }); }
    t.mark('trousers'); t.sweep(0x3a1f5e, [[0.12, 0.0, 0.0], [0.12, 0.03, -0.16], [0.13, 0.02, -0.36]], [0.12, 0.125, 0.09], { segs: 4, sides: 8, both: true }); // trousers

    // leather wrist guards with gold rims
    t.mark('guards'); const arm = field([...ARMS, HAND[0]], false), am = march(arm), dir = ax.map(v => v / aL), u = new THREE.Vector3(...dir).cross(new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3(...dir).cross(u).normalize();
    const around = (k, a) => { const d = [u.x * cos(a) + v.x * sin(a), u.y * cos(a) + v.y * sin(a), u.z * cos(a) + v.z * sin(a)]; return [EL.map((e, i) => e + ax[i] * k + d[i] * 0.2), d.map(q => -q)]; };
    wrap(t, [[0.565, 0.0, GOLD], [0.575, 0.017, GOLD], [0.615, 0.016, LEATHER], [0.76, 0.011, LEATHER2], [0.775, 0.02, LEATHER2], [0.885, 0.02, LEATHER], [0.9, 0.011, LEATHER], [1.02, 0.015, GOLD], [1.06, 0.017, GOLD], [1.07, 0.0, GOLD]], low ? 9 : 13, around, am, { both: true });
  },
};
