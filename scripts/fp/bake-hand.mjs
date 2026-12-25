// Makes the skin of the first-person hands: a smooth solid from round cones, an even net of triangles laid on it, weights for the bones, shade and warmth per point.
// node scripts/fp/bake-hand.mjs  ->  src/battle/fp/hand-data.js
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Matrix4, Vector3 } from 'three';
import { FINGERS, REST, matrices, armSize } from '../../src/battle/fp/skeleton.js';
const { hypot, min, max, abs, sqrt, exp, sin, cos, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const cone = (px, py, pz, a, b, r1, r2) => { // iq's round cone
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2, ax = px - a[0], ay = py - a[1], az = pz - a[2], y = ax * bx + ay * by + az * bz, z = y - l2, cx = ax * l2 - bx * y, cy = ay * l2 - by * y, cz = az * l2 - bz * y, x2 = cx * cx + cy * cy + cz * cz, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il - r2; if (Math.sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il - r1; return (sqrt(x2 * a2 * il) + y * rr) * il - r1; };
const ell = (px, py, pz, c, r) => { const x = (px - c[0]) / r[0], y = (py - c[1]) / r[1], z = (pz - c[2]) / r[2], k0 = hypot(x, y, z), k1 = hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1; };
function triDist(p, a, b, c) { // to a flat triangle
  const s = (u, v) => u.map((q, i) => q - v[i]), d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], x = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ba = s(b, a), pa = s(p, a), cb = s(c, b), pb = s(p, b), ac = s(a, c), pc = s(p, c), n = x(ba, ac), sg = Math.sign(d(x(ba, n), pa)) + Math.sign(d(x(cb, n), pb)) + Math.sign(d(x(ac, n), pc)), e = (E, P) => { const t = clamp(d(E, P) / d(E, E)), q = P.map((v, i) => v - E[i] * t); return d(q, q); };
  return sqrt(sg < 2 ? min(e(ba, pa), e(cb, pb), e(ac, pc)) : d(n, pa) ** 2 / d(n, n)); }

export function solid(glove, pose = REST) {
  const G = glove ? 1 : 0, M = matrices(pose), I = M.map(m => m.clone().invert().elements), tipOf = (i, k) => { const v = new Vector3(0, 0, -FINGERS[i].len[k]).applyMatrix4(M[i * 3 + k]); return [v.x, v.y, v.z]; }, O = i => FINGERS[i].at;
  const local = (e, x, y, z, o) => { o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; return o; }, L = [0, 0, 0], Z0 = [0, 0, 0];
  const fat = i => (glove ? (i ? 1.25 : 1.2) : 1);
  // one finger, all three links
  function finger(i, x, y, z) {
    const f = FINGERS[i], s = fat(i), r = f.r.map(q => q * s); let d = 1; const T = i === 0;
    for (let k = 0; k < 3; k++) {
      const l = f.len[k], p = local(I[i * 3 + k], x, y, z, L), px = p[0], py = p[1] * 1.04, pz = p[2]; let q;
      if (k < 2) {
        q = cone(px, py, pz, Z0, [0, 0, -l], r[k] * (T && k === 0 ? 1.04 : 1), r[k + 1]);
        if (!(T && k === 0)) q = smin(q, ell(px, py, pz, [0, -r[k] * 0.26, -l * 0.5], [r[k] * 0.86, r[k] * 0.84, l * 0.36]), 0.004); // soft pad on the inside
        else q = smin(q, ell(px, py, pz, [0.001, -r[0] * 0.35, -l * 0.42], [r[0] * 1.02, r[0] * 1.02, l * 0.62]), 0.008); // ball of the thumb
        if (!glove) q = smin(q, ell(px, py, pz, [0, r[k + 1] * 0.26, -l], [r[k + 1] * 0.92, r[k + 1] * 0.84, r[k + 1] * 1.0]), 0.0035); // knuckle
      } else {
        q = cone(px, py, pz, Z0, [0, -0.0006, -(l - r[3])], r[2], r[3]);
        q = smin(q, ell(px, py, pz, [0, -r[3] * 0.32, -l * 0.52], [r[3] * 1.06, r[3] * 0.86, l * 0.4]), 0.004); // finger tip
        if (!glove) q = max(q, -(ell(px, py, pz, [0, r[3] * 2.42, -l * 0.66], [r[3] * 2.3, r[3] * 1.5, l * 0.7]))); // flat bed of the nail
      }
      d = k ? smin(d, q, 0.0025) : q;
    }
    return d;
  }
  const mc = [1, 2, 3, 4].map(i => { const a = O(i); return [[a[0] * 0.46, a[1] * 0.3 + 0.001, -0.008], [a[0], a[1] - 0.0008, a[2] + 0.002]]; }), tm = tipOf(0, 0), idx = O(1), w1 = [mix(O(0)[0], tm[0], 0.86), mix(O(0)[1], tm[1], 0.86), mix(O(0)[2], tm[2], 0.86)], w2 = [idx[0] + 0.004, idx[1] - 0.004, idx[2] + 0.014], w0 = [-0.012, -0.004, -0.028];
  function palm(x, y, z) {
    let d = 1; for (let i = 0; i < 4; i++) d = smin(d, cone(x, y, z, mc[i][0], mc[i][1], 0.0125 + G * 0.003, [0.0118, 0.0119, 0.0114, 0.0104][i] + G * 0.0032), 0.013);
    d = smin(d, ell(x, y, z, [0.002, -0.0075, -0.052], [0.031, 0.0105 + G * 0.003, 0.038]), 0.012);
    d = smin(d, ell(x, y, z, [0.0225, -0.0105, -0.036], [0.0135 + G * 0.002, 0.0125 + G * 0.002, 0.031]), 0.011); // heel of the hand
    d = smin(d, ell(x, y, z, [-0.0155, -0.0125, -0.036], [0.0165, 0.0128 + G * 0.002, 0.0275]), 0.011); // ball of the thumb, palm side
    d = smin(d, ell(x, y, z, [0.001, -0.0062, -0.082], [0.036, 0.0098 + G * 0.003, 0.0115]), 0.009); // pads under the fingers
    d = smin(d, triDist([x, y, z], w0, w1, w2) - (0.0056 + G * 0.0028), 0.013); // web between thumb and index
    if (!glove) for (let i = 0; i < 4; i++) { const a = O(i + 1); d = smin(d, cone(x, y, z, [a[0] * 0.36, 0.0135, -0.012], [a[0], a[1] + 0.0092, a[2] + 0.006], 0.0017, 0.0026), 0.0075); d = smin(d, ell(x, y, z, [a[0], a[1] + 0.0042, a[2] + 0.001], [0.0088, 0.0098, 0.0115]), 0.006); } // tendons and knuckles
    // wrist and forearm
    const t = z, fat2 = glove ? 0.006 * ss(-0.02, 0.0, t) : 0, [ax0, ay0] = armSize(t), ax = ax0 + fat2, ay = ay0 + fat2, u = hypot(x / ax, (y - 0.001) / ay), g = hypot(x / ax / ax, (y - 0.001) / ay / ay), arm = u < 1e-6 ? -ay : u * (u - 1) / max(g, 1e-6), fz = max(-0.004 - z, z - 0.52);
    d = smin(d, max(arm, fz), z < 0.03 ? 0.016 : 0.002); if (!glove) { d = smin(d, ell(x, y, z, [0.019, 0.0105, 0.014], [0.0085, 0.0085, 0.0125]), 0.009); d = smin(d, cone(x, y, z, [-0.007, -0.0165, 0.0], [-0.006, -0.02, 0.06], 0.0024, 0.0028), 0.009); } return d;
  }
  const K = [0.012, 0.0075, 0.0075, 0.0075, 0.0075], FD = [0, 0, 0, 0, 0];
  function dist(x, y, z) { if (z > 0.035) return palm(x, y, z); const p = palm(x, y, z); let d = p; for (let i = 0; i < 5; i++) { const f = finger(i, x, y, z); FD[i] = f; const q = smin(p, f, K[i]); d = i ? smin(d, q, 0.0016) : q; } return d; }
  return { dist, FD, I, M, local, palm };
}

// ---- an even net on the solid
function skin(sd, size, cell) {
  const lo = [-0.092, -0.066, -0.226], hi = [0.066, 0.062, 0.53], n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell[i]) + 1), F = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => (k * n[1] + j) * n[0] + i;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[id(i, j, k)] = sd(lo[0] + i * cell[0], lo[1] + j * cell[1], lo[2] + k * cell[2]);
  const V = [], Tt = [], at = new Int32Array(F.length).fill(-1);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let c = 0, x = 0, y = 0, z = 0; const val = (a, b, d) => F[id(i + a, j + b, k + d)]; for (const [a, b] of EDGES) { const u = val(...a), v = val(...b); if ((u < 0) === (v < 0)) continue; const t = u / (u - v); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; c++; } if (!c) continue; at[id(i, j, k)] = V.length; V.push([lo[0] + (i + x / c) * cell[0], lo[1] + (j + y / c) * cell[1], lo[2] + (k + z / c) * cell[2]]); }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? Tt.push([a, c, b], [a, d, c]) : Tt.push([a, b, c], [a, c, d]); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const s = F[id(i, j, k)] < 0; if (s !== F[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s); if (s !== F[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s); if (s !== F[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s); }
  return remesh(V, Tt, sd, size);
}
const EDGES = (() => { const c = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1, i >> 1 & 1, i >> 2 & 1]), o = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if (c[a].reduce((s, v, i) => s + abs(v - c[b][i]), 0) === 1) o.push([c[a], c[b]]); return o; })();
const E0 = 4e-4, grad = (sd, p) => { const [x, y, z] = p, g = [sd(x + E0, y, z) - sd(x - E0, y, z), sd(x, y + E0, z) - sd(x, y - E0, z), sd(x, y, z + E0) - sd(x, y, z - E0)], l = hypot(...g) || 1; return g.map(v => v / l); };
function project(sd, p, steps = 3) { for (let s = 0; s < steps; s++) { const d = sd(...p); if (abs(d) < 1e-5) break; const g = grad(sd, p); for (let i = 0; i < 3; i++) p[i] -= g[i] * d * 0.95; } return p; }
function remesh(V, T, sd, size) {
  const len = (a, b) => hypot(V[a][0] - V[b][0], V[a][1] - V[b][1], V[a][2] - V[b][2]), want = (a, b) => (size(V[a]) + size(V[b])) / 2, tn = (a, b, c) => { const A = V[a], B = V[b], C = V[c], u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const p of V) project(sd, p);
  for (let round = 0; round < 14; round++) {
    // split
    for (let pass = 0; pass < 6; pass++) { const E = edges(T), used = new Set(), list = []; for (const [k, ts] of E) { const a = k % 1e5, b = (k - a) / 1e5, r = len(a, b) / want(a, b); if (r > 1.34) list.push([r, a, b, ts]); } if (!list.length) break; list.sort((x, y) => y[0] - x[0]); let n = 0; for (const [, a, b, ts] of list) { if (ts.some(t => used.has(t))) continue; ts.forEach(t => used.add(t)); const m = V.length; V.push(project(sd, V[a].map((v, i) => (v + V[b][i]) / 2))); for (const t of ts) { const q = T[t], i = q.findIndex((v, j) => (v === a && q[(j + 1) % 3] === b) || (v === b && q[(j + 1) % 3] === a)), x = q[i], y = q[(i + 1) % 3], z = q[(i + 2) % 3]; T[t] = [x, m, z]; T.push([m, y, z]); } n++; } if (!n) break; }
    // collapse
    { const VT = V.map(() => new Set()); T.forEach((t, i) => t.forEach(v => VT[v].add(i))); const dead = new Set(), list = []; for (const [k] of edges(T)) { const a = k % 1e5, b = (k - a) / 1e5, r = len(a, b) / want(a, b); if (r < 0.78) list.push([r, a, b]); } list.sort((x, y) => x[0] - y[0]);
      const nb = v => { const s = new Set(); for (const t of VT[v]) for (const q of T[t]) if (q !== v) s.add(q); return s; };
      for (const [, a, b] of list) { if (!VT[a].size || !VT[b].size) continue; const na = nb(a), nbb = nb(b); if (!na.has(b) || len(a, b) / want(a, b) > 0.78) continue; let c = 0; for (const v of na) if (nbb.has(v)) c++; if (c !== 2) continue; const m = project(sd, V[a].map((v, i) => (v + V[b][i]) / 2)), oa = V[a], ob = V[b]; let ok = true;
        const test = v => { for (const t of VT[v]) { const q = T[t]; if (q.includes(a) && q.includes(b)) continue; const n0 = tn(...q); const s = V[v]; V[v] = m; const n1 = tn(...q); let far = false; for (const w of q) if (w !== v && len(v, w) / want(v, w) > 1.34) far = true; V[v] = s; if (far || dot(n0, n1) < 0.3 * hypot(...n0) * hypot(...n1)) return false; } return true; };
        ok = test(a) && test(b); if (!ok) continue; V[a] = m; for (const t of [...VT[b]]) { const q = T[t]; if (q.includes(a)) { dead.add(t); for (const v of q) VT[v].delete(t); } else { T[t] = q.map(v => (v === b ? a : v)); VT[a].add(t); } } VT[b].clear(); void oa; void ob; }
      T = T.filter((_, i) => !dead.has(i)); }
    // flip towards six neighbours
    { const E = edges(T), val = new Int32Array(V.length), used = new Set(), have = new Set(E.keys()); for (const k of E.keys()) { const a = k % 1e5; val[a]++; val[(k - a) / 1e5]++; } const key = (a, b) => min(a, b) + max(a, b) * 1e5;
      for (const [k, ts] of E) { if (ts.length !== 2 || used.has(ts[0]) || used.has(ts[1])) continue; const a = k % 1e5, b = (k - a) / 1e5, c = T[ts[0]].find(v => v !== a && v !== b), d = T[ts[1]].find(v => v !== a && v !== b); if (c === d || have.has(key(c, d))) continue; const f = (w, x, y, z) => abs(val[a] - w) + abs(val[b] - x) + abs(val[c] - y) + abs(val[d] - z); if (f(7, 7, 5, 5) >= f(6, 6, 6, 6)) continue; const q = T[ts[0]], i = q.indexOf(a), fwd = q[(i + 1) % 3] === b, t1 = fwd ? [a, d, c] : [a, c, d], t2 = fwd ? [d, b, c] : [c, b, d], n0 = tn(...T[ts[0]]), n1 = tn(...T[ts[1]]), m1 = tn(...t1), m2 = tn(...t2), un = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }; const N = un(un(n0).map((v, i) => v + un(n1)[i])); if (dot(un(m1), N) < 0.75 || dot(un(m2), N) < 0.75) continue; T[ts[0]] = t1; T[ts[1]] = t2; used.add(ts[0]); used.add(ts[1]); have.add(key(c, d)); val[a]--; val[b]--; val[c]++; val[d]++; } }
    // relax along the skin
    for (let s = 0; s < 3; s++) { const sum = V.map(() => [0, 0, 0, 0]); for (const [a, b, c] of T) { const ar = hypot(...tn(a, b, c)) / ((size(V[a]) + size(V[b]) + size(V[c])) / 3) ** 2, g = [0, 1, 2].map(i => (V[a][i] + V[b][i] + V[c][i]) / 3); for (const v of [a, b, c]) { for (let i = 0; i < 3; i++) sum[v][i] += g[i] * ar; sum[v][3] += ar; } } V.forEach((p, i) => { if (!sum[i][3]) return; const g = grad(sd, p), d = [0, 1, 2].map(j => sum[i][j] / sum[i][3] - p[j]), k = dot(d, g); for (let j = 0; j < 3; j++) p[j] += (d[j] - g[j] * k) * 0.7; project(sd, p); }); }
  }
  // tidy: only points in use, only the piece that holds the forearm end cap open
  T = T.filter(t => !t.every(v => V[v][2] > 0.5)); const map = new Map(), v2 = []; for (const t of T) for (let i = 0; i < 3; i++) { if (!map.has(t[i])) { map.set(t[i], v2.length); v2.push(V[t[i]]); } t[i] = map.get(t[i]); } return { V: v2, T };
}
function edges(T) { const E = new Map(); T.forEach((t, i) => { for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], k = min(a, b) + max(a, b) * 1e5, e = E.get(k); if (e) e.push(i); else E.set(k, [i]); } }); return E; }

function bake(glove) {
  const S = solid(glove), sd = S.dist, L = [0, 0, 0], k = glove ? 1.18 : 1;
  const size = p => { const z = p[2]; if (z > 0.012) return mix(0.014, 0.036, ss(0.012, 0.16, z)); let f = 1; sd(...p); for (let i = 0; i < 5; i++) f = min(f, S.FD[i]); const on = 1 - ss(0.002, 0.009, f); return k * mix(mix(0.0112, 0.014, ss(-0.03, 0.012, z)), 0.0066, on); };
  const { V, T } = skin(sd, size, [0.0021, 0.0021, 0.0032]), n = V.length, N = V.map(p => grad(sd, p));
  // weights
  let W = V.map(p => { const w = new Float64Array(17), [x, y, z] = p, arm = ss(-0.012, 0.022, z); w[0] = arm; if (z > 0.02) { w[0] = 1; return w; } sd(x, y, z); const pd = S.palm(x, y, z), own = S.FD.slice(), best = min(...own); let left = 1 - arm, sum = 0; const sh = own.map(d => exp(-(d - best) / 0.0016)); sh.forEach(v => { sum += v; });
    for (let i = 0; i < 5; i++) { const s = sh[i] / sum; if (s < 0.01) continue; const f = FINGERS[i], z0 = S.local(S.I[i * 3], x, y, z, L)[2], z1 = S.local(S.I[i * 3 + 1], x, y, z, L)[2], z2 = S.local(S.I[i * 3 + 2], x, y, z, L)[2], b0 = i ? 0.0085 : 0.017, r1 = f.r[1] * 0.72, r2 = f.r[2] * 0.72; let a = ss(b0 * (i ? 0.75 : 0.5), -b0 * (i ? 1.15 : 1.3), z0) * (i ? 1 : 1 - ss(0.001, 0.012, own[0] - max(0, pd * 0))), b = ss(r1, -r1, z1), c = ss(r2, -r2, z2); if (own[i] > 0.012) a = b = c = 0; b *= a; c *= b; const q = (1 - arm) * s; w[2 + i * 3] += q * (a - b); w[3 + i * 3] += q * (b - c); w[4 + i * 3] += q * c; left -= q * a; }
    w[1] += max(0, left); return w; });
  const nb = V.map(() => new Set()); for (const t of T) for (let i = 0; i < 3; i++) { nb[t[i]].add(t[(i + 1) % 3]); nb[t[i]].add(t[(i + 2) % 3]); }
  for (let r = 0; r < 2; r++) W = W.map((w, i) => { const o = w.map(v => v * 0.5); for (const j of nb[i]) for (let q = 0; q < 17; q++) o[q] += W[j][q] * 0.5 / nb[i].size; return o; });
  // shade in the folds, warmth on knuckles and tips, which part of a glove
  const pos = new Int16Array(n * 3), nor = new Int8Array(n * 3), tone = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
  V.forEach((p, i) => { const g = N[i]; let occ = 0; for (const [h, w] of [[0.003, 0.9], [0.007, 0.8], [0.014, 0.6], [0.026, 0.4]]) occ += w * max(0, h - sd(p[0] + g[0] * h, p[1] + g[1] * h, p[2] + g[2] * h)) / h; let ao = clamp(1 - occ * 0.42, 0.25, 1), warm = 0, zone = 0; sd(...p); const own = S.FD.indexOf(min(...S.FD)), f = FINGERS[own];
    for (let k = 0; k < 3; k++) { const l = S.local(S.I[own * 3 + k], ...p, L), d = S.FD[own]; if (d > 0.006) continue; const r = f.r[k]; if (k === 2) { if (l[2] < -f.len[2] * 0.42) warm = max(warm, 0.8 * ss(-f.len[2] * 0.35, -f.len[2] * 0.95, l[2])); if (l[2] < 0) { zone = 1; } } if (k) { const j = exp(-((l[2] / r) ** 2) * 1.2); if (l[1] > 0) warm = max(warm, 0.75 * j * ss(0, r, l[1])); else ao *= 1 - 0.16 * exp(-((l[2] / 0.0022) ** 2)); } if (l[2] < 0.004 && l[2] > -f.len[k]) ao *= 1 - (own ? 0.24 : 0.1) * ss(0.55, 1, abs(l[0]) / r) * (k < 2 ? 1 : 0.6); }
    for (let q = 1; q < 5; q++) { const a = FINGERS[q].at, d = hypot(p[0] - a[0], (p[1] - a[1] - 0.009), (p[2] - a[2])); if (g[1] > 0.2) warm = max(warm, 0.6 * exp(-((d / 0.0085) ** 2))); } if (g[1] < -0.2 && p[2] < 0) warm = max(warm, 0.34); // the inside of the hand is a little rosier
    pos.set(p.map(v => Math.round(v * 5e4)), i * 3); nor.set(g.map(v => Math.round(v * 127)), i * 3); tone.set([ao * 255, warm * 255, zone * 255, (g[1] < -0.15 && p[2] < 0.0 ? 1 : 0) * 255].map(Math.round), i * 4);
    const w = [...W[i]].map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, b) => a + b[0], 0); let rest = 255; w.forEach(([v, j], q) => { const u = q === 3 ? 0 : Math.round(v / s * 255); si[i * 4 + q] = j; sw[i * 4 + q] = u; rest -= u; }); sw[i * 4] += rest; });
  // nails: small curved plates that lie on the finger tips
  const nail = []; if (!glove) for (let i = 0; i < 5; i++) { const f = FINGERS[i], M = S.M[i * 3 + 2], hw = f.r[3] * (i ? 0.9 : 0.96), z0 = -f.len[2] * (i ? 0.44 : 0.42), z1 = -f.len[2] * 0.93;
    for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) { const a = u / 2 - 1, b = v / 4, zz = mix(z0, z1, b) + a * a * (b < 0.5 ? -0.0022 * (1 - 2 * b) : 0.0026 * (2 * b - 1)), p = new Vector3(a * hw * (1 - 0.08 * abs(2 * b - 1) ** 2), f.r[3] * (1.02 - 0.34 * a * a - (b > 0.7 ? 0.12 * (b - 0.7) / 0.3 : 0)), zz).applyMatrix4(M).toArray(); project(sd, p, 6); const g = grad(sd, p), edge = abs(a) > 0.9 || v === 0, rim = edge ? -0.0001 : b > 0.9 ? 0.0009 : 0.0006; nail.push(...p.map((c, j) => c + g[j] * rim), ...g); } }
  const idx = new Uint16Array(T.flat()); console.log(glove ? 'glove' : 'hand', 'points', n, 'triangles', T.length, 'hand part', T.filter(t => V[t[0]][2] < 0.012).length);
  const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'); return { n, pos: b64(pos), nor: b64(nor), tone: b64(tone), si: b64(si), sw: b64(sw), idx: b64(idx), nail: nail.map(v => +v.toFixed(5)) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const out = { hand: bake(false), glove: bake(true) }; writeFileSync(new URL('../../src/battle/fp/hand-data.js', import.meta.url), `// Made by scripts/fp/bake-hand.mjs: points, normals, [shade, warmth, tip, palm], bones, weights. Do not edit.\nexport default ${JSON.stringify(out)};\n`); }
