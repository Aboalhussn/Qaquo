// Turns the baked bytes of one painter (scripts/people/bake.mjs) into two geometries: the body on its bones, and the head with its moods.
import * as THREE from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return unzlibSync(a); }, half = [0, 0, 0], col = new THREE.Color();
const unoct = (x, y, o, i) => { let z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z) || 1; o[i] = x / l; o[i + 1] = y / l; o[i + 2] = z / l; };
// a colour is a number, or 'T' (the team colour), or 'T0.5' (a darker one). -> [r, g, b, how much of the team]
const paint = c => { if (typeof c === 'string') { const k = Number(c.slice(1) || 1); return [k, k, k, 1]; } col.set(c); return [col.r, col.g, col.b, 0]; };
export function unpack(D, [H, b64], head) {
  const b = bytes(b64), n = H.n, m = H.mirror, N = n + m, P = new Float32Array(N * 3), Q = new Int8Array(N * 3), C = new Float32Array(N * 4), X = new Uint8Array(N * 4), I = N > 65535 ? new Uint32Array((H.t + H.mt) * 3) : new Uint16Array((H.t + H.mt) * 3); let o = 0; const s8 = v => (v > 127 ? v - 256 : v) / 127, u16 = () => { const v = b[o] | (b[o + 1] << 8); o += 2; return v; }, vi = () => { let v = 0, s = 0, c; do { c = b[o++]; v |= (c & 127) << s; s += 7; } while (c > 127); return v; };
  for (let k = 0; k < 3; k++) for (let i = 0, a = 0; i < n; i++) { const d = vi(); a += d & 1 ? -(d + 1) / 2 : d / 2; P[i * 3 + k] = H.lo[k] + a / 16383 * (H.hi[k] - H.lo[k]); } const base = new Float32Array(n * 3); for (let i = 0, a = 0, c = 0; i < n; i++) { a = (a + b[o + i]) & 255; c = (c + b[o + n + i]) & 255; unoct(s8(a), s8(c), half, 0); for (let k = 0; k < 3; k++) { base[i * 3 + k] = half[k]; Q[i * 3 + k] = Math.round(half[k] * 127); } }
  o += n * 2; const mt = D.order.map(k => { const q = D.mats[k], a = paint(q.a), z = q.b === undefined ? a : paint(q.b); return { a, z, g: Math.round((q.g || 0) * 255), k: q.k || 0 }; }), oM = o, oX = o + n, oA = o + n * 2; o += n * 3;
  for (let i = 0; i < n; i++) { const q = mt[b[oM + i]], t = b[oX + i] / 255; for (let k = 0; k < 4; k++) C[i * 4 + k] = q.a[k] + (q.z[k] - q.a[k]) * t; X[i * 4] = q.g; X[i * 4 + 1] = q.k * 25; X[i * 4 + 2] = b[oA + i]; }
  let top = 0; for (let i = 0; i < H.t * 3; i++) { const d = vi(); I[i] = top - d; if (!d) top++; }
  const g = new THREE.BufferGeometry(); let J, Wt;
  if (!head) { J = new Uint8Array(N * 4); Wt = new Uint8Array(N * 4); let q = o + n, sum = 0; for (let i = 0; i < n; i++) sum += b[o + i]; for (let i = 0; i < n; i++) for (let j = 0; j < b[o + i]; j++, q++) { J[i * 4 + j] = b[q]; Wt[i * 4 + j] = b[q + sum]; } o = q + sum;
    const U = new Int8Array(N * 2); for (let k = u16(); k > 0; k--) { const i = u16(); U[i * 2] = s8(b[o++]) * 127; U[i * 2 + 1] = s8(b[o++]) * 127; } g.setAttribute('uvA', new THREE.BufferAttribute(U, 2, true));
    // the left side: the right one turned round
    const names = D.rig.bones.map(q => q[0]), swap = names.map(q => /[RL]$/.test(q) ? names.indexOf(q.slice(0, -1) + (q.endsWith('R') ? 'L' : 'R')) : names.indexOf(q));
    for (let i = 0; i < m; i++) { const j = n + i; P[j * 3] = -P[i * 3]; P[j * 3 + 1] = P[i * 3 + 1]; P[j * 3 + 2] = P[i * 3 + 2]; Q[j * 3] = -Q[i * 3]; Q[j * 3 + 1] = Q[i * 3 + 1]; Q[j * 3 + 2] = Q[i * 3 + 2]; U[j * 2] = U[i * 2]; U[j * 2 + 1] = U[i * 2 + 1]; for (let k = 0; k < 4; k++) { C[j * 4 + k] = C[i * 4 + k]; X[j * 4 + k] = X[i * 4 + k]; J[j * 4 + k] = swap[J[i * 4 + k]]; Wt[j * 4 + k] = Wt[i * 4 + k]; } }
    for (let i = 0; i < H.mt; i++) { const a = H.t * 3 + i * 3; I[a] = I[i * 3] + n; I[a + 1] = I[i * 3 + 2] + n; I[a + 2] = I[i * 3 + 1] + n; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Wt, 4, true));
  } else {
    const uv = new Float32Array(N * 2), y0 = D.rig.NK === undefined ? 0 : D.rig.HD; for (let k = u16(); k > 0; k--) { const i = u16(); uv[i * 2] = (u16() - 32768) / 8000; uv[i * 2 + 1] = (u16() - 32768) / 8000; } g.setAttribute('uvA', new THREE.BufferAttribute(uv, 2));
    g.morphTargetsRelative = true; g.morphAttributes.position = []; g.morphAttributes.normal = []; for (const md of H.md) { const c = u16(), L = new Uint16Array(c), p = new Float32Array(N * 3), q = new Float32Array(N * 3); for (let i = 0, a = 0; i < c; i++) L[i] = a += vi(); for (let i = 0; i < c; i++) for (let k = 0; k < 3; k++) p[L[i] * 3 + k] = s8(b[o++]) * md; for (let i = 0; i < c; i++) { unoct(s8(b[o]), s8(b[o + 1]), half, 0); o += 2; for (let k = 0; k < 3; k++) q[L[i] * 3 + k] = half[k] - base[L[i] * 3 + k]; } g.morphAttributes.position.push(new THREE.BufferAttribute(p, 3)); g.morphAttributes.normal.push(new THREE.BufferAttribute(q, 3)); }
    for (let i = 0; i < N; i++) P[i * 3 + 1] -= y0; // hangs on the head bone
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3, true)); g.setAttribute('tint', new THREE.BufferAttribute(C, 4)); g.setAttribute('fx', new THREE.BufferAttribute(X, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = head ? new THREE.Sphere(new THREE.Vector3(0, 0.25, 0), 0.6) : new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.3); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1)); return g;
}
