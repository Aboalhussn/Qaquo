// Finds how the hands lie on every weapon: the palm is pushed against it, the fingers close until they touch, the trigger finger goes to the trigger, and nothing goes through anything.
// node scripts/fp/bake-grips.mjs [key,key] -> src/battle/fp/grips.js . What to hold and from where stands in holds.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Matrix4, Quaternion, Vector3, Euler } from 'three';
import { FINGERS, matrices, REST, HAND } from '../../src/battle/fp/skeleton.js';
import { HOLDS } from './holds.js';
import DATA from '../../src/battle/fp/hand-data.js';
import { solid } from './bake-hand.mjs';
const { hypot, min, max, abs, sqrt, exp } = Math, D = Math.PI / 180, clamp = (v, a, b) => min(b, max(a, v));
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.6;
// ---- signed distance to a weapon on a grid
function field(tris, lo, hi, c = 0.0035) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / c) + 1), F = new Float32Array(n[0] * n[1] * n[2]).fill(0.05), id = (i, j, k) => (k * n[1] + j) * n[0] + i, R = 0.045;
  const cross = Array.from({ length: n[1] * n[2] }, () => []);
  for (const [a, b, d] of tris) {
    const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), nx = u[1] * w[2] - u[2] * w[1]; const bl = [0, 1, 2].map(i => min(a[i], b[i], d[i])), bh = [0, 1, 2].map(i => max(a[i], b[i], d[i]));
    if (abs(nx) > 1e-12) for (let k = max(0, Math.floor((bl[2] - lo[2]) / c)); k <= min(n[2] - 1, Math.ceil((bh[2] - lo[2]) / c)); k++) for (let j = max(0, Math.floor((bl[1] - lo[1]) / c)); j <= min(n[1] - 1, Math.ceil((bh[1] - lo[1]) / c)); j++) { const y = lo[1] + j * c + 1.37e-5, z = lo[2] + k * c + 2.11e-5, py = y - a[1], pz = z - a[2], s = (py * w[2] - pz * w[1]) / nx, t = (u[1] * pz - u[2] * py) / nx; if (s < 0 || t < 0 || s + t > 1) continue; cross[k * n[1] + j].push([a[0] + s * u[0] + t * w[0], Math.sign(nx)]); }
    const r0 = bl.map((v, i) => max(0, Math.floor((v - R - lo[i]) / c))), r1 = bh.map((v, i) => min(n[i] - 1, Math.ceil((v + R - lo[i]) / c)));
    for (let k = r0[2]; k <= r1[2]; k++) for (let j = r0[1]; j <= r1[1]; j++) for (let i = r0[0]; i <= r1[0]; i++) { const q = id(i, j, k), d2 = triD(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c, a, b, d); if (d2 < F[q]) F[q] = d2; }
  }
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) { const l = cross[k * n[1] + j].sort((p, q) => p[0] - q[0]); let w = 0, q = 0; for (let i = 0; i < n[0]; i++) { const x = lo[0] + i * c; while (q < l.length && l[q][0] < x) w -= l[q++][1]; if (w > 0) F[id(i, j, k)] *= -1; } }
  return (x, y, z) => { const a = clamp((x - lo[0]) / c, 0, n[0] - 1.001), b = clamp((y - lo[1]) / c, 0, n[1] - 1.001), d = clamp((z - lo[2]) / c, 0, n[2] - 1.001), i = a | 0, j = b | 0, k = d | 0, u = a - i, v = b - j, w = d - k, o = id(i, j, k), nx = n[0], nxy = n[0] * n[1]; return ((F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + nx] * (1 - u) + F[o + nx + 1] * u) * v) * (1 - w) + ((F[o + nxy] * (1 - u) + F[o + nxy + 1] * u) * (1 - v) + (F[o + nxy + nx] * (1 - u) + F[o + nxy + nx + 1] * u) * v) * w; };
}
function triD(x, y, z, a, b, c) { // closest point on a triangle (Ericson)
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ap = [x - a[0], y - a[1], z - a[2]], dt = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], d1 = dt(ab, ap), d2 = dt(ac, ap); if (d1 <= 0 && d2 <= 0) return hypot(...ap); const bp = [x - b[0], y - b[1], z - b[2]], d3 = dt(ab, bp), d4 = dt(ac, bp); if (d3 >= 0 && d4 <= d3) return hypot(...bp); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return hypot(ap[0] - v * ab[0], ap[1] - v * ab[1], ap[2] - v * ab[2]); } const cp = [x - c[0], y - c[1], z - c[2]], d5 = dt(ab, cp), d6 = dt(ac, cp); if (d6 >= 0 && d5 <= d6) return hypot(...cp); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return hypot(ap[0] - w * ac[0], ap[1] - w * ac[1], ap[2] - w * ac[2]); } const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return hypot(x - b[0] - w * (c[0] - b[0]), y - b[1] - w * (c[1] - b[1]), z - b[2] - w * (c[2] - b[2])); } const q = 1 / (va + vb + vc), v = vb * q, w = vc * q; return hypot(ap[0] - ab[0] * v - ac[0] * w, ap[1] - ab[1] * v - ac[1] * w, ap[2] - ab[2] * v - ac[2] * w); }
const trisOf = (geo, at = [0, 0, 0], rx = 0) => { const p = geo.attributes.position, ix = geo.index, o = [], m = new Matrix4().makeRotationX(rx).setPosition(...at), v = new Vector3(), g = i => { v.fromBufferAttribute(p, i).applyMatrix4(m); return [v.x, v.y, v.z]; }; for (let i = 0; i < ix.count; i += 3) o.push([g(ix.getX(i)), g(ix.getX(i + 1)), g(ix.getX(i + 2))]); return o; };
// ---- the skin of a hand, quick to bend
const raw = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
function skinOf(kind) {
  const d = DATA[kind], pos = raw(d.pos, Int16Array), si = raw(d.si, Uint8Array), sw = raw(d.sw, Uint8Array), R = matrices(REST).map(m => m.clone().invert()), v = new Vector3(), pts = []; for (let i = 0; i < d.n; i++) { const p = [pos[i * 3] / 5e4, pos[i * 3 + 1] / 5e4, pos[i * 3 + 2] / 5e4]; if (p[2] > 0.03) continue; const inf = []; let top = 0, tw = 0; for (let q = 0; q < 3; q++) { const w = sw[i * 4 + q] / 255, b = si[i * 4 + q]; if (!w) continue; if (w > tw) { tw = w; top = b; } if (b < 2) inf.push([w, -1, p]); else { v.set(...p).applyMatrix4(R[b - 2]); inf.push([w, b - 2, [v.x, v.y, v.z]]); } } pts.push({ inf, bone: top, in: top > 1 ? (v.set(...p).applyMatrix4(R[top - 2]), v.y < 0) : p[1] < 0, tip: top > 1 && (top - 2) % 3 === 2 && v.z < -FINGERS[(top - 2) / 3 | 0].len[2] * 0.35 }); } return pts;
}
const M15 = Array.from({ length: 15 }, () => new Matrix4()), P = [0, 0, 0];
function at(pt, L) { let x = 0, y = 0, z = 0; for (const [w, b, p] of pt.inf) { if (b < 0) { x += w * p[0]; y += w * p[1]; z += w * p[2]; } else { const e = L[b].elements; x += w * (e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12]); y += w * (e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13]); z += w * (e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]); } } P[0] = x; P[1] = y; P[2] = z; return P; }
const LIMIT = [[-22, 58], [-28, 45], [-8, 60], [-5, 75], ...[1, 2, 3, 4].flatMap(() => [[-9, 9], [-8, 92], [2, 108], [2, 72]])];
function solve(kind, side, H, sdf, log) {
  const skin = skinOf(kind), S = H.scale || HAND, q0 = new Quaternion().setFromEuler(new Euler(...H.turn.map(v => v * D), 'YXZ')).multiply(side ? (H.way === 'side' ? L1 : L0) : R0), pose0 = H.pose || (H.wrap ? WRAP : CLOSE), fat = kind === 'glove' ? 1.25 : 1, on = H.trigger, w = H.weight || {};
  const v = new Vector3(), q = new Quaternion(), e = new Euler(), palm0 = new Vector3(...(H.palm || [0.001, -0.0155, -0.064])).multiplyScalar(S); if (side) palm0.x *= -1; const base = new Vector3(...H.at).sub(palm0.clone().applyQuaternion(q0));
  // x: 0-2 shift (cm), 3-5 turn (10 deg), 6-25 pose (10 deg)
  const x0 = new Float64Array(26); for (let i = 0; i < 20; i++) x0[6 + i] = pose0[i] / 10; const pose = new Array(20), near = new Float64Array(17), m = new Matrix4(), one = new Vector3(S, S, S), pad = new Vector3(), out = {};
  const place = x => { q.copy(q0).multiply(new Quaternion().setFromEuler(e.set(x[3] * 10 * D, x[4] * 10 * D, x[5] * 10 * D))); v.copy(base); v.x += x[0] / 100; v.y += x[1] / 100; v.z += x[2] / 100; m.compose(v, q, one); };
  function cost(x, info) {
    let c = 0; for (let i = 0; i < 20; i++) { const [a, b] = LIMIT[i], u = x[6 + i] * 10; if (u < a) c += ((a - u) / 4) ** 2; if (u > b) c += ((u - b) / 4) ** 2; pose[i] = u; } matrices(pose, M15); place(x); const E = m.elements; near.fill(0.05); let pen = 0, deep = 0;
    for (const pt of skin) { const p = at(pt, M15), a = side ? -p[0] : p[0], X = E[0] * a + E[4] * p[1] + E[8] * p[2] + E[12], Y = E[1] * a + E[5] * p[1] + E[9] * p[2] + E[13], Z = E[2] * a + E[6] * p[1] + E[10] * p[2] + E[14], d = sdf(X, Y, Z); if (d < 0) { const u = max(0, -d - 0.0006); pen += min(u, 0.012) ** 2; if (-d > deep) deep = -d; } if (pt.in && d < near[pt.bone]) near[pt.bone] = d; }
    c += pen * 5e5; // 1 mm deep at one point = 0.5
    const f = i => (max(0, near[i]) * 1000) ** 2; // mm of air under a link
    for (let i = 0; i < 5; i++) { if (i === 1 && on) continue; const k = (i ? 1 : w.thumb ?? 1) * (w.touch ?? 1); c += k * (f(2 + i * 3) * 0.004 + f(3 + i * 3) * 0.02 + f(4 + i * 3) * 0.06); } c += f(1) * 0.12;
    const tip = (i, y, z) => { pad.set(0, y, z).applyMatrix4(M15[i * 3 + 2]); if (side) pad.x *= -1; return pad.applyMatrix4(m); };
    if (on) { tip(1, -FINGERS[1].r[3] * 1.12 * fat, -FINGERS[1].len[2] * 0.5); c += (((pad.x - on[0]) * 1000) ** 2 * 0.6 + ((pad.y - on[1]) * 1000) ** 2 + ((pad.z - on[2]) * 1000) ** 2 * 1.4) * 0.06; }
    if (H.thumb) { tip(0, -FINGERS[0].r[3] * fat, -FINGERS[0].len[2] * 0.6); c += (((pad.x - H.thumb[0]) * 1000) ** 2 + ((pad.y - H.thumb[1]) * 1000) ** 2 + ((pad.z - H.thumb[2]) * 1000) ** 2) * (H.pull || 0.004); }
    // fingers beside each other, not inside each other; joints that bend together
    for (let i = 1; i < 4; i++) for (let k = 0; k < 3; k++) for (const t of [0.25, 0.8]) { const a = FINGERS[i], b = FINGERS[i + 1]; pad.set(0, 0, -a.len[k] * t).applyMatrix4(M15[i * 3 + k]); let best = 1; for (let k2 = max(0, k - 1); k2 <= min(2, k + 1); k2++) { const p1 = new Vector3(0, 0, 0).applyMatrix4(M15[(i + 1) * 3 + k2]), p2 = new Vector3(0, 0, -b.len[k2]).applyMatrix4(M15[(i + 1) * 3 + k2]), d = p2.sub(p1), s = clamp(pad.clone().sub(p1).dot(d) / d.lengthSq(), 0, 1); best = min(best, p1.addScaledVector(d, s).distanceTo(pad) - (a.r[k] + b.r[k2]) * 0.97 * fat); } if (best < 0) c += (best * 1000) ** 2 * 0.5; }
    for (let i = 1; i < 5; i++) { const o = i * 4, a = pose[o + 2], b = pose[o + 3]; c += ((b - a * 0.58) / 22) ** 2 * 0.35 + (pose[o] / 6) ** 2 * 0.25; if (i > 1 && i < 4 && !(on && i === 1)) for (let k = 1; k < 4; k++) c += ((pose[o + k] - pose[o + 4 + k]) / 18) ** 2 * 0.3; }
    for (let i = 0; i < 20; i++) c += ((pose[i] - pose0[i]) / 30) ** 2 * (i < 4 ? 0.8 : 0.12); c += (x[0] ** 2 + x[1] ** 2 + x[2] ** 2) * (w.stay ?? 0.35) + (x[3] ** 2 + x[4] ** 2 + x[5] ** 2) * (w.turn ?? 0.6);
    if (info) { out.deep = deep; out.pen = pen; out.near = [...near].map(q => +(q * 1000).toFixed(1)); } return c;
  }
  let best = null, bc = Infinity; const N = Number(process.env.N || 9000);
  for (let run = 0; run < 3; run++) { let x = Float64Array.from(x0), c; // start clear of the weapon: back off along the palm, open hand
    for (let i = 1; i < 5; i++) for (let k = 1; k < 4; k++) x[6 + i * 4 + k] *= run === 0 ? 0.75 : run === 1 ? 0.5 : 0.95; if (H.wrap) { x[6] = 5.2; x[7] = -1.5; x[8] = 0.5; x[9] = 1; } c = cost(x); let s = 1; for (let n = 0; n < N; n++) { s = 1.0 * exp(-n / N * 4.2) + 0.012; const y = Float64Array.from(x), r = rnd(); if (r < 0.3) { const i = (rnd() * 3) | 0; y[i] += gauss() * s * 1.2; if (rnd() < 0.5) y[(rnd() * 3) | 0] += gauss() * s; } else if (r < 0.42) y[3 + ((rnd() * 3) | 0)] += gauss() * s * 0.8; else if (r < 0.9) { const i = (rnd() * 5) | 0; for (let k = 0; k < 4; k++) if (rnd() < 0.55) y[6 + i * 4 + k] += gauss() * s * 2.2; } else for (let i = 0; i < 26; i++) y[i] += gauss() * s * 0.2; const d = cost(y); if (d < c) { c = d; x = y; } } if (c < bc) { bc = c; best = x; } }
  cost(best, true); place(best); if (log) console.log('  ', log, 'cost', bc.toFixed(2), 'deepest', (out.deep * 1000).toFixed(1) + ' mm', 'air', out.near.slice(1).join(' ')); return { p: [v.x, v.y, v.z].map(a => +a.toFixed(5)), q: q.toArray().map(a => +a.toFixed(5)), a: pose.map(a => Math.round(a * 10) / 10) };
}
const basis = (x, y, z) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z)));
const R0 = basis([0, -1, 0], [1, 0, 0], [0, 0, 1]); // right: fingers forward, palm to the left, thumb up
const L0 = basis([0, 0, -1], [0, -1, 0], [-1, 0, 0]); // left: fingers to the right, palm up, thumb forward
const L1 = basis([0, 1, 0], [-1, 0, 0], [0, 0, 1]); // left like right: palm to the right, thumb up
const CLOSE = [8, 14, 18, 22, 0, 45, 60, 35, 0, 55, 70, 40, 0, 58, 72, 42, 0, 60, 70, 42];
const WRAP = [38, 4, 22, 30, ...CLOSE.slice(4)];
const file = new URL('../../src/battle/fp/grips.js', import.meta.url), read = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').split('export default ')[1].trim().replace(/;$/, '')) : {}), old = read(), only = process.argv[2]?.split(','), kinds = (process.argv[3] || 'hand,glove').split(',');
for (const [key, H] of Object.entries(HOLDS)) {
  if (only && !only.includes(key)) continue; const g = await H.model(), all = [...trisOf(g.body), ...(g.fp ? trisOf(g.fp) : []), ...g.moves.filter((_, i) => !(H.skip || []).includes(i)).flatMap(m => trisOf(m.geo, m.at, m.rx || 0))]; old[key] ||= {};
  for (const kind of kinds) { const o = (old[key][kind] = {}), box = (h, r = 0.15) => [h.at.map(v => v - r), h.at.map(v => v + r)]; console.log(key, kind);
    if (H.R) { const f = field(all, ...box(H.R)); o.R = solve(kind, 0, H.R, f, 'R'); }
    if (H.L) { let f = field(all, ...box(H.L)); if (H.L.over) { const s = solid(kind === 'glove', o.R.a), m = new Matrix4().compose(new Vector3(...o.R.p), new Quaternion(...o.R.q), new Vector3(HAND, HAND, HAND)).invert(), t = new Vector3(), gf = f; const lo = H.L.at.map(v => v - 0.12), c = 0.004, n = 61, G = new Float32Array(n * n * n); for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { t.set(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c).applyMatrix4(m); G[(k * n + j) * n + i] = s.dist(t.x, t.y, t.z) * HAND; }
        const hf = (x, y, z) => { const a = clamp((x - lo[0]) / c, 0, n - 1.001), b = clamp((y - lo[1]) / c, 0, n - 1.001), d = clamp((z - lo[2]) / c, 0, n - 1.001), i = a | 0, j = b | 0, k = d | 0, u = a - i, v = b - j, w = d - k, q = (k * n + j) * n + i, N = n * n; return ((G[q] * (1 - u) + G[q + 1] * u) * (1 - v) + (G[q + n] * (1 - u) + G[q + n + 1] * u) * v) * (1 - w) + ((G[q + N] * (1 - u) + G[q + N + 1] * u) * (1 - v) + (G[q + N + n] * (1 - u) + G[q + N + n + 1] * u) * v) * w; }; f = (x, y, z) => min(gf(x, y, z), hf(x, y, z)); }
      o.L = solve(kind, 1, H.L, f, 'L'); }
    for (const [name, h] of Object.entries(H.more || {})) { const mv = h.move === undefined ? all : trisOf(g.moves[h.move].geo); o[name] = solve(kind, 1, h, field(mv, ...box(h)), name); } // in the space of that moving part
  }
  const all2 = { ...read(), [key]: old[key] }; // several runs may work side by side, each on its own weapons
  writeFileSync(file, `// Made by scripts/fp/bake-grips.mjs from holds.js: place, turn and 20 finger angles of each hand on each weapon. Do not edit.\nexport default ${JSON.stringify(all2)};\n`);
}
