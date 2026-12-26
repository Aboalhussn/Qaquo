// صقر and ليث. 1 = سباق الليل (night racer: black, red light strips), 2 = الصقر الملكي (white and gold falcon with real wings).
import * as THREE from 'three';
import { GOLDEN, GUNMETAL, at, glow, lit, mix, near, neon, plume, put, ring, row, tassel } from './wear.js';

const RED = 0xe3121f, WHITE = 0xfdfbf5, GOLD = 0xffb81f, DARK = 0x1c2029, SILVER = 0xd3dae6, GREY = 0x5a6172, NAVY = 0x25345f, CLOTH = 0xfdf8ee, CHECK = 0xd8202c, GLOVE = 0x3a2a26;
const arc = (x, y, z, r, a, b, n) => row(n, k => { const q = near(a, b, k) * Math.PI / 180; return [x, y + Math.sin(q) * r, z - Math.cos(q) * r]; });

const night = {
  glow: true,
  map: { [WHITE]: 0x39415a, [GOLD]: RED, [SILVER]: GUNMETAL, [GREY]: 0x171a22, [DARK]: 0x0d0f14, 'lamp:16774872': 0xe4f6ff },
  parts: { marks: null, tail: { map: { paint: RED, [WHITE]: 0x11131a } }, face: { map: { [WHITE]: RED, [GOLD]: GUNMETAL } }, guards: { map: { [WHITE]: RED } } },
  // black coat; red dots grow into full red toward the back
  paint: { id: 'sagr-night', color: 0x0e1016, rough: 0.28, coat: 1, env: 0.9, ink: `
    float far = smoothstep(-0.05, 0.95, p.z); vec2 g = abs(n.y) > 0.55 ? p.xz : p.zy; g = mat2(0.707, 0.707, -0.707, 0.707) * g * 24.0;
    col = mix(col, vec3(0.76, 0.006, 0.012), dots(g, far * 0.62) * step(0.04, far)); col = mix(col, vec3(0.76, 0.006, 0.012), max(line(p.x, 0.018), line(abs(p.x) - 0.045, 0.006)) * step(0.35, n.y) * step(p.z, -0.05));` },
  wheels: { rim: 0x3a4256, hub: RED, well: 0x07080b, rings: [[0.69, 0.75, RED]] },
  extra(c) {
    const low = c.quality === 'low', tub = c.shells[0], pod = c.shells[1], S = low ? 10 : 18;
    neon(c, 0xff2433, row(6, k => at(c, [0.5, near(0.3, 0.41, k), near(-0.27, 0.33, k)], [1, 0.12, 0], 0.01, pod)), 0.019, { segs: S, lights: 1.2, both: true });
    neon(c, 0xff2433, row(7, k => at(c, [near(0.11, 0.27, k), 0, near(-1.0, -0.2, k)], [0, 1, 0], 0.006, tub)), 0.013, { segs: S, lights: 1.2, both: true });
    neon(c, 0xff2433, arc(0.8, 0.36, 0.6, 0.428, 56, 150, 8), 0.018, { segs: S, lights: 1.2, both: true });
    // tail: every feather has a lit spine; a wide light bar and three fins under the engine
    for (const a of [-1.12, -0.56, 0, 0.56, 1.12]) { const z = 0.985 - Math.abs(a) * 0.05, q = k => { const y = Math.cos(a) * k, x = Math.sin(a) * k; return [x, 0.6 + y * Math.cos(0.5) + 0.01, z + y * Math.sin(0.5) + 0.012]; }; neon(c, 0xffd9d0, [q(0.13), q(0.22), q(0.36)], 0.0095, { segs: 3, lights: 1, from: Math.abs(a) }); }
    c.box(0x0d0f14, 0.62, 0.05, 0.2, 0, 0.235, 0.94, { r: 0 }); for (const x of [-0.2, 0, 0.2]) c.box(RED, 0.018, 0.13, 0.24, x, 0.2, 0.96, { r: 0 });
    neon(c, 0xff2433, [[-0.3, 0.245, 1.0], [-0.24, 0.25, 1.045], [0, 0.25, 1.05], [0.24, 0.25, 1.045], [0.3, 0.245, 1.0]], 0.02, { segs: S, lights: 3 });
  },
  body: { map: { [NAVY]: 0x171a24, [CLOTH]: 0x4a536b, [GLOVE]: 0x8d0f18 }, parts: { shemagh: { map: { [CLOTH]: 0x14161d, [CHECK]: RED } }, bib: { map: { [CLOTH]: 0x14161d } }, ends: { map: { [CLOTH]: 0x14161d } } } },
  head: { parts: { hair: null, goggles: null, ears: null }, extra(h) { helmet(h); } },
};
// Open racing helmet with the visor pushed up and two wing stripes
function helmet(h) {
  const low = h.quality === 'low', on = (a, e, r) => [Math.sin(a) * Math.cos(e) * (0.235 + r), Math.sin(e) * (0.25 + r), -Math.cos(a) * Math.cos(e) * (0.235 + r)];
  h.capShell(0x12141b, { grow: 0.038, faceY: 0.095, sideY: -0.16, backY: -0.2 });
  h.sheet(RED, (u, v) => on(near(-1.15, 1.15, u), near(0.5, 1.0, v) + 0.12 * Math.abs(u * 2 - 1), 0.056 + 0.03 * (1 - v)), { nu: low ? 7 : 12, nv: 2, thick: 0.005, color: (i, j) => j ? 0xff5a3c : 0xffb14a }); // mirrored visor
  h.tube(0x39415a, row(9, k => on(near(-1.2, 1.2, k), 0.47 + 0.12 * Math.abs(k * 2 - 1), 0.088)), 0.0085, { segs: low ? 10 : 16, sides: 5 });
  h.ball(RED, 0.022, 0.034, 0.034, 0.268, 0.1, -0.05, { both: true, segs: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) h.sheet(RED, (u, v) => on(s * near(1.75 + i * 0.16, 3.02, u), 0.72 - i * 0.3 + 0.35 * u * (1 - i * 0.35) + (v - 0.5) * 0.17 * (1 - u) ** 0.7, 0.043), { nu: low ? 4 : 6, nv: 1, thick: 0.004, color: () => i === 1 ? 0xf2f4f8 : RED });
  h.sweep(RED, row(6, k => on(Math.PI, near(1.75, 0.1, k), 0.05)), [0.006, 0.02, 0.018, 0.004], { segs: 8, sides: 4 });
}

// ------------------------------------------------------------------------------------------------- the royal falcon
const CREAM = 0xfff3da, scales = (g, n) => { // two rows of feathers, each with a gold edge and a quill
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, n, n); const r = n / 4;
  for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * n / 2 * 0.5 * 2 / 2 + 0, X = x * 1 + r * 0.5, y = (4 - j) * n / 4 - r * 0.2; const f = g.createLinearGradient(0, y - r, 0, y + r * 0.9); f.addColorStop(0, '#f3dfb4'); f.addColorStop(0.5, '#fffdf6'); f.addColorStop(1, '#fff6df'); g.fillStyle = f; g.strokeStyle = '#d99a2c'; g.lineWidth = n / 64; g.beginPath(); g.moveTo(X - r / 2, y - r); g.lineTo(X - r / 2, y); g.quadraticCurveTo(X - r / 2, y + r * 0.62, X, y + r * 0.8); g.quadraticCurveTo(X + r / 2, y + r * 0.62, X + r / 2, y); g.lineTo(X + r / 2, y - r); g.fill(); g.stroke(); g.lineWidth = n / 128; g.beginPath(); g.moveTo(X, y - r * 0.2); g.lineTo(X, y + r * 0.6); g.stroke(); }
};
const royal = {
  glow: true,
  map: { [WHITE]: GOLDEN, [GOLD]: GOLDEN, [SILVER]: GOLDEN, [GREY]: 0x7a1420, [DARK]: 0x4a0f18 },
  parts: { marks: null, tail: null, guards: null, seat: { map: { paint: RED } } },
  paint: { id: 'sagr-royal', rough: 0.3, coat: 1, print: { size: 0.36, draw: scales }, shine: `float s = p.z * 0.8 - p.y * 0.6 - (fract(t * 0.22) * 7.0 - 2.5); glow += vec3(1.0, 0.72, 0.3) * 0.4 * smoothstep(0.16, 0.0, abs(s));` },
  wheels: { rim: 0xffc53a, hub: RED, well: 0x4a0f18, spokes: 7, spokeWidth: 0.04, rings: [[0.69, 0.75, 0xfff3da]] },
  extra(c) {
    const low = c.quality === 'low', seg = low ? 4 : 5;
    // wings: three rows that sweep from the flank up over the rear wheel, red at the tips
    const tips = new THREE.CatmullRomCurve3([[0.8, 1.28, 0.66], [0.92, 1.16, 0.8], [0.94, 0.99, 0.98], [0.88, 0.84, 1.14], [0.76, 0.74, 1.2]].map(p => new THREE.Vector3(...p))), root = k => [near(0.49, 0.56, k), near(0.8, 0.6, k), near(0.02, 0.36, k)];
    const wing = (n, len, wide, hues, off) => row(n, k => {
      const b = root(k), e = tips.getPoint(k).toArray(), s = tips.getTangent(Math.min(1, k)), d = new THREE.Vector3(...e).sub(new THREE.Vector3(...b)).normalize(), U = s.cross(d).normalize(), p = (q, h) => b.map((v, i) => v + (e[i] - v) * q * len + U.getComponent(i) * -(h * len + off));
      plume(c, [p(0, 0), p(0.5, 0.045), p(0.8, 0.03), p(1, -0.02)].map(a => [Math.min(0.95, a[0]), a[1], a[2]]), wide, hues, { segs: seg, both: true, up: U.toArray(), thin: 0.12, stem: 0.6 }); });
    wing(low ? 7 : 8, 1, 0.105, [WHITE, CREAM, WHITE, RED, RED], 0); wing(low ? 5 : 7, 0.66, 0.095, [0xffc53a, 0xffc53a, 0xffb81f, 0xffe07a, 0xfff0b0], -0.016); wing(low ? 4 : 5, 0.4, 0.085, [WHITE, WHITE, WHITE, WHITE, 0xffc53a], -0.03);
    lit(c, GOLDEN, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.4, 0.5, -0.3], [0.52, 0.66, -0.16], [0.52, 0.8, 0.03], [0.55, 0.72, 0.2], [0.55, 0.6, 0.34]].map(p => new THREE.Vector3(...p))), low ? 8 : 14, 0.042, low ? 5 : 7).toNonIndexed(), true);
    c.ball(RED, 0.045, 0.045, 0.045, 0.545, 0.815, 0.0, { both: true, segs: 8 });
    // head: a long hooked beak, a crest over the bonnet
    lit(c, GOLDEN, (() => { const g = new THREE.SphereGeometry(1, low ? 9 : 14, low ? 6 : 10); g.scale(0.115, 0.1, 0.17); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), k = Math.max(0, -z / 0.17); P.setX(i, P.getX(i) * (1 - 0.45 * k)); P.setY(i, P.getY(i) - 0.13 * k * k); } g.translate(0, 0.4, -1.15); g.computeVertexNormals(); return g; })());
    for (const [x, z, l, w] of [[0, -0.72, 0.36, 0.045], [0.07, -0.68, 0.33, 0.038], [0.135, -0.62, 0.28, 0.032]]) plume(c, [at(c, [x, 0, z], [0, 1, 0], 0.0), [x * 1.05, 0.71 - x * 0.35, z + l * 0.45], [x * 1.3, 0.785 - x * 0.5, z + l]], w, [0xffc53a, 0xffc53a, WHITE, RED], { segs: seg, both: x > 0, thin: 0.3 });
    // tail: a wide fan of red and white feathers with gold tips over a gold sun
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.44, L = 0.6 - Math.abs(i - 3) * 0.035, q = k => [Math.sin(a) * L * k, 0.55 + Math.cos(a) * L * k * 0.9, 0.98 + 0.05 * Math.abs(i % 2) + Math.cos(a) * L * k * 0.42 + 0.04 * k * k]; plume(c, [q(0.05), q(0.4), q(0.75), q(1)], 0.125, !(i % 2) ? [WHITE, WHITE, WHITE, 0xffc53a, 0xffc53a] : [RED, RED, 0xc00d1a, 0xffc53a, 0xffc53a], { segs: seg, up: [0, -0.42, 0.9], thin: 0.14, stem: 0.5 }); }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.44; glow(c, 0xffe48a, new THREE.OctahedronGeometry(0.022, 0).translate(Math.sin(a) * 0.36, 0.55 + Math.cos(a) * 0.32, 1.06 + Math.cos(a) * 0.15), i / 7 * 2); }
    lit(c, GOLDEN, new THREE.SphereGeometry(0.075, low ? 8 : 12, low ? 5 : 7).scale(1.25, 0.8, 0.5).translate(0, 0.62, 1.06));
    falcon(c, 0.215, 0.845, 0.44, low);
  },
  body: {
    map: { [NAVY]: CREAM, [CLOTH]: 0xffc53a, [GLOVE]: 0x8a4a22, [SILVER]: 0xffc53a, [RED]: RED }, parts: { shemagh: null, bib: null, ends: null },
    extra(t) { // gold collar, heavy glove on the left arm, a red cloak on the back
      const low = t.quality === 'low'; t.tube(0xffc53a, ring(10, a => [Math.sin(a) * 0.095, 0.352 - 0.02 * Math.cos(a), -0.004 - Math.cos(a) * 0.088]), 0.02, { segs: 16, sides: 5, closed: true });
      t.sheet(RED, (u, v) => { const a = near(1.35, Math.PI * 2 - 1.35, u), r = 0.2 + 0.07 * v + 0.012 * Math.sin(u * 22) * v; return [Math.sin(a) * r, 0.335 - 0.36 * v, 0.012 - Math.cos(a) * r * 0.74]; }, { nu: low ? 10 : 16, nv: 4, thick: 0.007, color: (i, j) => j === 0 || j === 3 || i === 0 || i === (low ? 9 : 15) ? 0xffc53a : i % 4 === 2 && j === 1 ? 0xffc53a : 0xb80e1a });
      t.sweep(0x8a4a22, [[-0.244, 0.17, -0.2], [-0.2, 0.225, -0.275], [-0.17, 0.268, -0.33]], [0.082, 0.068, 0.056], { segs: 4, sides: 8, color: i => i === 0 ? 0xffc53a : i === 2 ? 0xc27a3a : 0x8a4a22 }); tassel(t, [-0.262, 0.13, -0.2], RED, 0.7);
    },
  },
  head: {
    parts: { hair: null, goggles: null, ears: null },
    extra(h) { // white head cloth with a gold border, held by a double cord
      const low = h.quality === 'low', E = low ? 12 : 18; h.capShell(CLOTH, { grow: 0.02, faceY: 0.135, sideY: -0.04, backY: -0.12 }); { const P = h.bins.trim.at(-1).attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.1) P.setY(i, 0.1 + (P.getY(i) - 0.1) * 0.93); }
      h.sheet(CLOTH, (u, v) => { const a = near(0.98, Math.PI * 2 - 0.98, u), r = 0.246 + 0.02 * v + 0.07 * v * v + 0.014 * Math.sin(u * 30) * (0.3 + v); return [Math.sin(a) * r * (1 - 0.06 * v), 0.06 - 0.37 * v, -Math.cos(a) * r + 0.03 * v]; }, { nu: E, nv: 5, thick: 0.007, color: (i, j) => j === 4 || i === 0 || i === E - 1 ? 0xffc53a : j === 3 ? RED : (i + j) % 2 ? CLOTH : 0xf3e3bd });
      for (const [y, r, k] of [[0.09, 0.253, 0.0165], [0.122, 0.243, 0.0165]]) h.tube(0x17120f, ring(12, a => [Math.sin(a) * r, y + 0.018 * Math.cos(a), -Math.cos(a) * r]), k, { segs: 20, sides: 5, closed: true });
      for (const a of [-0.5, 0, 0.5]) h.ball(0xffc53a, 0.013, 0.026, 0.01, Math.sin(a) * 0.27, 0.124, -Math.cos(a) * 0.264, { segs: 6, rot: [0, -a, 0] });
    },
  },
};
// His falcon, sitting on the corner of the seat
function falcon(c, x, y, z, low) {
  const n = low ? 6 : 9, b = (h, a, d, e, X, Y, Z, r = [0, 0, 0]) => c.ball(h, a, d, e, x + X, y + Y, z + Z, { segs: n, rot: r });
  b(0x7a4a2a, 0.052, 0.085, 0.055, 0, 0.085, 0, [-0.25, 0, 0]); b(CREAM, 0.04, 0.066, 0.03, 0, 0.08, -0.033, [-0.25, 0, 0]); b(0x5d3520, 0.042, 0.042, 0.045, 0, 0.183, -0.02); b(0xffc53a, 0.012, 0.014, 0.024, 0, 0.175, -0.068, [-0.5, 0, 0]); for (const s of [-1, 1]) b(0x120c0a, 0.008, 0.01, 0.008, s * 0.032, 0.19, -0.045);
  for (const s of [-1, 1]) for (const [k, h] of [[0, 0x8f5a35], [1, 0x4a2a1a]]) plume(c, [[x + s * 0.045, y + 0.14, z], [x + s * (0.062 + k * 0.006), y + 0.075, z + 0.03 + k * 0.012], [x + s * 0.03, y - 0.02 - k * 0.02, z + 0.085 + k * 0.012]], 0.032, [h, h, mix(h, 0, 0.4)], { segs: 4, up: [1, 0, 0.3], thin: 0.35 });
}
export const sagr = { 1: night, 2: royal };
