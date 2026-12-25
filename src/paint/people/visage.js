// The sculpted heads. scripts/heads/bake.mjs shapes them; here they are unpacked, mirrored, given their hair and hung on the head bone. Moods are morph targets: blink, focus, joy, hurt.
import * as THREE from 'three';
import { DATA } from './heads.data.js';
import { Strands } from './strands.js';
import { PERSON } from './persons.js';
const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), raw = new Map();
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const unoct = (x, y, o, i) => { let z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); o[i] = x / l; o[i + 1] = y / l; o[i + 2] = z / l; };
// what each kind of piece is for the material: [gloss, kind]
const FX = [[0.12, 1], [1, 4], [0.1, 0], [0.12, 2], [0.8, 5], [0.05, 5], [0.7, 5], [0.85, 1], [0.1, 1], [0.38, 1]];
// both halves in head space: { P, N, C, F, U, I, M: [{ P, N }], eye }
export function unpack(key, low) {
  const id = key + low; if (raw.has(id)) return raw.get(id); const b = bytes(DATA[key][low ? 1 : 0]), v = new DataView(b.buffer), S = PERSON[key], s16 = (o, i) => v.getInt16(o + i * 2, true), n = s16(0, 0), ni = v.getUint16(2, true) , M = s16(0, 3), d = s16(0, 4) / 1e5 / 127; let o = 20; const oP = o; o += n * 6; const J = new Uint16Array(ni * 3); for (let i = 0, top = 0; i < ni * 3; i++) { let c = b[o++]; if (c > 127) c = (c & 127) | (b[o++] << 7); J[i] = top - c; if (!c) top++; } const s8 = i => v.getInt8(i), oN = o; o += n * 2; const oC = o; o += n * 3; const oK = o; o += n * 2; const oV = o; for (let i = 0; i < n; i++) if (b[oK + i * 2] === 3) o++;
  const H = { P: new Float32Array(n * 6), N: new Float32Array(n * 6), C: new Float32Array(n * 6), F: new Float32Array(n * 8), U: new Float32Array(n * 4), I: new Uint32Array(ni * 6), M: [], n: n * 2, eye: [5, 6, 7, 8].map(i => s16(0, i) / 1e5), turn: s16(0, 9) / 100 }, t = [0, 0, 0];
  let br = oV; for (let i = 0; i < n; i++) { const kd = b[oK + i * 2], hv = b[oK + i * 2 + 1] / 255, bv = kd === 3 ? b[br++] / 255 : 0; for (const [h, sx] of [[0, 1], [n, -1]]) { const q = (i + h) * 3, r = (i + h) * 4; H.P[q] = sx * s16(oP, i * 3) / 1e5; H.P[q + 1] = s16(oP, i * 3 + 1) / 1e5; H.P[q + 2] = -s16(oP, i * 3 + 2) / 1e5; unoct(s8(oN + i * 2) / 127, s8(oN + i * 2 + 1) / 127, t, 0); H.N[q] = sx * t[0]; H.N[q + 1] = t[1]; H.N[q + 2] = -t[2]; for (let k = 0; k < 3; k++) H.C[q + k] = lin[b[oC + i * 3 + k]]; const [g, k] = FX[kd]; H.F[r] = g; H.F[r + 2] = k; H.U[(i + h) * 2] = k === 2 ? hv * 12 : hv; H.U[(i + h) * 2 + 1] = bv; if (kd === 8 && sx > 0) H.P.set([0, 0.15, 0], q); } }
  for (let i = 0; i < ni; i++) { const a = J[i * 3], c = J[i * 3 + 1], e = J[i * 3 + 2]; H.I.set([a, e, c, a + n, c + n, e + n], i * 6); } // front is -Z, so the first half turns round
  for (let e = 1; e < M; e++) { const m = { P: new Float32Array(n * 6), N: new Float32Array(n * 6) }, list = []; for (let i = 0; i < n; i++) if (b[o + (i >> 3)] >> (i & 7) & 1) list.push(i); const oq = o + Math.ceil(n / 8), on = oq + list.length * 3; o = on + list.length * 2; for (let i = 0; i < list.length; i++) for (const [h, sx] of [[0, 1], [n, -1]]) { const q = (list[i] + h) * 3; m.P[q] = sx * s8(oq + i * 3) * d; m.P[q + 1] = s8(oq + i * 3 + 1) * d; m.P[q + 2] = -s8(oq + i * 3 + 2) * d; unoct(s8(on + i * 2) / 127, s8(on + i * 2 + 1) / 127, t, 0); m.N[q] = sx * t[0] - H.N[q]; m.N[q + 1] = t[1] - H.N[q + 1]; m.N[q + 2] = -t[2] - H.N[q + 2]; } H.M.push(m); }
  // nobody smiles evenly: one mouth corner and one brow sit a little higher
  const { smirk = 0, brow = 0 } = S.uneven || {}; for (let i = 0; i < H.n; i++) { const x = H.P[i * 3], y = H.P[i * 3 + 1], z = H.P[i * 3 + 2]; if (z > -0.05) continue; const a = Math.exp(-(((x - 0.024) / 0.017) ** 2) - (((y - 0.054) / 0.02) ** 2)), c = Math.exp(-(((x - 0.05) / 0.03) ** 2) - (((y - 0.182) / 0.013) ** 2)); if (H.F[i * 4 + 2] === 4) continue; H.P[i * 3 + 1] = y + smirk * a + brow * c; H.P[i * 3] = x + smirk * 0.5 * a; }
  raw.set(id, H); return H;
}
const geos = new Map();
export function headGeometry(key, H, low, team) {
  const id = `${key}|${low}|${team}`; if (geos.has(id)) return geos.get(id); const F = unpack(key, low), S = new Strands({ low, team, face: F }); PERSON[key].hair?.(S, H); const h = S.done(), n = F.n, m = h.P.length / 3, g = new THREE.BufferGeometry(), k = H.k, t = H.tall, bx = [0, H.R.HD, 0.006], y0 = H.R.CHIN - bx[1];
  const join = (a, b, s, f) => { const o = new Float32Array((n + m) * s); o.set(a); if (b) o.set(b, n * s); if (f) for (let i = 0; i < n + m; i++) f(o, i * 3); return new THREE.BufferAttribute(o, s); }, place = (o, i) => { o[i] *= k; o[i + 1] = y0 + o[i + 1] * k * t; o[i + 2] *= k; };
  g.setAttribute('position', join(F.P, h.P, 3, place)); g.setAttribute('normal', join(F.N, h.N, 3)); g.setAttribute('color', join(F.C, h.C, 3)); g.setAttribute('fx', join(F.F, h.F, 4)); g.setAttribute('uvA', join(F.U, h.U, 2)); const I = new Uint32Array(F.I.length + h.I.length); I.set(F.I); for (let i = 0; i < h.I.length; i++) I[F.I.length + i] = h.I[i] + n; g.setIndex(new THREE.BufferAttribute(I, 1));
  g.morphTargetsRelative = true; g.morphAttributes.position = F.M.map(q => join(q.P, null, 3, (o, i) => { o[i] *= k; o[i + 1] *= k * t; o[i + 2] *= k; })); g.morphAttributes.normal = F.M.map(q => join(q.N, null, 3));
  g.userData.eye = { c: new THREE.Vector4(F.eye[0] * k, y0 + F.eye[1] * k * t, -F.eye[2] * k, F.eye[3] * k), turn: F.turn * Math.PI / 180 }; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 0.5); geos.set(id, g); return g;
}
// The face of one person at run time: soft changes of mood, blinks on top, eyes that wander.
export class Visage {
  constructor(meshes, eyes) { this.w = [0, 0, 0, 0]; this.mood = 0; this.shut = 0; this.meshes = meshes; this.look = eyes; this.t = 0; this.next = 1; this.x = this.y = this.tx = this.ty = 0; for (const m of meshes) m.morphTargetInfluences = this.w; }
  set(e) { if (e === 1) this.shut = 1; else { this.shut = 0; this.mood = e; } }
  update(dt) {
    const w = this.w, k = 1 - Math.exp(-15 * dt), b = 1 - Math.exp(-42 * dt); for (const [i, e] of [[1, 2], [2, 3], [3, 4]]) w[i] += ((this.mood === e ? 1 : 0) - w[i]) * k; w[0] += ((this.shut && this.mood < 3 ? 1 - w[1] * 0.1 : 0) - w[0]) * b;
    this.t += dt; if (this.t > this.next) { this.t = 0; const r = Math.random; this.next = 0.7 + r() * 2.6; const on = r() < 0.55; this.tx = on ? 0 : (r() - 0.5) * 0.42; this.ty = on ? 0 : (r() - 0.5) * 0.2; } const q = 1 - Math.exp(-28 * dt), a = this.mood ? 0 : 1; this.x += (this.tx * a - this.x) * q; this.y += (this.ty * a - this.y) * q; this.look.set(this.x, this.y, Math.max(w[0], w[3]));
  }
}
