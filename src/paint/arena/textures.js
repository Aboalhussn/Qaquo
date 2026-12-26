// Small pictures made in the page: noise, the lines set into the stone, signs and the two team emblems (all our own drawings).
import * as THREE from 'three';
const TAU = Math.PI * 2;
export function rng(s) { return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) / 16777216; }; }
// 256 x 256, repeats. R, G = soft clouds, B = grain, A = small round spots
export function noiseTexture() {
  const N = 256, d = new Uint8Array(N * N * 4), rnd = rng(77), clouds = (cells, octaves) => {
    const out = new Float32Array(N * N); let amp = 1, sum = 0; for (let o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) { sum += amp; const g = Float32Array.from({ length: cells * cells }, rnd), f = cells / N; for (let y = 0; y < N; y++) { const b = y * f, j = Math.floor(b), t = b - j, v = t * t * (3 - 2 * t), r0 = j * cells, r1 = ((j + 1) % cells) * cells; for (let x = 0; x < N; x++) { const a = x * f, i = Math.floor(a), s = a - i, u = s * s * (3 - 2 * s), k = (i + 1) % cells, p = g[r0 + i] + (g[r0 + k] - g[r0 + i]) * u, q = g[r1 + i] + (g[r1 + k] - g[r1 + i]) * u; out[y * N + x] += (p + (q - p) * v) * amp; } } }
    let lo = 9, hi = -9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return out.map(v => (v - lo) / (hi - lo)); };
  const r = clouds(8, 4), g = clouds(8, 4), b = clouds(64, 2), a = new Float32Array(N * N);
  for (let k = 0; k < 90; k++) { const cx = rnd() * N, cy = rnd() * N, R = 3 + rnd() * rnd() * 9; for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const l = Math.hypot(x, y) / R; if (l < 1) { const i = ((Math.floor(cy + y) + N) % N) * N + (Math.floor(cx + x) + N) % N; a[i] = Math.max(a[i], 1 - l * l); } } }
  for (let i = 0; i < N * N; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = a[i] * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const star = (g, x, y, r, k = 0.765, turn = 0) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = turn + i * TAU / 16, l = i % 2 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * l, y - Math.cos(a) * l); } g.closePath(); };
// The ground plan, 80 x 128 m around the centre: R = thin lines in the stone, B = a second stone, G = nearness of a quay (foam in the river)
export const PLAN = { w: 80, h: 128 };
// draw(g, { star, L, T, half }) paints in metres around the centre: L = lines, T = the second stone; half(f) runs f twice, the second time turned by half a circle.
export function planTexture(map, low, draw = null, shores = []) {
  const s = low ? 8 : 16, c = canvas(PLAN.w * s, PLAN.h * s), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const small = canvas(PLAN.w, PLAN.h), q = small.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 80, 128); q.fillStyle = '#0f0'; for (const o of map.solids) if (o.y0 < map.water && o.kind !== 'gate') q.fillRect(o.x0 + 40, o.z0 + 64, o.x1 - o.x0, o.z1 - o.z0); for (const [x0, x1, z0, z1] of shores) { q.fillRect(x0 + 40, z0 + 64, x1 - x0, z1 - z0); q.fillRect(40 - x1, 64 - z1, x1 - x0, z1 - z0); }
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, c.width, c.height);
  g.setTransform(s, 0, 0, s, c.width / 2, c.height / 2); const L = '#f00', T = '#00f';
  g.lineWidth = 0.16; g.strokeStyle = L; g.fillStyle = T; draw?.(g, { star, L, T, TAU, half(f) { for (const k of [0, 1]) { g.save(); if (k) g.rotate(Math.PI); f(k); g.restore(); } } });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = low ? 2 : 8; return t;
}
export const marsaPlan = { shores: [[-32.5, -26, 12, 60]], draw(g, { star, half }) {
  star(g, 0, 0, 12.4); g.fill(); star(g, 0, 0, 12.4); g.stroke(); g.lineWidth = 0.1; star(g, 0, 0, 11.7); g.stroke();
  half(() => {
    // plaza: a large star inside a ring, field: a row of stars, borders along the edges
    g.lineWidth = 0.16; star(g, 0, 31.4, 5.6); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 31.4, 6.3, 0, TAU); g.stroke(); g.lineWidth = 0.1; star(g, 0, 31.4, 3.1, 0.765, TAU / 16); g.stroke(); star(g, 0, 31.4, 1.5); g.fill(); g.stroke();
    g.fillRect(-25.4, 10.6, 0.9, 30); g.fillRect(-17.4, 24.5, 34.6, 0.9); g.lineWidth = 0.08; g.strokeRect(-25.4, 10.6, 0.9, 31); g.strokeRect(-17.4, 24.5, 34.6, 0.9);
    for (let i = 0; i < 9; i++) { star(g, -23.5 + i * 3.6, 21.9, 0.62); g.stroke(); } for (let i = 0; i < 6; i++) { star(g, -22, 26 + i * 1.6 - 1, 0.5); g.stroke(); }
    g.lineWidth = 0.14; for (const x of [-17, 12.6]) { g.strokeRect(x, 26.6, 4.4, 19.4); }
    g.beginPath(); g.moveTo(-26, 9.2); g.lineTo(11.5, 9.2); g.stroke(); });
} };
// 1024 x 1024: [emblem 0 | emblem 1] above, the name sign and two shop boards below
function emblem(g, cx, cy, r, team) {
  g.save(); g.translate(cx, cy); g.scale(r, r); g.lineJoin = g.lineCap = 'round'; const main = team ? '#5b36ff' : '#ffa114', deep = team ? '#2a129a' : '#a84e00';
  g.fillStyle = '#fffaf0'; star(g, 0, 0, 0.98, 0.84); g.fill(); g.fillStyle = main; star(g, 0, 0, 0.87, 0.84); g.fill(); g.strokeStyle = deep; g.lineWidth = 0.035; star(g, 0, 0, 0.76, 0.84); g.stroke();
  const drop = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -0.62 * k); g.bezierCurveTo(0.12 * k, -0.3 * k, 0.42 * k, -0.08 * k, 0.42 * k, 0.2 * k); g.bezierCurveTo(0.42 * k, 0.62 * k, -0.42 * k, 0.62 * k, -0.42 * k, 0.2 * k); g.bezierCurveTo(-0.42 * k, -0.08 * k, -0.12 * k, -0.3 * k, 0, -0.62 * k); g.fill(); };
  drop(1, '#fffaf0'); g.save(); drop(0.8, deep); g.clip(); g.fillStyle = main; g.strokeStyle = '#fffaf0'; g.lineWidth = 0.05;
  if (team) for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = -0.5; x <= 0.5; x += 0.05) g[x === -0.5 ? 'moveTo' : 'lineTo'](x, 0.06 + i * 0.15 + Math.sin(x * 14 + i) * 0.045); g.stroke(); }
  else { g.fillStyle = '#ffd06b'; g.beginPath(); g.arc(0, 0.2, 0.15, 0, TAU); g.fill(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.beginPath(); g.moveTo(Math.sin(a) * 0.21, 0.2 + Math.cos(a) * 0.21); g.lineTo(Math.sin(a) * 0.28, 0.2 + Math.cos(a) * 0.28); g.stroke(); } }
  g.restore(); g.restore();
}
// boards: up to three [text, ground, ink, size]: the first is the large one, for the name of the place
export function signTexture(boards) {
  const c = canvas(1024, 1024), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => {
    g.clearRect(0, 0, 1024, 1024); emblem(g, 256, 256, 250, 0); emblem(g, 768, 256, 250, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    const board = (y, h, bg, fg, text, size) => { g.fillStyle = bg; g.beginPath(); g.roundRect(6, y + 6, 1012, h - 12, 26); g.fill(); g.strokeStyle = fg; g.lineWidth = 6; g.beginPath(); g.roundRect(20, y + 20, 984, h - 40, 16); g.stroke(); g.fillStyle = fg; g.font = `800 ${size}px Cairo, "Noto Kufi Arabic", system-ui, sans-serif`; g.fillText(text, 512, y + h / 2 + size * 0.06); for (const x of [90, 934]) { star(g, x, y + h / 2, h * 0.16); g.fill(); } };
    boards.forEach(([text, bg, fg, size = 78], i) => board([512, 736, 880][i], i ? 144 : 224, bg, fg, text, size)); t.needsUpdate = true;
  };
  draw(); document.fonts?.load('800 60px Cairo', boards[0][0]).then(f => f.length && draw(), () => {}); return t;
}
