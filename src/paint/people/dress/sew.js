// The tailor of the skins: hats, coats, capes and props drawn at run time from a few rows of numbers and sewn onto the baked body (same vertex format, same bones, so no draw call more).
// Metres, bind pose of the sculpture: x = the person's right, y up, front = -z, the arms held out by 50 degrees (see armAt).
import * as THREE from 'three';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bell = (x, s) => Math.exp(-((x / s) ** 2)), TAU = Math.PI * 2;
const ARM = 50 * Math.PI / 180, AC = Math.cos(ARM), AS = Math.sin(ARM);
// a point on the right arm: x across (+ up and outside), d down from the shoulder, z
export const armAt = R => (x, d, z) => [R.SH[0] + x * AC + d * AS, R.SH[1] + x * AS - d * AC, z];
export const armOf = (R, x, y) => (Math.abs(x) - R.SH[0]) * AS - (y - R.SH[1]) * AC; // how far down the arm a point is
// ---- shapes: { P: [x, y, z ...], T: [i, j, k ...], U: [u, v ...] }
export const crom = (P, t) => { const n = P.length - 1, s = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(s)), k = s - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k * k * k)); };
const vol = s => { let v = 0; const { P, T } = s; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3]; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); } return v; };
const turn = s => { for (let i = 0; i < s.T.length; i += 3) { const q = s.T[i + 1]; s.T[i + 1] = s.T[i + 2]; s.T[i + 2] = q; } return s; }, shut = s => (vol(s) < 0 ? turn(s) : s);
// a net of nu x nv points, f(u, v) -> [x, y, z]; wrap closes it round u, ends: caps at v = 0 and 1
export function net(nu, nv, f, { wrap = true, ends = false } = {}) {
  const P = [], T = [], U = [], w = wrap ? nu : nu - 1; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const u = i / (wrap ? nu : nu - 1), v = j / nv; P.push(...f(u, v)); U.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < w; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; T.push(a, b, b + nu, a, b + nu, a + nu); }
  if (ends) for (const j of [0, nv]) { const c = P.length / 3; let x = 0, y = 0, z = 0; for (let i = 0; i < nu; i++) { const k = (j * nu + i) * 3; x += P[k] / nu; y += P[k + 1] / nu; z += P[k + 2] / nu; } P.push(x, y, z); U.push(0.5, j / nv); for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; j ? T.push(a, b, c) : T.push(b, a, c); } }
  return { P, T, U };
}
// turned round y: rows [radius, y], ez = depth against width, bend(a, i) -> extra [out, up]; the first and the last row close by themselves when their radius is 0
export function spin(rows, n, { ez = 1, bend = null, arc = null } = {}) { const s = net(n, rows.length - 1, (u, v) => { const i = Math.round(v * (rows.length - 1)), a = arc ? mix(arc[0], arc[1], u) : u * TAU, [r, y] = rows[i], e = bend ? bend(a, i, r, y) : [0, 0]; return [Math.cos(a) * (r + e[0]), y + e[1], Math.sin(a) * (r + e[0]) * ez]; }, { wrap: !arc }); return s; }
export const round = (rows, n, o) => shut(spin(rows, n, o));
// a rope through points [x, y, z, r]; flat = [across, high] squeezes the round section, up = where its high side looks
export function rope(C, { n = 12, k = 7, flat = [1, 1], up = [0, 1, 0], cap = true, prof = null } = {}) {
  const v = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), h = new THREE.Vector3(), O = new THREE.Vector3(); const at = Array.from({ length: n + 1 }, (_, i) => crom(C, i / n));
  return shut(net(k, n, (u, w) => { const i = Math.round(w * n), p = at[i], a = at[Math.max(0, i - 1)], b = at[Math.min(n, i + 1)], g = u * TAU; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); O.set(...(typeof up === 'function' ? up(w) : up)); s.crossVectors(t, O); if (s.lengthSq() < 1e-5) s.set(1, 0, 0); s.normalize(); h.crossVectors(s, t); const r = Math.max(1e-4, p[3] * (prof ? prof(g, w) : 1)); v.set(p[0], p[1], p[2]).addScaledVector(s, Math.cos(g) * r * flat[0]).addScaledVector(h, Math.sin(g) * r * flat[1]); return [v.x, v.y, v.z]; }, { ends: cap }));
}
// a feather, petal or leaf: spine of [x, y, z, half width], lying flat across `up`; cup bends its sides down. uv = [-1 .. 1 across, 0 .. 1 along]
export function leaf(C, up, { n = 6, k = 4, th = 0.006, cup = 0.25, tip = 0.35 } = {}) {
  const t = new THREE.Vector3(), s = new THREE.Vector3(), h = new THREE.Vector3(), at = Array.from({ length: n + 1 }, (_, i) => crom(C, i / n)), m = k * 2, S = net(m, n, (u, w) => { const i = Math.round(w * n), p = at[i], a = at[Math.max(0, i - 1)], b = at[Math.min(n, i + 1)], j = Math.round(u * m), top = j <= k, x = top ? j / k * 2 - 1 : 1 - (j - k) / k * 2; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); s.crossVectors(t, h.set(...(typeof up === 'function' ? up(w) : up))).normalize(); h.crossVectors(s, t); const e = w > 1 - tip ? Math.sqrt(Math.max(0, 1 - ((w - 1 + tip) / tip) ** 2)) : 1, W = Math.max(0.0008, p[3] * e), H = (top ? 1 : -1) * th * (1 - x * x) * Math.min(1, W / 0.02) - cup * W * x * x; return [p[0] + s.x * x * W + h.x * H, p[1] + s.y * x * W + h.y * H, p[2] + s.z * x * W + h.z * H]; }, { ends: true });
  for (let i = 0; i < S.U.length / 2; i++) { const j = Math.round(S.U[i * 2] * m) % m; S.U[i * 2] = i >= (n + 1) * m ? 0 : j <= k ? j / k * 2 - 1 : 1 - (j - k) / k * 2; } return shut(S);
}
// cloth: f(u, v) is its outside; th = how thick. Gives the outside with its edges, and the lining. out(p) = away from what it covers
export function cloth(nu, nv, f, { th = 0.007, wrap = false, axis = [0, 0] } = {}) {
  const A = net(nu, nv, f, { wrap }), N = normalsOf(A), n = A.P.length / 3; let s = 0; for (let i = 0; i < n; i++) s += N[i * 3] * (A.P[i * 3] - axis[0]) + N[i * 3 + 2] * (A.P[i * 3 + 2] - axis[1]); if (s < 0) { turn(A); for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
  const B = { P: A.P.map((v, i) => v - N[i] * th), T: [], U: [...A.U] }; for (let i = 0; i < A.T.length; i += 3) B.T.push(A.T[i], A.T[i + 2], A.T[i + 1]);
  // the edge: a narrow strip that joins both sides
  const E = { P: [], T: [], U: [] }, run = L => { const b = E.P.length / 3; for (const i of L) { E.P.push(...A.P.slice(i * 3, i * 3 + 3), ...B.P.slice(i * 3, i * 3 + 3)); E.U.push(A.U[i * 2], A.U[i * 2 + 1], A.U[i * 2], A.U[i * 2 + 1]); } for (let k = 0; k + 1 < L.length; k++) { const q = b + k * 2; E.T.push(q, q + 1, q + 3, q, q + 3, q + 2); } };
  const row = j => Array.from({ length: nu + (wrap ? 1 : 0) }, (_, i) => j * nu + i % nu), col = i => Array.from({ length: nv + 1 }, (_, j) => j * nu + i), flip = s < 0; run(flip ? row(0).reverse() : row(0)); run(flip ? row(nv) : row(nv).reverse()); if (!wrap) { run(flip ? col(0) : col(0).reverse()); run(flip ? col(nu - 1).reverse() : col(nu - 1)); }
  const o = A.P.length / 3; return [{ P: [...A.P, ...E.P], T: [...A.T, ...E.T.map(i => i + o)], U: [...A.U, ...E.U] }, B];
}
// a flat outline [x, y] with thickness (z), its edge broken once
export function slab(pts, th, bev = 0.003) {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(v)) v.reverse(); const n = v.length, H = th / 2, P = [], T = [], U = [], inn = v.map((p, i) => { const a = v[(i + n - 1) % n], b = v[(i + 1) % n], e = new THREE.Vector2(b.y - a.y, a.x - b.x).normalize(); return [p.x - e.x * bev, p.y - e.y * bev]; }), rows = [[inn, H], [v.map(p => [p.x, p.y]), H - bev], [v.map(p => [p.x, p.y]), bev - H], [inn, -H]];
  for (const [q, z] of rows) for (const [x, y] of q) { P.push(x, y, z); U.push(x, y); } for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n + i, b = r * n + j; T.push(a, a + n, b + n, a, b + n, b); }
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(inn.map(p => new THREE.Vector2(...p)), [])) { T.push(i, j, k); T.push(3 * n + i, 3 * n + k, 3 * n + j); } return shut({ P, T, U });
}
export const star = (n, R, r, a0 = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i / (n * 2) * TAU, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const disc = (r, n, ez = 1) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r * ez]);
export const ball = (r, n = 10, m = 6, [a, b, c] = [1, 1, 1]) => shut(net(n, m, (u, v) => { const t = v * Math.PI, q = Math.sin(t) * r; return [Math.cos(u * TAU) * q * a, -Math.cos(t) * r * b, Math.sin(u * TAU) * q * c]; }));
export const box = (w, h, d, r = 0.004) => { const X = w / 2, Y = h / 2; return slab([[-X + r, -Y], [X - r, -Y], [X, -Y + r], [X, Y - r], [X - r, Y], [-X + r, Y], [-X, Y - r], [-X, -Y + r]], d, r); };
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
// moves a shape: { at, rx, ry, rz, s, along: [direction its y takes] }
export const frame = (o = {}) => { if (o.along) _q.setFromUnitVectors(_v.set(0, 1, 0), new THREE.Vector3(...o.along).normalize()).multiply(new THREE.Quaternion().setFromEuler(_e.set(0, o.ry || 0, 0))); else _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')); const s = o.s ?? 1; return new THREE.Matrix4().compose(new THREE.Vector3(...(o.at || [0, 0, 0])), _q.clone(), Array.isArray(s) ? _s.set(...s).clone() : new THREE.Vector3(s, s, s)); };
export function put(s, o) { const m = o.isMatrix4 ? o : frame(o), P = new Array(s.P.length); for (let i = 0; i < P.length; i += 3) { _v.set(s.P[i], s.P[i + 1], s.P[i + 2]).applyMatrix4(m); P[i] = _v.x; P[i + 1] = _v.y; P[i + 2] = _v.z; } return { ...s, P }; }
export const join = l => { const o = { P: [], T: [], U: [] }; for (const s of l) { const b = o.P.length / 3; for (const v of s.P) o.P.push(v); for (const v of s.U) o.U.push(v); for (const t of s.T) o.T.push(t + b); } return o; };
function normalsOf({ P, T }) { const N = new Float32Array(P.length), at = new Map(), id = new Int32Array(P.length / 3); for (let i = 0; i < id.length; i++) { const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); let q = at.get(k); if (q === undefined) at.set(k, q = i); id[i] = q; }
  for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const o = id[T[i + k]] * 3; N[o] += x; N[o + 1] += y; N[o + 2] += z; } }
  for (let i = 0; i < id.length; i++) { const o = id[i] * 3, l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; if (id[i] === i) { N[o] /= l; N[o + 1] /= l; N[o + 2] /= l; } else { N[i * 3] = N[o]; N[i * 3 + 1] = N[o + 1]; N[i * 3 + 2] = N[o + 2]; } } return N; }
const col = new THREE.Color(), tint = c => { if (typeof c === 'string') { const k = Number(c.slice(1) || 1); return [k, k, k, 1]; } col.set(c); return [col.r, col.g, col.b, 0]; };
const flipB = b => (/[RL]$/.test(b) ? b.slice(0, -1) + (b.endsWith('R') ? 'L' : 'R') : b);
// ---- the work table. add(shape, stuff, weights, { mirror, crease })
// stuff: { a, b: colours like in the baked data, g: gloss, k: kind, p: pattern (look.js), x(x, y, z, u, v): from a to b, o(..): how open to the sky, sway(..): metres it flutters }
export class Table {
  constructor(R, low) { this.R = R; this.low = low; this.bones = R.bones.map(b => b[0]); this.P = []; this.N = []; this.C = []; this.X = []; this.U = []; this.J = []; this.W = []; this.S = []; this.I = []; this.arm = armAt(R); }
  n(hi, lo) { return this.low ? lo : hi; }
  add(s, m, w, { mirror = false, crease = 0.95 } = {}) {
    const { P, T } = s, U = m.p && m.p < 10 ? s.U.map((v, i) => (i % 2 ? 0 : m.arm ? 1 : 0)) : s.U, n = T.length / 3, F = new Float32Array(n * 6), at = new Map(), key = i => Math.round(P[i * 3] * 2e4) * 73856093 ^ Math.round(P[i * 3 + 1] * 2e4) * 19349663 ^ Math.round(P[i * 3 + 2] * 2e4) * 83492791, K = T.map(key), CC = Math.cos(crease), a = tint(m.a), b = m.b === undefined ? a : tint(m.b);
    for (let i = 0; i < n; i++) { const A = T[i * 3] * 3, B = T[i * 3 + 1] * 3, D = T[i * 3 + 2] * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[D] - P[A], vy = P[D + 1] - P[A + 1], vz = P[D + 2] - P[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; F.set([x, y, z, x / l, y / l, z / l], i * 6); for (let k = 0; k < 3; k++) { let q = at.get(K[i * 3 + k]); if (!q) at.set(K[i * 3 + k], q = []); q.push(i); } }
    const seen = new Map(), I = [];
    for (let i = 0; i < n; i++) { const f = i * 6; if (Math.hypot(F[f], F[f + 1], F[f + 2]) < 1e-11) continue; for (let k = 0; k < 3; k++) { const v = T[i * 3 + k]; let x = 0, y = 0, z = 0; for (const j of at.get(K[i * 3 + k])) { const h = j * 6; if (F[f + 3] * F[h + 3] + F[f + 4] * F[h + 4] + F[f + 5] * F[h + 5] < CC) continue; x += F[h]; y += F[h + 1]; z += F[h + 2]; } const l = Math.hypot(x, y, z) || 1, N = [x / l, y / l, z / l], id = v + '|' + Math.round(N[0] * 14) + '|' + Math.round(N[1] * 14) + '|' + Math.round(N[2] * 14); let q = seen.get(id); if (q === undefined) { q = this.P.length / 3; seen.set(id, q); const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], uv = [U[v * 2], U[v * 2 + 1]], t = m.x ? clamp(m.x(...p, ...uv), 0, 1) : 0; this.P.push(...p); this.N.push(...N); for (let c = 0; c < 4; c++) this.C.push(a[c] + (b[c] - a[c]) * t); this.X.push(Math.round((m.g ?? 0.1) * 255), (m.k || 0) * 25, Math.round(clamp(m.o ? m.o(...p, ...uv) : 1, 0, 1) * 255), (m.p || 0) * 10); this.U.push(...uv); this.S.push(m.sway ? m.sway(...p, ...uv) : 0); this.bind(typeof w === 'string' ? [[w, 1]] : w(...p, ...uv)); } I.push(q); } }
    for (const i of I) this.I.push(i);
    if (mirror) { const back = new Map(); for (let i = 0; i < I.length; i += 3) for (const j of [I[i], I[i + 2], I[i + 1]]) { let q = back.get(j); if (q === undefined) { q = this.P.length / 3; back.set(j, q); this.P.push(-this.P[j * 3], this.P[j * 3 + 1], this.P[j * 3 + 2]); this.N.push(-this.N[j * 3], this.N[j * 3 + 1], this.N[j * 3 + 2]); for (let c = 0; c < 4; c++) { this.C.push(this.C[j * 4 + c]); this.X.push(this.X[j * 4 + c]); this.J.push(this.bones.indexOf(flipB(this.bones[this.J[j * 4 + c]]))); this.W.push(this.W[j * 4 + c]); } this.U.push(this.U[j * 2], this.U[j * 2 + 1]); this.S.push(this.S[j]); } this.I.push(q); } }
    return this;
  }
  bind(l) { l = l.filter(q => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = l.reduce((a, q) => a + q[1], 0) || 1; for (let i = 0; i < 4; i++) { this.J.push(l[i] ? this.bones.indexOf(l[i][0]) : 0); this.W.push(l[i] ? Math.round(l[i][1] / s * 255) : 0); } }
}
// ---- how cloth follows the bones
export const wTorso = R => (x, y) => { const a = sm(R.HIP[1] - 0.01, R.SP + 0.03, y), b = sm(R.SP, R.CH + 0.05, y); return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', a * b]]; };
export const wArm = R => (x, y) => { const d = armOf(R, x, y), c = sm(0.045, -0.03, d), k = sm(R.ELB - 0.045, R.ELB + 0.045, d); return [['chest', c], ['armR', (1 - c) * (1 - k)], ['foreR', k * (1 - c)]]; };
export const wLeg = R => (x, y) => { const k = sm(R.knee + 0.045, R.knee - 0.045, y), h = sm(R.HIP[1] - 0.05, R.HIP[1] + 0.04, y); return [['hips', h], ['thiR', (1 - k) * (1 - h)], ['shiR', k * (1 - h)]]; };
// a skirt or the tails of a coat: goes along with both thighs, more the lower it hangs
export const wSkirt = (R, most = 0.5, spread = 0.1) => { const T = wTorso(R); return (x, y, z) => { if (y > R.HIP[1] + 0.03) return T(x, y); const k = most * sm(R.HIP[1] + 0.03, R.HIP[1] - 0.16, y), r = sm(-spread, spread, x); return [['hips', 1 - k], ['thiR', k * r], ['thiL', k * (1 - r)]]; }; };
// upright rows [y, half width, front, back] with soft curves between
export const loft = rows => y => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++; const t = (y - rows[i][0]) / (rows[i + 1][0] - rows[i][0]), a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], k = clamp(t, 0, 1), h = c[0] - b[0], o = []; for (let j = 1; j < 4; j++) { const m0 = (c[j] - a[j]) / Math.max(1e-6, c[0] - a[0]) * h, m1 = (d[j] - b[j]) / Math.max(1e-6, d[0] - b[0]) * h, k2 = k * k, k3 = k2 * k; o.push((2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c[j] + (k3 - k2) * m1); } return o; };
// a point on such a body: angle 0 = right side, -90 degrees = front; grow = how far out
export const onLoft = L => (a, y, grow = 0) => { const [w, f, b] = L(y), c = Math.cos(a), s = Math.sin(a); return [c * (w + grow), y, s * ((s < 0 ? f : b) + grow)]; };
// presses hair under a hat: m = where the hat stands, [rx, ry, rz] = the room in it, all of it above its own y = 0
export function press(m, [rx, ry, rz], soft = 0.07, near = 0) { const back = m.clone().invert(), v = new THREE.Vector3(); return p => { v.set(p[0], p[1], p[2]).applyMatrix4(back); if (v.y < -soft) return p; const q = Math.hypot(v.x / rx, v.z / rz), keep = near ? sm(near * 0.8, near, q) : 0; if (keep >= 1) return p; const y = Math.max(0, v.y), most = v.y < 0 ? mix(1.6, 0.94, sm(-soft, 0, v.y)) : 0.94; if (q > most) { v.x *= most / q; v.z *= most / q; } const top = ry * Math.sqrt(Math.max(0, 1 - Math.min(q, most) ** 2 * 0.9)) * 0.96; if (y > top) v.y = top; v.applyMatrix4(m); return [mix(v.x, p[0], keep), mix(v.y, p[1], keep), mix(v.z, p[2], keep)]; }; }
// ---- sews the finished pieces onto an unpacked body. D: { hide(m, x, y, z, arm), press(p, m) }
export function sew(g, T, D) {
  const at = g.attributes, n = at.position.count, m = T.P.length / 3, names = g.userData.names, M = g.userData.mat, P = at.position.array, I = [], src = g.index.array;
  if (D.press) for (let i = 0; i < n; i++) { const q = D.press([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], names[M[i]]); if (q) { P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; } }
  for (let i = 0; i < src.length; i += 3) { if (D.hide) { const a = src[i], b = src[i + 1], c = src[i + 2]; if (D.hide(names[M[a]], (P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3)) continue; } I.push(src[i], src[i + 1], src[i + 2]); } for (const i of T.I) I.push(i + n);
  const o = new THREE.BufferGeometry(), N = n + m, add = (name, Arr, size, more, norm, k = 1, scale = 1) => { const a = new Arr(N * size); if (at[name]) { const q = at[name].array; for (let i = 0; i < n * size; i++) a[i] = q[i] * scale; } for (let i = 0; i < m * size; i++) a[n * size + i] = more[i] * k; o.setAttribute(name, new THREE.BufferAttribute(a, size, norm)); return a; };
  add('position', Float32Array, 3, T.P, false); add('normal', Int8Array, 3, T.N, true, 127); add('tint', Float32Array, 4, T.C, false); add('fx', Uint8Array, 4, T.X, true); const UV = add('uvA', Float32Array, 2, T.U, false, 1, 1 / 127), J = add('skinIndex', Uint8Array, 4, T.J, false), W = add('skinWeight', Uint8Array, 4, T.W, true); add('sway', Float32Array, 1, T.S, false);
  // patterns on the baked sleeves run round the arm: the shader has to know
  const arms = T.bones.map(b => /^(arm|fore)/.test(b)), F = o.attributes.fx.array; for (let i = 0; i < n; i++) if (F[i * 4 + 3] && F[i * 4 + 3] < 100) { let k = 0; for (let j = 0; j < 4; j++) if (arms[J[i * 4 + j]]) k += W[i * 4 + j]; UV[i * 2] = k > 127 ? 1 : 0; }
  o.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
