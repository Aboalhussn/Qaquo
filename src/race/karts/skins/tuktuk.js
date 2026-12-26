// رعد and نور. 1 = الزفّة (the wedding procession), 2 = تكتك النيون (black, with running neon tubes).
import * as THREE from 'three';
import { GOLDEN, GUNMETAL, bloom, glow, leaf, mesh, near, neon, put, ring, row, signs, star } from './wear.js';

const LIME = 0x7fd12b, LIME2 = 0x8fdd2f, INK = 0x262f4a, WHITE = 0xfdfbf5, GOLD = 0xffc53a, PINK = 0xff3f78, AQUA = 0x1fc8c4, SUN = 0xffd23c, DARK = 0x1c2029, SILVER = 0xd3dae6, GREY = 0x5a6172;
const N_INK2 = 0x35406a, SHIRT = 0xfdf8ee, GLOVE = 0xffb02e, BOOT = 0x8a4a2a, SKIN = 0xd99a6c, H0 = 0x2c1613, H1 = 0x3d2019, H2 = 0x53301f, TAU = Math.PI * 2;
const thinner = i => i > 1 && i % 6 === 4; // a few curls fewer pay for the rest
const roof = (u, v, up = 0) => { const q = u * 2 - 1; return [q * 0.42, 1.74 - 0.09 * q * q - 0.08 * v + up, 0.36 + 0.34 * v]; }; // the canopy, as in tuktuk.js
const HOOP = [[-0.41, 0.5, 0.42], [-0.465, 0.9, 0.45], [-0.46, 1.4, 0.49], [-0.4, 1.595, 0.5], [0, 1.66, 0.5], [0.4, 1.595, 0.5], [0.46, 1.4, 0.49], [0.465, 0.9, 0.45], [0.41, 0.5, 0.42]];
const arc = (x, y, z, r, a, b, n) => row(n, k => { const q = near(a, b, k) * Math.PI / 180; return [x, y + Math.sin(q) * r, z - Math.cos(q) * r]; });

// ------------------------------------------------------------------------------------------------- the procession
const IVORY = 0xfff6e4, ROSE = 0xff5f8f, RED = 0xe0244f, BLUSH = 0xffc9d9;
const lace = (g, n) => { // white lace with rosettes, on satin
  g.fillStyle = '#fff4ef'; g.fillRect(0, 0, n, n); const f = (x, y, r, c, m) => { for (const X of [-n, 0, n]) for (const Y of [-n, 0, n]) { g.save(); g.translate(x * n + X, y * n + Y); g.fillStyle = c; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(0, -r * n * 0.62, r * n * 0.22, r * n * 0.38, 0, 0, 7); g.fill(); } g.fillStyle = m; g.beginPath(); g.arc(0, 0, r * n * 0.24, 0, 7); g.fill(); g.restore(); } };
  g.strokeStyle = '#f7c4d2'; g.lineWidth = n / 90; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc((i + 0.5) / 4 * n, (j + 0.5) / 4 * n, n / 8, 0, 7); g.stroke(); }
  f(0.25, 0.25, 0.16, '#ffffff', '#ffc53a'); f(0.75, 0.75, 0.16, '#ffffff', '#ffc53a'); f(0.75, 0.25, 0.11, '#ffa9c1', '#fff'); f(0.25, 0.75, 0.11, '#ffa9c1', '#fff');
};
const zaffa = {
  glow: true,
  map: { [INK]: 0xb01c46, [SILVER]: GOLDEN, [GREY]: 0xe9b7c4, [AQUA]: GOLD, [PINK]: RED },
  parts: { fan: null, toolbox: null, marks: null, cheeks: null, mirrors: null, skirt: null, hoop: GOLDEN, canopy: { map: { [LIME2]: LIME } }, guards: { map: { paint: LIME } }, front: { map: { paint: LIME } }, fringe: { map: { [PINK]: IVORY, [SUN]: BLUSH, [AQUA]: IVORY, [WHITE]: GOLD } }, stripes: { map: { [PINK]: LIME } }, engine: { map: { [GREY]: 0xb01c46 } } },
  paint: { id: 'tuktuk-zaffa', rough: 0.35, coat: 0.8, print: { size: 0.36, draw: lace } },
  wheels: { rim: 0xffffff, hub: RED, well: 0xb01c46, rings: [[0.7, 0.75, 0xffffff]] },
  extra(c) {
    const low = c.quality === 'low', rose = (p, n, r, h, both) => { bloom(c, p, n, r, h, h === GOLD ? 0xd9641a : mixed(h), { petals: 6, cup: 0.42, both }); if (r > 0.062 && !low) bloom(c, p.map((v, i) => v + n[i] * 0.02), n, r * 0.62, h, GOLD, { petals: 5, cup: 0.6, both }); };
    // heart of roses on the back with two gold rings, a satin bow over it
    const K = low ? 14 : 18, heart = a => [0.0158 * 16 * Math.sin(a) ** 3, 0.0158 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))], C = [0, 0.6, 1.04];
    c.add(IVORY, put(new THREE.ShapeGeometry(new THREE.Shape(ring(20, a => new THREE.Vector2(...heart(a).map(v => v * 0.95)))), 1), C, [0, 0, 1])); for (let i = 0; i < K; i++) { const [x, y] = heart((i + 0.5) / K * TAU); if (Math.abs(x) < 0.03 && y > 0) continue; rose([x, C[1] + y, C[2] + 0.015], [x * 0.9, y * 0.5, 1], i % 2 ? 0.05 : 0.066, [RED, ROSE, WHITE][i % 3]); }
    for (const x of [-0.034, 0.034]) c.tube(GOLD, ring(10, a => [x + Math.cos(a) * 0.056, C[1] + 0.035 + Math.sin(a) * 0.056, C[2] + 0.018 + x * 0.2 * Math.sin(a)]), 0.0125, { segs: low ? 12 : 18, sides: 5, closed: true });
    bow(c, [0, 0.4, 1.09], 0.2, LIME, low);
    // bulbs run round the canopy and down strings to the mudguards
    const bulb = (p, i, r = 0.023) => glow(c, [0xffe08a, 0xffffff, 0xff9ab8][i % 3], new THREE.OctahedronGeometry(r, 0).translate(...p), i / 6); let n = 0;
    for (let i = 0; i < (low ? 9 : 13); i++) bulb(roof(i / (low ? 8 : 12), 1, 0.01).map((v, k) => v + (k === 2 ? 0.02 : 0)), n++); for (const s of [0, 1]) for (let i = 0; i < 4; i++) bulb(roof(s, i / 4, 0.01), n++);
    for (const s of [-1, 1]) { const A = roof(s < 0 ? 0 : 1, 1), B = [s * 0.6, 0.93, 0.72], L = k => A.map((v, i) => near(v, B[i], k) + (i === 1 ? -0.2 * Math.sin(k * Math.PI) : i === 2 ? 0.05 * Math.sin(k * Math.PI) : 0)); c.tube(0x5a7a3a, row(7, L), 0.006, { segs: low ? 6 : 10, sides: 4 }); for (let i = 1; i < (low ? 6 : 8); i++) bulb(L(i / (low ? 6 : 8)), i, 0.026); }
    // roses on the hoop, the mudguards and the lamp; ribbons over the nose
    for (const [x, y, r, h] of [[0.4, 1.6, 0.075, RED], [0.455, 1.5, 0.055, WHITE], [0.33, 1.655, 0.055, ROSE], [0.462, 1.41, 0.05, ROSE]]) rose([x, y, 0.535], [x * 0.7, 0.2, 1], r, h, true); for (const [x, y, z, d] of [[0.42, 1.55, 0.53, [0.8, -0.5, 0.4]], [0.37, 1.64, 0.53, [-0.5, 0.6, 0.5]], [0.46, 1.38, 0.53, [0.5, -0.8, 0.3]]]) leaf(c, 0x3f9c3f, [x, y, z], d, [0, 0, 1], 0.12, 0.034, true);
    for (const [a, r, h] of [[62, 0.066, RED], [84, 0.08, WHITE], [108, 0.062, ROSE]]) { const [, y, z] = arc(0, 0.38, 0.56, 0.522, a, a, 2)[0]; rose([0.6, y, z], [0.15, Math.sin(a * TAU / 360), -Math.cos(a * TAU / 360)], r, h, true); leaf(c, 0x3f9c3f, [0.6, y, z], [0.9, 0.1, 0.3], [0, 1, 0], 0.13, 0.036, true); }
    for (const s of [-1, 1]) c.sheet(WHITE, (u, v) => [s * (0.02 + 0.3 * u) + (v - 0.5) * 0.02, 0.89 - 0.03 * Math.sin(u * Math.PI) - 0.02 * u + 0.0 + (v - 0.5) * 0.04, near(-0.9, -0.4, u) + (v - 0.5) * 0.045], { nu: low ? 3 : 6, nv: 1, thick: 0.005, color: () => LIME }); rose([0, 0.905, -0.9], [0, 0.8, -0.6], 0.085, RED); for (const s of [-1, 1]) rose([s * 0.085, 0.88, -0.87], [s * 0.6, 0.7, -0.5], 0.06, WHITE);
    // tin cans rattle behind
    for (const [x, L, y, h] of [[-0.24, 0.2, 0.075, SILVER], [0.03, 0.17, 0.06, ROSE], [0.27, 0.19, 0.08, GOLD]]) { const z = 1.12 + L; c.tube(IVORY, [[x * 0.8, 0.2, 1.13], [x * 0.95, 0.12, 1.15 + L * 0.3], [x, y + 0.01, z - 0.05]], 0.006, { segs: 5, sides: 4 }); c.cyl(h, 0.042, 0.095, x, y, z - 0.01, { segs: low ? 8 : 11, rx: x }); c.cyl(DARK, 0.034, 0.097, x, y, z - 0.009, { segs: 8, rx: x }); }
  },
  body: {
    map: { [INK]: IVORY, [N_INK2]: GOLD, [LIME2]: GOLD, [GLOVE]: WHITE, [BOOT]: 0xb01c46, [SHIRT]: WHITE, 0xf4efe4: WHITE }, parts: { wrench: null, belt: null, arms: IVORY, sleeves: IVORY, straps: null, boots: IVORY },
    extra(t) { // jacket with gold lapels, lime bow tie, a rose
      const low = t.quality === 'low'; t.sheet(IVORY, (u, v) => { const a = near(0.32, TAU - 0.32, u), k = 0.134 + 0.04 * Math.min(1, v * 1.35) - 0.05 * Math.max(0, v - 0.75) * 4 * 0.4; return [Math.sin(a) * k * 1.04, 0.0 + 0.325 * v, 0.008 - Math.cos(a) * k * 0.78]; }, { nu: low ? 10 : 16, nv: 4, thick: 0.007, color: (i, j) => i === 0 || i === (low ? 9 : 15) ? GOLD : IVORY });
      for (const s of [-1, 1]) { t.add(LIME, mesh([0, 0.3, -0.118, s * 0.058, 0.335, -0.12, s * 0.058, 0.27, -0.12], s > 0 ? [0, 2, 1] : [0, 1, 2])); t.add(LIME, mesh([0, 0.3, -0.118, s * 0.058, 0.335, -0.12, s * 0.058, 0.27, -0.12], s > 0 ? [0, 1, 2] : [0, 2, 1])); } t.ball(LIME, 0.015, 0.018, 0.012, 0, 0.301, -0.12, { segs: 6 }); bloom(t, [0.092, 0.235, -0.135], [0.3, 0.2, -1], 0.036, RED, GOLD); for (const y of [0.09, 0.15]) t.ball(GOLD, 0.01, 0.01, 0.007, 0, y, -0.12, { segs: 6 });
    },
  },
  head: {
    map: { [PINK]: WHITE, [SUN]: GOLD, [AQUA]: LIME, [SHIRT]: LIME }, parts: { ends: null, knot: null, hair: { skip: thinner } },
    extra(h) { // roses pinned along the scarf and in the curls, a short veil behind
      const low = h.quality === 'low'; for (const [x, y, z, r, c] of [[-0.1, 0.262, -0.145, 0.072, RED], [-0.185, 0.2, -0.13, 0.056, WHITE], [-0.02, 0.292, -0.135, 0.052, ROSE], [-0.235, 0.125, -0.1, 0.045, ROSE]]) { bloom(h, [x, y, z], [x * 1.8, 0.5, -0.75], r, c, GOLD, { petals: 6 }); leaf(h, 0x3f9c3f, [x, y, z], [x > -0.1 ? 0.9 : -0.8, 0.2, 0.2], [0, 0.4, -1], r * 1.8, r * 0.5); }
      for (let i = 0; i < (low ? 9 : 14); i++) { const a = near(1.0, TAU - 1.0, i / (low ? 8 : 13)), e = 0.75 - 0.35 * Math.cos(a * 2) * 0.5; bloom(h, [Math.sin(a) * 0.345 * Math.cos(e) * 1.05, 0.06 + 0.33 * Math.sin(e), 0.105 - Math.cos(a) * 0.29 * Math.cos(e) * 1.05], [Math.sin(a), 0.9, -Math.cos(a)], i % 2 ? 0.036 : 0.05, [WHITE, ROSE, GOLD][i % 3], GOLD); }
      bow(h, [0, 0.07, 0.4], 0.14, WHITE, low);
    },
  },
};
const mixed = h => (h === WHITE ? GOLD : 0xffe08a);
function bow(c, [x, y, z], s, hue, low) { // two loops, a knot and two tails
  for (const k of [-1, 1]) {
    c.sheet(hue, (u, v) => { const a = u * Math.PI * 2, r = Math.sin(u * Math.PI), w = (v - 0.5) * s * (0.25 + 0.5 * r); return [x + k * s * 0.95 * r, y + s * 0.16 * r + w + Math.sin(a) * s * 0.06, z + Math.sin(a) * s * 0.2]; }, { nu: low ? 5 : 7, nv: 1, thick: 0.007 });
    c.sheet(hue, (u, v) => [x + k * s * (0.06 + 0.5 * u) + (v - 0.5) * s * (0.2 + 0.24 * u), y - s * 1.05 * u + (v - 0.5) * k * s * 0.22 * u, z + 0.02 + s * 0.18 * Math.sin(u * 3)], { nu: low ? 2 : 4, nv: 1, thick: 0.006 });
  }
  c.ball(hue, s * 0.17, s * 0.19, s * 0.15, x, y, z + 0.015, { segs: 7 });
}

// ------------------------------------------------------------------------------------------------- the neon
const NLIME = 0x8dff2a, NPINK = 0xff2d9a, NAQUA = 0x24e6ff, NIGHT = 0x11131f, NIGHT2 = 0x1c2034;
const bolt = s => [[0.02, 0.1], [-0.052, -0.012], [-0.008, -0.012], [-0.022, -0.1], [0.052, 0.022], [0.008, 0.022]].map(p => p.map(v => v * s));
const night = {
  glow: true,
  map: { [WHITE]: NIGHT2, [LIME2]: NIGHT, [INK]: 0x151829, [SILVER]: GUNMETAL, [GREY]: NIGHT2, [GOLD]: GUNMETAL, [AQUA]: 0x2c3454, [SUN]: NAQUA, [PINK]: NPINK, 0xe8fbff: 0x7a4dff, 0x8fdcf0: 0x2b1d5c },
  parts: { toolbox: null, marks: null, cheeks: null, mirrors: null, skirt: null, stripes: null, fringe: null, canopy: NIGHT },
  // black glass; a lime grid with light that travels to the back
  paint: { id: 'tuktuk-neon', color: 0x0a0b14, rough: 0.22, coat: 1, env: 0.9, shine: `vec3 g = p * 11.0, a = fwidth(g) * 1.2, d = smoothstep(vec3(0.462) - a, vec3(0.5), abs(fract(g) - 0.5)) * (1.0 - smoothstep(0.55, 0.85, abs(n))); float l = max(d.x, max(d.y, d.z));
    float run = smoothstep(0.75, 1.0, fract(t * 0.55 - p.z * 0.55 - p.y * 0.3)); glow += l * mix(vec3(0.07, 0.3, 0.015), vec3(0.45, 1.3, 0.15), run);` },
  wheels: { rim: 0x2b3252, hub: 0x8dff2a, well: 0x07080d, rings: [[0.68, 0.75, 0x9dff3a]] },
  extra(c) {
    const low = c.quality === 'low', S = low ? 0.42 : 0.78, n = v => Math.round(v * S);
    neon(c, NLIME, HOOP.map(([x, y, z]) => [x * 1.045, y + (y > 1.6 ? 0.0 : 0), z + 0.024]), 0.017, { segs: n(30), lights: 3 });
    neon(c, NPINK, [...row(7, k => roof(k, 1.02, 0.004)), ...row(3, k => roof(1.01, near(0.7, 0.3, k), 0.004)), ...row(7, k => roof(1 - k, -0.02, 0.004)), ...row(3, k => roof(-0.01, near(0.3, 0.7, k), 0.004))], 0.017, { segs: n(48), lights: 4, closed: true });
    for (const [r, h] of [[0.525, NLIME], [0.455, NPINK]]) neon(c, h, arc(r > 0.5 ? 0.6 : 0.79, 0.38, 0.56, r, r > 0.5 ? 34 : 24, 150, 9), r > 0.5 ? 0.018 : 0.014, { segs: n(18), lights: 2, both: true });
    neon(c, NAQUA, [[0.415, 0.3, -0.38], [0.44, 0.245, -0.2], [0.445, 0.24, 0.0], [0.43, 0.25, 0.22]], 0.02, { segs: n(9), lights: 1.5, both: true });
    neon(c, NLIME, arc(0.13, 0.3, -0.86, 0.382, 18, 128, 7), 0.014, { segs: n(13), lights: 1.5, both: true }); neon(c, NAQUA, ring(12, a => [Math.cos(a) * 0.118, 0.765 + Math.sin(a) * 0.118, -0.925]), 0.013, { segs: n(20), lights: 1, closed: true });
    neon(c, NPINK, row(7, k => { const a = (k * 2 - 1) * 1.05; return [Math.sin(a) * 0.325, 0.87 - 0.05 * Math.abs(k * 2 - 1) ** 3 - 0.03 * (1 - Math.cos(a)), -0.215 - Math.cos(a) * 0.28]; }), 0.013, { segs: n(16), lights: 2 });
    // back: three rings round the fan, a bolt in the middle, light under the bumper
    const F = [0, 0.56, 1.0]; for (const [r, h, z, l] of [[0.245, NLIME, 0.02, 2], [0.19, NPINK, 0.06, 2], [0.13, NAQUA, 0.045, 1]]) neon(c, h, ring(14, a => [Math.cos(a) * r, F[1] + Math.sin(a) * r, F[2] + z]), 0.0155, { segs: n(26), lights: l, closed: true });
    const lamp = (hex, pts, p, nn, up, f) => glow(c, hex, put(new THREE.ShapeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q)))), p, nn, up), f); lamp(0xf4ffd0, bolt(0.95), [0, F[1], F[2] + 0.095], [0, 0, 1], [0, 1, 0], null);
    neon(c, NLIME, [[-0.37, 0.27, 0.99], [-0.26, 0.245, 1.12], [0, 0.235, 1.155], [0.26, 0.245, 1.12], [0.37, 0.27, 0.99]], 0.014, { segs: n(16), lights: 3 }); for (const y of [0.6, 0.72]) neon(c, NPINK, ring(8, a => [0.325 + Math.cos(a) * 0.052, y, 1.025 + Math.sin(a) * 0.052]), 0.011, { segs: n(12), lights: 1, closed: true, both: true, from: y * 4 });
    // roof: a great bolt the camera always sees, short lights under the edge
    lamp(NLIME, bolt(1.75), [0, 1.722, 0.53], [0, 0.97, 0.235], [0, 0, -1], null); for (let i = 0; i < 9; i++) { const p = roof((i + 0.5) / 9, 1); glow(c, [NLIME, NPINK, NAQUA][i % 3], new THREE.CylinderGeometry(0.009, 0.009, 0.09, 4, 1, true).translate(p[0], p[1] - 0.065, p[2]), i / 9 * 2); }
  },
  body: { map: { [INK]: 0x181b2e, [N_INK2]: NAQUA, [SHIRT]: 0x2a3054, [GLOVE]: NPINK, [BOOT]: 0x0f111c, [GOLD]: NAQUA, [LIME2]: NLIME }, parts: { wrench: null, belt: null, collar: null },
    extra(t) { for (const [c, y, r] of [[NPINK, 0.1, 0.151], [NLIME, 0.235, 0.172]]) t.tube(c, ring(12, a => [Math.sin(a) * r, y, 0.008 - Math.cos(a) * r * 0.76]), 0.008, { segs: 18, sides: 4, closed: true }); } },
  head: {
    map: { [H0]: 0x20123a, [H1]: 0x5a2fd6, [H2]: NPINK, [PINK]: NIGHT, [SUN]: NLIME, [AQUA]: NAQUA, [SHIRT]: NPINK, [GOLD]: NAQUA }, parts: { knot: null, hair: { skip: thinner } },
    extra(h) { // mirrored visor, pushed up
      const low = h.quality === 'low', at = (u, v, g = 0) => { const a = near(-1.12, 1.12, u), y = 0.118 + 0.105 * v * (1 - 0.35 * Math.abs(u * 2 - 1) ** 2), r = 0.262 - 0.05 * v + g; return [Math.sin(a) * r * 0.94, y, -Math.cos(a) * r - 0.0]; };
      h.sheet(NAQUA, (u, v) => at(u, v), { nu: low ? 8 : 14, nv: 3, thick: 0.008, color: (i, j) => [0x24e6ff, 0x7a6bff, NPINK][j] }); h.tube(NLIME, [...row(7, k => at(k, 0, 0.006)), ...row(7, k => at(1 - k, 1, 0.006))], 0.0085, { segs: low ? 20 : 30, sides: 4, closed: true }); h.ball(NIGHT2, 0.03, 0.045, 0.04, 0.232, 0.14, -0.1, { both: true, segs: 8 });
    },
  },
};
export const tuktuk = { 1: zaffa, 2: night };
