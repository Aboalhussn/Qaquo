// Dresses the parts of a gun. A style is { c colour, rough, metal (2 = light), low (colour at the foot) } and, for a painted part,
//   t layer, k pictures per metre (number or [forward, up]), at [u, v] offset, turn (radians), map: 'box' (default) | 'fit' (the whole part gets the area uv = [u0, v0, u1, v1])
//   | 'round' (round the bore, k[1] times), lit strength of the painted light, wave [waves per metre forward, per second, share, narrow], roll [u, v] per second
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P } from '../parts.js';
const _c = new THREE.Color(), _d = new THREE.Color();
export function boxOf(g, a, n) { const p = g.attributes.position, b = [9, 9, 9, -9, -9, -9]; for (let i = a; i < a + n; i++) for (let k = 0; k < 3; k++) { const v = p.array[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } return b; }
export function ready(g) { const n = g.attributes.position.count, add = (k, s) => g.attributes[k] || g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); add('aPat', 4); add('aWave', 4); add('aRoll', 2); for (let i = 0; i < n; i++) g.attributes.aPat.array[i * 4 + 2] = -1; return g; }
export function dress(g, a, n, s, off = 0) { // off: how far in front of the gun's origin this geometry sits, so that waves run through moving parts too
  const p = g.attributes.position.array, q = g.attributes.normal.array, col = g.attributes.color.array, mat = g.attributes.aMat.array, pat = g.attributes.aPat.array, wav = g.attributes.aWave.array, rol = g.attributes.aRoll.array;
  const b = s.low !== undefined || s.map ? boxOf(g, a, n) : null, W = s.wave || [0, 0, 0, 1], [ru, rv] = s.roll || [0, 0], k = s.k ?? 6, ku = Array.isArray(k) ? k[0] : k, kv = Array.isArray(k) ? k[1] : k, [ou, ov] = s.at || [0, 0], C = Math.cos(s.turn || 0), D = Math.sin(s.turn || 0), uv = s.uv || [0, 0, 1, 1], cx = b && (s.mid ? s.mid[0] : (b[0] + b[3]) / 2), cy = b && (s.mid ? s.mid[1] : (b[1] + b[4]) / 2);
  _c.set(s.c ?? 0xffffff); if (s.low !== undefined) _d.set(s.low);
  for (let i = a; i < a + n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], f = s.low === undefined ? 1 : (y - b[1]) / (b[4] - b[1] || 1);
    col[i * 3] = _d.r + (_c.r - _d.r) * f; col[i * 3 + 1] = _d.g + (_c.g - _d.g) * f; col[i * 3 + 2] = _d.b + (_c.b - _d.b) * f; if (s.low === undefined) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    mat[i * 2] = s.rough ?? 0.5; mat[i * 2 + 1] = s.metal ?? 0; wav[i * 4] = (off - z) * W[0] + (s.phase || 0); wav[i * 4 + 1] = W[1]; wav[i * 4 + 2] = W[2]; wav[i * 4 + 3] = W[3];
    if (s.t === undefined) { pat[i * 4 + 2] = -1; continue; }
    let u, v; const X = Math.abs(q[i * 3]), Y = Math.abs(q[i * 3 + 1]), Z = Math.abs(q[i * 3 + 2]);
    if (s.map === 'fit') { u = uv[0] + (uv[2] - uv[0]) * (b[5] - z) / (b[5] - b[2] || 1); v = uv[1] + (uv[3] - uv[1]) * (y - b[1]) / (b[4] - b[1] || 1); }
    else if (s.map === 'front') { u = uv[0] + (uv[2] - uv[0]) * (x - b[0]) / (b[3] - b[0] || 1); v = uv[1] + (uv[3] - uv[1]) * (y - b[1]) / (b[4] - b[1] || 1); }
    else if (s.map === 'top') { u = uv[0] + (uv[2] - uv[0]) * (b[5] - z) / (b[5] - b[2] || 1); v = uv[1] + (uv[3] - uv[1]) * (x - b[0]) / (b[3] - b[0] || 1); }
    else if (s.map === 'round') { const j = a + ((i - a) / 3 | 0) * 3, mx = (p[j * 3] + p[j * 3 + 3] + p[j * 3 + 6]) / 3 - cx, my = (p[j * 3 + 1] + p[j * 3 + 4] + p[j * 3 + 7]) / 3 - cy, m = Math.atan2(my, mx); let e = Math.atan2(y - cy, x - cx); if (Math.hypot(x - cx, y - cy) < 1e-4) e = m; if (e - m > Math.PI) e -= Math.PI * 2; if (m - e > Math.PI) e += Math.PI * 2; u = (off - z) * ku; v = e / (Math.PI * 2) * kv; } // kv times round
    else { if (Z > X && Z > Y) { u = x * ku; v = y * kv; } else { u = (off - z) * ku; v = (X >= Y ? y : x) * kv; } }
    pat[i * 4] = u * C - v * D + ou; pat[i * 4 + 1] = u * D + v * C + ov; pat[i * 4 + 2] = s.t; pat[i * 4 + 3] = s.lit ?? 0; rol[i * 2] = ru; rol[i * 2 + 1] = rv;
  }
  return g;
}
// A new part: any geometry in a style, o = place as in P()
export const part = (g, s, o = {}) => { const r = ready(P(g, s.c ?? 0xffffff, { rough: s.rough, metal: s.metal, ...o })); return dress(r, 0, r.attributes.position.count, s); };
// Copy of a merged geometry: style(i, colour, light?, box) gives every part its style, null leaves it out, undefined keeps it; more = new parts
export function redo(src, style, more = [], off = 0) {
  const g = ready(src.clone()), c = src.attributes.color.array, m = src.attributes.aMat.array, keep = new Uint8Array(src.attributes.position.count).fill(1);
  (src.userData.parts || [[0, keep.length]]).forEach(([a, n], i) => { const s = style(i, _c.setRGB(c[a * 3], c[a * 3 + 1], c[a * 3 + 2]).getHex(), m[a * 2 + 1] > 1.5, () => boxOf(src, a, n)); if (s === null) keep.fill(0, a, a + n); else if (s) dress(g, a, n, s, off); });
  const ix = []; for (const i of src.index.array) if (keep[i]) ix.push(i); g.setIndex(ix); g.userData = {}; g.morphAttributes = {};
  const r = more.length ? mergeGeometries([g, ...more.map(q => { q.userData = {}; return q; })]) : g; r.computeBoundingSphere(); r.computeBoundingBox(); return r;
}
