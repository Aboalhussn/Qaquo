// Pictures for the flying bits, the marks they leave and the numbers, painted once on canvases.
import * as THREE from 'three';
import { rng } from '../../world/core/kit.js';
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; return t; };
const sheet = (n, s) => { const c = document.createElement('canvas'); c.width = c.height = n * s; return [c, c.getContext('2d')]; };
const cell = (g, i, n, s, fn) => { g.save(); g.beginPath(); g.rect((i % n) * s, Math.floor(i / n) * s, s, s); g.clip(); g.translate((i % n) * s + s / 2, Math.floor(i / n) * s + s / 2); g.scale(s / 2, s / 2); fn(g); g.restore(); };
const poly = (g, pts) => { g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); };
const starPath = (g, R, r, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i / (n * 2)) * 6.2832, q = i % 2 ? r : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
// 2 x 2 tumbling bits, white so they take a tint: a splinter of light, a splinter of ice, a torn piece of metal, a chip of stone
export const BIT = { light: 0, ice: 1, metal: 2, chip: 3 };
let bits, marks, nums;
export function bitsTexture() {
  if (bits) return bits; const [c, g] = sheet(2, 128), at = (i, f) => cell(g, i, 2, 128, f);
  at(0, g => { g.fillStyle = '#fff'; poly(g, [[-0.95, 0], [-0.25, -0.17], [0.95, 0], [0.25, 0.17]]); g.fillStyle = 'rgba(0,0,30,.16)'; poly(g, [[-0.95, 0], [0.95, 0], [0.25, 0.17]]); });
  at(1, g => { g.fillStyle = '#fff'; poly(g, [[-0.95, 0.12], [-0.5, -0.34], [0.2, -0.36], [0.95, -0.02], [0.3, 0.32], [-0.6, 0.36]]); g.fillStyle = 'rgba(40,110,170,.42)'; poly(g, [[-0.95, 0.12], [-0.4, 0.02], [0.95, -0.02], [0.3, 0.32], [-0.6, 0.36]]); g.fillStyle = 'rgba(40,110,170,.2)'; poly(g, [[-0.5, -0.34], [0.2, -0.36], [-0.4, 0.02]]); });
  at(2, g => { g.fillStyle = '#fff'; poly(g, [[-0.8, -0.3], [-0.1, -0.5], [0.15, -0.2], [0.85, -0.35], [0.6, 0.4], [-0.05, 0.25], [-0.5, 0.5]]); g.fillStyle = 'rgba(15,18,35,.4)'; poly(g, [[-0.8, -0.3], [0.1, 0.02], [0.72, 0.1], [0.6, 0.4], [-0.05, 0.25], [-0.5, 0.5]]); });
  at(3, g => { g.fillStyle = '#fff'; poly(g, [[-0.8, 0.1], [-0.25, -0.62], [0.7, -0.4], [0.85, 0.25], [0.1, 0.6]]); g.fillStyle = 'rgba(20,20,45,.3)'; poly(g, [[-0.8, 0.1], [0.12, 0.05], [0.85, 0.25], [0.1, 0.6]]); });
  return bits = tex(c);
}
// 3 x 3 marks on ground and walls
export const MARK = { ring: 0, dash: 1, soft: 2, thin: 3, bullet: 4, scorch: 5, blast: 6, frost: 7, zap: 8 };
export function marksTexture() {
  if (marks) return marks; const [c, g] = sheet(3, 256), at = (i, f) => cell(g, i, 3, 256, f);
  at(0, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.085; g.beginPath(); g.arc(0, 0, 0.82, 0, 7); g.stroke(); });
  at(1, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.07; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(0, 0, 0.8, i * 1.0472, i * 1.0472 + 0.62); g.stroke(); } });
  at(2, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.55, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); });
  at(3, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.04; g.beginPath(); g.arc(0, 0, 0.9, 0, 7); g.stroke(); });
  // a bullet hole: soft soot, broken pale rim, dark hole with cut edges
  const shot = (seed, r, soot, cracks) => g => { const R = rng(seed), ragged = (q, n, w) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + R(-0.12, 0.12), d = q * R(1 - w, 1 + w); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); };
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + R(-0.2, 0.2), l = soot * R(0.5, 1), q = g.createRadialGradient(0, 0, r * 0.5, 0, 0, l); q.addColorStop(0, 'rgba(28,24,34,.34)'); q.addColorStop(1, 'rgba(28,24,34,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, a - 0.5, a + 0.5); g.fill(); } // uneven soot
    g.fillStyle = 'rgba(28,24,34,.62)'; for (let i = 0; i < cracks; i++) { const a = (i / cracks) * 6.2832 + R(-0.25, 0.25), l = R(0.55, 0.95) * soot, w = R(0.05, 0.1); g.beginPath(); g.moveTo(Math.cos(a - w) * r, Math.sin(a - w) * r); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); g.fill(); }
    g.fillStyle = 'rgba(226,216,204,.85)'; ragged(r * 1.5, 11, 0.24); g.fillStyle = 'rgba(92,84,92,.95)'; ragged(r * 1.16, 9, 0.12); g.fillStyle = '#17141d'; ragged(r * 0.92, 8, 0.12); };
  at(4, shot(5, 0.24, 0.92, 5)); at(5, shot(23, 0.2, 0.98, 9));
  at(6, g => { // where a shell burst: long soot rays, a burnt middle, a pale scoured ring
    const R = rng(41); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832 + R(-0.1, 0.1), l = R(0.6, 0.98), w = R(0.05, 0.13), q = g.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); q.addColorStop(0.2, 'rgba(26,22,30,.3)'); q.addColorStop(1, 'rgba(26,22,30,0)'); g.fillStyle = q; poly(g, [[0, 0], [Math.cos(a - w) * l * 0.8, Math.sin(a - w) * l * 0.8], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + w) * l * 0.8, Math.sin(a + w) * l * 0.8]]); }
    const rough = (r, n, k) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, d = r * R(1 - k, 1 + k); p.push([Math.cos(a) * d, Math.sin(a) * d]); } poly(g, p); };
    g.fillStyle = 'rgba(30,25,33,.34)'; rough(0.46, 15, 0.16); g.fillStyle = 'rgba(20,17,24,.55)'; rough(0.29, 11, 0.16); g.strokeStyle = 'rgba(205,190,172,.4)'; g.lineWidth = 0.022; for (let i = 0; i < 9; i++) { const a = i * 0.698 + R(-0.2, 0.2); g.beginPath(); g.moveTo(Math.cos(a) * 0.24, Math.sin(a) * 0.24); g.lineTo(Math.cos(a + 0.1) * R(0.36, 0.5), Math.sin(a + 0.1) * R(0.36, 0.5)); g.stroke(); } });
  at(7, g => { // frost: a cut sheet of ice with uneven cracks that branch
    const R = rng(12), ring = (r, n, k) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + R(-0.1, 0.1), d = r * R(1 - k, 1 + k); p.push([Math.cos(a) * d, Math.sin(a) * d]); } poly(g, p); };
    g.fillStyle = 'rgba(176,226,250,.42)'; ring(0.68, 17, 0.32); g.fillStyle = 'rgba(210,240,255,.42)'; ring(0.46, 11, 0.24); g.fillStyle = 'rgba(244,252,255,.5)'; ring(0.24, 8, 0.25); g.strokeStyle = g.fillStyle = 'rgba(250,254,255,.92)'; g.lineJoin = 'bevel';
    for (let i = 0; i < 9; i++) { let a = i * 0.698 + R(-0.24, 0.24), x = 0, y = 0; const l = R(0.55, 0.97), n = 4; for (let k = 0; k < n; k++) { const b = a + R(-0.3, 0.3), q = l / n, X = x + Math.cos(b) * q, Y = y + Math.sin(b) * q; g.lineWidth = 0.034 * (1 - k / n) + 0.008; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (k && R(0, 1) < 0.75) { const c = b + (R(0, 1) < 0.5 ? 0.8 : -0.8), z = R(0.08, 0.2); poly(g, [[X, Y], [X + Math.cos(c) * z, Y + Math.sin(c) * z], [X + Math.cos(b) * 0.03, Y + Math.sin(b) * 0.03]]); } x = X; y = Y; } } });
  at(8, g => { // pressed ground: two broken rings and short radial cuts
    const R = rng(9), q = g.createRadialGradient(0, 0, 0.1, 0, 0, 0.9); q.addColorStop(0, 'rgba(44,32,74,.5)'); q.addColorStop(1, 'rgba(44,32,74,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.strokeStyle = 'rgba(38,28,66,.6)'; for (const [r, n, w] of [[0.42, 5, 0.045], [0.72, 7, 0.028]]) { g.lineWidth = w; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + r * 3; g.beginPath(); g.arc(0, 0, r, a, a + R(0.4, 0.75)); g.stroke(); } }
    g.fillStyle = 'rgba(38,28,66,.6)'; for (let i = 0; i < 11; i++) { const a = i * 0.571 + R(-0.1, 0.1), l = R(0.55, 0.95), b = R(0.16, 0.3); poly(g, [[Math.cos(a - 0.06) * b, Math.sin(a - 0.06) * b], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + 0.06) * b, Math.sin(a + 0.06) * b]]); } });
  return marks = tex(c);
}
export function numsTexture() { // 0-9, then a small star for head hits
  if (nums) return nums; const [c, g] = sheet(4, 128);
  for (let i = 0; i < 11; i++) cell(g, i, 4, 128, g => { g.lineJoin = 'round'; if (i < 10) { g.font = '900 1.75px Cairo, "Arial Black", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.strokeStyle = '#2a3160'; g.lineWidth = 0.36; g.strokeText(i, 0, 0.6); g.fillStyle = '#fff'; g.fillText(i, 0, 0.6); } else { g.strokeStyle = '#2a3160'; g.lineWidth = 0.34; g.fillStyle = '#fff'; starPath(g, 0.68, 0.34); g.stroke(); g.fill(); } });
  return nums = tex(c);
}
