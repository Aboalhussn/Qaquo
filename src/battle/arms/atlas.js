// Pictures for the flying bits, the marks they leave and the numbers, painted once on canvases.
import * as THREE from 'three';
import { rng } from '../../world/core/kit.js';
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; return t; };
const sheet = (n, s) => { const c = document.createElement('canvas'); c.width = c.height = n * s; return [c, c.getContext('2d')]; };
const cell = (g, i, n, s, fn) => { g.save(); g.beginPath(); g.rect((i % n) * s, Math.floor(i / n) * s, s, s); g.clip(); g.translate((i % n) * s + s / 2, Math.floor(i / n) * s + s / 2); g.scale(s / 2, s / 2); fn(g); g.restore(); };
const blob = (g, r, n, wob, seed, spike = 0) => { const R = rng(seed), p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, q = r * (1 + R(-wob, wob) + (spike && i % 2 ? spike * R(0.4, 1) : 0)); p.push([Math.cos(a) * q, Math.sin(a) * q]); } g.beginPath(); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo((p[n - 1][0] + a[0]) / 2, (p[n - 1][1] + a[1]) / 2) || g.quadraticCurveTo(a[0], a[1], m[0], m[1]); } g.closePath(); };
const dot = (g, x, y, r, rx = 1) => { g.beginPath(); g.ellipse(x, y, r * rx, r, 0, 0, 7); g.fill(); };
export const starPath = (g, R, r, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i / (n * 2)) * 6.2832, q = i % 2 ? r : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
// 4 x 4: white shapes that take a tint, and a few in their own colours
export const BIT = { paper: 0, star: 1, feather: 2, seed: 3, skin: 4, leaf: 5, disc: 6, curl: 7, heart: 8, pulp: 9, rubber: 10, chip: 11, glint: 12, bub: 13 };
let bits, marks, nums;
export function bitsTexture() {
  if (bits) return bits; const [c, g] = sheet(4, 128), at = (i, f) => cell(g, i, 4, 128, f);
  at(0, g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-0.8, -0.5, 1.6, 1, 0.16); g.fill(); g.fillStyle = 'rgba(0,0,40,.13)'; g.fillRect(0.1, -0.5, 0.7, 1); });
  at(1, g => { g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 0.24; starPath(g, 0.78, 0.4); g.fill(); g.stroke(); });
  at(2, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-0.92, 0.2); g.quadraticCurveTo(-0.3, -0.62, 0.55, -0.42); g.quadraticCurveTo(0.95, -0.3, 0.9, 0); g.quadraticCurveTo(0.4, 0.5, -0.3, 0.36); g.lineTo(-0.2, 0.2); g.lineTo(-0.5, 0.33); g.closePath(); g.fill(); g.strokeStyle = '#b9c6ea'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.92, 0.2); g.quadraticCurveTo(0, -0.1, 0.75, -0.12); for (let i = 0; i < 4; i++) { const x = -0.35 + i * 0.27; g.moveTo(x, 0.02 - i * 0.04); g.lineTo(x + 0.2, -0.24); g.moveTo(x, 0.02 - i * 0.04); g.lineTo(x + 0.22, 0.17); } g.stroke(); });
  at(3, g => { g.fillStyle = '#ffd86b'; g.beginPath(); g.moveTo(-0.7, 0); g.quadraticCurveTo(0, -0.6, 0.6, -0.1); g.quadraticCurveTo(0.7, 0.1, 0.6, 0.2); g.quadraticCurveTo(0, 0.55, -0.7, 0); g.fill(); g.fillStyle = '#fff3c0'; dot(g, 0.15, -0.06, 0.13, 1.7); });
  at(4, g => { g.fillStyle = '#ff5a2e'; g.beginPath(); g.moveTo(-0.85, -0.1); g.quadraticCurveTo(0, -0.95, 0.85, -0.1); g.quadraticCurveTo(0.8, 0.35, 0.5, 0.2); g.quadraticCurveTo(0, -0.2, -0.45, 0.35); g.quadraticCurveTo(-0.8, 0.4, -0.85, -0.1); g.fill(); g.strokeStyle = '#ffb27a'; g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.5, -0.12); g.quadraticCurveTo(0, -0.55, 0.45, -0.2); g.stroke(); });
  at(5, g => { g.fillStyle = '#4fae3a'; g.strokeStyle = '#4fae3a'; g.lineJoin = 'round'; g.lineWidth = 0.1; starPath(g, 0.86, 0.26); g.fill(); g.stroke(); g.strokeStyle = '#9bdc5a'; g.lineWidth = 0.06; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 0.6, Math.sin(a) * 0.6); } g.stroke(); });
  at(6, g => { g.fillStyle = '#fff'; dot(g, 0, 0, 0.8); });
  at(7, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.26; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 24; i++) { const x = -0.8 + i / 15; g.lineTo(x, Math.sin(i * 0.72) * 0.4); } g.stroke(); });
  at(8, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0.8); g.bezierCurveTo(-1.3, -0.1, -0.7, -1.1, 0, -0.4); g.bezierCurveTo(0.7, -1.1, 1.3, -0.1, 0, 0.8); g.fill(); });
  at(9, g => { g.fillStyle = '#ff7a3c'; blob(g, 0.72, 9, 0.18, 5); g.fill(); g.fillStyle = '#ffb066'; blob(g, 0.4, 7, 0.2, 9); g.fill(); g.fillStyle = '#ffe28a'; dot(g, 0.1, 0.05, 0.14, 1.6); });
  at(10, g => { g.fillStyle = '#fff'; blob(g, 0.6, 9, 0.35, 21); g.fill(); });
  at(11, g => { const p = [[-0.8, 0.1], [-0.25, -0.62], [0.7, -0.4], [0.85, 0.25], [0.1, 0.6]], q = l => { g.beginPath(); l.forEach(v => g.lineTo(...v)); g.closePath(); g.fill(); }; g.fillStyle = '#fff'; q(p); g.fillStyle = 'rgba(20,20,45,.3)'; q([[-0.8, 0.1], [0.12, 0.05], [0.85, 0.25], [0.1, 0.6]]); }); // a chip of stone
  at(12, g => { g.fillStyle = '#fff'; starPath(g, 0.95, 0.2, 4); g.fill(); });
  at(13, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.2; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 0.72, 0, 7); g.stroke(); g.lineWidth = 0.15; g.beginPath(); g.arc(0, 0, 0.42, 3.5, 4.6); g.stroke(); });
  return bits = tex(c);
}
export const MARK = { tomato: 0, water: 1, confetti: 2, feather: 3, ring: 4, burst: 5, soft: 6, bullet: 7, dash: 8, tomato2: 9, syrup: 10, scorch: 11, soap: 12, sole: 13, ball: 14, thin: 15 };
export function marksTexture() {
  if (marks) return marks; const [c, g] = sheet(4, 256), at = (i, f) => cell(g, i, 4, 256, f);
  const tomato = seed => g => { const R = rng(seed);
    g.fillStyle = '#e8472a'; blob(g, 0.66, 22, 0.05, seed, 0.3); g.fill(); for (let i = 0; i < 9; i++) { const a = R(0, 6.28), d = R(0.78, 0.9); dot(g, Math.cos(a) * d, Math.sin(a) * d, R(0.03, 0.07)); }
    g.fillStyle = '#ff6a3a'; blob(g, 0.6, 16, 0.06, seed + 3); g.fill(); g.fillStyle = '#ff8f55'; blob(g, 0.47, 14, 0.07, seed + 5); g.fill();
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + seed, x = Math.cos(a) * 0.36, y = Math.sin(a) * 0.36; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#ffb765'; g.beginPath(); g.ellipse(0, 0, 0.15, 0.1, 0, 0, 7); g.fill(); g.fillStyle = '#fff0a8'; g.beginPath(); g.ellipse(-0.04, -0.02, 0.055, 0.03, 0.3, 0, 7); g.ellipse(0.05, 0.03, 0.05, 0.028, -0.3, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = '#fff6dd'; g.lineCap = 'round'; g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 0.55, 3.6, 4.4); g.stroke();
    g.save(); g.rotate(seed * 0.4); g.lineJoin = 'round'; g.strokeStyle = '#2f7f35'; g.fillStyle = '#55b83e'; g.lineWidth = 0.05; starPath(g, 0.33, 0.1); g.stroke(); g.fill(); g.fillStyle = '#a8df62'; dot(g, 0, 0, 0.055); g.restore(); };
  at(0, tomato(11)); at(9, tomato(4));
  at(1, g => { const R = rng(8); g.fillStyle = 'rgba(40,150,225,.62)'; blob(g, 0.62, 18, 0.08, 2, 0.26); g.fill(); for (let i = 0; i < 8; i++) { const a = R(0, 6.28), d = R(0.74, 0.9); dot(g, Math.cos(a) * d, Math.sin(a) * d, R(0.03, 0.075)); } g.fillStyle = 'rgba(140,220,255,.55)'; blob(g, 0.46, 12, 0.1, 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.055; g.lineCap = 'round'; g.beginPath(); g.arc(-0.02, 0, 0.5, 3.5, 4.5); g.stroke(); });
  at(2, g => { const R = rng(31), C = ['#ff5fa8', '#ffc531', '#8a6cff', '#18c7b4', '#ff9130', '#2d7ff9']; for (let i = 0; i < 34; i++) { const a = R(0, 6.28), d = Math.sqrt(R()) * 0.85; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(R(0, 3)); g.fillStyle = C[i % 6]; i % 4 ? g.fillRect(-0.08, -0.045, 0.16, 0.09) : dot(g, 0, 0, 0.055); g.restore(); } });
  at(3, g => { const R = rng(77); g.lineWidth = 0.02; for (let i = 0; i < 9; i++) { const a = R(0, 6.28), d = Math.sqrt(R()) * 0.7; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(R(0, 6)); g.fillStyle = i % 3 ? '#fffdf6' : '#cfc4ff'; g.strokeStyle = '#a9b4dd'; g.beginPath(); g.moveTo(-0.2, 0); g.quadraticCurveTo(0, -0.14, 0.2, 0); g.quadraticCurveTo(0, 0.12, -0.2, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.24, 0.01); g.lineTo(0.14, 0); g.stroke(); g.restore(); } });
  at(4, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.085; g.beginPath(); g.arc(0, 0, 0.82, 0, 7); g.stroke(); });
  at(5, g => { g.fillStyle = '#fff'; starPath(g, 0.95, 0.52, 9); g.fill(); });
  at(6, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.55, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); });
  // a bullet hole: soft soot, broken pale rim, dark hole with cut edges
  const shot = (seed, r, soot, cracks) => g => { const R = rng(seed), ragged = (q, n, w) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + R(-0.12, 0.12), d = q * R(1 - w, 1 + w); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); };
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + R(-0.2, 0.2), l = soot * R(0.5, 1), q = g.createRadialGradient(0, 0, r * 0.5, 0, 0, l); q.addColorStop(0, 'rgba(28,24,34,.34)'); q.addColorStop(1, 'rgba(28,24,34,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, a - 0.5, a + 0.5); g.fill(); } // uneven soot
    g.fillStyle = 'rgba(28,24,34,.62)'; for (let i = 0; i < cracks; i++) { const a = (i / cracks) * 6.2832 + R(-0.25, 0.25), l = R(0.55, 0.95) * soot, w = R(0.05, 0.1); g.beginPath(); g.moveTo(Math.cos(a - w) * r, Math.sin(a - w) * r); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); g.fill(); }
    g.fillStyle = 'rgba(226,216,204,.85)'; ragged(r * 1.5, 11, 0.24); g.fillStyle = 'rgba(92,84,92,.95)'; ragged(r * 1.16, 9, 0.12); g.fillStyle = '#17141d'; ragged(r * 0.92, 8, 0.12); };
  at(7, shot(5, 0.24, 0.92, 5));
  at(8, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.11; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(0, 0, 0.78, i * 0.7854, i * 0.7854 + 0.42); g.stroke(); } });
  at(10, g => { const R = rng(19); g.fillStyle = '#4a1a06'; blob(g, 0.64, 16, 0.07, 23, 0.24); g.fill(); for (let i = 0; i < 9; i++) { const a = R(0, 6.28), d = R(0.76, 0.9); dot(g, Math.cos(a) * d, Math.sin(a) * d, R(0.035, 0.08)); } g.fillStyle = '#6e2c0b'; blob(g, 0.55, 14, 0.07, 27); g.fill(); g.fillStyle = '#8f430f'; blob(g, 0.36, 10, 0.12, 5); g.fill();
    g.strokeStyle = '#ffe2b0'; g.lineCap = 'round'; g.lineWidth = 0.06; g.beginPath(); g.arc(0, 0, 0.5, 3.5, 4.45); g.stroke(); g.fillStyle = '#ffe2b0'; dot(g, -0.42, 0.18, 0.04); });
  at(11, shot(23, 0.2, 0.98, 9));
  at(12, g => { g.lineCap = 'round'; ['#ff9ad0', '#8fe9ff', '#fff2a0', '#b7a4ff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 0.09; g.beginPath(); g.arc(0, 0, 0.66 + (i % 2) * 0.07, i * 1.57, i * 1.57 + 1.35); g.stroke(); }); g.fillStyle = 'rgba(255,255,255,.28)'; dot(g, 0, 0, 0.6); g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) dot(g, Math.cos(i * 0.9) * 0.88, Math.sin(i * 0.9) * 0.88, 0.045); });
  at(13, g => { g.fillStyle = 'rgba(70,62,92,.6)'; g.beginPath(); g.moveTo(0, -0.88); g.bezierCurveTo(0.55, -0.88, 0.45, -0.2, 0.3, 0.1); g.bezierCurveTo(0.42, 0.9, 0.1, 0.88, 0, 0.88); g.bezierCurveTo(-0.1, 0.88, -0.42, 0.9, -0.3, 0.1); g.bezierCurveTo(-0.45, -0.2, -0.55, -0.88, 0, -0.88); g.fill(); g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = 0.055; g.beginPath(); for (let i = 0; i < 9; i++) { const y = -0.68 + i * 0.17; g.moveTo(-0.5, y); g.lineTo(-0.17, y + 0.08); g.lineTo(0.17, y); g.lineTo(0.5, y + 0.08); } g.stroke(); });
  at(14, g => { g.strokeStyle = 'rgba(120,96,70,.55)'; g.fillStyle = 'rgba(120,96,70,.5)'; g.lineWidth = 0.07; const pent = r => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }; pent(0.3); g.fill(); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; g.moveTo(Math.cos(a) * 0.34, Math.sin(a) * 0.34); g.lineTo(Math.cos(a) * 0.62, Math.sin(a) * 0.62); } g.stroke(); g.beginPath(); g.arc(0, 0, 0.74, 0, 7); g.stroke(); });
  at(15, g => { g.strokeStyle = '#fff'; g.lineWidth = 0.04; g.beginPath(); g.arc(0, 0, 0.9, 0, 7); g.stroke(); });
  return marks = tex(c);
}
export function numsTexture() { // 0-9, then a small star for head hits
  if (nums) return nums; const [c, g] = sheet(4, 128);
  for (let i = 0; i < 11; i++) cell(g, i, 4, 128, g => { g.lineJoin = 'round'; if (i < 10) { g.font = '900 1.75px Cairo, "Arial Black", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.strokeStyle = '#2a3160'; g.lineWidth = 0.36; g.strokeText(i, 0, 0.6); g.fillStyle = '#fff'; g.fillText(i, 0, 0.6); } else { g.strokeStyle = '#2a3160'; g.lineWidth = 0.34; g.fillStyle = '#fff'; starPath(g, 0.68, 0.34); g.stroke(); g.fill(); } });
  return nums = tex(c);
}
